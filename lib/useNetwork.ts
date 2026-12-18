"use client";
import { useCallback, useEffect, useState } from "react";
import { DEFAULT_NETWORK, isNetworkId, type NetworkId } from "@/lib/networks";

const KEY = "cashpay_network";

function read(): NetworkId {
  try { const v = localStorage.getItem(KEY); return isNetworkId(v) ? v : DEFAULT_NETWORK; } catch { return DEFAULT_NETWORK; }
}
function write(n: NetworkId) {
  try { localStorage.setItem(KEY, n); } catch {}
  try { document.cookie = `${KEY}=${n}; path=/; max-age=31536000; samesite=lax`; } catch {}
}

export function useNetwork(): [NetworkId, (n: NetworkId) => void] {
  const [network, setState] = useState<NetworkId>(DEFAULT_NETWORK);
  useEffect(() => { const n = read(); setState(n); write(n); }, []);
  const set = useCallback((n: NetworkId) => { write(n); setState(n); }, []);
  return [network, set];
}
