import SignClient from '@walletconnect/sign-client';
import { config } from '@/lib/config';

const TRANSACTION_TIMEOUT_MS = 120_000;

const wirefluidChainId = config.walletConnect.wirefluidChainId;

/**
 * Send a raw `eth_sendTransaction` via an active WalletConnect session.
 * Returns the transaction hash on success.
 */
export const sendTransaction = async (params: {
  signClient: SignClient;
  topic: string;
  from: string;
  to: string;
  data: string;
  value: string; // hex-encoded wei value
}): Promise<string> => {
  const { signClient, topic, from, to, data, value } = params;

  let timeoutHandle: ReturnType<typeof setTimeout> | null = null;

  const timeoutPromise = new Promise<never>((_, reject) => {
    timeoutHandle = setTimeout(() => {
      reject(
        new Error('Transaction timed out. Please confirm in your wallet and try again.')
      );
    }, TRANSACTION_TIMEOUT_MS);
  });

  const txPromise = signClient.request<string>({
    topic,
    chainId: `eip155:${wirefluidChainId}`,
    request: {
      method: 'eth_sendTransaction',
      params: [
        {
          from,
          to,
          data,
          value,
        },
      ],
    },
  });

  try {
    const txHash = await Promise.race([txPromise, timeoutPromise]);
    return txHash;
  } finally {
    if (timeoutHandle) {
      clearTimeout(timeoutHandle);
    }
  }
};
