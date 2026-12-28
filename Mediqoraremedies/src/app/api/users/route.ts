import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query, queryOne, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";
import { getStoreMeta, safeSendMail, accountCreatedTemplate } from "@/lib/mail-templates";

export async function GET() {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const [users, supplierUsers, suppliers] = await Promise.all([
    query(
      `SELECT id, name, username, email, role, active, last_login, created_at,
              (LOWER(username) = 'superadmin' OR LOWER(email) = 'mediqoraremedies@gmail.com') AS is_superadmin
       FROM users ORDER BY is_superadmin DESC, id DESC`
    ),
    query(
      `SELECT su.id, su.supplier_id, su.name, su.username, su.email, su.phone, su.active, su.last_login, s.name AS supplier_name
       FROM supplier_users su LEFT JOIN suppliers s ON s.id = su.supplier_id ORDER BY su.id DESC`
    ),
    query("SELECT id, name FROM suppliers ORDER BY name ASC"),
  ]);
  return NextResponse.json({ users, supplierUsers, suppliers });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const pw = String(body.password || "");
  if (pw.length < 6) {
    return NextResponse.json({ error: "Password must be at least 6 characters." }, { status: 400 });
  }
  const hash = await bcrypt.hash(pw, 10);

  if (body.kind === "supplier") {
    const email = String(body.email || "").trim().toLowerCase();
    const name = String(body.name || "").trim();
    const username = String(body.username || "").trim();
    await execute(
      `INSERT INTO supplier_users (supplier_id, name, username, email, phone, password, active, verified, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, 1, 1, NOW(), NOW())`,
      [Number(body.supplier_id), name, username, email, String(body.phone || ""), hash]
    );
    if (email) {
      const store = await getStoreMeta();
      await safeSendMail(
        email,
        `${store.store_name} — Supplier Portal Account Created`,
        accountCreatedTemplate({
          store,
          recipientName: name || username,
          portalLabel: "Supplier Portal",
          loginId: `${username} / ${email}`,
          password: pw,
          portalPath: "/supplier-login",
        })
      );
    }
    return NextResponse.json({ ok: true });
  }

  const role = body.role === "admin" ? "admin" : "staff";
  const email = String(body.email || "").trim().toLowerCase();
  const name = String(body.name || "").trim();
  const username = String(body.username || "").trim();
  await execute(
    `INSERT INTO users (name, username, email, password, role, permissions, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, 1, NOW(), NOW())`,
    [name, username, email, hash, role, role === "admin" ? "all" : "staff"]
  );
  if (email) {
    const store = await getStoreMeta();
    await safeSendMail(
      email,
      `${store.store_name} — ${role === "admin" ? "Admin" : "Staff"} Account Created`,
      accountCreatedTemplate({
        store,
        recipientName: name || username,
        portalLabel: role === "admin" ? "Admin Portal" : "Staff Portal",
        loginId: `${username} / ${email}`,
        password: pw,
        portalPath: "/login",
      })
    );
  }
  return NextResponse.json({ ok: true });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  const id = Number(body.id);
  if (body.kind !== "supplier") {
    const target = await queryOne<{ username: string; email: string }>(
      "SELECT username, email FROM users WHERE id = ?",
      [id]
    );
    if (
      target &&
      (target.username?.toLowerCase() === "superadmin" ||
        target.email?.toLowerCase() === "mediqoraremedies@gmail.com")
    ) {
      return NextResponse.json({ error: "Super Admin account cannot be modified." }, { status: 403 });
    }
  }
  const table = body.kind === "supplier" ? "supplier_users" : "users";
  await execute(`UPDATE ${table} SET active = ?, updated_at = NOW() WHERE id = ?`, [
    body.active ? 1 : 0,
    id,
  ]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const id = Number(req.nextUrl.searchParams.get("id"));
  const kind = req.nextUrl.searchParams.get("kind");
  if (kind !== "supplier") {
    if (id === auth.session.id) {
      return NextResponse.json({ error: "Cannot delete your own active account." }, { status: 400 });
    }
    const target = await queryOne<{ username: string; email: string }>(
      "SELECT username, email FROM users WHERE id = ?",
      [id]
    );
    if (
      target &&
      (target.username?.toLowerCase() === "superadmin" ||
        target.email?.toLowerCase() === "mediqoraremedies@gmail.com")
    ) {
      return NextResponse.json({ error: "Super Admin account cannot be deleted." }, { status: 403 });
    }
  }
  const table = kind === "supplier" ? "supplier_users" : "users";
  await execute(`DELETE FROM ${table} WHERE id = ?`, [id]);
  return NextResponse.json({ ok: true });
}
