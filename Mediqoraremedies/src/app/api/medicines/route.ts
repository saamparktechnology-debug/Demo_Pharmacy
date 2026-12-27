import { NextRequest, NextResponse } from "next/server";
import { query, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";

export async function GET() {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;

  const [medicines, categories] = await Promise.all([
    query(
      `SELECT m.*, COALESCE(SUM(b.quantity), 0) AS total_stock
       FROM medicines m
       LEFT JOIN batches b ON b.medicine_id = m.id AND b.expiry_date >= CURDATE()
       GROUP BY m.id
       ORDER BY m.id DESC`
    ),
    query("SELECT id, name FROM categories ORDER BY name ASC"),
  ]);
  return NextResponse.json({ medicines, categories });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  if (Array.isArray(body.importRows)) {
    let inserted = 0;
    for (const row of body.importRows) {
      const name = String(row.name || "").trim();
      if (!name) continue;
      await execute(
        `INSERT INTO medicines (name, generic_name, company, category, hsn_code, gst_percent, rack_location, description, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
        [
          name,
          String(row.generic_name || ""),
          String(row.company || ""),
          String(row.category || "Tablet"),
          String(row.hsn_code || ""),
          Number(row.gst_percent ?? 12),
          String(row.rack_location || ""),
          String(row.description || ""),
        ]
      );
      inserted++;
    }
    return NextResponse.json({ ok: true, inserted });
  }

  const name = String(body.name || "").trim();
  if (!name) return NextResponse.json({ error: "Medicine name is required." }, { status: 400 });

  const res = await execute(
    `INSERT INTO medicines (name, generic_name, company, category, custom_category, hsn_code, gst_percent, rack_location, description, created_at, updated_at)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
    [
      name,
      String(body.generic_name || ""),
      String(body.company || ""),
      String(body.category || "Tablet"),
      String(body.custom_category || ""),
      String(body.hsn_code || ""),
      Number(body.gst_percent ?? 12),
      String(body.rack_location || ""),
      String(body.description || ""),
    ]
  );
  return NextResponse.json({ ok: true, id: res.insertId });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  const id = Number(body.id);
  if (!id) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });

  await execute(
    `UPDATE medicines SET name=?, generic_name=?, company=?, category=?, custom_category=?, hsn_code=?, gst_percent=?, rack_location=?, description=?, updated_at=NOW()
     WHERE id=?`,
    [
      String(body.name || ""),
      String(body.generic_name || ""),
      String(body.company || ""),
      String(body.category || "Tablet"),
      String(body.custom_category || ""),
      String(body.hsn_code || ""),
      Number(body.gst_percent ?? 12),
      String(body.rack_location || ""),
      String(body.description || ""),
      id,
    ]
  );
  return NextResponse.json({ ok: true });
}

export async function DELETE(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  const id = Number(req.nextUrl.searchParams.get("id"));
  if (!id) return NextResponse.json({ error: "Invalid ID" }, { status: 400 });
  await execute("DELETE FROM medicines WHERE id = ?", [id]);
  return NextResponse.json({ ok: true });
}
