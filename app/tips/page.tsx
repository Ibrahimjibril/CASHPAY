"use client";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import Loader from "@/app/components/Loader";
import BackButton from "@/app/components/BackButton";
import TokenPicker from "@/app/components/TokenPicker";
import { maxSendable, parseUnits6 } from "@/lib/money";
import { NETWORKS, type NetworkId } from "@/lib/networks";
import { useNetwork } from "@/lib/useNetwork";
import NetIcon from "@/app/components/NetIcon";

type Person = { username: string; display_name: string; wallet_address: string };
type Picked = { username?: string; display_name?: string; x?: string };
const PRESETS = ["5", "10", "20", "50"];
const HANDLE = /^[a-zA-Z0-9_]{1,15}$/;

export default function Tips() {
  const { ready, authenticated, getAccessToken } = usePrivy();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<Person[]>([]);
  const [picked, setPicked] = useState<Picked | null>(null);
  const [amount, setAmount] = useState("5");
  const [searched, setSearched] = useState(false);
  const [bals, setBals] = useState<Record<string, string>>({});
  const [network, setNetwork] = useNetwork();
  const [tok, setTok] = useState(NETWORKS[network].defaultToken);

  async function api(path: string) {
    const token = await getAccessToken();
    return fetch(path, { headers: { authorization: `Bearer ${token}` } });
  }

  useEffect(() => {
    if (ready && !authenticated) router.replace("/login");
  }, [ready, authenticated, router]);

  useEffect(() => {
    if (!ready || !authenticated) return;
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
      setTok(best);
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, authenticated, network]);

  const q = query.trim().replace(/^@/, "");
  useEffect(() => {
    setSearched(false);
    if (q.length < 2) { setResults([]); return; }
    const t = setTimeout(async () => {
      const r = await api(`/api/users/search?q=${encodeURIComponent(q)}`);
      const d = await r.json();
      setResults(d.users || []);
      setSearched(true);
    }, 300);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [query]);

  function go() {
    if (!picked) return;
    const memo = encodeURIComponent("Tip 💸");
    const amt = encodeURIComponent(amount);
    const tk = encodeURIComponent(tok);
    if (picked.username) router.push(`/send?u=${encodeURIComponent(picked.username)}&amount=${amt}&memo=${memo}&token=${tk}`);
    else if (picked.x) router.push(`/send?x=${encodeURIComponent(picked.x)}&amount=${amt}&memo=${memo}&token=${tk}`);
  }

  if (!ready || !authenticated) return <Loader />;

  const label = picked ? `@${picked.username || picked.x}` : "";
  return (
    <main className="wrap center">
      <BackButton />
      <a className="brand" href="/dashboard"><img src="/logo.svg" alt="" />CashPay</a>
      <h1 className="h-sm">Tip someone you appreciate</h1>
      <div className="form">
        <div style={{ width: "100%" }}>
          <div className="small" style={{ fontWeight: 600, marginBottom: 6, textAlign: "left" }}>Network</div>
          <div className="chips" style={{ marginTop: 0 }}>
            {(["arc", "tempo"] as NetworkId[]).map((n) => (
              <button key={n} type="button" className="chip" aria-pressed={network === n} onClick={() => { if (n !== network) { setNetwork(n); setTok(NETWORKS[n].defaultToken); setBals({}); } }} style={{ display: "inline-flex", alignItems: "center", gap: 8, ...(network === n ? { borderColor: "#0E7C66", color: "#0E7C66", fontWeight: 700 } : {}) }}><NetIcon n={n} />{NETWORKS[n].name}</button>
            ))}
          </div>
        </div>
        <TokenPicker value={tok} onChange={setTok} balances={bals} tokens={NETWORKS[network].tokens} />
        {picked ? (
          <div className="card">
            <b>{label}</b> <span className="small">{picked.display_name ? `· ${picked.display_name}` : "· X account (straight to their wallet if linked, otherwise they claim with X)"}</span>
            <div><button className="btn" onClick={() => setPicked(null)}>Change</button></div>
          </div>
        ) : (
          <>
            <label>Search<input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="@username" autoCapitalize="none" /></label>
            {results.map((p) => (
              <button key={p.username} className="btn" onClick={() => setPicked({ username: p.username, display_name: p.display_name })}>{p.display_name} · @{p.username}</button>
            ))}
            {searched && results.length === 0 && HANDLE.test(q) && (
              <div className="card">
                <b>@{q}</b>
                <p className="small">You can tip any X account. If they've linked it to CashPay, the tip goes straight to their wallet. Otherwise they claim it by signing in with X.</p>
                <button className="btn primary" onClick={() => setPicked({ x: q.toLowerCase() })}>Tip @{q}</button>
              </div>
            )}
          </>
        )}
        <label>Amount ($)
          <div className="amtrow">
            <input inputMode="decimal" value={amount} onChange={(e) => setAmount(e.target.value)} />
            <button type="button" className="maxbtn" onClick={() => setAmount(maxSendable(bals[tok] || "0"))}>Max</button>
          </div>
        </label>
        <div className="chips" style={{ marginTop: 0 }}>
          {PRESETS.map((v) => <button key={v} className="chip" onClick={() => setAmount(v)}>${v}</button>)}
        </div>
        <button className="btn primary" disabled={!picked || !amount} onClick={go}>Send tip in {tok}</button>
      </div>
    </main>
  );
}
