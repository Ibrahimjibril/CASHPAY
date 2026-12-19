import { notFound } from "next/navigation";
import { sql } from "@/lib/db";

export const dynamic = "force-dynamic";

export default async function Shared({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!/^[0-9a-fA-F-]{36}$/.test(id)) notFound();
  const rows = await sql`select p.amount, p.memo, p.status, p.network, u.username from payments p join users u on u.id = p.sender_id where p.id = ${id}`;
  const p = rows[0];
  if (!p || p.status === "FAILED" || p.status === "MISMATCH") notFound();
  const tip = String(p.memo || "").startsWith("Tip");
  return (
    <main className="wrap center">
      <a className="brand" href="/"><img src="/logo.svg" alt="" />CashPay</a>
      <p className="pill">{tip ? "TIP SENT" : "MONEY SENT"}</p>
      <div className="amt">${Number(p.amount).toFixed(2)}</div>
      <p className="small">From @{p.username} · Paid on {p.network === "arc" ? "Arc" : "Tempo"}</p>
      {p.memo && <p className="lead">“{p.memo}”</p>}
      <div className="cta"><a className="btn primary" href="/login">Send money like a message</a></div>
    </main>
  );
}
