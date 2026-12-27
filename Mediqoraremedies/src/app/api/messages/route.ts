import { NextRequest, NextResponse } from "next/server";
import { query, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";

export async function GET(req: NextRequest) {
  const channel = req.nextUrl.searchParams.get("channel") || "patient";

  if (channel === "supplier") {
    const auth = await requireApiSession(["admin", "staff", "supplier"]);
    if ("error" in auth) return auth.error;
    const isSup = auth.session.role === "supplier";
    const messages = isSup
      ? await query("SELECT * FROM supplier_messages WHERE supplier_id = ? ORDER BY id DESC", [
          auth.session.supplierId || 0,
        ])
      : await query("SELECT * FROM supplier_messages ORDER BY id DESC");
    return NextResponse.json({ messages });
  }

  const auth = await requireApiSession(["admin", "staff", "customer"]);
  if ("error" in auth) return auth.error;
  const isCust = auth.session.role === "customer";
  const messages = isCust
    ? await query("SELECT * FROM patient_messages WHERE customer_id = ? ORDER BY id DESC", [auth.session.id])
    : await query(
        `SELECT pm.*, c.name AS customer_name, c.phone AS customer_phone
         FROM patient_messages pm LEFT JOIN customers c ON c.id = pm.customer_id
         ORDER BY pm.id DESC`
      );
  return NextResponse.json({ messages });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const channel = body.channel || "patient";

  if (channel === "supplier") {
    const auth = await requireApiSession(["supplier", "admin"]);
    if ("error" in auth) return auth.error;
    await execute(
      `INSERT INTO supplier_messages (supplier_id, supplier_name, subject, message, direction, status, created_at)
       VALUES (?, ?, ?, ?, 'in', 'unread', NOW())`,
      [
        auth.session.supplierId || Number(body.supplier_id || 0),
        auth.session.name,
        String(body.subject || "Supplier Message"),
        String(body.message || ""),
      ]
    );
    return NextResponse.json({ ok: true });
  }

  const auth = await requireApiSession(["admin", "staff", "customer"]);
  if ("error" in auth) return auth.error;

  const isCust = auth.session.role === "customer";
  const custId = isCust ? auth.session.id : Number(body.customer_id);
  const direction = isCust ? "in" : "out";

  await execute(
    `INSERT INTO patient_messages (customer_id, direction, message, is_read, created_by, created_at)
     VALUES (?, ?, ?, 0, ?, NOW())`,
    [custId, direction, String(body.message || ""), auth.session.id]
  );
  return NextResponse.json({ ok: true });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  const id = Number(body.id);
  const reply = String(body.reply || "").trim();
  if (!id || !reply) {
    return NextResponse.json({ error: "Message ID and reply are required." }, { status: 400 });
  }
  await execute(
    "UPDATE supplier_messages SET reply = ?, replied_at = NOW(), status = 'replied' WHERE id = ?",
    [reply, id]
  );
  return NextResponse.json({ ok: true });
}
