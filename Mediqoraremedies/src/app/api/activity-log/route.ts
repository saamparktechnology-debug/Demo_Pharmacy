import { NextResponse } from "next/server";
import { query } from "@db/index";
import { requireApiSession } from "@/lib/api";

interface LogRow {
  id: string;
  ts: string;
  module: string;
  action: string;
  details: string;
  actor: string;
}

export async function GET() {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const [sales, pos, adjustments, returns, supMsgs, custMsgs, meds, batches, users] = await Promise.all([
    query<{ id: number; grand_total: number; payment_method: string; created_at: string; customer_name: string | null; staff_name: string | null }>(
      `SELECT s.id, s.grand_total, s.payment_method, s.created_at, c.name AS customer_name, u.name AS staff_name
       FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id
       LEFT JOIN users u ON u.id = s.created_by
       ORDER BY s.id DESC LIMIT 40`
    ),
    query<{ id: number; status: string; total: number; created_at: string; supplier_name: string | null }>(
      `SELECT po.id, po.status, po.total, po.created_at, s.name AS supplier_name
       FROM purchase_orders po
       LEFT JOIN suppliers s ON s.id = po.supplier_id
       ORDER BY po.id DESC LIMIT 40`
    ),
    query<{ id: number; type: string; quantity: number; reason: string | null; old_qty: number; new_qty: number; created_at: string; medicine_name: string | null; batch_no: string | null; user_name: string | null }>(
      `SELECT sa.id, sa.type, sa.quantity, sa.reason, sa.old_qty, sa.new_qty, sa.created_at, m.name AS medicine_name, b.batch_no, u.name AS user_name
       FROM stock_adjustments sa
       LEFT JOIN medicines m ON m.id = sa.medicine_id
       LEFT JOIN batches b ON b.id = sa.batch_id
       LEFT JOIN users u ON u.id = sa.user_id
       ORDER BY sa.id DESC LIMIT 40`
    ),
    query<{ id: number; sale_id: number; status: string; refund_amount: number; reason: string | null; requested_by: string | null; created_at: string; customer_name: string | null }>(
      `SELECT r.id, r.sale_id, r.status, r.refund_amount, r.reason, r.requested_by, r.created_at, c.name AS customer_name
       FROM \`returns\` r
       LEFT JOIN customers c ON c.id = r.customer_id
       ORDER BY r.id DESC LIMIT 40`
    ),
    query<{ id: number; supplier_name: string | null; subject: string | null; status: string; created_at: string }>(
      `SELECT id, supplier_name, subject, status, created_at FROM supplier_messages ORDER BY id DESC LIMIT 30`
    ),
    query<{ id: number; direction: string; message: string | null; created_at: string; customer_name: string | null }>(
      `SELECT pm.id, pm.direction, pm.message, pm.created_at, c.name AS customer_name
       FROM patient_messages pm
       LEFT JOIN customers c ON c.id = pm.customer_id
       ORDER BY pm.id DESC LIMIT 30`
    ),
    query<{ id: number; name: string; category: string; updated_at: string }>(
      `SELECT id, name, category, updated_at FROM medicines ORDER BY updated_at DESC LIMIT 30`
    ),
    query<{ id: number; batch_no: string; mrp: number; quantity: number; updated_at: string; medicine_name: string | null }>(
      `SELECT b.id, b.batch_no, b.mrp, b.quantity, b.updated_at, m.name AS medicine_name
       FROM batches b
       LEFT JOIN medicines m ON m.id = b.medicine_id
       ORDER BY b.updated_at DESC LIMIT 30`
    ),
    query<{ id: number; name: string; role: string; last_login: string | null }>(
      `SELECT id, name, role, last_login FROM users WHERE last_login IS NOT NULL ORDER BY last_login DESC LIMIT 20`
    ),
  ]);

  const logs: LogRow[] = [];

  for (const s of sales) {
    logs.push({
      id: `sale-${s.id}`,
      ts: s.created_at,
      module: "POS / Sales",
      action: `Invoice #${s.id} (${String(s.payment_method || "cash").toUpperCase()})`,
      details: `Customer: ${s.customer_name || "Walk-in"} • Total: ₹${Number(s.grand_total).toFixed(2)}`,
      actor: s.staff_name || "Admin",
    });
  }
  for (const po of pos) {
    logs.push({
      id: `po-${po.id}`,
      ts: po.created_at,
      module: "Purchase Order",
      action: `PO-${String(po.id).padStart(5, "0")} (${po.status})`,
      details: `Supplier: ${po.supplier_name || "—"} • Total: ₹${Number(po.total).toFixed(2)}`,
      actor: "Admin / Supplier",
    });
  }
  for (const sa of adjustments) {
    logs.push({
      id: `adj-${sa.id}`,
      ts: sa.created_at,
      module: "Stock Adjustment",
      action: `${sa.type === "add" ? "Added" : "Deducted"} ${sa.quantity} units`,
      details: `${sa.medicine_name || "Medicine"} (${sa.batch_no || "—"}) • ${sa.old_qty} → ${sa.new_qty}${sa.reason ? ` • ${sa.reason}` : ""}`,
      actor: sa.user_name || "Staff",
    });
  }
  for (const r of returns) {
    logs.push({
      id: `ret-${r.id}`,
      ts: r.created_at,
      module: "Returns",
      action: `RET-${r.id} (${r.status})`,
      details: `Invoice #${r.sale_id} • ${r.customer_name || "Walk-in"} • Refund: ₹${Number(r.refund_amount).toFixed(2)}${r.reason ? ` • ${r.reason}` : ""}`,
      actor: r.requested_by || "Admin",
    });
  }
  for (const sm of supMsgs) {
    logs.push({
      id: `smsg-${sm.id}`,
      ts: sm.created_at,
      module: "Supplier Messages",
      action: `Message (${sm.status})`,
      details: `${sm.supplier_name || "Supplier"}: ${sm.subject || "No subject"}`,
      actor: sm.supplier_name || "Supplier",
    });
  }
  for (const cm of custMsgs) {
    logs.push({
      id: `cmsg-${cm.id}`,
      ts: cm.created_at,
      module: "Customer Messages",
      action: cm.direction === "in" ? "Incoming Message" : "Store Reply",
      details: `${cm.customer_name || "Customer"}: ${String(cm.message || "").slice(0, 80)}`,
      actor: cm.direction === "in" ? (cm.customer_name || "Customer") : "Staff",
    });
  }
  for (const m of meds) {
    logs.push({
      id: `med-${m.id}`,
      ts: m.updated_at,
      module: "Medicines",
      action: "Updated / Added Medicine",
      details: `${m.name} (${m.category})`,
      actor: "Admin",
    });
  }
  for (const b of batches) {
    logs.push({
      id: `bat-${b.id}`,
      ts: b.updated_at,
      module: "Batches & Stock",
      action: `Batch ${b.batch_no}`,
      details: `${b.medicine_name || "Medicine"} • Qty: ${b.quantity} • MRP: ₹${Number(b.mrp).toFixed(2)}`,
      actor: "Admin / Staff",
    });
  }
  for (const u of users) {
    if (!u.last_login) continue;
    logs.push({
      id: `usr-${u.id}`,
      ts: u.last_login,
      module: "Authentication",
      action: "User Sign In",
      details: `${u.name} (${u.role}) signed in`,
      actor: u.name,
    });
  }

  logs.sort((a, b) => new Date(b.ts).getTime() - new Date(a.ts).getTime());

  return NextResponse.json({ logs: logs.slice(0, 150) });
}
