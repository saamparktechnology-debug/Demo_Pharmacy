import fs from "fs";
import path from "path";
import bcrypt from "bcryptjs";
import { ensureDatabase, query, execute, getPool } from "./index";

function loadEnvLocal() {
  const envPath = path.join(process.cwd(), ".env.local");
  if (!fs.existsSync(envPath)) return;
  for (const line of fs.readFileSync(envPath, "utf8").split(/\r?\n/)) {
    const m = line.match(/^\s*([A-Za-z_][A-Za-z0-9_]*)\s*=\s*(.*)\s*$/);
    if (m && !process.env[m[1]]) {
      process.env[m[1]] = m[2].replace(/^['"]|['"]$/g, "");
    }
  }
}

const DOSAGE_FORMS = [
  "Tablet", "Capsule", "Syrup", "Suspension", "Injection", "Infusion",
  "Suppository", "Powder", "Granules", "Cream", "Ointment", "Gel",
  "Lotion", "Drop", "Inhaler", "Patch", "Spray", "Emulsion", "Solution", "Other",
];

async function seed() {
  loadEnvLocal();
  await ensureDatabase();

  const settings = await query<{ id: number }>("SELECT id FROM settings LIMIT 1");
  if (settings.length === 0) {
    await execute(
      `INSERT INTO settings (store_name, store_email, store_address, store_phone, currency, low_qty, expiry_days, setup_done, created_at, updated_at)
       VALUES (?, ?, ?, ?, 'INR', 10, 90, 1, NOW(), NOW())`,
      ["SAAMPARK Pharmacy", "hiisupriya@gmail.com", "Kolkata, West Bengal, India", "+91 98000 00000"]
    );
  }

  const cats = await query<{ id: number }>("SELECT id FROM categories LIMIT 1");
  if (cats.length === 0) {
    for (const form of DOSAGE_FORMS) {
      await execute("INSERT INTO categories (name, type) VALUES (?, 'dosage')", [form]);
    }
  }

  const users = await query<{ id: number }>("SELECT id FROM users LIMIT 1");
  if (users.length === 0) {
    const hash = await bcrypt.hash("123456", 10);
    await execute(
      `INSERT INTO users (name, username, email, password, role, permissions, active, created_at)
       VALUES (?, ?, ?, ?, 'admin', 'all', 1, NOW())`,
      ["Supriyo Naskar", "Supriyo", "hiisupriya@gmail.com", hash]
    );
  }

  console.log("MySQL database seeded successfully.");
  await getPool().end();
}

seed().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
