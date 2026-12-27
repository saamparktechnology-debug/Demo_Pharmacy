import { NextRequest, NextResponse } from "next/server";
import { query, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";

export async function GET() {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  const discounts = await query("SELECT * FROM discounts ORDER BY id DESC");
  return NextResponse.json({ discounts });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  const res = await execute(
    `INSERT INTO discounts (name, type, value, min_amount, active, created_at, updated_at)
     VALUES (?, ?, ?, ?, 1, NOW(), NOW())`,
    [String(body.name || ""), body.type === "flat" ? "flat" : "percent", Number(body.value || 0), Number(body.min_amount || 0)]
  );
  return NextResponse.json({ ok: true, id: res.insertId });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  await execute("UPDATE discounts SET active = ? , updated_at = NOW() WHERE id = ?", [
    body.active ? 1 : 0,
    Number(body.id),
  ]);
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;
  const id = Number(req.nextUrl.searchParams.get("id"));
  await execute("DELETE FROM discounts WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
