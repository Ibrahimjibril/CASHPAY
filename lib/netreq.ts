import { DEFAULT_NETWORK, parseNetwork, type NetworkId } from "@/lib/networks";

// Selected network for an API request: ?network= first, then the cashpay_network cookie, then Arc.
export function networkFromRequest(req: Request): NetworkId {
  const q = parseNetwork(new URL(req.url).searchParams.get("network"));
  if (q) return q;
  const m = /(?:^|;\s*)cashpay_network=(arc|tempo)/.exec(req.headers.get("cookie") || "");
  return (m?.[1] as NetworkId | undefined) ?? DEFAULT_NETWORK;
}
