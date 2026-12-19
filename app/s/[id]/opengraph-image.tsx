import { ImageResponse } from "next/og";
import { sql } from "@/lib/db";
import { THEME, badge, cardNet, decor, logo, type CardNet } from "@/lib/cardtheme";

export const alt = "CashPay payment";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let amount = "0.00";
  let label = "MONEY SENT";
  let from = "";
  let to = "";
  let memo = "";
  let net: CardNet = "arc";
  if (/^[0-9a-fA-F-]{36}$/.test(id)) {
    const rows = await sql`
      select p.amount, p.memo, p.network, su.username as sender, ru.username as recipient
      from payments p join users su on su.id = p.sender_id
      left join users ru on lower(ru.wallet_address) = p.recipient_address
      where p.id = ${id}`;
    const p = rows[0];
    if (p) {
      net = cardNet(p.network);
      amount = Number(p.amount).toFixed(2);
      label = String(p.memo || "").startsWith("Tip") ? "TIP SENT" : "MONEY SENT";
      from = "From @" + p.sender;
      to = p.recipient ? "To @" + p.recipient : "";
      memo = p.memo ? "“" + String(p.memo).slice(0, 80) + "”" : "";
    }
  }
  const T = THEME[net];
  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: T.bg, color: "#ffffff" }}>
        {decor(net)}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 64 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            {logo(72)}
            <div style={{ display: "flex", fontSize: 44, fontWeight: 800, marginLeft: 20 }}>CashPay</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 34, fontWeight: 800, letterSpacing: 4, color: T.label }}>{label}</div>
            <div style={{ display: "flex", fontSize: 200, fontWeight: 900, lineHeight: 1.05 }}>{"$" + amount}</div>
            <div style={{ display: "flex", fontSize: 40 }}>{to ? from + "  →  " + to.replace("To ", "") : from}</div>
            <div style={{ display: "flex", fontSize: 34, opacity: 0.85, marginTop: 8 }}>{memo}</div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", background: T.pillBg, color: T.pillFg, fontSize: 32, fontWeight: 800, padding: "14px 28px", borderRadius: 999 }}>Send money like a message</div>
            {badge(net, 30)}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
