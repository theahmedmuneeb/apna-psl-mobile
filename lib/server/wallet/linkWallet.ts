import { server } from '@/lib/server';
import { z } from 'zod';

export const linkWalletSchema = z.object({
	address: z.string().trim().min(1, 'Wallet address is required'),
	signature: z.string().trim().min(1, 'Signature is required'),
	message: z.string().trim().min(1, 'Signature message is required'),
	chainId: z.number().int().positive('Chain ID is required'),
});

export type LinkWalletPayload = z.infer<typeof linkWalletSchema>;

type LinkWalletResponse = {
	wallet: string;
};

export const linkWallet = async (token: string | null, payload: LinkWalletPayload) => {
	const parsedPayload = linkWalletSchema.parse(payload);

	const response = await server.post<LinkWalletResponse>('/wallet/link', parsedPayload, token);

	if (!response.success || !response.data) {
		throw new Error(response.message || 'Failed to link wallet');
	}

	return response.data;
};
