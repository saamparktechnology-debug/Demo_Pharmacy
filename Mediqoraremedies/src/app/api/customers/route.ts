import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";

export async function GET() {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  const customers = await query(
    `SELECT c.id, c.name, c.phone, c.email, c.address, c.dob, c.active, c.verified, c.created_at,
            COUNT(s.id) AS orders_count, COALESCE(SUM(s.grand_total), 0) AS total_spent
     FROM customers c
     LEFT JOIN sales s ON s.customer_id = c.id
     GROUP BY c.id
     ORDER BY c.id DESC`
  );
  return NextResponse.json({ customers });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  const name = String(body.name || "").trim();
  if (!name) return NextResponse.json({ error: "Name is required." }, { status: 400 });

  const pw = body.password ? await bcrypt.hash(String(body.password), 10) : null;
  const res = await execute(
    `INSERT INTO customers (name, phone, email, address, dob, password, active, verified, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, 1, NOW(), NOW())`,
    [name, String(body.phone || ""), String(body.email || ""), String(body.address || ""), body.dob || null, pw]
  );
  return NextResponse.json({ ok: true, id: res.insertId });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff", "customer"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  const id = auth.session.role === "customer" ? auth.session.id : Number(body.id);

  await execute(
    `UPDATE customers SET name=?, phone=?, address=?, dob=?, updated_at=NOW() WHERE id=?`,
    [String(body.name || ""), String(body.phone || ""), String(body.address || ""), body.dob || null, id]
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const id = Number(req.nextUrl.searchParams.get("id"));
  await execute("DELETE FROM customers WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
