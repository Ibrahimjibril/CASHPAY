import type { CSSProperties } from "react";
import { ARC_ICON } from "@/lib/arcicon";

export type CardNet = "arc" | "tempo";
export const cardNet = (v: unknown): CardNet => (v === "arc" ? "arc" : "tempo");

export const THEME = {
  arc: { bg: "linear-gradient(135deg, #090d2b 0%, #1a1a64 42%, #5a1d8e 78%, #a1257b 100%)", label: "#c9d3ff", pillBg: "#ffffff", pillFg: "#16164a", chip: "rgba(255,255,255,0.16)" },
  tempo: { bg: "linear-gradient(135deg, #07604f 0%, #0E7C66 55%, #13a384 100%)", label: "#c9f5e6", pillBg: "#FFD66B", pillFg: "#0b1b17", chip: "rgba(255,255,255,0.18)" },
};

const shape = (key: string, style: CSSProperties) => <div key={key} style={{ position: "absolute", display: "flex", ...style }} />;

// Decorative shapes: Arc = outlined rings, Tempo = soft filled circles.
export function decor(net: CardNet) {
  if (net === "arc") {
    return [
      shape("a", { right: -210, top: -240, width: 660, height: 660, borderRadius: 330, border: "2px solid rgba(160,175,255,0.30)" }),
      shape("b", { right: -120, top: -150, width: 480, height: 480, borderRadius: 240, border: "2px solid rgba(255,120,200,0.24)" }),
      shape("c", { left: -130, bottom: -190, width: 400, height: 400, borderRadius: 200, background: "rgba(90,110,255,0.22)" }),
    ];
  }
  return [
    shape("a", { right: -140, top: -150, width: 540, height: 540, borderRadius: 270, background: "rgba(255,255,255,0.08)" }),
    shape("b", { left: -90, bottom: -140, width: 300, height: 300, borderRadius: 150, background: "rgba(255,214,107,0.12)" }),
  ];
}

// Small "Paid on ..." badge. Only Arc gets a logo (on a white tile so it stays visible).
export function badge(net: CardNet, size = 28) {
  return (
    <div style={{ display: "flex", alignItems: "center", fontSize: size }}>
      {net === "arc" && (
        <div style={{ display: "flex", background: "#ffffff", borderRadius: 12, padding: 6, marginRight: 14 }}>
          <img src={ARC_ICON} alt="" width={size + 6} height={size + 6} />
        </div>
      )}
      <div style={{ display: "flex", fontWeight: 700, opacity: 0.95 }}>{net === "arc" ? "Paid on Arc" : "Paid on Tempo"}</div>
    </div>
  );
}

// The CashPay logo keeps its own colors on every card.
export function logo(size: number) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64">
      <rect width="64" height="64" rx="16" fill="#ffffff" />
      <path d="M42 22.5A14 14 0 1 0 42 41.5" fill="none" stroke="#0E7C66" strokeWidth="7" strokeLinecap="round" />
      <circle cx="46" cy="32" r="4.5" fill="#F5B731" />
    </svg>
  );
}
