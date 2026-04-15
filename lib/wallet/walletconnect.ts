import '@walletconnect/react-native-compat';

import { config } from '@/lib/config';
import { openMetaMaskWalletConnectUri } from '@/lib/wallet/metamask-mobile';
import SignClient from '@walletconnect/sign-client';
import { type SessionTypes } from '@walletconnect/types';

type ConnectedWallet = {
  address: string;
  chainId: number;
  topic: string;
};

const CONNECT_TIMEOUT_MS = 90_000;
const SIGN_TIMEOUT_MS = 60_000;

const wirefluidChainId = config.walletConnect.wirefluidChainId;
if (!Number.isInteger(wirefluidChainId) || wirefluidChainId <= 0) {
  throw new Error('Set config.walletConnect.wirefluidChainId to a valid Wirefluid chain ID');
}

const wirefluidNamespace = `eip155:${wirefluidChainId}`;

const REQUIRED_NAMESPACES = {
  eip155: {
    methods: ['personal_sign', 'eth_sign', 'eth_signTypedData', 'eth_signTypedData_v4', 'eth_sendTransaction'],
    chains: [wirefluidNamespace],
    events: ['accountsChanged', 'chainChanged'],
  },
};

let signClientPromise: Promise<SignClient> | null = null;

const withTimeout = async <T>(promise: Promise<T>, timeoutMs: number, message: string) => {
  let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(() => {
      reject(new Error(message));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeoutPromise]);
  } finally {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
    }
  }
};

const isWalletConnectCancellation = (error: unknown) => {
  if (typeof error !== 'object' || error === null) {
    return false;
  }

  const maybeCode = (error as { code?: unknown }).code;
  const maybeMessage = (error as { message?: unknown }).message;

  if (maybeCode === 4001) {
    return true;
  }

  if (typeof maybeMessage !== 'string') {
    return false;
  }

  return /(reject|declin|cancel|denied|disapprov)/i.test(maybeMessage);
};

const mapWalletConnectError = (error: unknown, defaultMessage: string) => {
  if (error instanceof Error) {
    if (isWalletConnectCancellation(error)) {
      return new Error('Wallet request was canceled. You can try again.');
    }

    return error;
  }

  return new Error(defaultMessage);
};

export const getSignClient = async () => {
  if (!signClientPromise) {
    signClientPromise = SignClient.init({
      projectId: config.walletConnect.projectId,
      metadata: {
        name: config.app.name,
        description: config.app.description,
        url: config.app.url,
        icons: [`${config.app.url.replace(/\/+$/, '')}/favicon.ico`],
      },
    });
  }

  return signClientPromise;
};

const resolveWalletFromSession = (session: SessionTypes.Struct): ConnectedWallet => {
  const namespace = session.namespaces.eip155;

  if (!namespace || !namespace.accounts.length) {
    throw new Error('No EVM account returned by WalletConnect');
  }

  const account = namespace.accounts.find((item) => item.startsWith(`${wirefluidNamespace}:`));
  if (!account) {
    throw new Error('Wirefluid network is not approved in wallet. Switch to Wirefluid and retry.');
  }

  const [, chainIdRaw, address] = account.split(':');

  if (!address || !chainIdRaw) {
    throw new Error('Invalid WalletConnect account format');
  }

  const chainId = Number.parseInt(chainIdRaw, 10);
  if (!Number.isInteger(chainId) || chainId <= 0) {
    throw new Error('Invalid chain ID returned by WalletConnect');
  }

  return {
    address,
    chainId,
    topic: session.topic,
  };
};

export const connectWalletConnectSession = async (): Promise<ConnectedWallet> => {
  const signClient = await getSignClient();

  const { uri, approval } = await signClient.connect({
    requiredNamespaces: REQUIRED_NAMESPACES,
  });

  if (uri) {
    await openMetaMaskWalletConnectUri(uri);
  }

  try {
    const session = await withTimeout(
      approval(),
      CONNECT_TIMEOUT_MS,
      'Wallet connection timed out. Please reopen MetaMask and try again.'
    );
    return resolveWalletFromSession(session);
  } catch (error) {
    throw mapWalletConnectError(error, 'Wallet connection failed');
  }
};

export const signWirefluidMessage = async (params: {
  topic: string;
  address: string;
  chainId: number;
  message: string;
}) => {
  const signClient = await getSignClient();

  const requestWithOrder = (signParams: [string, string]) =>
    withTimeout(
      signClient.request<string>({
        topic: params.topic,
        chainId: `eip155:${params.chainId}`,
        request: {
          method: 'personal_sign',
          params: signParams,
        },
      }),
      SIGN_TIMEOUT_MS,
      'Signature request timed out. Please approve in MetaMask and try again.'
    );

  try {
    return await requestWithOrder([params.message, params.address]);
  } catch (primaryError) {
    if (isWalletConnectCancellation(primaryError)) {
      throw new Error('Signature request was canceled. You can try again.');
    }

    if (primaryError instanceof Error && /timed out/i.test(primaryError.message)) {
      throw primaryError;
    }

    try {
      return await requestWithOrder([params.address, params.message]);
    } catch (fallbackError) {
      throw mapWalletConnectError(fallbackError, 'Failed to sign Wirefluid message');
    }
  }
};

export const clearWalletConnectSessions = async () => {
  const signClient = await getSignClient();
  const sessions = signClient.session.getAll();

  if (!sessions.length) {
    return;
  }

  const disconnectResults = await Promise.allSettled(
    sessions.map((session) =>
      signClient.disconnect({
        topic: session.topic,
        reason: {
          code: 6000,
          message: 'Wallet session reset before relinking',
        },
      })
    )
  );

  const hasDisconnectFailure = disconnectResults.some((result) => result.status === 'rejected');
  if (hasDisconnectFailure) {
    throw new Error('Failed to clear existing wallet session. Please try again.');
  }
};
