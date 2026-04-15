import { Interface } from 'ethers';
import { config } from '@/lib/config';

/**
 * Minimal ABI for the PSL Ticket NFT contract.
 * Only the `mintTicket` function is needed on the frontend.
 */
const TICKET_CONTRACT_ABI = [
  'function mintTicket(bytes32 matchId, bytes32 seatId, uint256 price, uint256 deadline, bytes signature) payable',
];

export const TICKET_CONTRACT_ADDRESS = config.ticketContract.address;

let cachedInterface: Interface | null = null;

export const getTicketContractInterface = (): Interface => {
  if (!cachedInterface) {
    cachedInterface = new Interface(TICKET_CONTRACT_ABI);
  }
  return cachedInterface;
};

/**
 * Encode a `mintTicket` call ready for `eth_sendTransaction`.
 */
export const encodeMintTicket = (params: {
  matchId: string; // bytes32
  seatId: string; // bytes32
  price: string; // uint256 (wei string)
  deadline: string; // uint256
  signature: string; // bytes
}): string => {
  const iface = getTicketContractInterface();
  return iface.encodeFunctionData('mintTicket', [
    params.matchId,
    params.seatId,
    params.price,
    params.deadline,
    params.signature,
  ]);
};
