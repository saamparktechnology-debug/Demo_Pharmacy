import { NextRequest, NextResponse } from "next/server";
import { query, queryOne, execute, transaction } from "@db/index";
import { requireApiSession } from "@/lib/api";
import { getStoreMeta, safeSendMail, purchaseOrderTemplate } from "@/lib/mail-templates";
import { poNo } from "@/lib/format";

async function ensurePoUnitColumn() {
  const col = await queryOne("SHOW COLUMNS FROM po_items LIKE 'unit'");
  if (!col) {
    await execute("ALTER TABLE po_items ADD COLUMN unit VARCHAR(50) DEFAULT 'Strip' AFTER quantity");
  }
}

export async function GET() {
  const auth = await requireApiSession(["admin", "staff", "supplier"]);
  if ("error" in auth) return auth.error;
  await ensurePoUnitColumn();

  const isSupplier = auth.session.role === "supplier";
  const pos = isSupplier
    ? await query(
        `SELECT po.*, s.name AS supplier_name FROM purchase_orders po
         LEFT JOIN suppliers s ON s.id = po.supplier_id
         WHERE po.supplier_id = ? ORDER BY po.id DESC`,
        [auth.session.supplierId || 0]
      )
    : await query(
        `SELECT po.*, s.name AS supplier_name FROM purchase_orders po
         LEFT JOIN suppliers s ON s.id = po.supplier_id
         ORDER BY po.id DESC`
      );

  const items = await query(
    `SELECT pi.*, m.name AS medicine_name
     FROM po_items pi
     LEFT JOIN medicines m ON m.id = pi.medicine_id`
  );

  return NextResponse.json({ orders: pos, items });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  await ensurePoUnitColumn();

  const body = await req.json();
  const supplierId = Number(body.supplier_id);
  const items = Array.isArray(body.items) ? body.items : [];
  if (!supplierId || items.length === 0) {
    return NextResponse.json({ error: "Supplier and at least one item are required." }, { status: 400 });
  }

  const poId = await transaction(async (conn) => {
    let total = 0;
    for (const it of items) {
      total += Number(it.quantity || 0) * Number(it.price || 0);
    }
    const [res] = await conn.execute(
      `INSERT INTO purchase_orders (supplier_id, po_date, status, total, notes, created_at, updated_at)
       VALUES (?, CURDATE(), 'pending', ?, ?, NOW(), NOW())`,
      [supplierId, total, String(body.notes || "")]
    );
    const id = (res as { insertId: number }).insertId;
    for (const it of items) {
      await conn.execute(
        `INSERT INTO po_items (po_id, medicine_id, quantity, unit, price, mrp, received_qty, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, 0, NOW())`,
        [id, Number(it.medicine_id), Number(it.quantity), String(it.unit || "Strip"), Number(it.price || 0), Number(it.mrp || 0)]
      );
    }
    return id;
  });

  const [store, sup, poItems] = await Promise.all([
    getStoreMeta(),
    queryOne<{ name: string; email: string }>("SELECT name, email FROM suppliers WHERE id = ?", [supplierId]),
    query<{ medicine_name: string; quantity: number; unit: string; price: number }>(
      "SELECT m.name AS medicine_name, pi.quantity, pi.unit, pi.price FROM po_items pi LEFT JOIN medicines m ON m.id = pi.medicine_id WHERE pi.po_id = ?",
      [poId]
    ),
  ]);
  if (sup?.email) {
    const poCode = poNo(poId);
    const total = poItems.reduce((s, i) => s + Number(i.quantity) * Number(i.price), 0);
    await safeSendMail(
      sup.email,
      `${store.store_name} — New Purchase Order ${poCode}`,
      purchaseOrderTemplate({
        store,
        badge: "New Purchase Order",
        title: `Purchase Order ${poCode}`,
        poNumber: poCode,
        supplierName: sup.name,
        status: "pending",
        total,
        notes: String(body.notes || ""),
        items: poItems.map((i) => ({ name: i.medicine_name, qty: i.quantity, unit: i.unit || "Strip", price: Number(i.price) })),
        ctaLabel: "View & Quote in Supplier Portal",
        ctaPath: "/supplier/orders",
      })
    );
  }

  return NextResponse.json({ ok: true, id: poId });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff", "supplier"]);
  if ("error" in auth) return auth.error;
  await ensurePoUnitColumn();

  const body = await req.json();
  const poId = Number(body.po_id);
  const action = String(body.action || "");

  const po = await queryOne<{ id: number; supplier_id: number; status: string }>(
    "SELECT id, supplier_id, status FROM purchase_orders WHERE id = ?",
    [poId]
  );
  if (!po) return NextResponse.json({ error: "Purchase order not found." }, { status: 404 });

  if (auth.session.role === "supplier" && po.supplier_id !== auth.session.supplierId) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  if (action === "save_prices" && auth.session.role === "supplier") {
    const items = Array.isArray(body.items) ? body.items : [];
    let total = 0;
    for (const it of items) {
      const price = Math.max(0, Number(it.price || 0));
      const mrp = Math.max(0, Number(it.mrp || 0));
      const itemRow = await queryOne<{ quantity: number }>(
        "SELECT quantity FROM po_items WHERE id = ? AND po_id = ?",
        [Number(it.id), poId]
      );
      if (itemRow) {
        total += price * itemRow.quantity;
        await execute("UPDATE po_items SET price=?, mrp=?, updated_at=NOW() WHERE id=? AND po_id=?", [
          price,
          mrp,
          Number(it.id),
          poId,
        ]);
      }
    }
    await execute("UPDATE purchase_orders SET total=?, status='quoted', updated_at=NOW() WHERE id=?", [total, poId]);
    const [store, sup] = await Promise.all([
      getStoreMeta(),
      queryOne<{ name: string }>("SELECT name FROM suppliers WHERE id = ?", [po.supplier_id]),
    ]);
    const poCode = poNo(poId);
    await safeSendMail(
      store.store_email,
      `${store.store_name} — Supplier Quoted ${poCode}`,
      purchaseOrderTemplate({
        store,
        badge: "Supplier Quote Received",
        title: `${sup?.name || "Supplier"} Quoted ${poCode}`,
        poNumber: poCode,
        supplierName: sup?.name || "Supplier",
        status: "quoted",
        total,
        ctaLabel: "Review Purchase Orders",
        ctaPath: "/purchase",
      })
    );
    return NextResponse.json({ ok: true });
  }

  if (action === "ship" && (auth.session.role === "supplier" || auth.session.role === "admin")) {
    await execute("UPDATE purchase_orders SET status='shipped', shipped_at=NOW(), updated_at=NOW() WHERE id=?", [poId]);
    const [store, sup, poRow] = await Promise.all([
      getStoreMeta(),
      queryOne<{ name: string }>("SELECT name FROM suppliers WHERE id = ?", [po.supplier_id]),
      queryOne<{ total: number }>("SELECT total FROM purchase_orders WHERE id = ?", [poId]),
    ]);
    const poCode = poNo(poId);
    await safeSendMail(
      store.store_email,
      `${store.store_name} — ${poCode} Marked Shipped`,
      purchaseOrderTemplate({
        store,
        badge: "Order Shipped",
        title: `${poCode} Has Been Shipped`,
        poNumber: poCode,
        supplierName: sup?.name || "Supplier",
        status: "shipped",
        total: Number(poRow?.total || 0),
        ctaLabel: "Track & Receive in Admin",
        ctaPath: "/purchase",
      })
    );
    return NextResponse.json({ ok: true });
  }

  if (action === "receive" && (auth.session.role === "admin" || auth.session.role === "staff")) {
    const overrides = Array.isArray(body.items) ? body.items : [];
    const overrideMap = new Map<number, { batch_no?: string; expiry_date?: string; purchase_price?: number; mrp?: number }>();
    for (const o of overrides) {
      if (o?.id) overrideMap.set(Number(o.id), o);
    }

    const items = await query<{ id: number; medicine_id: number; quantity: number; unit: string; price: number; mrp: number }>(
      "SELECT id, medicine_id, quantity, unit, price, mrp FROM po_items WHERE po_id = ?",
      [poId]
    );
    await transaction(async (conn) => {
      let updatedPoTotal = 0;
      for (const it of items) {
        const ov = overrideMap.get(it.id);
        const [prevRows] = await conn.query(
          "SELECT id, batch_no, expiry_date, purchase_price, mrp FROM batches WHERE medicine_id = ? ORDER BY id DESC LIMIT 1",
          [it.medicine_id]
        );
        const prev = (prevRows as { id: number; batch_no: string; expiry_date: string | Date | null; purchase_price: number; mrp: number }[])[0];

        const prevExp = prev?.expiry_date
          ? (prev.expiry_date instanceof Date ? prev.expiry_date.toISOString().slice(0, 10) : String(prev.expiry_date).slice(0, 10))
          : "";
        const batchNo = String(ov?.batch_no || "").trim() || prev?.batch_no || `PO${poId}-${it.medicine_id}`;
        const expDate = String(ov?.expiry_date || "").trim() || prevExp || new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10);

        const rawOvPrice = ov?.purchase_price !== undefined ? Number(ov.purchase_price) : 0;
        const purchasePrice = rawOvPrice > 0
          ? rawOvPrice
          : (Number(it.price) > 0 ? Number(it.price) : Number(prev?.purchase_price || 0));

        const rawOvMrp = ov?.mrp !== undefined ? Number(ov.mrp) : 0;
        const mrp = rawOvMrp > 0
          ? rawOvMrp
          : (Number(it.mrp) > 0
              ? Number(it.mrp)
              : (Number(prev?.mrp) > 0 ? Number(prev.mrp) : Math.round(purchasePrice * 1.2 * 100) / 100));

        updatedPoTotal += purchasePrice * Number(it.quantity);

        const [matchRows] = await conn.query(
          "SELECT id FROM batches WHERE medicine_id = ? AND batch_no = ? AND expiry_date = ? AND ABS(mrp - ?) < 0.01 LIMIT 1",
          [it.medicine_id, batchNo, expDate, mrp]
        );
        const matched = (matchRows as { id: number }[])[0];

        if (matched) {
          await conn.execute("UPDATE batches SET quantity = quantity + ?, purchase_price = ?, updated_at = NOW() WHERE id = ?", [
            it.quantity,
            purchasePrice,
            matched.id,
          ]);
        } else {
          await conn.execute(
            `INSERT INTO batches (medicine_id, batch_no, expiry_date, quantity, purchase_price, mrp, supplier_id, strip_qty, packing_type, created_at, updated_at)
             VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?, NOW(), NOW())`,
            [it.medicine_id, batchNo, expDate, it.quantity, purchasePrice, mrp, po.supplier_id, it.unit || "Strip"]
          );
        }

        await conn.execute("UPDATE po_items SET received_qty=?, price=?, mrp=?, updated_at=NOW() WHERE id=?", [
          it.quantity,
          purchasePrice,
          mrp,
          it.id,
        ]);
      }
      await conn.execute("UPDATE purchase_orders SET status='received', total=?, received_at=NOW(), updated_at=NOW() WHERE id=?", [
        updatedPoTotal,
        poId,
      ]);
    });
    const [store, sup, poRow] = await Promise.all([
      getStoreMeta(),
      queryOne<{ name: string; email: string }>("SELECT name, email FROM suppliers WHERE id = ?", [po.supplier_id]),
      queryOne<{ total: number }>("SELECT total FROM purchase_orders WHERE id = ?", [poId]),
    ]);
    if (sup?.email) {
      const poCode = poNo(poId);
      await safeSendMail(
        sup.email,
        `${store.store_name} — ${poCode} Received`,
        purchaseOrderTemplate({
          store,
          badge: "Order Received",
          title: `${poCode} Received by Store`,
          poNumber: poCode,
          supplierName: sup.name,
          status: "received",
          total: Number(poRow?.total || 0),
          ctaLabel: "View Orders",
          ctaPath: "/supplier/orders",
        })
      );
    }
    return NextResponse.json({ ok: true });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}
