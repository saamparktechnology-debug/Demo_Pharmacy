import { NextResponse } from "next/server";
import { queryOne } from "@db/index";
import { requireApiSession } from "@/lib/api";

export async function GET() {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;

  const cfg = await queryOne<{ low_qty: number; expiry_days: number }>(
    "SELECT low_qty, expiry_days FROM settings LIMIT 1"
  );
  const lowQty = Number(cfg?.low_qty ?? 10);
  const expiryDays = Number(cfg?.expiry_days ?? 90);

  const [
    expiringBatches,
    medsAlert,
    batchesAlert,
    pendingPos,
    unreadSupplierMsgs,
    pendingReturns,
    unreadCustMsgs,
  ] = await Promise.all([
    queryOne<{ c: number }>(
      "SELECT COUNT(*) AS c FROM batches WHERE quantity > 0 AND expiry_date IS NOT NULL AND expiry_date <= DATE_ADD(CURDATE(), INTERVAL ? DAY)",
      [expiryDays]
    ),
    queryOne<{ c: number }>(
      `SELECT COUNT(DISTINCT m.id) AS c
       FROM medicines m
       LEFT JOIN batches b ON b.medicine_id = m.id AND b.quantity > 0
       WHERE (b.id IS NOT NULL AND b.expiry_date IS NOT NULL AND b.expiry_date <= DATE_ADD(CURDATE(), INTERVAL ? DAY))
          OR NOT EXISTS (
            SELECT 1 FROM batches b2 WHERE b2.medicine_id = m.id AND b2.quantity > 0 AND (b2.expiry_date IS NULL OR b2.expiry_date >= CURDATE())
          )`,
      [expiryDays]
    ),
    queryOne<{ c: number }>(
      "SELECT COUNT(*) AS c FROM batches WHERE quantity > 0 AND (quantity <= ? OR (expiry_date IS NOT NULL AND expiry_date < CURDATE()))",
      [lowQty]
    ),
    queryOne<{ c: number }>(
      "SELECT COUNT(*) AS c FROM purchase_orders WHERE status IN ('pending','ordered')"
    ),
    queryOne<{ c: number }>(
      "SELECT COUNT(*) AS c FROM supplier_messages WHERE status = 'unread'"
    ),
    queryOne<{ c: number }>(
      "SELECT COUNT(*) AS c FROM returns WHERE status = 'pending'"
    ),
    queryOne<{ c: number }>(
      "SELECT COUNT(*) AS c FROM patient_messages WHERE direction = 'in' AND is_read = 0"
    ),
  ]);

  const badges: Record<string, number> = {
    "/medicines": Number(medsAlert?.c ?? 0),
    "/batches": Number(batchesAlert?.c ?? 0),
    "/purchase": Number(pendingPos?.c ?? 0),
    "/supplier-messages": Number(unreadSupplierMsgs?.c ?? 0),
    "/returns": Number(pendingReturns?.c ?? 0),
    "/patient-messages": Number(unreadCustMsgs?.c ?? 0),
    "/expiry": Number(expiringBatches?.c ?? 0),
  };

  return NextResponse.json({ badges });
}
