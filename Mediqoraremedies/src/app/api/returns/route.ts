import { NextRequest, NextResponse } from "next/server";
import { query, queryOne, execute, transaction } from "@db/index";
import { requireApiSession } from "@/lib/api";
import { getStoreMeta, safeSendMail, returnNotificationTemplate } from "@/lib/mail-templates";
import { invNo } from "@/lib/format";

export async function GET() {
  const auth = await requireApiSession(["admin", "staff", "customer"]);
  if ("error" in auth) return auth.error;

  const isCust = auth.session.role === "customer";
  const returns = isCust
    ? await query(
        `SELECT r.*, c.name AS customer_name, c.phone AS customer_phone FROM \`returns\` r
         LEFT JOIN customers c ON c.id = r.customer_id
         WHERE r.customer_id = ? ORDER BY r.id DESC`,
        [auth.session.id]
      )
    : await query(
        `SELECT r.*, c.name AS customer_name, c.phone AS customer_phone FROM \`returns\` r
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

  const isStaff = auth.session.role === "admin" || auth.session.role === "staff";
  const status = isStaff && body.status === "processed" ? "processed" : "pending";
  const returnToStock = Boolean(body.return_to_stock);
  const items = Array.isArray(body.items) ? body.items : [];
  const refund = Math.min(Math.max(0, Number(body.refund_amount ?? sale.grand_total)), Number(sale.grand_total));

  const retId = await transaction(async (conn) => {
    const [res] = await conn.execute(
      `INSERT INTO \`returns\` (sale_id, reason, refund_amount, status, stock_adjusted, requested_by, customer_id, created_by, created_at, updated_at)
       VALUES (?, ?, ?, ?, 0, ?, ?, ?, NOW(), NOW())`,
      [
        saleId,
        String(body.reason || ""),
        refund,
        status,
        auth.session.role,
        sale.customer_id,
        auth.session.id,
      ]
    );
    const id = (res as { insertId: number }).insertId;

    let anyRestocked = false;
    for (const it of items) {
      const siId = Number(it.sale_item_id);
      const qty = Math.max(0, Number(it.quantity || 0));
      if (!siId || qty <= 0) continue;

      const [siRows] = await conn.query(
        "SELECT id, batch_id, quantity, mrp FROM sales_items WHERE id = ? AND sale_id = ? LIMIT 1",
        [siId, saleId]
      );
      const si = (siRows as { id: number; batch_id: number; quantity: number; mrp: number }[])[0];
      if (!si) continue;

      const retQty = Math.min(qty, Number(si.quantity));
      const price = Math.round(Number(si.mrp) * retQty * 100) / 100;
      await conn.execute(
        "INSERT INTO return_items (return_id, sale_item_id, quantity, price) VALUES (?, ?, ?, ?)",
        [id, si.id, retQty, price]
      );
      if (status === "processed" && returnToStock) {
        const restockQty = Math.min(retQty, Math.max(0, Number(it.restock_qty ?? retQty)));
        if (restockQty > 0) {
          await conn.execute("UPDATE batches SET quantity = quantity + ?, updated_at = NOW() WHERE id = ?", [
            restockQty,
            si.batch_id,
          ]);
          anyRestocked = true;
        }
      }
    }

    if (anyRestocked) {
      await conn.execute("UPDATE \`returns\` SET stock_adjusted = 1 WHERE id = ?", [id]);
    }

    return id;
  });

  const [store, cust] = await Promise.all([
    getStoreMeta(),
    sale.customer_id
      ? queryOne<{ name: string; email: string }>("SELECT name, email FROM customers WHERE id = ?", [sale.customer_id])
      : Promise.resolve(null),
  ]);
  const invCode = invNo(saleId);
  if (auth.session.role === "customer") {
    await safeSendMail(
      store.store_email,
      `${store.store_name} — New Return Request RET-${retId} (${invCode})`,
      returnNotificationTemplate({
        store,
        badge: "New Return Request",
        title: `Customer Requested Return RET-${retId}`,
        returnId: retId,
        invoiceNo: invCode,
        customerName: cust?.name || "Customer",
        refundAmount: refund,
        status: "pending",
        reason: String(body.reason || ""),
        ctaPath: "/returns",
      })
    );
  } else if (cust?.email) {
    await safeSendMail(
      cust.email,
      `${store.store_name} — Return RET-${retId} Processed`,
      returnNotificationTemplate({
        store,
        badge: "Return Update",
        title: `Return RET-${retId} (${invCode})`,
        returnId: retId,
        invoiceNo: invCode,
        customerName: cust.name,
        refundAmount: refund,
        status,
        reason: String(body.reason || ""),
        ctaPath: "/customer/returns",
      })
    );
  }

  return NextResponse.json({ ok: true, id: retId });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const id = Number(body.id);
  const status = ["pending", "processed", "rejected"].includes(body.status) ? body.status : "pending";
  const returnToStock = body.return_to_stock === undefined ? true : Boolean(body.return_to_stock);
  const items = Array.isArray(body.items) ? body.items : [];

  await transaction(async (conn) => {
    const [rRows] = await conn.query("SELECT id, sale_id, status, stock_adjusted FROM `returns` WHERE id = ? FOR UPDATE", [id]);
    const ret = (rRows as { id: number; sale_id: number; status: string; stock_adjusted: number }[])[0];
    if (!ret) return;

    if (status === "processed" && !ret.stock_adjusted && returnToStock) {
      let anyRestocked = false;
      if (items.length > 0) {
        for (const it of items) {
          const siId = Number(it.sale_item_id);
          const reqRestock = Math.max(0, Number(it.restock_qty || 0));
          if (!siId || reqRestock <= 0) continue;
          const [siRows] = await conn.query(
            "SELECT id, batch_id, quantity FROM sales_items WHERE id = ? AND sale_id = ? LIMIT 1",
            [siId, ret.sale_id]
          );
          const si = (siRows as { id: number; batch_id: number; quantity: number }[])[0];
          if (!si) continue;
          const restockQty = Math.min(reqRestock, Number(si.quantity));
          if (restockQty > 0) {
            await conn.execute("UPDATE batches SET quantity = quantity + ?, updated_at = NOW() WHERE id = ?", [
              restockQty,
              si.batch_id,
            ]);
            anyRestocked = true;
          }
        }
      } else {
        const [riRows] = await conn.query(
          `SELECT ri.quantity, si.batch_id
           FROM return_items ri
           JOIN sales_items si ON si.id = ri.sale_item_id
           WHERE ri.return_id = ?`,
          [id]
        );
        for (const ri of riRows as { quantity: number; batch_id: number }[]) {
          await conn.execute("UPDATE batches SET quantity = quantity + ?, updated_at = NOW() WHERE id = ?", [
            ri.quantity,
            ri.batch_id,
          ]);
          anyRestocked = true;
        }
      }
      await conn.execute("UPDATE `returns` SET status=?, stock_adjusted=?, updated_at=NOW() WHERE id=?", [
        status,
        anyRestocked ? 1 : 0,
        id,
      ]);
    } else {
      await conn.execute("UPDATE `returns` SET status=?, updated_at=NOW() WHERE id=?", [status, id]);
    }
  });

  const retInfo = await queryOne<{ sale_id: number; refund_amount: number; reason: string; customer_name: string | null; customer_email: string | null }>(
    `SELECT r.sale_id, r.refund_amount, r.reason, c.name AS customer_name, c.email AS customer_email
     FROM \`returns\` r LEFT JOIN customers c ON c.id = r.customer_id WHERE r.id = ? LIMIT 1`,
    [id]
  );
  if (retInfo?.customer_email && (status === "processed" || status === "rejected")) {
    const store = await getStoreMeta();
    const invCode = invNo(retInfo.sale_id);
    await safeSendMail(
      retInfo.customer_email,
      `${store.store_name} — Return RET-${id} ${status === "processed" ? "Approved" : "Rejected"}`,
      returnNotificationTemplate({
        store,
        badge: `Return ${status === "processed" ? "Approved" : "Rejected"}`,
        title: `Your Return Request RET-${id} Was ${status === "processed" ? "Approved" : "Rejected"}`,
        returnId: id,
        invoiceNo: invCode,
        customerName: retInfo.customer_name || "Customer",
        refundAmount: Number(retInfo.refund_amount || 0),
        status,
        reason: retInfo.reason || "",
        ctaPath: "/customer/returns",
      })
    );
  }

  return NextResponse.json({ ok: true });
}
