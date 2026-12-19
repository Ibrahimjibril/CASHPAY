import { ImageResponse } from "next/og";
import { sql } from "@/lib/db";
import { THEME, badge, cardNet, decor, logo, type CardNet } from "@/lib/cardtheme";

export const alt = "CashPay tips";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default async function Image({ params }: { params: Promise<{ hash: string }> }) {
  const { hash } = await params;
  let total = "0.00";
  let n = 0;
  let from = "";
  let handles: string[] = [];
  let net: CardNet = "tempo";
  if (/^0x[0-9a-fA-F]{64}$/.test(hash)) {
    const rows = await sql`
      select p.amount, p.recipient_x, p.network, u.username
      from payments p join users u on u.id = p.sender_id
      where p.tx_hash = ${hash.toLowerCase()} order by p.leg`;
    if (rows.length) {
      net = cardNet(rows[0].network);
      total = rows.reduce((a: number, r: any) => a + Number(r.amount), 0).toFixed(2);
      n = rows.length;
      from = "From @" + rows[0].username;
      handles = rows.filter((r: any) => r.recipient_x).map((r: any) => "@" + r.recipient_x);
    }
  }
  const T = THEME[net];
  const shown = handles.slice(0, 10);
  const more = handles.length - shown.length;

  return new ImageResponse(
    (
      <div style={{ width: "100%", height: "100%", display: "flex", position: "relative", overflow: "hidden", background: T.bg, color: "#ffffff" }}>
        {decor(net)}
        <div style={{ display: "flex", flexDirection: "column", justifyContent: "space-between", width: "100%", height: "100%", padding: 54 }}>
          <div style={{ display: "flex", alignItems: "center" }}>
            {logo(68)}
            <div style={{ display: "flex", fontSize: 42, fontWeight: 800, marginLeft: 18 }}>CashPay</div>
          </div>
          <div style={{ display: "flex", flexDirection: "column" }}>
            <div style={{ display: "flex", fontSize: 28, fontWeight: 800, letterSpacing: 4, color: T.label }}>{`TIPS FOR ${n} PEOPLE`}</div>
            <div style={{ display: "flex", fontSize: 128, fontWeight: 800, lineHeight: 1.05 }}>{"$" + total}</div>
            <div style={{ display: "flex", fontSize: 32, marginBottom: 14 }}>{from}</div>
            <div style={{ display: "flex", flexWrap: "wrap" }}>
              {shown.map((h) => (
                <div key={h} style={{ display: "flex", background: T.chip, padding: "8px 18px", borderRadius: 999, fontSize: 26, fontWeight: 700, margin: "0 10px 10px 0" }}>{h}</div>
              ))}
              {more > 0 && <div style={{ display: "flex", background: T.pillBg, color: T.pillFg, padding: "8px 18px", borderRadius: 999, fontSize: 26, fontWeight: 800, margin: "0 10px 10px 0" }}>{`+${more} more`}</div>}
            </div>
          </div>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
            <div style={{ display: "flex", background: T.pillBg, color: T.pillFg, fontSize: 28, fontWeight: 800, padding: "12px 28px", borderRadius: 999 }}>Connect X to claim yours</div>
            {badge(net, 26)}
          </div>
        </div>
      </div>
    ),
    { ...size }
  );
}
