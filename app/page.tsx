import { Fragment, type CSSProperties, type ReactNode } from "react";
import s from "./landing.module.css";
import LandingFx from "./components/LandingFx";
import { WhatsAppIcon, TelegramIcon } from "./components/SocialIcons";

const XIcon = () => (<svg viewBox="0 0 24 24" width="20" height="20" fill="currentColor" aria-hidden="true"><path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" /></svg>);
const Ic = ({ children }: { children: ReactNode }) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">{children}</svg>
);
const Tick = () => (<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="m5 12 5 5 9-10" /></svg>);

const pay = [
  { icon: <Ic><rect x="3" y="5" width="18" height="14" rx="2" /><path d="m3 7 9 6 9-6" /></Ic>, t: "Email", d: "Send to sarah@gmail.com even if she has never used CashPay. She gets a claim link.", tag: "Tempo" },
  { icon: <Ic><circle cx="12" cy="12" r="4" /><path d="M16 8v5a3 3 0 0 0 6 0v-1a10 10 0 1 0-4 8" /></Ic>, t: "Username", d: "Search @john and pay in a few taps.", tag: "Arc · Tempo" },
  { icon: <XIcon />, t: "X handle", d: "Tip a creator by their @handle. They claim by signing in with X.", tag: "Tempo" },
  { icon: <Ic><path d="M3 7a2 2 0 0 1 2-2h12v3" /><path d="M3 7v10a2 2 0 0 0 2 2h14a1 1 0 0 0 1-1v-3" /><path d="M21 9h-5a2 2 0 0 0 0 4h5z" /></Ic>, t: "Wallet", d: "Paste an address for Web3-native friends. Same payment flow.", tag: "Arc · Tempo" },
];
const steps = [
  ["01", "Choose who to pay", "Email, @username, X handle or wallet."],
  ["02", "Enter amount", "Pick a quick amount or type your own."],
  ["03", "Send", "Review the details and confirm once."],
  ["04", "They get notified", "Email recipients get a message with a claim button."],
  ["05", "They claim", "Email, Google or X. The money is theirs."],
];
const uses = ["Creator tips", "Freelancer payments", "Community rewards", "Global payments", "Micro-payments", "Digital gifts", "Remote work", "Online communities", "AI/agent payments"];
const bulk = [["A", "@amina", "$10.00"], ["M", "@musa", "$10.00"], ["S", "sarah@gmail.com", "$5.00"], ["K", "@kelechi", "$5.00"]];

const Words = ({ text, from = 0 }: { text: string; from?: number }) => (
  <>
    {text.split(" ").map((w, i) => (
      <Fragment key={i}>
        <span className={s.w} style={{ "--i": from + i } as CSSProperties}>{w}</span>{" "}
      </Fragment>
    ))}
  </>
);
const R = ({ d = 0, className, children }: { d?: number; className?: string; children: ReactNode }) => (
  <div data-reveal="" className={className} style={{ "--d": d } as CSSProperties}>{children}</div>
);

