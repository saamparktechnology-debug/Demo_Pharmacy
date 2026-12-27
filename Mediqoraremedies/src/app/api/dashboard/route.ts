import { NextResponse } from "next/server";
import { query, queryOne } from "@db/index";
import { requireApiSession } from "@/lib/api";

export async function GET() {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;

  const [revRow, poRow, retRow, todayRow, monthRow, medRow, stockRow, custRow, supRow, lowAlertRow, expAlertRow] =
    await Promise.all([
      queryOne<{ total: number }>("SELECT COALESCE(SUM(grand_total),0) AS total FROM sales"),
      queryOne<{ total: number; cnt: number }>(
        "SELECT COALESCE(SUM(total),0) AS total, COUNT(*) AS cnt FROM purchase_orders WHERE status = 'received'"
      ),
      queryOne<{ total: number; proc: number; pend: number }>(
        `SELECT
          COALESCE(SUM(CASE WHEN status='processed' THEN refund_amount ELSE 0 END),0) AS total,
          SUM(CASE WHEN status='processed' THEN 1 ELSE 0 END) AS proc,
          SUM(CASE WHEN status='pending' THEN 1 ELSE 0 END) AS pend
         FROM returns`
      ),
      queryOne<{ total: number; cnt: number }>(
        "SELECT COALESCE(SUM(grand_total),0) AS total, COUNT(*) AS cnt FROM sales WHERE sale_date = CURDATE()"
      ),
      queryOne<{ total: number; cnt: number }>(
        "SELECT COALESCE(SUM(grand_total),0) AS total, COUNT(*) AS cnt FROM sales WHERE DATE_FORMAT(sale_date,'%Y-%m') = DATE_FORMAT(CURDATE(),'%Y-%m')"
      ),
      queryOne<{ meds: number; batches: number }>(
        "SELECT (SELECT COUNT(*) FROM medicines) AS meds, (SELECT COUNT(*) FROM batches) AS batches"
      ),
      queryOne<{ units: number; low: number }>(
        "SELECT COALESCE(SUM(quantity),0) AS units, SUM(CASE WHEN quantity > 0 AND quantity < 10 THEN 1 ELSE 0 END) AS low FROM batches"
      ),
      queryOne<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM customers"),
      queryOne<{ total: number; pend: number }>(
        "SELECT (SELECT COUNT(*) FROM suppliers) AS total, (SELECT COUNT(*) FROM purchase_orders WHERE status='pending') AS pend"
      ),
      queryOne<{ cnt: number }>("SELECT COUNT(*) AS cnt FROM batches WHERE quantity > 0 AND quantity < 10"),
      queryOne<{ cnt: number }>(
        "SELECT COUNT(*) AS cnt FROM batches WHERE quantity > 0 AND expiry_date <= DATE_ADD(CURDATE(), INTERVAL 90 DAY)"
      ),
    ]);

  const netRev = Number(revRow?.total ?? 0) - Number(retRow?.total ?? 0);
  const poExp = Number(poRow?.total ?? 0);
  const netProfit = netRev - poExp;

  const chart7 = await query<{ d: string; total: number }>(
    `SELECT DATE_FORMAT(sale_date,'%Y-%m-%d') AS d, COALESCE(SUM(grand_total),0) AS total
     FROM sales
     WHERE sale_date >= DATE_SUB(CURDATE(), INTERVAL 6 DAY)
     GROUP BY sale_date
     ORDER BY sale_date ASC`
  );

  const topMeds = await query<{ name: string; qty: number }>(
    `SELECT m.name, SUM(si.quantity) AS qty
     FROM sales_items si
     JOIN medicines m ON m.id = si.medicine_id
     GROUP BY si.medicine_id, m.name
     ORDER BY qty DESC
     LIMIT 6`
  );

  const recentSales = await query<{
    id: number;
    sale_date: string;
    grand_total: number;
    payment_method: string;
    customer_name: string | null;
  }>(
    `SELECT s.id, s.sale_date, s.grand_total, s.payment_method, c.name AS customer_name
     FROM sales s
     LEFT JOIN customers c ON c.id = s.customer_id
     ORDER BY s.id DESC
     LIMIT 6`
  );

  return NextResponse.json({
    stats: {
      netRevenue: netRev,
      processedReturns: Number(retRow?.proc ?? 0),
      poExpenses: poExp,
      receivedPOs: Number(poRow?.cnt ?? 0),
      netProfit,
      returnsRefund: Number(retRow?.total ?? 0),
      pendingReturns: Number(retRow?.pend ?? 0),
      todayNet: Number(todayRow?.total ?? 0),
      todayCount: Number(todayRow?.cnt ?? 0),
      monthNet: Number(monthRow?.total ?? 0),
      monthCount: Number(monthRow?.cnt ?? 0),
      medicinesCount: Number(medRow?.meds ?? 0),
      batchesCount: Number(medRow?.batches ?? 0),
      stockUnits: Number(stockRow?.units ?? 0),
      lowStockBatches: Number(stockRow?.low ?? 0),
      customersCount: Number(custRow?.cnt ?? 0),
      suppliersCount: Number(supRow?.total ?? 0),
      pendingPOs: Number(supRow?.pend ?? 0),
      alertLow: Number(lowAlertRow?.cnt ?? 0),
      alertExpiry: Number(expAlertRow?.cnt ?? 0),
    },
    chart7,
    topMeds,
    recentSales,
  });
}
