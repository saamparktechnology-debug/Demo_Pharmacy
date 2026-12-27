import { query, execute } from "@db/index";

export async function ensureInvoiceSettingsColumns() {
  const cols = await query<{ Field: string }>("SHOW COLUMNS FROM settings");
  const names = new Set(cols.map((c) => c.Field));
  if (!names.has("invoice_terms")) {
    await execute("ALTER TABLE settings ADD COLUMN invoice_terms TEXT");
  }
  if (!names.has("invoice_signatory")) {
    await execute("ALTER TABLE settings ADD COLUMN invoice_signatory VARCHAR(255) DEFAULT ''");
  }
  if (!names.has("invoice_signature_img")) {
    await execute("ALTER TABLE settings ADD COLUMN invoice_signature_img MEDIUMTEXT");
  }
}
