import { NextRequest, NextResponse } from "next/server";
import crypto from "crypto";
import bcrypt from "bcryptjs";
import { queryOne, execute } from "@db/index";
import { getStoreMeta, safeSendMail, forgotPasswordTemplate } from "@/lib/mail-templates";

async function ensureResetTable() {
  await execute(`
    CREATE TABLE IF NOT EXISTS \`password_resets\` (
      \`id\` INT AUTO_INCREMENT PRIMARY KEY,
      \`portal\` VARCHAR(20) NOT NULL,
      \`email\` VARCHAR(255) NOT NULL,
      \`token_hash\` VARCHAR(255) NOT NULL,
      \`expires_at\` DATETIME NOT NULL,
      \`created_at\` DATETIME NOT NULL,
      INDEX \`idx_pr_email\` (\`portal\`, \`email\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci
  `);
}

export async function POST(req: NextRequest) {
  try {
    await ensureResetTable();
    const body = await req.json();
    const action = String(body.action || "request");
    const portal = ["admin", "supplier", "customer"].includes(body.portal) ? body.portal : "admin";
    const email = String(body.email || "").trim().toLowerCase();

    if (!email) {
      return NextResponse.json({ error: "Email address is required." }, { status: 400 });
    }

    const table = portal === "supplier" ? "supplier_users" : portal === "customer" ? "customers" : "users";

    if (action === "request") {
      const user = await queryOne<{ id: number }>(
        `SELECT id FROM ${table} WHERE LOWER(email) = ? LIMIT 1`,
        [email]
      );
      if (!user) {
        return NextResponse.json(
          { error: "No account found with this email address." },
          { status: 404 }
        );
      }
      const otp = String(crypto.randomInt(100000, 1000000));
      const tokenHash = crypto.createHash("sha256").update(otp).digest("hex");
      await execute("DELETE FROM password_resets WHERE portal = ? AND LOWER(email) = ?", [portal, email]);
      await execute(
        `INSERT INTO password_resets (portal, email, token_hash, expires_at, created_at)
         VALUES (?, ?, ?, DATE_ADD(NOW(), INTERVAL 15 MINUTE), NOW())`,
        [portal, email, tokenHash]
      );
      const store = await getStoreMeta();
      const portalLabel = portal === "supplier" ? "Supplier Portal" : portal === "customer" ? "Customer Portal" : "Admin & Staff Portal";
      await safeSendMail(
        email,
        `${store.store_name} — Password Reset Code`,
        forgotPasswordTemplate({ store, portalLabel, otp })
      );
      return NextResponse.json({
        ok: true,
        message: "A 6-digit reset code has been sent (valid for 15 minutes).",
      });
    }

    if (action === "reset") {
      const code = String(body.code || "").trim();
      const newPassword = String(body.password || "");
      if (!code || newPassword.length < 6) {
        return NextResponse.json(
          { error: "Reset code and a new password (min 6 characters) are required." },
          { status: 400 }
        );
      }

      const tokenHash = crypto.createHash("sha256").update(code).digest("hex");
      const rec = await queryOne<{ id: number }>(
        `SELECT id FROM password_resets
         WHERE portal = ? AND LOWER(email) = ? AND token_hash = ? AND expires_at >= NOW()
         LIMIT 1`,
        [portal, email, tokenHash]
      );
      if (!rec) {
        return NextResponse.json({ error: "Invalid or expired reset code." }, { status: 400 });
      }

      const hash = await bcrypt.hash(newPassword, 10);
      await execute(`UPDATE ${table} SET password = ?, updated_at = NOW() WHERE LOWER(email) = ?`, [hash, email]);
      await execute("DELETE FROM password_resets WHERE portal = ? AND LOWER(email) = ?", [portal, email]);
      return NextResponse.json({ ok: true, message: "Password updated successfully. You can now sign in." });
    }

    return NextResponse.json({ error: "Invalid action." }, { status: 400 });
  } catch (err) {
    console.error("Forgot password error:", err);
    return NextResponse.json({ error: "Failed to process password reset." }, { status: 500 });
  }
}
