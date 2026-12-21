"use client";
import { useEffect, useRef, useState, type CSSProperties } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { usePrivy, useLinkAccount } from "@privy-io/react-auth";
import AppShell from "../components/AppShell";
import Loader from "../components/Loader";
import Avatar from "../components/Avatar";
import { usePasskey } from "../components/PasskeyProvider";
import { REQUIRE_PASSKEY } from "@/lib/passkey";
import { shortAddr } from "@/lib/ui";

type Profile = { username: string; display_name: string; bio: string | null; wallet_address: string | null };

// Crops the picture to a centered square, shrinks it and converts it to JPEG.
async function toJpeg(file: File): Promise<string> {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((res, rej) => {
      const i = new Image();
      i.onload = () => res(i);
      i.onerror = () => rej(new Error("We couldn't read that photo."));
      i.src = url;
    });
    const S = 256;
    const c = document.createElement("canvas");
    c.width = S;
    c.height = S;
    const ctx = c.getContext("2d")!;
    const m = Math.min(img.naturalWidth, img.naturalHeight);
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, S, S);
    ctx.drawImage(img, (img.naturalWidth - m) / 2, (img.naturalHeight - m) / 2, m, m, 0, 0, S, S);
    return c.toDataURL("image/jpeg", 0.85);
  } finally {
    URL.revokeObjectURL(url);
  }
}

const H2: CSSProperties = { fontSize: 16, margin: 0 };
const ROW: CSSProperties = { display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, flexWrap: "wrap", padding: "10px 0" };
const SEP: CSSProperties = { borderTop: "1px solid rgba(127,127,127,.2)" };
const TXT: CSSProperties = { minWidth: 0, flex: "1 1 200px" };
const SMALL: CSSProperties = { minHeight: 36, padding: "0 14px", fontSize: 14 };
const NOTE: CSSProperties = { fontSize: 13, margin: "6px 0 0" };
const CHIP2: CSSProperties = { fontSize: 12.5, fontWeight: 600, padding: "3px 10px", borderRadius: 999, background: "rgba(127,127,127,.16)", border: "1px solid rgba(255,255,255,.14)", color: "inherit" };
const CHIP: CSSProperties = { fontSize: 12, fontWeight: 600, padding: "2px 9px", borderRadius: 999, border: "1px solid rgba(25,227,165,.45)", color: "#19e3a5", whiteSpace: "nowrap" };

