import { NextRequest, NextResponse } from "next/server";
import { query, queryOne, transaction } from "@db/index";
import { requireApiSession } from "@/lib/api";

export async function GET(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff", "customer"]);
  if ("error" in auth) return auth.error;

  const saleId = req.nextUrl.searchParams.get("id");
  if (saleId) {
    const sale = await queryOne(
      `SELECT s.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email, c.address AS customer_address
       FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id
       WHERE s.id = ?`,
      [Number(saleId)]
    );
    if (!sale) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    if (auth.session.role === "customer" && (sale as { customer_id: number }).customer_id !== auth.session.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const items = await query(
      `SELECT si.*, m.name AS medicine_name, m.hsn_code, m.gst_percent, b.batch_no, b.expiry_date
       FROM sales_items si
       LEFT JOIN medicines m ON m.id = si.medicine_id
       LEFT JOIN batches b ON b.id = si.batch_id
       WHERE si.sale_id = ?`,
      [Number(saleId)]
    );
    return NextResponse.json({ sale, items });
  }

  const isCust = auth.session.role === "customer";
  const sales = isCust
    ? await query(
        `SELECT s.*, c.name AS customer_name FROM sales s
         LEFT JOIN customers c ON c.id = s.customer_id
         WHERE s.customer_id = ? ORDER BY s.id DESC`,
        [auth.session.id]
      )
    : await query(
        `SELECT s.*, c.name AS customer_name, c.phone AS customer_phone FROM sales s
         LEFT JOIN customers c ON c.id = s.customer_id
         ORDER BY s.id DESC`
      );
  return NextResponse.json({ sales });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json({ error: "Cart is empty." }, { status: 400 });
  }

  try {
    const saleId = await transaction(async (conn) => {
      let sub = 0;
      let gstAmt = 0;
      let inclTotal = 0;

      const resolved: { medicine_id: number; batch_id: number; qty: number; mrp: number; price: number }[] = [];

      for (const item of items) {
        const batchId = Number(item.batch_id);
        const qty = Math.max(1, Number(item.qty || 1));

        const [bRows] = await conn.query(
          `SELECT b.id, b.medicine_id, b.quantity, b.mrp, b.expiry_date, m.name AS med_name, m.gst_percent
           FROM batches b
           JOIN medicines m ON m.id = b.medicine_id
           WHERE b.id = ? FOR UPDATE`,
          [batchId]
        );
        const batch = (bRows as {
          id: number;
          medicine_id: number;
          quantity: number;
          mrp: number;
          expiry_date: string;
          med_name: string;
          gst_percent: number;
        }[])[0];

        if (!batch) throw new Error("Batch not found.");
        if (batch.expiry_date && batch.expiry_date < new Date().toISOString().slice(0, 10)) {
          throw new Error(`${batch.med_name} is expired.`);
        }
        if (batch.quantity < qty) {
          throw new Error(`Insufficient stock for ${batch.med_name}.`);
        }

        const mrp = Number(batch.mrp);
        const price = Math.round(mrp * qty * 100) / 100;
        const gstPct = Number(batch.gst_percent ?? 18);
        const baseAmt = Math.round((price / (1 + gstPct / 100)) * 100) / 100;
        const itemGst = Math.round((price - baseAmt) * 100) / 100;

        sub += baseAmt;
        gstAmt += itemGst;
        inclTotal += price;
        resolved.push({ medicine_id: batch.medicine_id, batch_id: batchId, qty, mrp, price });
      }

      sub = Math.round(sub * 100) / 100;
      gstAmt = Math.round(gstAmt * 100) / 100;
      inclTotal = Math.round(inclTotal * 100) / 100;

      let discAmt = Math.max(0, Number(body.discount_amt || 0));
      const discPct = Math.max(0, Number(body.discount_pct || 0));
      if (discPct > 0) {
        discAmt = Math.round(inclTotal * (discPct / 100) * 100) / 100;
      }
      discAmt = Math.min(discAmt, inclTotal);
      const grand = Math.max(0, Math.round((inclTotal - discAmt) * 100) / 100);

      const [res] = await conn.execute(
        `INSERT INTO sales (customer_id, sale_date, total_amount, gst_amount, discount_amount, discount_id, grand_total, payment_method, upi_ref, cheque_no, cheque_bank, cheque_date, created_by, created_at)
         VALUES (?, CURDATE(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          body.customer_id ? Number(body.customer_id) : null,
          sub,
          gstAmt,
          discAmt,
          body.discount_id ? Number(body.discount_id) : null,
          grand,
          String(body.payment_method || "cash"),
          String(body.upi_ref || ""),
          String(body.cheque_no || ""),
          String(body.cheque_bank || ""),
          body.cheque_date || null,
          auth.session.id,
        ]
      );
      const id = (res as { insertId: number }).insertId;

      for (const r of resolved) {
        await conn.execute(
          `INSERT INTO sales_items (sale_id, medicine_id, batch_id, quantity, mrp, price) VALUES (?, ?, ?, ?, ?, ?)`,
          [id, r.medicine_id, r.batch_id, r.qty, r.mrp, r.price]
        );
        await conn.execute("UPDATE batches SET quantity = quantity - ?, updated_at = NOW() WHERE id = ?", [
          r.qty,
          r.batch_id,
        ]);
      }

      return id;
    });

    return NextResponse.json({ ok: true, id: saleId });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to finalize sale." },
      { status: 400 }
    );
  }
}
