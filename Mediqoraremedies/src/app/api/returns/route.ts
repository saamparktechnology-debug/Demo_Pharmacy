import { NextRequest, NextResponse } from "next/server";
import { query, queryOne, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";

export async function GET() {
  const auth = await requireApiSession(["admin", "staff", "customer"]);
  if ("error" in auth) return auth.error;

  const isCust = auth.session.role === "customer";
  const returns = isCust
    ? await query(
        `SELECT r.*, c.name AS customer_name FROM \`returns\` r
         LEFT JOIN customers c ON c.id = r.customer_id
         WHERE r.customer_id = ? ORDER BY r.id DESC`,
        [auth.session.id]
      )
    : await query(
        `SELECT r.*, c.name AS customer_name FROM \`returns\` r
         LEFT JOIN customers c ON c.id = r.customer_id
         ORDER BY r.id DESC`
      );
  return NextResponse.json({ returns });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff", "customer"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const saleId = Number(body.sale_id);
  const sale = await queryOne<{ id: number; customer_id: number | null; grand_total: number }>(
    "SELECT id, customer_id, grand_total FROM sales WHERE id = ?",
    [saleId]
  );
  if (!sale) return NextResponse.json({ error: "Sale not found." }, { status: 404 });

  if (auth.session.role === "customer" && sale.customer_id !== auth.session.id) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const refund = Math.min(Number(body.refund_amount || sale.grand_total), Number(sale.grand_total));
  const res = await execute(
    `INSERT INTO \`returns\` (sale_id, reason, refund_amount, status, requested_by, customer_id, created_by, created_at, updated_at)
     VALUES (?, ?, ?, 'pending', ?, ?, ?, NOW(), NOW())`,
    [saleId, String(body.reason || ""), refund, auth.session.role, sale.customer_id, auth.session.id]
  );
  return NextResponse.json({ ok: true, id: res.insertId });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const status = ["pending", "processed", "rejected"].includes(body.status) ? body.status : "pending";
  await execute("UPDATE `returns` SET status=?, updated_at=NOW() WHERE id=?", [status, Number(body.id)]);
  return NextResponse.json({ ok: true });
}
