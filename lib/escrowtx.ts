import { getNodePrivy } from "@/lib/escrow";
import { encodeTransfer } from "@/lib/money";
import { NETWORKS, type NetworkId } from "@/lib/networks";

// Sends an ERC-20 transfer from a Privy server wallet (escrow) in the transaction format of the network.
export async function sendEscrowTransfer(network: NetworkId, walletId: string, token: string, to: string, units: bigint): Promise<string> {
  const data = encodeTransfer(to, units);
  const transaction: any =
    network === "tempo"
      ? { type: 118, fee_token: token, calls: [{ to: token, data }] }
      : { to: token, data, value: "0x0" };
  const out: any = await getNodePrivy().wallets().ethereum().sendTransaction(walletId, {
    caip2: `eip155:${NETWORKS[network].chainId}`,
    params: { transaction },
  });
  const hash = String(out?.hash || "").toLowerCase();
  if (!/^0x[0-9a-f]{64}$/.test(hash)) throw new Error("no hash");
  return hash;
}
