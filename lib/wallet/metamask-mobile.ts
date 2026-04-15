import * as Linking from 'expo-linking';
import { config } from '@/lib/config';

export const getWirefluidUrl = () => {
  const walletBridgeUrl = `${config.app.url.replace(/\/+$/, '')}/wallet-bridge`;
  return walletBridgeUrl;
};

export const openWirefluidInBrowser = async () => {
  const dappHostAndPath = getWirefluidUrl().replace(/^https?:\/\//i, '').replace(/\/+$/, '');
  const deepLink = `https://metamask.app.link/dapp/${dappHostAndPath}`;
  await Linking.openURL(deepLink);
};

export const openMetaMaskWalletConnectUri = async (uri: string) => {
  const deepLink = `https://metamask.app.link/wc?uri=${encodeURIComponent(uri)}`;
  await Linking.openURL(deepLink);
};
