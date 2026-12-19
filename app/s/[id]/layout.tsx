import type { Metadata } from "next";
import { sql } from "@/lib/db";

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }): Promise<Metadata> {
  const base = new URL(process.env.NEXT_PUBLIC_APP_URL || "https://www.cashpayt.xyz");
  const { id } = await params;
  let title = "Money sent on CashPay";
  let description = "Send money like a message. Money for the social internet.";
  if (/^[0-9a-fA-F-]{36}$/.test(id)) {
    const rows = await sql`select p.amount, p.memo, p.network, u.username from payments p join users u on u.id = p.sender_id where p.id = ${id}`;
    const p = rows[0];
    if (p) {
      const amount = Number(p.amount).toFixed(2);
      const net = p.network === "arc" ? "Arc" : "Tempo";
      title = String(p.memo || "").startsWith("Tip") ? `$${amount} tip sent on CashPay` : `$${amount} sent on CashPay`;
      description = `@${p.username} paid on ${net} with CashPay. Send money like a message.`;
    }
  }
  return {
    metadataBase: base,
    title,
    description,
    openGraph: { title, description, type: "website" },
    twitter: { card: "summary_large_image", title, description },
  };
}

export default function ShareLayout({ children }: { children: React.ReactNode }) {
  return <>{children}</>;
}
