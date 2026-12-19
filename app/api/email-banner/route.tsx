import { ImageResponse } from "next/og";
import { sql } from "@/lib/db";
import { THEME, badge, cardNet, decor, logo, type CardNet } from "@/lib/cardtheme";

export const runtime = "nodejs";

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get("id") || "";
  let amount = "0.00";
  let label = "YOU RECEIVED MONEY";
  let from = "";
  let memo = "";
  let net: CardNet = "arc";
  if (/^[0-9a-fA-F-]{36}$/.test(id)) {
    const rows = await sql`
      select p.amount, p.memo, p.recipient_x, p.network, u.username
      from payments p join users u on u.id = p.sender_id
      where p.id = ${id}`;
    const p = rows[0];
    if (p) {
      net = cardNet(p.network);
      amount = Number(p.amount).toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 4 });
      label = p.recipient_x ? "TIP FOR @" + String(p.recipient_x).toUpperCase() : "YOU RECEIVED MONEY";
      from = "From @" + p.username;
      memo = p.memo ? "“" + String(p.memo).slice(0, 60) + "”" : "";
    }
  }
  const T = THEME[net];

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: T.bg, color: "#ffffff" }}>
        {decor(net)}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 60 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            {logo(76)}
            <div style={{ display: "flex", fontSize: 46, fontWeight: 800, marginLeft: 20 }}>CashPay</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 30, fontWeight: 800, letterSpacing: 5, color: T.label }}>{label}</div>
            <div style={{ display: "flex", fontSize: 176, fontWeight: 800, lineHeight: 1.05 }}>{"$" + amount}</div>
            <div style={{ display: "flex", fontSize: 38 }}>{from}</div>
            <div style={{ display: "flex", fontSize: 30, opacity: 0.85, marginTop: 6 }}>{memo}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", background: T.pillBg, color: T.pillFg, fontSize: 30, fontWeight: 800, padding: "14px 30px", borderRadius: 999 }}>Claim it in seconds</div>
            {badge(net, 28)}
          </div>
        </div>
      </div>
    ),
    { width: 1200, height: 600, headers: { "cache-control": "public, max-age=3600" } }
  );
}
