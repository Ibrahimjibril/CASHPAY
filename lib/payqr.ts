const HOSTS = ["cashpayt.xyz", "www.cashpayt.xyz"];

// Only CashPay profile links and plain wallet addresses are accepted. Nothing is ever sent automatically.
export function parsePayQr(raw: string, host?: string): { u?: string; to?: string; amount?: string } | null {
  const t = String(raw || "").trim();
  if (/^0x[0-9a-fA-F]{40}$/.test(t)) return { to: t };
  const eip = /^ethereum:(?:pay-)?(0x[0-9a-fA-F]{40})(?:[@/?]|$)/i.exec(t);
  if (eip) return { to: eip[1] };
  try {
    const url = new URL(t);
    if (url.protocol !== "https:") return null;
    if (!HOSTS.includes(url.hostname) && url.hostname !== host) return null;
    const m = /^\/u\/([A-Za-z0-9_.-]{1,40})\/?$/.exec(url.pathname);
    if (!m) return null;
    const amount = url.searchParams.get("amount") || "";
    return { u: m[1].toLowerCase(), amount: /^\d{1,9}(\.\d{1,6})?$/.test(amount) ? amount : undefined };
  } catch {
    return null;
  }
}

// Reads a QR code from an uploaded picture or screenshot.
export async function decodeImage(file: File): Promise<string | null> {
  const bmp = await createImageBitmap(file);
  const BD = (window as any).BarcodeDetector;
  if (BD) {
    try {
      const det = new BD({ formats: ["qr_code"] });
      const r = await det.detect(bmp);
      if (r?.[0]?.rawValue) return String(r[0].rawValue);
    } catch {}
  }
  const k = Math.min(1, 1200 / Math.max(bmp.width, bmp.height));
  const w = Math.max(1, Math.round(bmp.width * k));
  const h = Math.max(1, Math.round(bmp.height * k));
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  const ctx = c.getContext("2d", { willReadFrequently: true })!;
  ctx.drawImage(bmp, 0, 0, w, h);
  const img = ctx.getImageData(0, 0, w, h);
  const jsQR = (await import("jsqr")).default;
  const res = jsQR(img.data, w, h, { inversionAttempts: "attemptBoth" });
  return res?.data || null;
}
