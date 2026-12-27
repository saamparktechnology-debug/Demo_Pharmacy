import { NextRequest, NextResponse } from "next/server";
import { queryOne, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";
import { ensureInvoiceSettingsColumns } from "@/lib/settings";

export async function GET() {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  await ensureInvoiceSettingsColumns();
  const settings = await queryOne<Record<string, unknown>>("SELECT * FROM settings LIMIT 1");
  if (!settings) return NextResponse.json({ settings: null });
  const hasSmtpPass = Boolean(settings.smtp_pass);
  const { smtp_pass: _omit, ...safe } = settings;
  return NextResponse.json({ settings: { ...safe, has_smtp_pass: hasSmtpPass } });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  await ensureInvoiceSettingsColumns();

  const body = await req.json();
  const existing = await queryOne<{ id: number; smtp_pass: string }>("SELECT id, smtp_pass FROM settings LIMIT 1");
  if (existing) {
    const smtpPass = body.smtp_pass ? String(body.smtp_pass) : existing.smtp_pass || "";
    await execute(
      `UPDATE settings SET store_name=?, store_address=?, store_phone=?, store_email=?, store_gst=?, store_dl=?,
       currency='INR', low_qty=?, expiry_days=?, smtp_host=?, smtp_port=?, smtp_user=?, smtp_pass=?, smtp_from=?, smtp_name=?, smtp_secure=?,
       invoice_terms=?, invoice_signatory=?, invoice_signature_img=?, updated_at=NOW()
       WHERE id=?`,
      [
        String(body.store_name || "Mediqora Remedies"),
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
        smtpPass,
        String(body.smtp_from || ""),
        String(body.smtp_name || ""),
        String(body.smtp_secure || "tls"),
        String(body.invoice_terms || ""),
        String(body.invoice_signatory || ""),
        String(body.invoice_signature_img || ""),
        existing.id,
      ]
    );
  }
  return NextResponse.json({ ok: true });
}
