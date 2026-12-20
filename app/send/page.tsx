"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useSendTransaction } from "@privy-io/react-auth/tempo";
import Loader from "@/app/components/Loader";
import BackButton from "@/app/components/BackButton";
import TokenPicker from "@/app/components/TokenPicker";
import { usePasskey } from "@/app/components/PasskeyProvider";
import PasskeyGate from "@/app/components/PasskeyGate";
import { REQUIRE_PASSKEY, hasPasskey } from "@/lib/passkey";
import { CHAIN_ID, parseUnits6, encodeTransfer, isAddress, maxSendable } from "@/lib/money";
import { NETWORKS, DEFAULT_NETWORK, isNetworkId, tokenOn, type NetworkId } from "@/lib/networks";
import NetIcon from "@/app/components/NetIcon";
import { injectedProvider, sendExternalTransfer } from "@/lib/external";
import { toSite, CLAIM_DAYS } from "@/lib/site";

type Person = { username: string; display_name: string; wallet_address: string };
type Recipient = { label: string; sub?: string; address: string; email?: string; x?: string; escrowId?: string; tag?: string };
type Done = { hash: string; id?: string; status: string; explorerUrl: string; emailed: boolean };

const QUICK = ["5", "10", "20", "50", "100"];
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HANDLE = /^@[a-zA-Z0-9_]{1,15}$/;
const short = (a: string) => `${a.slice(0, 6)}…${a.slice(-4)}`;

// Email/X payments on Arc stay off for everyone until Arc claims are verified; open /send?arcescrow=1 once to test on this browser.
const arcEscrowOn = () => {
  try {
    if (new URLSearchParams(window.location.search).get("arcescrow") === "1") localStorage.setItem("cashpay_arc_escrow", "1");
    return process.env.NEXT_PUBLIC_ARC_ESCROW !== "0";
  } catch { return false; }
};

