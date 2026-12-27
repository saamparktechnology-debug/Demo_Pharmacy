import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query, queryOne, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";
import { sendMail } from "@/lib/mailer";

export async function GET() {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  const suppliers = await query("SELECT * FROM suppliers ORDER BY id DESC");
  return NextResponse.json({ suppliers });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  const name = String(body.name || "").trim();
  const contact = String(body.contact || "").trim();
  const phone = String(body.phone || "").trim();
  const email = String(body.email || "").trim().toLowerCase();
  const address = String(body.address || "").trim();
  const gstNo = String(body.gst_no || "").trim();
  const dlNo = String(body.dl_no || "").trim();

  if (!name) return NextResponse.json({ error: "Supplier name is required." }, { status: 400 });

  const res = await execute(
    `INSERT INTO suppliers (name, contact, phone, email, address, gst_no, dl_no, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [name, contact, phone, email, address, gstNo, dlNo]
  );
  const supplierId = res.insertId;

  // Automatically create Supplier Portal login account with default password 123456
  const baseUser = (email ? email.split("@")[0] : name.toLowerCase().replace(/[^a-z0-9]/g, "")) || "supplier";
  let username = baseUser.slice(0, 40);
  const exists = await queryOne<{ id: number }>(
    "SELECT id FROM supplier_users WHERE LOWER(username) = LOWER(?)",
    [username]
  );
  if (exists) {
    username = `${username}_${supplierId}`;
  }

  const defaultPass = "123456";
  const hash = await bcrypt.hash(defaultPass, 10);
  await execute(
    `INSERT INTO supplier_users (supplier_id, name, username, email, phone, password, active, verified, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, 1, NOW(), NOW())`,
    [supplierId, contact || name, username, email, phone, hash]
  );

  // Send welcome email if SMTP App Password is configured
  let mailSent = false;
  if (email) {
    try {
      mailSent = await sendMail(
        email,
        "Mediqora Remedies — Supplier Portal Account Created",
        `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#0f172a">
          <h2>Welcome to Mediqora Remedies Supplier Portal</h2>
          <p>Hello <strong>${contact || name}</strong>,</p>
          <p>Your supplier portal account has been created. You can sign in using:</p>
          <ul>
            <li><strong>Username / Email:</strong> ${username}${email ? ` or ${email}` : ""}</li>
            <li><strong>Default Password:</strong> ${defaultPass}</li>
          </ul>
          <p>Please change your password after signing in.</p>
        </div>`
      );
    } catch (err) {
      console.error("Supplier welcome mail failed:", err);
    }
  }

  return NextResponse.json({
    ok: true,
    id: supplierId,
    account: { username, email, defaultPassword: defaultPass },
    mailSent,
  });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  await execute(
    `UPDATE suppliers SET name=?, contact=?, phone=?, email=?, address=?, gst_no=?, dl_no=?, updated_at=NOW() WHERE id=?`,
    [
      String(body.name || ""),
      String(body.contact || ""),
      String(body.phone || ""),
      String(body.email || ""),
      String(body.address || ""),
      String(body.gst_no || ""),
      String(body.dl_no || ""),
      Number(body.id),
    ]
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const id = Number(req.nextUrl.searchParams.get("id"));
  await execute("DELETE FROM supplier_users WHERE supplier_id = ?", [id]);
  await execute("DELETE FROM suppliers WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
