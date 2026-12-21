import { NETWORKS, type NetworkId } from "@/lib/networks";

export const RELAY_API = "https://api.relay.link";
export type RToken = { symbol: string; address: string; decimals: number; native?: boolean };

// Tokens CashPay offers on each network that Relay says it can bridge (checked live).
export async function relayTokens(): Promise<Record<NetworkId, RToken[]>> {
  const r = await fetch(`${RELAY_API}/chains`);
  if (!r.ok) throw new Error("Relay isn’t reachable right now.");
  const j = await r.json();
  const out: Record<NetworkId, RToken[]> = { arc: [], tempo: [] };
  for (const n of ["arc", "tempo"] as NetworkId[]) {
    const c = (j.chains || []).find((x: any) => Number(x.id) === NETWORKS[n].chainId);
    if (!c) continue;
    for (const e of c.erc20Currencies || []) {
      if (!e.supportsBridging) continue;
      const ours = NETWORKS[n].tokens.find((t) => t.address.toLowerCase() === String(e.address).toLowerCase());
      if (ours) out[n].push({ symbol: ours.symbol, address: e.address, decimals: Number(e.decimals ?? 6) });
    }
    if (n === "arc" && out.arc.length === 0 && c.currency && String(c.currency.symbol).toUpperCase() === "USDC") {
      out.arc.push({ symbol: "USDC", address: c.currency.address || "0x0000000000000000000000000000000000000000", decimals: Number(c.currency.decimals ?? 18), native: true });
    }
  }
  return out;
}

export async function relayQuote(p: { user: string; from: NetworkId; to: NetworkId; fromTok: RToken; toTok: RToken; amount: string }) {
  const r = await fetch(`${RELAY_API}/quote/v2`, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({
      user: p.user,
      recipient: p.user,
      originChainId: NETWORKS[p.from].chainId,
      destinationChainId: NETWORKS[p.to].chainId,
      originCurrency: p.fromTok.address,
      destinationCurrency: p.toTok.address,
      amount: p.amount,
      tradeType: "EXACT_INPUT",
    }),
  });
  const j = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(String(j?.message || j?.error || "Relay can’t quote this route right now."));
  return j;
}
