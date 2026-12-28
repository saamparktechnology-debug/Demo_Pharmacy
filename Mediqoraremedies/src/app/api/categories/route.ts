import { NextRequest, NextResponse } from "next/server";
import { query, queryOne, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";

export async function GET() {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  const categories = await query("SELECT id, name, type FROM categories ORDER BY name ASC");
  return NextResponse.json({ categories });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  const name = String(body.name || "").trim();
  const type = String(body.type || "dosage").trim() || "dosage";
  if (!name) return NextResponse.json({ error: "Category name is required." }, { status: 400 });

  const dup = await queryOne<{ id: number }>(
    "SELECT id FROM categories WHERE LOWER(name) = LOWER(?) LIMIT 1",
    [name]
  );
  if (dup) return NextResponse.json({ error: "Category already exists." }, { status: 409 });

  const res = await execute("INSERT INTO categories (name, type) VALUES (?, ?)", [name, type]);
  return NextResponse.json({ ok: true, id: res.insertId });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  const id = Number(body.id);
  const name = String(body.name || "").trim();
  if (!id || !name) return NextResponse.json({ error: "Valid ID and category name are required." }, { status: 400 });

  const existing = await queryOne<{ id: number; name: string }>(
    "SELECT id, name FROM categories WHERE id = ? LIMIT 1",
    [id]
  );
  if (!existing) return NextResponse.json({ error: "Category not found." }, { status: 404 });

  const dup = await queryOne<{ id: number }>(
    "SELECT id FROM categories WHERE LOWER(name) = LOWER(?) AND id <> ? LIMIT 1",
    [name, id]
  );
  if (dup) return NextResponse.json({ error: "Another category with this name already exists." }, { status: 409 });

  await execute("UPDATE categories SET name = ? WHERE id = ?", [name, id]);
  if (existing.name !== name) {
    await execute("UPDATE medicines SET category = ?, updated_at = NOW() WHERE category = ?", [name, existing.name]);
  }
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  await execute("DELETE FROM categories WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
