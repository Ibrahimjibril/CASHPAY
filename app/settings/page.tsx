"use client";
import { useEffect, useState, type CSSProperties } from "react";
import { useRouter } from "next/navigation";
import { usePrivy } from "@privy-io/react-auth";
import AppShell from "../components/AppShell";
import Icon from "../components/Icons";
import Loader from "../components/Loader";
import Avatar from "../components/Avatar";
import { LANGS, useI18n } from "@/lib/i18n";
import { useNetwork } from "@/lib/useNetwork";
import { DEFAULT_NETWORK, NETWORKS, type NetworkId } from "@/lib/networks";
import { shortAddr } from "@/lib/ui";

const H2: CSSProperties = { fontSize: 16, margin: 0 };
const ROW: CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, padding: "12px 0" };
const ROWBTN: CSSProperties = { ...ROW, width: "100%", background: "none", border: 0, color: "inherit", font: "inherit", textAlign: "left", cursor: "pointer" };
const SEP: CSSProperties = { borderTop: "1px solid rgba(127,127,127,.2)" };
const CHIP: CSSProperties = { marginLeft: 8, fontSize: 11, fontWeight: 600, padding: "2px 8px", borderRadius: 999, border: "1px solid rgba(25,227,165,.45)", color: "#19e3a5", whiteSpace: "nowrap" };
const MUTED: CSSProperties = { fontSize: 13 };

export default function Settings() {
  const { t, lang, setLang } = useI18n();
  const { ready, authenticated, getAccessToken, logout } = usePrivy();
  const router = useRouter();
  const [network, setNetwork] = useNetwork();
  const [p, setP] = useState<any>(null);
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

  if (!ready || !authenticated || !p) return <Loader />;

  const addr: string = p.wallet_address || "";
  const N = NETWORKS[network];

  function pickNetwork(n: NetworkId) {
    if (n === network) return;
    setNetwork(n);
    window.location.reload();
  }

  return (
    <AppShell>
      <div className="cp-welcome">
        <div>
          <h1>{t("sA")} <span>{t("sB")}</span></h1>
          <p>{t("sSub")}</p>
        </div>
      </div>

      <div className="cp-panel">
        <div className="cp-ph"><h2 style={H2}>{t("sProfile")}</h2></div>
        <div style={ROW}>
          <div style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
            <Avatar username={p.username} name={p.display_name} size={44} />
            <div style={{ minWidth: 0 }}>
              <b style={{ fontSize: 16 }}>{p.display_name}</b>
              <div className="cp-muted" style={MUTED}>@{p.username}</div>
            </div>
          </div>
        </div>
        {p.bio && <div className="cp-muted" style={{ ...MUTED, paddingBottom: 8 }}>{p.bio}</div>}
        <a style={{ ...ROW, ...SEP, color: "inherit" }} href="/profile"><span>Edit profile</span><span aria-hidden>›</span></a>
        <a style={{ ...ROW, ...SEP, color: "inherit" }} href={`/u/${p.username}`}><span>{t("sViewProfile")}</span><span aria-hidden>›</span></a>
      </div>

      <div className="cp-panel" style={{ marginTop: 12 }}>
        <div className="cp-ph"><h2 style={H2}>{t("rNet")}</h2></div>
        {(["arc", "tempo"] as NetworkId[]).map((n, i) => (
          <button key={n} type="button" style={{ ...ROWBTN, ...(i ? SEP : {}) }} onClick={() => pickNetwork(n)}>
            <span style={{ display: "flex", alignItems: "center", gap: 12, minWidth: 0 }}>
              <img src={n === "arc" ? "/arc-icon.png" : "/tempo-icon.svg"} alt="" width={28} height={28} style={{ borderRadius: 8 }} />
              <span>
                <b style={{ fontSize: 15 }}>{NETWORKS[n].name}</b>{n === DEFAULT_NETWORK && <span style={CHIP}>Default</span>}
                <div className="cp-muted" style={MUTED}>{n === "arc" ? "USDC pays the network fee" : "TIP-20 stablecoins: USDT, USDC.e, OUSD, pathUSD"}</div>
              </span>
            </span>
            {network === n ? <Icon name="check" size={18} /> : <span style={{ width: 18 }} />}
          </button>
        ))}
      </div>

      <div className="cp-panel" style={{ marginTop: 12 }}>
        <div className="cp-ph"><h2 style={H2}>{t("sWallet")}</h2></div>
        <div style={ROW}><span className="cp-muted">{t("sAddress")}</span><b style={{ fontSize: 14 }}>{addr ? shortAddr(addr) : "—"}</b></div>
        <div style={{ ...ROW, ...SEP }}><span className="cp-muted">{t("rNet")}</span><b style={{ fontSize: 14 }}>{N.name}</b></div>
        <div style={{ ...ROW, ...SEP }}><span className="cp-muted">{t("rAsset")}</span><b style={{ fontSize: 14, textAlign: "right" }}>{N.tokens.map((x) => x.symbol).join(" · ")}</b></div>
        {addr && (
          <button type="button" style={{ ...ROWBTN, ...SEP }} onClick={() => { navigator.clipboard.writeText(addr); setCopied(true); setTimeout(() => setCopied(false), 1500); }}>
            <span>{copied ? t("sCopied") : t("sCopyAddr")}</span><Icon name={copied ? "check" : "copy"} size={16} />
          </button>
        )}
        {addr && <a style={{ ...ROW, ...SEP, color: "inherit" }} href={`${N.explorer}/address/${addr}`} target="_blank" rel="noreferrer"><span>{t("rExplorer")}</span><span aria-hidden>›</span></a>}
        <a style={{ ...ROW, ...SEP, color: "inherit" }} href="/receive"><span>Receive QR code</span><span aria-hidden>›</span></a>
        <a style={{ ...ROW, ...SEP, color: "inherit" }} href="/scan"><span>Scan to pay</span><span aria-hidden>›</span></a>
      </div>

      <div className="cp-panel" style={{ marginTop: 12 }}>
        <div className="cp-ph"><h2 style={H2}>{t("sLang")}</h2></div>
        <p className="cp-muted" style={{ ...MUTED, margin: "0 0 4px" }}>{t("sLangSub")}</p>
        {LANGS.map((l, i) => (
          <button key={l.code} type="button" style={{ ...ROWBTN, ...(i ? SEP : {}) }} onClick={() => setLang(l.code)}>
            <span style={{ fontWeight: lang === l.code ? 700 : 500 }}>{l.name}</span>
            {lang === l.code ? <Icon name="check" size={18} /> : <span style={{ width: 18 }} />}
          </button>
        ))}
      </div>

      <div className="cp-panel" style={{ marginTop: 12 }}>
        <div className="cp-ph"><h2 style={H2}>{t("sAccount")}</h2></div>
        <p className="cp-muted" style={{ ...MUTED, margin: "0 0 10px" }}>{t("sAccountText")}</p>
        <button className="cp-btn ghost" style={{ minHeight: 38, padding: "0 16px", fontSize: 14 }} onClick={async () => {
          try { sessionStorage.removeItem("cp-dash"); sessionStorage.removeItem("cp-dash2"); sessionStorage.removeItem("cp-act"); } catch {}
          await logout();
          router.replace("/");
        }}><Icon name="logout" size={16} />{t("sSignOut")}</button>
      </div>
    </AppShell>
  );
}
