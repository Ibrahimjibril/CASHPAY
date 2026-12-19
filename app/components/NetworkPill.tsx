"use client";
import { useState } from "react";
import { useNetwork } from "@/lib/useNetwork";
import { NETWORKS, type NetworkId } from "@/lib/networks";

const ICON: Record<NetworkId, string> = { arc: "/arc-icon.png", tempo: "/tempo-icon.svg" };

export default function NetworkPill({ className = "cp-pill" }: { className?: string }) {
  const [network, setNetwork] = useNetwork();
  const [iconFailed, setIconFailed] = useState(false);
  const next: NetworkId = network === "arc" ? "tempo" : "arc";
  return (
    <button
      type="button"
      className={className}
      style={{ font: "inherit", color: "inherit", cursor: "pointer" }}
      title={`Switch to ${NETWORKS[next].name}`}
      aria-label={`Network: ${NETWORKS[network].name}. Tap to switch to ${NETWORKS[next].name}`}
      onClick={() => { setNetwork(next); window.location.reload(); }}
    >
      {iconFailed ? (
        <span aria-hidden style={{ width: 20, height: 20, borderRadius: 6, background: "#0E7C66", color: "#fff", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>{network === "arc" ? "A" : "T"}</span>
      ) : (
        <img src={ICON[network]} alt="" width={20} height={20} style={{ borderRadius: 6 }} onError={() => setIconFailed(true)} />
      )}
      {NETWORKS[network].name.replace(" Mainnet", " Network")}
      <span aria-hidden> ⇄</span>
    </button>
  );
}
