export default function NetIcon({ n, size = 22 }: { n: "arc" | "tempo"; size?: number }) {
  if (n === "arc") {
    return (
      <span aria-hidden style={{ display: "inline-grid", placeItems: "center", flex: "none", width: size, height: size, borderRadius: Math.round(size * 0.3), background: "#fff" }}>
        <img src="/arc-icon.png" alt="" width={size - 6} height={size - 6} />
      </span>
    );
  }
  return <img src="/tempo-icon.svg" alt="" width={size} height={size} style={{ flex: "none", borderRadius: Math.round(size * 0.3) }} />;
}
