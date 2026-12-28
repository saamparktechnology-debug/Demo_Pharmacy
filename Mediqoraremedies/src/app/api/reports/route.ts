import { NextRequest, NextResponse } from "next/server";
import { query } from "@db/index";
import { requireApiSession } from "@/lib/api";
import { buildFullReport, buildGstr1Json } from "@/lib/report-builder";

export async function GET(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;

  const type = req.nextUrl.searchParams.get("type") || "reports";

  if (type === "expiry") {
    const batches = await query(
      `SELECT b.*, m.name AS medicine_name, m.rack_location, s.name AS supplier_name
       FROM batches b
       LEFT JOIN medicines m ON m.id = b.medicine_id
       LEFT JOIN suppliers s ON s.id = b.supplier_id
       WHERE b.quantity > 0
       ORDER BY b.expiry_date ASC`
    );
    return NextResponse.json({ batches });
  }

  if (type === "ledger") {
    const [sales, pos, returns] = await Promise.all([
      query<{ id: number; sale_date: string; grand_total: number; payment_method: string; party: string | null }>(
        `SELECT s.id, s.sale_date, s.grand_total, s.payment_method, c.name AS party
         FROM sales s LEFT JOIN customers c ON c.id = s.customer_id ORDER BY s.id DESC`
      ),
      query<{ id: number; po_date: string; total: number; party: string | null }>(
        `SELECT po.id, po.po_date, po.total, s.name AS party
         FROM purchase_orders po LEFT JOIN suppliers s ON s.id = po.supplier_id WHERE po.status='received' ORDER BY po.id DESC`
      ),
      query<{ id: number; created_at: string; refund_amount: number; party: string | null }>(
        `SELECT r.id, r.created_at, r.refund_amount, c.name AS party
         FROM \`returns\` r LEFT JOIN customers c ON c.id = r.customer_id WHERE r.status='processed' ORDER BY r.id DESC`
      ),
    ]);
    return NextResponse.json({ sales, pos, returns });
  }

  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");
  const data = await buildFullReport(from, to);
  return NextResponse.json({
    ...data,
    gstr1Preview: buildGstr1Json(data),
  });
}
