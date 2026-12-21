"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrivy, useWallets } from "@privy-io/react-auth";
import { useSendTransaction } from "@privy-io/react-auth/tempo";
import Loader from "@/app/components/Loader";
import BackButton from "@/app/components/BackButton";
import NetIcon from "@/app/components/NetIcon";
import { usePasskey } from "@/app/components/PasskeyProvider";
import { NETWORKS, explorerTxUrl, type NetworkId } from "@/lib/networks";
import { parseUnits6 } from "@/lib/money";
import { sendEvmTx } from "@/lib/external";
import { useNetwork } from "@/lib/useNetwork";
import { RELAY_API, relayQuote, relayTokens, type RToken } from "@/lib/relay";

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));
const hex = (v: bigint) => "0x" + v.toString(16);

async function waitReceipt(provider: any, hash: string) {
  for (let i = 0; i < 60; i++) {
    const r = await provider.request({ method: "eth_getTransactionReceipt", params: [hash] }).catch(() => null);
    if (r) {
      if (r.status !== "0x1") throw new Error("A transaction failed on the network.");
      return;
    }
    await sleep(1500);
  }
  throw new Error("The transaction is taking too long to confirm.");
}

export default function Convert() {
  const { ready, authenticated, getAccessToken } = usePrivy();
  const { wallets } = useWallets();
  const { sendTransaction } = useSendTransaction();
  const passkey = usePasskey();
  const router = useRouter();
  const [, setNetwork] = useNetwork();
  const [tokens, setTokens] = useState<Record<NetworkId, RToken[]> | null>(null);
  const [from, setFrom] = useState<NetworkId>("arc");
  const [fromSym, setFromSym] = useState("");
  const [toSym, setToSym] = useState("");
  const [amount, setAmount] = useState("");
  const [bals, setBals] = useState<Record<string, string>>({});
  const [quote, setQuote] = useState<any>(null);
  const [msg, setMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [stage, setStage] = useState<"form" | "review" | "working" | "done">("form");
  const [progress, setProgress] = useState("");
  const [done, setDone] = useState<{ ok: boolean | null; hash: string } | null>(null);

  const to: NetworkId = from === "arc" ? "tempo" : "arc";
  const embedded: any = wallets.find((w: any) => w.walletClientType === "privy");
  const wallet: any = embedded ?? wallets[0];
  const addr: string = wallet?.address || "";

  useEffect(() => {
    if (ready && !authenticated) router.replace("/login");
  }, [ready, authenticated, router]);

  useEffect(() => {
    relayTokens().then(setTokens).catch((e) => setMsg(String(e?.message || "Relay isn’t reachable right now.")));
  }, []);

  useEffect(() => {
    if (!tokens) return;
    setFromSym(tokens[from][0]?.symbol || "");
    setToSym(tokens[to][0]?.symbol || "");
    setQuote(null);
    setStage("form");
  }, [tokens, from, to]);

  useEffect(() => {
    if (!ready || !authenticated) return;
    setBals({});
    (async () => {
      const token = await getAccessToken();
      const r = await fetch("/api/balance?network=" + from, { headers: { authorization: `Bearer ${token}` } });
      const d = await r.json();
      const m: Record<string, string> = {};
      for (const x of d.tokens || []) m[x.symbol] = x.balance;
      setBals(m);
    })().catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, authenticated, from]);

  async function getQuote() {
    setMsg("");
    setQuote(null);
    if (!tokens || !addr) return setMsg("Your wallet isn’t ready yet.");
    const F = tokens[from].find((t) => t.symbol === fromSym);
    const T = tokens[to].find((t) => t.symbol === toSym);
    if (!F || !T) return setMsg("Relay doesn’t offer this route right now.");
    const a6 = parseUnits6(amount);
    if (!a6 || a6 <= BigInt(0)) return setMsg("Enter a valid amount.");
    const bal = parseUnits6(bals[fromSym] || "0") ?? BigInt(0);
    if (a6 > bal) return setMsg(`You don’t have enough ${fromSym} on ${NETWORKS[from].name}.`);
    const units = a6 * BigInt(10) ** BigInt(Math.max(0, F.decimals - 6));
    setBusy(true);
    try {
      setQuote(await relayQuote({ user: addr, from, to, fromTok: F, toTok: T, amount: units.toString() }));
      setStage("review");
    } catch (e: any) {
      setMsg(String(e?.message || "Relay can’t quote this route right now."));
    }
    setBusy(false);
  }

  async function confirm() {
    if (!quote || !tokens) return;
    const F = tokens[from].find((t) => t.symbol === fromSym);
    if (!F) return;
    if (!(await passkey.confirmTx())) { setMsg("Fingerprint confirmation is needed to convert money."); return; }
    setMsg("");
    setStage("working");
    setProgress("Waiting for your wallet…");
    try {
      const steps: any[] = (quote.steps || []).filter((s: any) => s.kind === "transaction");
      const items: any[] = steps.flatMap((s: any) => s.items || []);
      if (!items.length) throw new Error("Relay returned nothing to sign.");
      const me = addr.toLowerCase();
      const origin = NETWORKS[from];
      for (const it of items) {
        const d = it.data || {};
        if (Number(d.chainId) !== origin.chainId) throw new Error("The route uses an unexpected network.");
        if (d.from && String(d.from).toLowerCase() !== me) throw new Error("The route was made for a different wallet.");
        if (!/^0x[0-9a-fA-F]{40}$/.test(String(d.to)) || !/^0x[0-9a-fA-F]*$/.test(String(d.data || "0x"))) throw new Error("The route contains an invalid transaction.");
      }
      let first = "";
      if (from === "tempo" && embedded) {
        const calls = items.map((it) => {
          if (BigInt(it.data.value || "0") > BigInt(0)) throw new Error("This route needs a native payment, which isn’t supported on Tempo.");
          return { to: it.data.to, data: it.data.data || "0x" };
        });
        const out: any = await sendTransaction({ transaction: { type: 118, chainId: origin.chainId, feeToken: F.address, calls }, wallet: embedded } as any);
        if (!out?.hash) throw new Error("No transaction hash returned.");
        first = out.hash;
      } else {
        const provider = await wallet.getEthereumProvider();
        for (let i = 0; i < items.length; i++) {
          const d = items[i].data;
          setProgress(items.length > 1 ? `Confirm step ${i + 1} of ${items.length} in your wallet…` : "Confirm in your wallet…");
          const h = await sendEvmTx(provider, addr, { to: d.to, data: d.data || "0x", value: hex(BigInt(d.value || "0")) }, from);
          if (!first) first = h;
          setProgress("Waiting for the network…");
          await waitReceipt(provider, h);
        }
      }
      setProgress("Relay is delivering your funds…");
      const check = items.map((i) => i.check?.endpoint).filter(Boolean).pop();
      let ok: boolean | null = null;
      if (check) {
        for (let i = 0; i < 150; i++) {
          const r = await fetch(RELAY_API + check).then((x) => x.json()).catch(() => null);
          const st = String(r?.status || "");
          if (st === "success") { ok = true; break; }
          if (st === "failure" || st === "refund" || st === "refunded") { ok = false; break; }
          await sleep(2000);
        }
      }
      setDone({ ok, hash: first });
      setStage("done");
    } catch (e: any) {
      const detail = String(e?.shortMessage || e?.message || e).slice(0, 200);
      setMsg(`We couldn’t finish this conversion. If a wallet window showed an error, nothing was sent. [${detail}]`);
      setStage("review");
    }
  }

  if (!ready || !authenticated) return <Loader />;

  const out = quote?.details?.currencyOut;
  const outFmt = Number(out?.amountFormatted || 0);
  const inNum = Number(amount || 0);
  const lossPct = inNum > 0 && outFmt > 0 ? Math.max(0, (1 - outFmt / inNum) * 100) : 0;
  const eta = Number(quote?.details?.timeEstimate || 0);
  const fee = Number(quote?.fees?.gas?.amountUsd || 0) + Number(quote?.fees?.relayer?.amountUsd || 0);
  const on = { borderColor: "#0E7C66", color: "#0E7C66", fontWeight: 700 } as const;
  const chip = { display: "inline-flex", alignItems: "center", gap: 8 } as const;

  return (
    <main className="wrap center">
      <BackButton />
      <a className="brand" href="/dashboard"><img src="/logo.svg" alt="" />CashPay</a>
      <h1 className="h-sm">Convert</h1>

      {stage === "done" && done && (
        <>
          <div className="card" style={{ width: "100%", textAlign: "left" }}>
            <b>{done.ok === true ? "✓ Converted" : done.ok === false ? "Relay couldn’t complete this transfer" : "Still processing"}</b>
            <p className="small">
              {done.ok === true && `Your ${toSym} is now on ${NETWORKS[to].name}.`}
              {done.ok === false && "Relay normally returns the funds on the network you sent from. Check your balance and try again later."}
              {done.ok === null && "This can take a few minutes. Check your balance on the other network shortly."}
            </p>
            {done.hash && <p className="small"><a href={explorerTxUrl(from, done.hash)} target="_blank" rel="noreferrer">View transaction</a></p>}
          </div>
          <div className="cta">
            <button className="btn primary" onClick={() => { setNetwork(to); window.location.href = "/dashboard"; }}>View {NETWORKS[to].name} balance</button>
            <button className="btn" onClick={() => { setStage("form"); setQuote(null); setAmount(""); setDone(null); }}>Convert again</button>
          </div>
        </>
      )}

      {stage === "working" && (
        <>
          <h2 className="h-sm">Converting…</h2>
          <p className="lead">{progress}</p>
        </>
      )}

      {(stage === "form" || stage === "review") && (
        <div className="form">
          {!tokens && !msg && <p className="small">Checking Relay routes…</p>}
          {tokens && (tokens.arc.length === 0 || tokens.tempo.length === 0) && (
            <div className="card">
              <b>Relay doesn’t list this route right now.</b>
              <p className="small">{tokens.arc.length === 0 ? "Arc" : "Tempo"} isn’t available on Relay at the moment.</p>
              <a className="btn" href="https://relay.link/bridge" target="_blank" rel="noreferrer">Open Relay</a>
            </div>
          )}
          {tokens && tokens.arc.length > 0 && tokens.tempo.length > 0 && (
            <>
              <div className="small" style={{ fontWeight: 600, textAlign: "left" }}>From</div>
              <div className="chips" style={{ marginTop: 0 }}>
                {(["arc", "tempo"] as NetworkId[]).map((n) => (
                  <button key={n} type="button" className="chip" aria-pressed={from === n} style={{ ...chip, ...(from === n ? on : {}) }} onClick={() => { setFrom(n); setAmount(""); setMsg(""); }}><NetIcon n={n} />{NETWORKS[n].name}</button>
                ))}
              </div>
              <div className="small" style={{ textAlign: "left" }}>You send</div>
              <div className="chips" style={{ marginTop: 0 }}>
                {tokens[from].map((t) => (
                  <button key={t.symbol} type="button" className="chip" style={fromSym === t.symbol ? on : undefined} onClick={() => { setFromSym(t.symbol); setQuote(null); setStage("form"); }}>{t.symbol}</button>
                ))}
              </div>
              <div className="small" style={{ textAlign: "left" }}>Available: ${Number(bals[fromSym] || 0).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 })} {fromSym}</div>
              <label>Amount
                <div className="amtrow">
                  <input inputMode="decimal" value={amount} onChange={(e) => { setAmount(e.target.value); setQuote(null); setStage("form"); }} placeholder="10.00" />
                  <button type="button" className="maxbtn" onClick={() => { setAmount(bals[fromSym] || "0"); setQuote(null); setStage("form"); }}>Max</button>
                </div>
              </label>
              <div className="small" style={{ fontWeight: 600, textAlign: "left" }}>To {NETWORKS[to].name}, you receive</div>
              <div className="chips" style={{ marginTop: 0 }}>
                {tokens[to].map((t) => (
                  <button key={t.symbol} type="button" className="chip" style={toSym === t.symbol ? on : undefined} onClick={() => { setToSym(t.symbol); setQuote(null); setStage("form"); }}>{t.symbol}</button>
                ))}
              </div>

              {stage === "review" && quote && (
                <div className="card" style={{ textAlign: "left" }}>
                  <div className="small">You send</div>
                  <b>{amount} {fromSym}</b> <span className="small">on {NETWORKS[from].name}</span>
                  <div className="small" style={{ marginTop: 8 }}>You receive about</div>
                  <b>{outFmt ? outFmt.toLocaleString("en-US", { maximumFractionDigits: 6 }) : "—"} {toSym}</b> <span className="small">on {NETWORKS[to].name}</span>
                  {fee > 0 && <p className="small">Estimated fees: ${fee.toFixed(2)}</p>}
                  {eta > 0 && <p className="small">Estimated time: about {eta} seconds</p>}
                  {lossPct > 5 && <p className="small" style={{ color: "#ef4444" }}>This costs about {lossPct.toFixed(1)}% of the amount. Small amounts usually cost more.</p>}
                  <p className="small">Powered by Relay. Rates, fees and delivery are set by Relay, not CashPay.</p>
                </div>
              )}
              {msg && <p className="small">{msg}</p>}
              {stage === "form" && <button className="btn primary" disabled={busy || !amount || !fromSym || !toSym} onClick={getQuote}>{busy ? "Getting quote…" : "Get quote"}</button>}
              {stage === "review" && (
                <div className="cta">
                  <button className="btn primary" onClick={confirm}>Confirm &amp; Convert</button>
                  <button className="btn" onClick={() => { setStage("form"); setQuote(null); }}>Back</button>
                </div>
              )}
            </>
          )}
          {msg && !tokens && <p className="small">{msg}</p>}
        </div>
      )}
    </main>
  );
}
