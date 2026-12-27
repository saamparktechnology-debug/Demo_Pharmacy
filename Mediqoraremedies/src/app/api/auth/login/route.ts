import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query, queryOne, execute } from "@db/index";
import { getCookieConfig, PortalRole, signToken } from "@/lib/auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const portal = (body.portal || "admin") as "admin" | "supplier" | "customer";
    const login = String(body.login || "").trim();
    const password = String(body.password || "").trim();

    if (!login || !password) {
      return NextResponse.json({ error: "Please enter your credentials." }, { status: 400 });
    }

    const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "127.0.0.1";
    const recent = await queryOne<{ cnt: number }>(
      "SELECT COUNT(*) AS cnt FROM login_attempts WHERE ip = ? AND context = ? AND ts >= DATE_SUB(NOW(), INTERVAL 15 MINUTE)",
      [ip, portal]
    );
    if ((recent?.cnt ?? 0) >= 5) {
      return NextResponse.json(
        { error: "Too many failed attempts. Please wait 15 minutes." },
        { status: 429 }
      );
    }

    let userPayload: { id: number; name: string; role: PortalRole; supplierId?: number } | null = null;

    if (portal === "admin") {
      const u = await queryOne<{
        id: number;
        name: string;
        password: string;
        role: string;
        active: number;
      }>(
        "SELECT id, name, password, role, active FROM users WHERE (LOWER(username) = LOWER(?) OR LOWER(email) = LOWER(?)) AND role IN ('admin','staff') LIMIT 1",
        [login, login]
      );
      if (u && u.active && (await bcrypt.compare(password, u.password))) {
        await execute("UPDATE users SET last_login = NOW() WHERE id = ?", [u.id]);
        userPayload = { id: u.id, name: u.name, role: u.role === "admin" ? "admin" : "staff" };
      }
    } else if (portal === "supplier") {
      const u = await queryOne<{
        id: number;
        supplier_id: number;
        name: string;
        password: string;
        active: number;
      }>(
        "SELECT id, supplier_id, name, password, active FROM supplier_users WHERE (email <> '' AND LOWER(email) = LOWER(?)) OR LOWER(username) = LOWER(?) OR (phone <> '' AND phone = ?) LIMIT 1",
        [login, login, login]
      );
      if (u && u.active && (await bcrypt.compare(password, u.password))) {
        await execute("UPDATE supplier_users SET last_login = NOW() WHERE id = ?", [u.id]);
        userPayload = { id: u.id, name: u.name, role: "supplier", supplierId: u.supplier_id };
      }
    } else if (portal === "customer") {
      const u = await queryOne<{
        id: number;
        name: string;
        password: string;
        active: number;
      }>(
        "SELECT id, name, password, active FROM customers WHERE (email <> '' AND LOWER(email) = LOWER(?)) OR (phone <> '' AND phone = ?) LIMIT 1",
        [login, login]
      );
      if (u && u.active && u.password && (await bcrypt.compare(password, u.password))) {
        await execute("UPDATE customers SET last_login = NOW() WHERE id = ?", [u.id]);
        userPayload = { id: u.id, name: u.name, role: "customer" };
      }
    }

    if (!userPayload) {
      await execute("INSERT INTO login_attempts (ip, context, ts) VALUES (?, ?, NOW())", [ip, portal]);
      return NextResponse.json({ error: "Incorrect credentials." }, { status: 401 });
    }

    await execute("DELETE FROM login_attempts WHERE ip = ? AND context = ?", [ip, portal]);
    const token = signToken(userPayload);
    const res = NextResponse.json({ ok: true, user: userPayload });
    const isHttps = req.headers.get("x-forwarded-proto") === "https" || req.nextUrl.protocol === "https:";
    const cfg = getCookieConfig(isHttps);
    res.cookies.set(cfg.name, token, cfg);
    return res;
  } catch (err) {
    console.error("Login error:", err);
    return NextResponse.json({ error: "Server error during login." }, { status: 500 });
  }
}