export default function Home() {
  return (
    <main id="cp-landing" className={s.root}>
      <LandingFx />
      <div className={s.bgGlow} aria-hidden="true" />

      <header className={s.navBar}>
        <div className={s.wrap}>
          <nav className={s.nav} aria-label="Main">
            <a className={s.brand} href="/"><img src="/logo.svg" alt="" />CashPay</a>
            <div className={s.links}>
              <a href="#pay">Pay anyone</a><a href="#tips">Tips</a><a href="#networks">Networks</a><a href="#how">How it works</a>
            </div>
            <div className={s.navR}>
              <a className={s.xbtn} href="https://x.com/CashPay_" target="_blank" rel="noreferrer" aria-label="CashPay on X"><XIcon /></a>
              <a className={`${s.btn} ${s.primary} ${s.sm}`} href="/login">Start Sending</a>
            </div>
          </nav>
        </div>
      </header>

      <div className={s.wrap}>
        <div className={s.hero}>
          <div>
            <span className={s.eyebrow}><i className={s.dot} />Money for the social internet</span>
            <h1 className={s.h1} aria-label="Send money. Just like sending a message.">
              <span aria-hidden="true">
                <Words text="Send money." /><br />
                <span className={s.grad}><Words text="Just like sending a message." from={2} /></span>
              </span>
            </h1>
            <p className={s.lead}>Send stablecoins to a username, email, X handle or wallet. Recipients do not need to know anything about crypto.</p>
            <div className={s.cta}>
              <a className={`${s.btn} ${s.primary}`} href="/login">Start Sending</a>
              <a className={s.btn} href="#how">See how it works</a>
            </div>
            <div className={s.trust}>
              <span className={s.tr}><img className={s.trImg} src="/arc-icon.png" alt="" width={18} height={18} />Arc-first</span>
              <span className={s.tr}><Tick />Tempo supported</span>
              <span className={s.tr}><Tick />Sign in with Google, email or X</span>
            </div>
          </div>

          <div className={s.stage} aria-hidden="true">
            <div className={s.glow} />
            <div className={`${s.oc} ${s.o1}`}>@sarah</div>
            <div className={`${s.oc} ${s.o2}`}>sarah@gmail.com</div>
            <div className={`${s.oc} ${s.o3}`}>0x7a3…c91</div>
            <div className={s.phone}>
              <div className={s.notch} />
              <div className={`${s.scene} ${s.sA}`}>
                <div className={s.sHead}>Send money</div>
                <div className={s.field}><span>To</span><b>@sarah</b></div>
                <div className={s.amtBig}>$20.00</div>
                <div className={s.netRow}><img src="/arc-icon.png" alt="" />Arc · USDC</div>
                <div className={s.fake}>Confirm &amp; Send</div>
              </div>
              <div className={`${s.scene} ${s.sB}`}>
                <svg className={s.check} viewBox="0 0 72 72"><circle cx="36" cy="36" r="30" /><path d="M23 37l9 9 18-20" /></svg>
                <div className={s.okTitle}>Payment confirmed</div>
                <div className={s.amtMid}>$20.00</div>
                <div className={s.mut}>Alice → @sarah</div>
                <div className={s.tagNet}><img src="/arc-icon.png" alt="" />Paid on Arc</div>
              </div>
              <div className={`${s.scene} ${s.sC}`}>
                <div className={s.mailHead}>New email · CashPay</div>
                <div className={s.mut}>CashPay</div>
                <div className={s.amtMid}>You received $20</div>
                <div className={s.mut}>Alice sent you money.</div>
                <div className={s.fake}>Claim $20</div>
              </div>
              <div className={s.dots}><i /><i /><i /></div>
            </div>
          </div>
        </div>
      </div>

      <section className={s.sec} id="pay"><div className={s.wrap}>
        <R><p className={s.kicker}>Pay anyone</p><h2 className={s.h2}>Money should be as easy to send as a message.</h2><p className={s.sub}>No wallet address required. No crypto complexity. Just choose who you want to pay.</p></R>
        <div className={`${s.grid} ${s.g4}`}>
          {pay.map((p, i) => (
            <R key={p.t} d={i} className={s.cell}>
              <div className={s.card}><div className={s.ico}>{p.icon}</div><h3>{p.t}</h3><p>{p.d}</p></div>
            </R>
          ))}
        </div>
      </div></section>

      <section className={s.sec}><div className={s.wrap}>
        <R><p className={s.kicker}>Claim links</p><h2 className={s.h2}>Unclaimed money isn’t lost.</h2><p className={s.sub}>Send to an email or X handle. If nobody claims it within 15 days, the money returns to your wallet.</p></R>
        <R className={s.bar}>
          <div className={s.track}><div className={s.fill} /></div>
          <div className={s.labels}><span>Day 0 · Sent</span><span>Day 15 · Returned to you</span></div>
          <div className={s.steps4}>
            <div className={s.mini}><b>1. Send</b>Pick an email or X handle.</div>
            <div className={s.mini}><b>2. Notify</b>They get an email with a claim link.</div>
            <div className={s.mini}><b>3. Claim</b>Google, email or X sign-in.</div>
            <div className={s.mini}><b>4. Or return</b>Unclaimed money comes back.</div>
          </div>
        </R>
      </div></section>

      <section className={s.sec} id="tips"><div className={s.wrap}>
        <R><p className={s.kicker}>Tips</p><h2 className={s.h2}>Tip anyone you appreciate.</h2><p className={s.sub}>Search @username, choose $5, $10, $20 or $50, send, then share on X. Every share card follows the network you paid on.</p>
          <div className={s.chips}><span className={s.chip}>$5</span><span className={s.chip}>$10</span><span className={s.chip}>$20</span><span className={s.chip}>$50</span></div></R>
        <div className={s.shares}>
          <R d={0}>
            <div className={`${s.share} ${s.shareArc}`}>
              <div className={s.ring} />
              <div className={s.shareTop}><img src="/logo.svg" alt="" />CashPay</div>
              <div><div className={s.shareLbl}>TIP SENT</div><div className={s.shareAmt}>$20.00</div></div>
              <div className={s.shareFoot}><span className={s.sharePill}>Send money like a message</span><span className={s.shareNet}><i><img src="/arc-icon.png" alt="" /></i>Paid on Arc</span></div>
            </div>
          </R>
          <R d={1}>
            <div className={`${s.share} ${s.shareTempo}`}>
              <div className={s.ring} />
              <div className={s.shareTop}><img src="/logo.svg" alt="" />CashPay</div>
              <div><div className={s.shareLbl}>TIP FOR @SARAH</div><div className={s.shareAmt}>$20.00</div></div>
              <div className={s.shareFoot}><span className={s.sharePill}>Claim it in seconds</span><span className={s.shareNet}>Paid on Tempo</span></div>
            </div>
          </R>
        </div>
      </div></section>

      <section className={s.sec}><div className={s.wrap}>
        <div className={s.split}>
          <R>
            <p className={s.kicker}>Bulk Send</p>
            <h2 className={s.h2}>Pay a whole community at once.</h2>
            <p className={s.sub}>Pay up to 20 people from one screen, with one signature and one network fee. Add usernames, emails or X handles, and a note for each person.</p>
            <p className={s.note}>Bulk Send works on both Arc and Tempo.</p>
          </R>
          <R d={1}>
            <div className={s.list}>
              {bulk.map(([a, n, v]) => (
                <div className={s.li} key={n}><span className={s.who}><span className={s.av}>{a}</span>{n}</span><b>{v}</b></div>
              ))}
              <div className={s.sum}><span>4 people</span><span>$30.00</span></div>
            </div>
          </R>
        </div>
      </div></section>

      <section className={s.sec} id="networks"><div className={s.wrap}>
        <R><p className={s.kicker}>Networks</p><h2 className={s.h2}>Arc-first. Tempo supported.</h2><p className={s.sub}>CashPay runs on Arc by default, where USDC pays the network fee, and also supports Tempo. Switch networks any time from your dashboard.</p></R>
        <div className={s.nets}>
          <R d={0} className={s.cell}>
            <div className={`${s.net} ${s.netArc}`}>
              <div className={s.netHead}><span className={s.netLogo}><img src="/arc-icon.png" alt="" /></span><div><h3>Arc</h3><span className={`${s.badge} ${s.bArc}`}>Default network</span></div></div>
              <ul className={s.ul}>
                <li><Tick />USDC pays the network fee</li>
                <li><Tick />Pay usernames, wallets, emails and X handles</li>
                <li><Tick />Balances, dashboard and activity</li>
                <li><Tick />Claim links, with a refund after 15 days if unclaimed</li>
                <li><Tick />Bulk Send: up to 20 people, one transaction</li>
              </ul>
            </div>
          </R>
          <R d={1} className={s.cell}>
            <div className={`${s.net} ${s.netTempo}`}>
              <div className={s.netHead}><span className={s.netLogo}><img src="/tempo-icon.svg" alt="" /></span><div><h3>Tempo</h3><span className={`${s.badge} ${s.bTempo}`}>Fully supported</span></div></div>
              <ul className={s.ul}>
                <li><Tick />Email and X payments with claim links</li>
                <li><Tick />Bulk Send: up to 20 people, one signature</li>
                <li><Tick />Refund after 15 days if unclaimed</li>
                <li><Tick />TIP-20 stablecoins: USDT, USDC.e, OUSD, pathUSD</li>
              </ul>
            </div>
          </R>
        </div>
      </div></section>

      <section className={s.sec}><div className={s.wrap}>
        <R><p className={s.kicker}>Roadmap</p><h2 className={s.h2}>What’s coming next.</h2><p className={s.sub}>These are on our roadmap and are not live yet.</p></R>
        <div className={`${s.grid} ${s.g3}`}>
          <R d={0} className={s.cell}><div className={s.card}><div className={s.ico}><WhatsAppIcon size={22} /></div><h3>WhatsApp</h3><p>Send, receive and manage stablecoin payments inside WhatsApp.</p><span className={s.tag}>Soon</span></div></R>
          <R d={1} className={s.cell}><div className={s.card}><div className={s.ico}><TelegramIcon size={22} /></div><h3>Telegram</h3><p>Pay people and share payment links without leaving Telegram.</p><span className={s.tag}>Soon</span></div></R>
          <R d={2} className={s.cell}><div className={s.card}><div className={s.ico}><Ic><path d="M3 10 12 4l9 6" /><path d="M5 10v8M9 10v8M15 10v8M19 10v8M3 20h18" /></Ic></div><h3>Cash out to your local bank</h3><p>Withdraw to a local bank account in your own currency, in more and more countries.</p><span className={s.tag}>Soon</span></div></R>
        </div>
      </div></section>

      <section className={s.sec}><div className={s.wrap}>
        <R><p className={s.kicker}>Use cases</p><h2 className={s.h2}>Made for real life.</h2></R>
        <div className={s.marq} aria-hidden="true"><div className={s.mtrack}>{[...uses, ...uses].map((u, i) => <span className={s.chip} key={i}>{u}</span>)}</div></div>
      </div></section>

      <section className={s.sec} id="how"><div className={s.wrap}>
        <R><p className={s.kicker}>How it works</p><h2 className={s.h2}>Five steps. No crypto knowledge.</h2></R>
        <div className={`${s.grid} ${s.g5}`}>
          {steps.map(([n, t, d], i) => (
            <R key={n} d={i} className={s.cell}><div className={s.card}><div className={s.num}>{n}</div><h3>{t}</h3><p>{d}</p></div></R>
          ))}
        </div>
      </div></section>

      <div className={s.wrap}>
        <R className={s.final}>
          <h2 className={s.h2}>Your money. Your people.<br />One simple payment layer.</h2>
          <a className={`${s.btn} ${s.finalBtn}`} href="/login">Start Sending</a>
        </R>
        <footer className={s.foot}>
          <span>© CashPay</span>
          <a className={s.xbtn} href="https://x.com/CashPay_" target="_blank" rel="noreferrer" aria-label="CashPay on X"><XIcon /></a>
          <span>Built on Arc &amp; Tempo</span>
        </footer>
      </div>
    </main>
  );
}
