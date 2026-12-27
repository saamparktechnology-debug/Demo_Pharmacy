import { NextRequest, NextResponse } from "next/server";
import { query, queryOne, execute, transaction } from "@db/index";
import { requireApiSession } from "@/lib/api";

export async function GET(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;

  const medicineId = req.nextUrl.searchParams.get("medicine_id");
  const activeOnly = req.nextUrl.searchParams.get("active") === "1";

  let sql = `SELECT b.*, m.name AS medicine_name, m.gst_percent, m.hsn_code, m.rack_location, s.name AS supplier_name
             FROM batches b
             LEFT JOIN medicines m ON m.id = b.medicine_id
             LEFT JOIN suppliers s ON s.id = b.supplier_id`;
  const params: unknown[] = [];
  const conds: string[] = [];

  if (medicineId) {
    conds.push("b.medicine_id = ?");
    params.push(Number(medicineId));
  }
  if (activeOnly) {
    conds.push("b.quantity > 0 AND b.expiry_date >= CURDATE()");
  }
  if (conds.length > 0) sql += " WHERE " + conds.join(" AND ");
  sql += activeOnly ? " ORDER BY m.name ASC, b.expiry_date ASC" : " ORDER BY b.id DESC";

  const [batches, adjustments] = await Promise.all([
    query(sql, params),
    query(
      `SELECT sa.*, m.name AS medicine_name, b.batch_no
       FROM stock_adjustments sa
       LEFT JOIN medicines m ON m.id = sa.medicine_id
       LEFT JOIN batches b ON b.id = sa.batch_id
       ORDER BY sa.id DESC LIMIT 50`
    ),
  ]);

  return NextResponse.json({ batches, adjustments });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();

  if (body.action === "adjust") {
    const batchId = Number(body.batch_id);
    const type = body.type === "add" ? "add" : "deduct";
    const qty = Math.max(1, Number(body.quantity || 0));
    const reason = String(body.reason || "").trim();

    if (!batchId || !qty) {
      return NextResponse.json({ error: "Batch and quantity are required." }, { status: 400 });
    }

    await transaction(async (conn) => {
      const [rows] = await conn.query("SELECT id, medicine_id, quantity FROM batches WHERE id = ? FOR UPDATE", [batchId]);
      const batch = (rows as { id: number; medicine_id: number; quantity: number }[])[0];
      if (!batch) throw new Error("Batch not found");

      const oldQty = Number(batch.quantity);
      const newQty = type === "add" ? oldQty + qty : Math.max(0, oldQty - qty);
      await conn.execute("UPDATE batches SET quantity = ?, updated_at = NOW() WHERE id = ?", [newQty, batchId]);
      await conn.execute(
        `INSERT INTO stock_adjustments (batch_id, medicine_id, type, quantity, reason, old_qty, new_qty, user_id, created_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [batchId, batch.medicine_id, type, qty, reason, oldQty, newQty, auth.session.id]
      );
    });
    return NextResponse.json({ ok: true });
  }

  const res = await execute(
    `INSERT INTO batches (medicine_id, batch_no, mfg_date, expiry_date, quantity, purchase_price, mrp, supplier_id, strip_qty, packing_type, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      Number(body.medicine_id),
      String(body.batch_no || "").trim(),
      body.mfg_date || null,
      body.expiry_date || null,
      Math.max(0, Number(body.quantity || 0)),
      Number(body.purchase_price || 0),
      Number(body.mrp || 0),
      body.supplier_id ? Number(body.supplier_id) : null,
      Math.max(1, Number(body.strip_qty || 1)),
      String(body.packing_type || "Strip"),
    ]
  );
  return NextResponse.json({ ok: true, id: res.insertId });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  const id = Number(body.id);
  if (!id) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  await execute(
    `UPDATE batches SET medicine_id=?, batch_no=?, mfg_date=?, expiry_date=?, quantity=?, purchase_price=?, mrp=?, supplier_id=?, strip_qty=?, packing_type=?, updated_at=NOW()
     WHERE id=?`,
    [
      Number(body.medicine_id),
      String(body.batch_no || "").trim(),
      body.mfg_date || null,
      body.expiry_date || null,
      Math.max(0, Number(body.quantity || 0)),
      Number(body.purchase_price || 0),
      Number(body.mrp || 0),
      body.supplier_id ? Number(body.supplier_id) : null,
      Math.max(1, Number(body.strip_qty || 1)),
      String(body.packing_type || "Strip"),
      id,
    ]
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  const id = Number(req.nextUrl.searchParams.get("id"));
  const existing = await queryOne("SELECT id FROM batches WHERE id = ?", [id]);
  if (!existing) return NextResponse.json({ error: "Batch not found" }, { status: 404 });
  await execute("DELETE FROM batches WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
