import { getNodePrivy } from "@/lib/escrow";
import { encodeTransfer, parseUnits6 } from "@/lib/money";
import { NETWORKS, type NetworkId } from "@/lib/networks";

// Fee kept in the escrow wallet while it pays out. Tempo pays fees in the token; Arc pays gas in USDC from the same balance.
export function feeReserve(network: NetworkId): bigint {
  if (network === "arc") return parseUnits6(process.env.ARC_CLAIM_FEE_RESERVE || "0.01") ?? BigInt(10000);
  return parseUnits6(process.env.CLAIM_FEE_RESERVE || "0.02") ?? BigInt(20000);
}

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
