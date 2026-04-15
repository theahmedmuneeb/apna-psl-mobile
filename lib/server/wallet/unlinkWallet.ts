import { server } from '@/lib/server';

type UnlinkWalletResponse = {
  wallet: null;
};

export const unlinkWallet = async (token: string | null) => {
  const response = await server.delete('/wallet/unlink', token);

  if (!response.success) {
    throw new Error(response.message || 'Failed to unlink wallet');
  }

  return response.data as UnlinkWalletResponse | null;
};