export default function ProfilePage() {
  const { ready, authenticated, getAccessToken, user } = usePrivy();
  const pk = usePasskey();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const tried = useRef(false);
  const [p, setP] = useState<Profile | null>(null);
  const [name, setName] = useState("");
  const [bio, setBio] = useState("");
  const [v, setV] = useState(0);
  const [msg, setMsg] = useState("");
  const [photoMsg, setPhotoMsg] = useState("");
  const [busy, setBusy] = useState(false);
  const [xl, setXl] = useState("");
  const [xmsg, setXmsg] = useState("");
  const [xbusy, setXbusy] = useState(false);
  const [pmsg, setPmsg] = useState("");
  const [pbusy, setPbusy] = useState(false);

  async function api(path: string, init?: RequestInit) {
    const token = await getAccessToken();
    return fetch(path, { ...init, headers: { "content-type": "application/json", authorization: `Bearer ${token}` } });
  }

  // Saves the X account that Privy verified (the server reads it from Privy, never from the browser).
  // force = true only when the person tapped Connect / Turn on.
  async function syncX(force = false) {
    try {
      const r = await api("/api/profile/sync-x", { method: "POST", body: JSON.stringify({ force }) });
      const d = await r.json();
      if (r.ok) { setXl(d.x?.username || ""); setXmsg(""); }
      else setXmsg(d.error || "We couldn't link your X account.");
    } catch { setXmsg("We couldn't link your X account. Please try again."); }
    setXbusy(false);
  }

  const { linkTwitter } = useLinkAccount({
    onSuccess: () => { syncX(true); },
    onError: (error: any) => {
      setXbusy(false);
      const code = String(error?.message || error || "");
      if (code.includes("exited")) return;
      if (code.includes("linked_to_another_user")) {
        setXmsg("This X account is already used by another login. Sign in with X instead, or use a different X account.");
      } else {
        setXmsg("We couldn't link your X account. Please try again.");
      }
    },
  });

  async function connectX() {
    setXbusy(true);
    setXmsg("");
    if ((user as any)?.twitter) { await syncX(true); return; }
    linkTwitter();
  }

  async function disconnectX() {
    if (!window.confirm("Disconnect X? Tips sent to your @handle will use claim links again. How you sign in does not change.")) return;
    setXbusy(true);
    setXmsg("");
    try {
      const r = await api("/api/profile/sync-x", { method: "DELETE" });
      if (r.ok) { tried.current = true; setXl(""); setXmsg("X disconnected. Tips to your @handle will use claim links again."); }
      else setXmsg("We couldn't disconnect X. Please try again.");
    } catch { setXmsg("We couldn't disconnect X. Please try again."); }
    setXbusy(false);
  }

  useEffect(() => {
    if (!ready) return;
    if (!authenticated) { router.replace("/login"); return; }
    api("/api/profile").then((r) => r.json()).then((d) => {
      if (!d.profile) { router.replace("/dashboard"); return; }
      setP(d.profile);
      setName(d.profile.display_name);
      setBio(d.profile.bio || "");
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, authenticated]);

  useEffect(() => {
    if (!ready || !authenticated) return;
    api("/api/profile/sync-x").then((r) => r.json()).then((d) => {
      if (d.x?.username) { setXl(d.x.username); return; }
      if ((user as any)?.twitter && !tried.current) { tried.current = true; syncX(); }
    }).catch(() => {});
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready, authenticated, user]);

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    if (!f.type.startsWith("image/")) { setPhotoMsg("Please choose an image."); return; }
    setBusy(true);
    setPhotoMsg("");
    try {
      const image = await toJpeg(f);
      const r = await api("/api/profile/avatar", { method: "POST", body: JSON.stringify({ image }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "We couldn't update your photo.");
      setV(Date.now());
      setPhotoMsg("✓ Photo updated.");
    } catch (err: any) {
      setPhotoMsg(err?.message || "We couldn't update your photo. Please try again.");
    }
    setBusy(false);
  }

  async function removePhoto() {
    setBusy(true);
    setPhotoMsg("");
    try {
      await api("/api/profile/avatar", { method: "DELETE" });
      setV(Date.now());
      setPhotoMsg("Photo removed.");
    } catch { setPhotoMsg("Something went wrong. Please try again."); }
    setBusy(false);
  }

  async function save() {
    setBusy(true);
    setMsg("");
    try {
      const r = await api("/api/profile/update", { method: "POST", body: JSON.stringify({ displayName: name, bio }) });
      const d = await r.json();
      if (!r.ok) throw new Error(d.error || "Something went wrong.");
      setP(d.profile);
      setMsg("✓ Saved.");
    } catch (err: any) { setMsg(err?.message || "Something went wrong. Please try again."); }
    setBusy(false);
  }

  async function turnOn() {
    setPbusy(true);
    setPmsg("");
    const e = await pk.enroll();
    setPmsg(e || "✓ Fingerprint lock is ON.");
    setPbusy(false);
  }

  async function turnOff() {
    setPbusy(true);
    setPmsg("");
    const e = await pk.remove();
    setPmsg(e || "Fingerprint lock turned off.");
    setPbusy(false);
  }

  if (!ready || !authenticated || !p) return <Loader />;

  const u: any = user;
  const googleEmail: string = u?.google?.email || "";
  const loginEmail: string = u?.email?.address || "";
  const hasPrivyX = !!u?.twitter;

  return (
    <AppShell>
      <div className="cp-welcome">
        <div>
          <h1>Your <span>Profile</span></h1>
          <p>This is how people see you on CashPay.</p>
        </div>
      </div>

      <div className="cp-panel" style={{ position: "relative", overflow: "hidden", padding: 20, border: "1px solid rgba(25,227,165,.35)", background: "linear-gradient(135deg, rgba(25,227,165,.20) 0%, rgba(14,124,102,.12) 42%, rgba(59,75,214,.14) 100%)" }}>
        <img src="/logo.svg" alt="" aria-hidden="true" style={{ position: "absolute", right: -34, bottom: -44, width: 210, height: 210, opacity: 0.12, pointerEvents: "none" }} />
        <div style={{ position: "relative", display: "flex", alignItems: "center", gap: 16 }}>
          <div style={{ padding: 3, borderRadius: "50%", background: "linear-gradient(135deg,#19e3a5,#2bb394 55%,#7be8c9)", boxShadow: "0 8px 24px rgba(25,227,165,.25)", flex: "none" }}>
            <Avatar key={v} username={p.username} name={p.display_name} size={72} v={v} />
          </div>
          <div style={{ minWidth: 0 }}>
            <h2 style={{ ...H2, fontSize: 20 }}>{p.display_name}</h2>
            <div style={{ display: "flex", gap: 6, flexWrap: "wrap", marginTop: 6 }}>
              <span style={CHIP2}>@{p.username}</span>
              {p.wallet_address && <span style={CHIP2}>{shortAddr(p.wallet_address)}</span>}
            </div>
          </div>
        </div>
        <input ref={fileRef} type="file" accept="image/*" hidden onChange={pick} />
        <div style={{ position: "relative", display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
          <button className="cp-btn primary" style={SMALL} disabled={busy} onClick={() => fileRef.current?.click()}>{busy ? "Please wait…" : "Change photo"}</button>
          <button className="cp-btn ghost" style={SMALL} disabled={busy} onClick={removePhoto}>Remove photo</button>
        </div>
        {photoMsg && <p className="cp-muted" style={{ ...NOTE, position: "relative" }}>{photoMsg}</p>}
      </div>

      <div className="cp-panel" style={{ marginTop: 12 }}>
        <div className="cp-ph"><h2 style={H2}>Security</h2></div>
        <div style={ROW}>
          <div style={TXT}>
            <b style={{ fontSize: 15 }}>Fingerprint lock</b>
            <div className="cp-muted" style={{ fontSize: 13 }}>Asks for your fingerprint, face or screen lock when you open CashPay and before every payment.</div>
          </div>
          {pk.status === "enrolled" ? (
            <div style={{ display: "flex", alignItems: "center", gap: 8 }}>
              <span style={CHIP}>ON</span>
              {!REQUIRE_PASSKEY && <button className="cp-btn ghost" style={SMALL} disabled={pbusy} onClick={turnOff}>{pbusy ? "…" : "Turn off"}</button>}
            </div>
          ) : (
            <button className="cp-btn primary" style={SMALL} disabled={pbusy} onClick={turnOn}>{pbusy ? "…" : "Set up"}</button>
          )}
        </div>
        {pmsg && <p className="cp-muted" style={NOTE}>{pmsg}</p>}
      </div>

      <div className="cp-panel" style={{ marginTop: 12 }}>
        <div className="cp-ph"><h2 style={H2}>Accounts</h2></div>
        {googleEmail && (
          <div style={ROW}>
            <div style={TXT}>
              <b style={{ fontSize: 15 }}>Google</b>
              <div className="cp-muted" style={{ fontSize: 13, overflowWrap: "anywhere" }}>{googleEmail}</div>
            </div>
            <span style={CHIP}>Sign-in</span>
          </div>
        )}
        {loginEmail && loginEmail !== googleEmail && (
          <div style={{ ...ROW, ...(googleEmail ? SEP : {}) }}>
            <div style={TXT}>
              <b style={{ fontSize: 15 }}>Email</b>
              <div className="cp-muted" style={{ fontSize: 13, overflowWrap: "anywhere" }}>{loginEmail}</div>
            </div>
            <span style={CHIP}>Sign-in</span>
          </div>
        )}
        <div style={{ ...ROW, ...(googleEmail || loginEmail ? SEP : {}) }}>
          <div style={TXT}>
            <b style={{ fontSize: 15 }}>X</b>
            <div className="cp-muted" style={{ fontSize: 13 }}>
              {xl ? `@${xl} · tips go straight to your wallet` : hasPrivyX ? "Direct tips are off. Tips use claim links." : "Not connected"}
            </div>
          </div>
          {xl ? (
            <button className="cp-btn ghost" style={SMALL} disabled={xbusy} onClick={disconnectX}>{xbusy ? "…" : "Disconnect"}</button>
          ) : (
            <button className="cp-btn primary" style={SMALL} disabled={xbusy} onClick={connectX}>{xbusy ? "…" : hasPrivyX ? "Turn on" : "Connect"}</button>
          )}
        </div>
        {xl && <p className="cp-muted" style={{ ...NOTE, fontSize: 12 }}>Disconnect only turns off direct tips: tips to your @handle use claim links again. How you sign in stays the same.</p>}
        {xmsg && <p className="cp-muted" style={NOTE}>{xmsg}</p>}
      </div>

      <div className="cp-panel" style={{ marginTop: 12 }}>
        <div className="cp-ph"><h2 style={H2}>Details</h2></div>
        <div style={{ display: "grid", gap: 10 }}>
          <label style={{ display: "grid", gap: 6, fontWeight: 600, fontSize: 14 }}>
            Display name
            <input style={{ minHeight: 42, padding: "0 14px" }} value={name} onChange={(e) => setName(e.target.value)} maxLength={50} />
          </label>
          <label style={{ display: "grid", gap: 6, fontWeight: 600, fontSize: 14 }}>
            Bio
            <input style={{ minHeight: 42, padding: "0 14px" }} value={bio} onChange={(e) => setBio(e.target.value)} maxLength={160} placeholder="Tell people about yourself" />
          </label>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <button className="cp-btn primary" style={SMALL} disabled={busy || !name.trim()} onClick={save}>Save</button>
            <Link className="cp-btn" style={SMALL} href={`/u/${p.username}`}>View public profile</Link>
          </div>
          {msg && <p className="cp-muted" style={{ margin: 0, fontSize: 13 }}>{msg}</p>}
        </div>
      </div>
    </AppShell>
  );
}
