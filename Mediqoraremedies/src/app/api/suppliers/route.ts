import { NextRequest, NextResponse } from "next/server";
import { query, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";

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
  if (!name) return NextResponse.json({ error: "Supplier name is required." }, { status: 400 });

  const res = await execute(
    `INSERT INTO suppliers (name, contact, phone, email, address, gst_no, dl_no, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      name,
      String(body.contact || ""),
      String(body.phone || ""),
      String(body.email || ""),
      String(body.address || ""),
      String(body.gst_no || ""),
      String(body.dl_no || ""),
    ]
  );
  return NextResponse.json({ ok: true, id: res.insertId });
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
  await execute("DELETE FROM suppliers WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
