"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import { decodeImage, parsePayQr } from "@/lib/payqr";

const FRAME = "min(72vw, 320px)";
const base: CSSProperties = { position: "absolute", width: 34, height: 34, borderColor: "#fff", borderStyle: "solid", borderWidth: 0 };
const corners: Record<string, CSSProperties> = {
  tl: { top: 0, left: 0, borderTopWidth: 4, borderLeftWidth: 4, borderTopLeftRadius: 16 },
  tr: { top: 0, right: 0, borderTopWidth: 4, borderRightWidth: 4, borderTopRightRadius: 16 },
  bl: { bottom: 0, left: 0, borderBottomWidth: 4, borderLeftWidth: 4, borderBottomLeftRadius: 16 },
  br: { bottom: 0, right: 0, borderBottomWidth: 4, borderRightWidth: 4, borderBottomRightRadius: 16 },
};
const circle: CSSProperties = { display: "grid", placeItems: "center", width: 64, height: 64, borderRadius: 32, border: "2px solid #fff" };
const plain: CSSProperties = { background: "none", border: 0, color: "#fff", font: "inherit", display: "grid", justifyItems: "center", gap: 8, cursor: "pointer", maxWidth: 150, textAlign: "center", fontSize: 14 };

export default function Scan() {
  const { ready, authenticated } = usePrivy();
  const router = useRouter();
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (ready && !authenticated) router.replace("/login");
  }, [ready, authenticated, router]);

  function go(text: string): boolean {
    const r = parsePayQr(text, window.location.hostname);
    if (!r) { setErr("This QR code isn’t a CashPay or wallet QR code."); return false; }
    const q = new URLSearchParams();
    if (r.u) q.set("u", r.u);
    if (r.to) q.set("to", r.to);
    if (r.amount) q.set("amount", r.amount);
    router.push("/send?" + q.toString());
    return true;
  }

  useEffect(() => {
    if (!ready || !authenticated) return;
    let stop = false;
    let timer: any;
    let stream: MediaStream | null = null;
    (async () => {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: { ideal: "environment" } }, audio: false });
        const v = videoRef.current!;
        v.srcObject = stream;
        await v.play();
        const BD = (window as any).BarcodeDetector;
        const det = BD ? new BD({ formats: ["qr_code"] }) : null;
        const jsQR = det ? null : (await import("jsqr")).default;
        const c = canvasRef.current!;
        const ctx = c.getContext("2d", { willReadFrequently: true })!;
        const tick = async () => {
          if (stop) return;
          let text = "";
          try {
            if (det) {
              const r = await det.detect(v);
              text = r?.[0]?.rawValue || "";
            } else if (v.videoWidth) {
              c.width = v.videoWidth;
              c.height = v.videoHeight;
              ctx.drawImage(v, 0, 0);
              const img = ctx.getImageData(0, 0, c.width, c.height);
              text = jsQR!(img.data, c.width, c.height)?.data || "";
            }
          } catch {}
          if (text && go(text)) return;
          timer = setTimeout(tick, text ? 1000 : 250);
        };
        tick();
      } catch {
        setErr("Camera isn’t available. Allow camera access, or upload a QR code image.");
      }
    })();
    return () => {
      stop = true;
      clearTimeout(timer);
      stream?.getTracks().forEach((t) => t.stop());
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, authenticated]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setErr("");
    try {
      const text = await decodeImage(f);
      if (!text) { setErr("We couldn’t find a QR code in that image."); return; }
      go(text);
    } catch {
      setErr("We couldn’t read that image.");
    }
  }

  return (
    <div style={{ position: "fixed", inset: 0, background: "#000", color: "#fff", zIndex: 60, overflow: "hidden" }}>
      <video ref={videoRef} playsInline muted style={{ position: "absolute", inset: 0, width: "100%", height: "100%", objectFit: "cover" }} />
      <canvas ref={canvasRef} hidden />
      <div style={{ position: "absolute", top: 0, left: 0, right: 0, display: "flex", alignItems: "center", justifyContent: "center", padding: "16px", background: "linear-gradient(rgba(0,0,0,.6),transparent)" }}>
        <button aria-label="Back" onClick={() => router.back()} style={{ position: "absolute", left: 12, top: 8, width: 44, height: 44, background: "none", border: 0, color: "#fff", fontSize: 26, cursor: "pointer" }}>←</button>
        <b style={{ fontSize: 18 }}>Scan to Pay</b>
      </div>
      <div style={{ position: "absolute", left: "50%", top: "28%", width: FRAME, aspectRatio: "1", transform: "translateX(-50%)", boxShadow: "0 0 0 100vmax rgba(0,0,0,.45)", borderRadius: 16 }}>
        {(["tl", "tr", "bl", "br"] as const).map((k) => <i key={k} style={{ ...base, ...corners[k] }} />)}
      </div>
      <p style={{ position: "absolute", left: 24, right: 24, top: `calc(28% + ${FRAME} + 18px)`, margin: 0, textAlign: "center", fontSize: 15 }}>Recognize QR code of CashPay / Web3 wallet</p>
      {err && <p style={{ position: "absolute", left: 24, right: 24, bottom: 170, margin: 0, textAlign: "center", fontSize: 14, background: "rgba(239,68,68,.9)", padding: "8px 12px", borderRadius: 12 }}>{err}</p>}
      <div style={{ position: "absolute", bottom: 36, left: 0, right: 0, display: "flex", justifyContent: "space-around", alignItems: "flex-start" }}>
        <a href="/receive" style={{ ...plain, textDecoration: "none" }}>
          <span style={circle}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="7" height="7" rx="1" /><rect x="14" y="3" width="7" height="7" rx="1" /><rect x="3" y="14" width="7" height="7" rx="1" /><path d="M14 14h3v3h-3zM20 14v.01M14 20h.01M20 20h.01M17 20v-3" /></svg>
          </span>
          My Receive QR Code
        </a>
        <button type="button" style={plain} onClick={() => fileRef.current?.click()}>
          <span style={circle}>
            <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><rect x="3" y="3" width="18" height="18" rx="3" /><circle cx="9" cy="9" r="1.6" /><path d="m21 15-5-5L5 21" /></svg>
          </span>
          Upload QR code
        </button>
      </div>
      <input ref={fileRef} type="file" accept="image/*" hidden onChange={onFile} />
    </div>
  );
}