export default function Send() {
  const { ready, authenticated, getAccessToken, user } = usePrivy();
  const { wallets } = useWallets();
  const { sendTransaction } = useSendTransaction();
  const router = useRouter();
  const passkey = usePasskey();

  const [me, setMe] = useState<{ wallet_address: string | null } | null>(null);
  const [bals, setBals] = useState<Record<string, string>>({});
  const [network, setNetwork] = useState<NetworkId>(() => {
    if (typeof window === "undefined") return DEFAULT_NETWORK;
    try { const v = localStorage.getItem("cashpay_network"); return isNetworkId(v) ? v : DEFAULT_NETWORK; } catch { return DEFAULT_NETWORK; }
  });
  const [tok, setTok] = useState(NETWORKS[network].defaultToken);
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Person[]>([]);
  const [to, setTo] = useState<Recipient | null>(null);
  const [amount, setAmount] = useState("");
  const [memo, setMemo] = useState("");
  const [step, setStep] = useState<"form" | "review" | "sending" | "done">("form");
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [done, setDone] = useState<Done | null>(null);
  const [prefilled, setPrefilled] = useState(false);
  const [needKey, setNeedKey] = useState(false);

  async function api(path: string, init?: RequestInit) {
    const token = await getAccessToken();
    return fetch(path, { ...init, headers: { "content-type": "application/json", authorization: `Bearer ${token}` } });
  }

  function applyX(d: any) {
    if (d.kind === "user") {
      setTo({ label: `@${d.username}`, sub: `X @${d.handle} · on CashPay · goes straight to their wallet`, address: d.address, tag: d.handle });
    } else {
      setTo({ label: `@${d.handle}`, sub: "Not on CashPay yet · they'll claim with X", address: d.address, x: d.handle, escrowId: d.escrowId });
    }
  }

  async function resolveX(handle: string) {
    setBusy(true);
    setMsg("");
    try {
      const r = await api("/api/recipients/resolve-x", { method: "POST", body: JSON.stringify({ handle }) });
      const d = await r.json();
      if (!r.ok) setMsg(d.error || "We couldn't prepare this tip.");
      else applyX(d);
    } catch { setMsg("We couldn't prepare this tip. Please try again."); }
    setBusy(false);
  }

  useEffect(() => {
    if (!ready) return;
    if (!authenticated) { router.replace("/login"); return; }
    api("/api/profile").then((r) => r.json()).then((d) => {
      if (!d.profile) router.replace("/dashboard"); else setMe(d.profile);
    });
    api("/api/balance?network=" + network).then((r) => r.json()).then((d) => {
      const m: Record<string, string> = {};
      let best = NETWORKS[network].defaultToken;
      let hi = BigInt(-1);
      for (const x of d.tokens || []) {
        m[x.symbol] = x.balance;
        const u = parseUnits6(x.balance) ?? BigInt(0);
        if (u > hi) { hi = u; best = x.symbol; }
      }
      setBals(m);
      const want = new URLSearchParams(window.location.search).get("token")?.toUpperCase();
      setTok(want && tokenOn(network, want) ? want : best);
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, authenticated, network]);

  useEffect(() => {
    if (!ready || !authenticated || !me || prefilled) return;
    setPrefilled(true);
    const sp = new URLSearchParams(window.location.search);
    const u = (sp.get("u") || "").replace(/^@/, "").toLowerCase();
    const x = (sp.get("x") || "").replace(/^@/, "").toLowerCase();
    const addr = (sp.get("to") || "").trim();
    if (sp.get("amount")) setAmount(sp.get("amount") as string);
    if (sp.get("memo")) setMemo(sp.get("memo") as string);
    if (u) {
      api("/api/users/search?q=" + encodeURIComponent(u))
        .then((r) => r.json())
        .then((d) => {
          const p = (d.users || []).find((z: Person) => z.username === u);
          if (p) setTo({ label: "@" + p.username, sub: p.display_name, address: p.wallet_address });
        });
    } else if (x) {
      resolveX(x);
    } else if (isAddress(addr)) {
      setTo({ label: short(addr), address: addr });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, authenticated, me]);

  const q = query.trim();
  const isEmail = EMAIL.test(q) && !q.startsWith("@");
  const isHandle = HANDLE.test(q);

  useEffect(() => {
    const s = q.replace(/^@/, "");
    if (s.length < 2 || isAddress(s) || s.includes(".")) { setResults([]); return; }
    const t = setTimeout(async () => {
      const r = await api(`/api/users/search?q=${encodeURIComponent(s)}`);
      const d = await r.json();
      setResults(d.users || []);
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  async function useEmail() {
    setBusy(true);
    setMsg("");
    try {
      const r = await api("/api/recipients/resolve", { method: "POST", body: JSON.stringify({ email: q }) });
      const d = await r.json();
      if (!r.ok) { setMsg(d.error || "We couldn't prepare this payment."); }
      else if (d.kind === "user") setTo({ label: `@${d.username}`, sub: q, address: d.address });
      else setTo({ label: q.toLowerCase(), sub: "New to CashPay. They'll get a claim link.", address: d.address, email: q.toLowerCase(), escrowId: d.escrowId });
    } catch { setMsg("We couldn't prepare this payment. Please try again."); }
    setBusy(false);
  }

  function switchNetwork(n: NetworkId) {
    if (n === network) return;
    setNetwork(n);
    setTok(NETWORKS[n].defaultToken);
    setBals({});
    setMsg("");
    try { localStorage.setItem("cashpay_network", n); } catch {}
    try { document.cookie = "cashpay_network=" + n + "; path=/; max-age=31536000; samesite=lax"; } catch {}
  }

  function review() {
    if (REQUIRE_PASSKEY && !hasPasskey(user)) { setMsg(""); setNeedKey(true); return; }
    setMsg("");
    const units = parseUnits6(amount);
    if (!to) return setMsg("Choose who you want to pay.");
    if (!units || units <= BigInt(0)) return setMsg("Enter a valid amount.");
    const bal = parseUnits6(bals[tok] || "0") ?? BigInt(0);
    if (units > bal) return setMsg(`You don't have enough ${tok} to complete this payment.`);
    if (me?.wallet_address && to.address.toLowerCase() === me.wallet_address.toLowerCase()) return setMsg("You can't send money to yourself.");
    if (network === "arc" && to.escrowId && !arcEscrowOn()) return setMsg("Email and X payments on Arc aren't available yet. Use a username or wallet address, or switch to Tempo.");
    setStep("review");
  }

  async function confirm() {
    const units = parseUnits6(amount);
    const T = tokenOn(network, tok);
    if (!to || !units || !T) return;
    if (!(await passkey.confirmTx())) { setMsg("Fingerprint confirmation is needed to send money."); return; }
    setStep("sending");
    setMsg("");
    let hash = "";
    try {
      const embedded: any = wallets.find((w: any) => w.walletClientType === "privy");
      if (embedded && network === "arc") {
        if (me?.wallet_address && embedded.address.toLowerCase() !== me.wallet_address.toLowerCase()) throw new Error("Wallet mismatch");
        const provider = await embedded.getEthereumProvider();
        hash = await sendExternalTransfer(provider, embedded.address, T.address, encodeTransfer(to.address, units), "arc");
      } else if (embedded) {
        if (me?.wallet_address && embedded.address.toLowerCase() !== me.wallet_address.toLowerCase()) throw new Error("Wallet mismatch");
        const out: any = await sendTransaction({
          transaction: { type: 118, chainId: CHAIN_ID, feeToken: T.address, calls: [{ to: T.address, data: encodeTransfer(to.address, units) }] },
          wallet: embedded,
        } as any);
        if (!out?.hash) throw new Error("No transaction hash returned");
        hash = out.hash;
      } else {
        // External wallet (MetaMask, Rabby, OKX, ...): a normal EVM token transfer
        const ext: any = wallets[0];
        let provider: any = null;
        let from = "";
        if (ext) {
          provider = await ext.getEthereumProvider();
          from = ext.address;
          if (me?.wallet_address && from.toLowerCase() !== me.wallet_address.toLowerCase()) throw new Error("Wallet mismatch");
        } else {
          const inj = await injectedProvider(me?.wallet_address ?? null);
          if (!inj) throw new Error("Your wallet isn't ready yet");
          provider = inj.provider;
          from = inj.address;
        }
        hash = await sendExternalTransfer(provider, from, T.address, encodeTransfer(to.address, units), network);
      }
    } catch (e: any) {
      const detail = String(e?.shortMessage || e?.message || e).slice(0, 220);
      if (detail.includes("EXTERNAL_WALLET")) { setMsg("This account is connected with an external wallet (like Rabby or MetaMask), which can't sign CashPay's Tempo payments yet. Please sign in with Google, email or X to pay from your CashPay wallet."); setStep("form"); return; }
      if (detail.includes("NO_WALLET")) { setMsg("Your wallet isn't connected in this browser. Please sign out and sign in again."); setStep("form"); return; }
      setMsg(`We couldn't complete this payment. Your funds were not charged. [${detail}]`);
      setStep("form");
      return;
    }
    let d: any = {};
    try {
      const r = await api("/api/payments", {
        method: "POST",
        body: JSON.stringify({ txHash: hash, to: to.address, amount, memo, recipientEmail: to.email, escrowId: to.escrowId, token: T.address, network }),
      });
      d = await r.json();
    } catch {}
    setDone({ hash, id: d.id, status: d.status || "SUBMITTED", explorerUrl: d.explorerUrl || "", emailed: !!d.emailed });
    setStep("done");
  }

  function reset() { setTo(null); setAmount(""); setMemo(""); setQuery(""); setDone(null); setMsg(""); setStep("form"); }

  if (!ready || !authenticated || !me) return <Loader />;

  const NN = NETWORKS[network].name.replace(" Mainnet", "");
  const statusText: Record<string, string> = {
    CONFIRMED: `✓ Confirmed on ${NN}`,
    SUBMITTED: `Sent. ${NN} is taking a moment to confirm.`,
    MISMATCH: "Sent. We're double-checking the details.",
    FAILED: "This payment did not go through.",
  };
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const claimLink = done?.id && (to?.email || to?.x) ? `${origin}/claim/${done.id}` : "";
  const isTip = memo.startsWith("Tip");
  const tagH = to?.x || to?.tag;
  const shareText = tagH
    ? `I just tipped @${tagH} $${amount} on CashPay 💸${claimLink ? "\n\nClaim it here:" : ""}`
    : to?.email
    ? `I just sent someone $${amount} on CashPay 💸\n\nClaim it here:`
    : `I just sent $${amount} on CashPay 💸`;
  const shareUrl = claimLink || (done?.id ? `${origin}/s/${done.id}` : origin);

  return (
    <main className="wrap center">
      <BackButton />
      {step === "form" && (
        <a href="/scan" aria-label="Scan to pay" style={{ position: "absolute", top: 14, right: 14, display: "grid", placeItems: "center", width: 42, height: 42, borderRadius: 12, border: "1px solid rgba(127,127,127,.35)", color: "inherit" }}>
          <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M4 8V5a1 1 0 0 1 1-1h3M16 4h3a1 1 0 0 1 1 1v3M20 16v3a1 1 0 0 1-1 1h-3M8 20H5a1 1 0 0 1-1-1v-3M4 12h16" /></svg>
        </a>
      )}
      <a className="brand" href="/dashboard"><img src="/logo.svg" alt="" />CashPay</a>

      {step === "done" && done && (
        <>
          <div className="sentcard">
            <img src="/logo.svg" alt="" width={48} height={48} />
            <p className="sentlabel">{isTip ? "TIP SENT 💸" : done.status === "CONFIRMED" ? "MONEY SENT ✓" : "PAYMENT SUBMITTED"}</p>
            <div className="sentamt">${amount}</div>
            <p className="sentto">{tok} to <b>{to?.label}</b></p>
            <p className="sentfoot">{statusText[done.status] || statusText.SUBMITTED}</p>
          </div>
          <a className="btn primary" target="_blank" rel="noreferrer" href={`https://x.com/intent/post?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(toSite(shareUrl))}`}>Share on X</a>
          {claimLink && (
            <div className="card" style={{ width: "100%", textAlign: "left" }}>
              <b>{done.emailed ? "We emailed them a claim link." : "Claim link for them:"}</b>
              <p className="small" style={{ wordBreak: "break-all" }}>{claimLink}</p>
              <p className="small">If it isn't claimed within {CLAIM_DAYS} days, the money returns to your wallet.</p>
              <button className="btn" onClick={() => { navigator.clipboard.writeText(claimLink); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>{copied ? "Copied ✓" : "Copy link"}</button>
            </div>
          )}
          <div className="cta">
            {done.explorerUrl && <a className="btn" href={done.explorerUrl} target="_blank" rel="noreferrer">View transaction</a>}
            <button className="btn" onClick={reset}>Send again</button>
            <a className="btn" href="/activity">Activity</a>
          </div>
        </>
      )}

      {step === "sending" && (
        <>
          <h1 className="h-sm">Sending…</h1>
          <p className="lead">If a wallet window appears, review it and confirm.</p>
        </>
      )}

      {step === "review" && to && (
        <>
          <h1 className="h-sm">Review payment</h1>
          <div className="card" style={{ width: "100%", textAlign: "left" }}>
            <div className="small">You are sending</div>
            <div className="amt">${amount}</div>
            <p>To: <b>{to.label}</b></p>
            {to.sub && <p className="small">{to.sub}</p>}
            <p className="small">Network: {NETWORKS[network].name} · Asset: {tok}</p>
            {memo && <p className="small">Message: “{memo}”</p>}
            {to.x && <p className="small">@{to.x} will claim this by signing in with X.</p>}
            {to.escrowId && <p className="small">If it isn't claimed within {CLAIM_DAYS} days, the money returns to your wallet.</p>}
          </div>
          <div className="cta">
            <button className="btn primary" onClick={confirm}>Confirm & Send</button>
            <button className="btn" onClick={() => setStep("form")}>Back</button>
          </div>
        </>
      )}

      {step === "form" && (
        <>
          <h1 className="h-sm">Send money</h1>
          <div className="form">
            <div style={{ width: "100%" }}>
              <div className="small" style={{ fontWeight: 600, marginBottom: 6, textAlign: "left" }}>Network</div>
              <div className="chips" style={{ marginTop: 0 }}>
                {(["arc", "tempo"] as NetworkId[]).map((n) => (
                  <button key={n} type="button" className="chip" aria-pressed={network === n} onClick={() => switchNetwork(n)} style={{ display: "inline-flex", alignItems: "center", gap: 8, ...(network === n ? { borderColor: "#0E7C66", color: "#0E7C66", fontWeight: 700 } : {}) }}><NetIcon n={n} />{NETWORKS[n].name}</button>
                ))}
              </div>
            </div>
            <TokenPicker value={tok} onChange={setTok} balances={bals} tokens={NETWORKS[network].tokens} />
            {to ? (
              <div className="card">
                <b>{to.label}</b> {to.sub && <span className="small">· {to.sub}</span>}
                <div><button className="btn" onClick={() => setTo(null)}>Change</button></div>
              </div>
            ) : (
              <>
                <label>To<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="@username, email or wallet address" autoCapitalize="none" /></label>
                {results.map((p) => (
                  <button key={p.username} className="btn" onClick={() => { setTo({ label: `@${p.username}`, sub: p.display_name, address: p.wallet_address }); setResults([]); setQuery(""); }}>
                    {p.display_name} · @{p.username}
                  </button>
                ))}
                {isHandle && results.length === 0 && (
                  <button className="btn" disabled={busy} onClick={() => resolveX(q.replace(/^@/, "").toLowerCase())}>
                    {busy ? "Preparing…" : `Send to ${q} (X account)`}
                  </button>
                )}
                {isAddress(q) && <button className="btn" onClick={() => setTo({ label: short(q), address: q })}>Use address {short(q)}</button>}
                {isEmail && <button className="btn" disabled={busy} onClick={useEmail}>{busy ? "Preparing…" : `Send to ${q}`}</button>}
              </>
            )}
            <label>Amount ($)
              <div className="amtrow">
                <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} placeholder="20.00" />
                <button type="button" className="maxbtn" onClick={() => setAmount(maxSendable(bals[tok] || "0"))}>Max</button>
              </div>
            </label>
            <div className="chips" style={{ marginTop: 0 }}>
              {QUICK.map((v) => <button key={v} className="chip" onClick={() => setAmount(v)}>${v}</button>)}
            </div>
            <label>Message (optional)<input value={memo} onChange={(e) => setMemo(e.target.value)} maxLength={140} placeholder="Thanks for helping me!" /></label>
            {needKey && !hasPasskey(user) && <PasskeyGate />}
            {msg && <p className="small">{msg}</p>}
            <button className="btn primary" onClick={review}>Continue</button>
          </div>
        </>
      )}
    </main>
  );
}
