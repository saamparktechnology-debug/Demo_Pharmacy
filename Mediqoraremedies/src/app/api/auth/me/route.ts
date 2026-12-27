import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { queryOne } from "@db/index";
import { ensureInvoiceSettingsColumns } from "@/lib/settings";

export async function GET() {
  const session = await getSession();
  await ensureInvoiceSettingsColumns();
  const settings = await queryOne<{
    store_name: string;
    store_address: string;
    store_phone: string;
    store_email: string;
    store_gst: string;
    store_dl: string;
    low_qty: number;
    expiry_days: number;
    invoice_terms: string | null;
    invoice_signatory: string | null;
    invoice_signature_img: string | null;
  }>(
    "SELECT store_name, store_address, store_phone, store_email, store_gst, store_dl, low_qty, expiry_days, invoice_terms, invoice_signatory, invoice_signature_img FROM settings LIMIT 1"
  );
  let needsEmail = false;
  if (session?.role === "customer") {
    const cust = await queryOne<{ email: string | null }>("SELECT email FROM customers WHERE id = ?", [session.id]);
    needsEmail = !(cust?.email && cust.email.trim().length > 0);
  }
  return NextResponse.json({ user: session, settings, needsEmail });
}
