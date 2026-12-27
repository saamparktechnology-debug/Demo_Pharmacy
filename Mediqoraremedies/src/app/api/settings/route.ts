import { NextRequest, NextResponse } from "next/server";
import { queryOne, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";

export async function GET() {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const settings = await queryOne("SELECT * FROM settings LIMIT 1");
  return NextResponse.json({ settings });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const existing = await queryOne<{ id: number }>("SELECT id FROM settings LIMIT 1");
  if (existing) {
    await execute(
      `UPDATE settings SET store_name=?, store_address=?, store_phone=?, store_email=?, store_gst=?, store_dl=?,
       currency='INR', low_qty=?, expiry_days=?, smtp_host=?, smtp_port=?, smtp_user=?, smtp_from=?, smtp_name=?, smtp_secure=?, updated_at=NOW()
       WHERE id=?`,
      [
        String(body.store_name || "SAAMPARK Pharmacy"),
        String(body.store_address || ""),
        String(body.store_phone || ""),
        String(body.store_email || ""),
        String(body.store_gst || ""),
        String(body.store_dl || ""),
        Math.max(1, Number(body.low_qty || 10)),
        Math.max(1, Number(body.expiry_days || 90)),
        String(body.smtp_host || ""),
        Number(body.smtp_port || 587),
        String(body.smtp_user || ""),
        String(body.smtp_from || ""),
        String(body.smtp_name || ""),
        String(body.smtp_secure || "tls"),
        existing.id,
      ]
    );
  }
  return NextResponse.json({ ok: true });
}
