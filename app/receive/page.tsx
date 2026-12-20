"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import Loader from "@/app/components/Loader";
import BackButton from "@/app/components/BackButton";
import { toSite } from "@/lib/site";

type P = { username: string; display_name: string; wallet_address: string | null };
const on: CSSProperties = { borderColor: "#0E7C66", color: "#0E7C66", fontWeight: 700 };

export default function Receive() {
  const { ready, authenticated, getAccessToken } = usePrivy();
  const router = useRouter();
  const [p, setP] = useState<P | null>(null);
  const [mode, setMode] = useState<"cashpay" | "wallet">("cashpay");
  const [amount, setAmount] = useState("");
  const [png, setPng] = useState("");
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (!ready) return;
    if (!authenticated) { router.replace("/login"); return; }
    (async () => {
      const token = await getAccessToken();
      const r = await fetch("/api/profile", { headers: { authorization: `Bearer ${token}` } });
      const d = await r.json();
      if (!d.profile) router.replace("/dashboard"); else setP(d.profile);
    })().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, authenticated]);

  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const amt = amount.trim();
  const amtOk = /^\d{1,9}(\.\d{1,6})?$/.test(amt) && Number(amt) > 0;
  const text = p ? (mode === "cashpay" ? toSite(`${origin}/u/${p.username}`) + (amtOk ? `?amount=${amt}` : "") : p.wallet_address || "") : "";

  useEffect(() => {
    if (!text) { setPng(""); return; }
    let dead = false;
    import("qrcode")
      .then((m: any) => (m.default ?? m).toDataURL(text, { width: 560, margin: 2, errorCorrectionLevel: "M", color: { dark: "#0b1b17", light: "#ffffff" } }))
      .then((u: string) => { if (!dead) setPng(u); })
      .catch(() => {});
    return () => { dead = true; };
  }, [text]);

  if (!ready || !authenticated || !p) return <Loader />;

  const canShare = typeof navigator !== "undefined" && "share" in navigator;

  return (
    <main className="wrap center">
      <BackButton />
      <a className="brand" href="/dashboard"><img src="/logo.svg" alt="" />CashPay</a>
      <h1 className="h-sm">Receive</h1>
      <div className="chips" style={{ marginTop: 0 }}>
        <button type="button" className="chip" aria-pressed={mode === "cashpay"} style={mode === "cashpay" ? on : undefined} onClick={() => setMode("cashpay")}>CashPay QR</button>
        <button type="button" className="chip" aria-pressed={mode === "wallet"} style={mode === "wallet" ? on : undefined} onClick={() => setMode("wallet")}>Wallet address</button>
      </div>
      <div style={{ background: "#fff", borderRadius: 20, padding: 14, width: 260, maxWidth: "100%" }}>
        {png ? <img src={png} alt="QR code" style={{ width: "100%", display: "block" }} /> : <div style={{ aspectRatio: "1" }} />}
      </div>
      <p style={{ margin: 0 }}><b>@{p.username}</b></p>
      {text ? <p className="small" style={{ wordBreak: "break-all", margin: 0 }}>{text}</p> : <p className="small">Your wallet isn’t ready yet.</p>}
      {mode === "cashpay" ? (
        <input inputMode="decimal" placeholder="Amount (optional)" value={amount} onChange={(e) => setAmount(e.target.value)} style={{ maxWidth: 260 }} />
      ) : (
        <p className="small">Send only USDC on Arc, or USDT, USDC.e, OUSD or pathUSD on Tempo, to this address. Other networks aren’t supported.</p>
      )}
      <div className="cta">
        <button className="btn primary" disabled={!text} onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied ✓" : mode === "cashpay" ? "Copy link" : "Copy address"}</button>
        {png && <a className="btn" href={png} download={`cashpay-${p.username}.png`}>Download</a>}
        {canShare && text && <button className="btn" onClick={() => navigator.share({ title: "CashPay", text: mode === "cashpay" ? `Pay @${p.username} on CashPay` : "My wallet address", url: mode === "cashpay" ? text : undefined }).catch(() => {})}>Share</button>}
      </div>
      <a className="btn" href="/scan">Scan to pay</a>
    </main>
  );
}
