import { NextResponse } from "next/server";
import { z } from "zod";
import { sql } from "@/lib/db";
import { getUserId } from "@/lib/auth";
import { getReceipt, matchesTransfer, sleep } from "@/lib/tempo";
import { parseUnits6 } from "@/lib/money";
import { NETWORKS, explorerTxUrl, tokenByAddressOn, tokenOn, type NetworkId } from "@/lib/networks";
import { notifyRecipient } from "@/lib/notify";


export const maxDuration = 30;

const UUID = /^[0-9a-fA-F-]{36}$/;
const Body = z.object({
  txHash: z.string().regex(/^0x[0-9a-fA-F]{64}$/),
  to: z.string().regex(/^0x[0-9a-fA-F]{40}$/),
  amount: z.string().max(30),
  memo: z.string().trim().max(140).optional(),
  recipientEmail: z.string().trim().toLowerCase().email().max(120).optional(),
  
  escrowId: z.string().regex(UUID).optional(),
  token: z.string().regex(/^0x[0-9a-fA-F]{40}$/).optional(),
  network: z.enum(["arc", "tempo"]).optional(),
});

async function verify(hash: string, from: string, to: string, units: bigint, token: string, network: NetworkId) {
  for (let i = 0; i < 5; i++) {
    const r = await getReceipt(hash, network).catch(() => null);
    if (r) {
      if (r.status !== "0x1") return "FAILED";
      return matchesTransfer(r, token, from, to, units) ? "CONFIRMED" : "MISMATCH";
    }
    await sleep(1200);
  }
  return "SUBMITTED";
}

export async function POST(req: Request) {
  const userId = await getUserId(req);
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "Please check the payment details." }, { status: 400 });

  const hash = parsed.data.txHash.toLowerCase();
  const to = parsed.data.to.toLowerCase();
  const amount = parsed.data.amount.trim();
  const memo = parsed.data.memo || null;
  let recipientEmail: string | null = parsed.data.recipientEmail ?? null;
  const network: NetworkId = parsed.data.network ?? "tempo";
  if (parsed.data.token && !tokenByAddressOn(network, parsed.data.token)) return NextResponse.json({ error: "Unsupported asset." }, { status: 400 });
  const token = (tokenByAddressOn(network, parsed.data.token) ?? tokenOn(network, NETWORKS[network].defaultToken)!).address.toLowerCase();
  
  const units = parseUnits6(amount);
  if (!units || units <= BigInt(0)) return NextResponse.json({ error: "Invalid amount." }, { status: 400 });

  const me = await sql`select wallet_address from users where id = ${userId}`;
  const from = me[0]?.wallet_address as string | undefined;
  if (!from) return NextResponse.json({ error: "Your wallet isn't ready yet." }, { status: 400 });

  let escrowId: string | null = null;
  let recipientX: string | null = null;
  if (parsed.data.escrowId) {
    const e = await sql`select created_by, handle, address, email from escrows where id = ${parsed.data.escrowId}`;
    if (!e[0] || e[0].created_by !== userId || e[0].address !== to) {
      return NextResponse.json({ error: "Invalid recipient." }, { status: 400 });
    }
    escrowId = parsed.data.escrowId;
    recipientX = e[0].email ? null : e[0].handle;
    if (e[0].email) recipientEmail = e[0].email;
  }

  const explorerUrl = explorerTxUrl(network, hash);
  let id: string;

  const existing = await sql`select id, sender_id, status from payments where tx_hash = ${hash} and network = ${network}`;
  if (existing[0]) {
    if (existing[0].sender_id !== userId) return NextResponse.json({ error: "Not allowed." }, { status: 403 });
    id = existing[0].id;
    if (existing[0].status !== "SUBMITTED") return NextResponse.json({ status: existing[0].status, id, explorerUrl, emailed: false });
  } else {
    const rec = await sql`select id from users where lower(wallet_address) = ${to}`;
    const recipientId = rec[0]?.id ?? null;
    const ins = await sql`
      insert into payments (sender_id, recipient_user_id, recipient_address, recipient_email, recipient_x, escrow_id, token, amount, memo, status, tx_hash, network)
      values (${userId}, ${recipientId}, ${to}, ${recipientEmail}, ${recipientX}, ${escrowId}, ${token}, ${amount}, ${memo}, 'SUBMITTED', ${hash}, ${network})
      on conflict do nothing
      returning id`;
    id = ins[0]?.id ?? (await sql`select id from payments where tx_hash = ${hash} and network = ${network}`)[0]?.id;
  }

  const status = await verify(hash, from, to, units, token, network);
  if (status !== "SUBMITTED") {
    await sql`update payments set status = ${status}, confirmed_at = case when ${status} = 'CONFIRMED' then now() else null end where tx_hash = ${hash} and network = ${network} and leg = 0`;
  }

  let emailed = false;
  if (status === "CONFIRMED" && !escrowId) {
    const n = await notifyRecipient(new URL(req.url).origin, id).catch(() => ({ ok: false }));
    emailed = n.ok;
  }
  
  return NextResponse.json({ status, id, explorerUrl, emailed });
}
