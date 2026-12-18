"use client";
import { useNetwork } from "@/lib/useNetwork";
import { NETWORKS, type NetworkId } from "@/lib/networks";

export default function NetworkPill({ className = "cp-pill" }: { className?: string }) {
  const [network, setNetwork] = useNetwork();
  const next: NetworkId = network === "arc" ? "tempo" : "arc";
  return (
    <button
      type="button"
      className={className}
      style={{ font: "inherit", cursor: "pointer" }}
      title={`Switch to ${NETWORKS[next].name}`}
      aria-label={`Network: ${NETWORKS[network].name}. Tap to switch to ${NETWORKS[next].name}`}
      onClick={() => { setNetwork(next); window.location.reload(); }}
    >
      {network === "tempo" ? (
        <img src="/tempo-icon.svg" alt="" width={20} height={20} style={{ borderRadius: 6 }} />
      ) : (
        <span aria-hidden style={{ width: 20, height: 20, borderRadius: 6, background: "#0E7C66", color: "#fff", fontSize: 12, fontWeight: 700, display: "inline-flex", alignItems: "center", justifyContent: "center" }}>A</span>
      )}
      {NETWORKS[network].name.replace(" Mainnet", " Network")}
      <span aria-hidden> ⇄</span>
    </button>
  );
}
