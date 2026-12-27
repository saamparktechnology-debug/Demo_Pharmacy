import { NextRequest, NextResponse } from "next/server";
import { getCookieConfig } from "@/lib/auth";

export async function POST(req: NextRequest) {
  const res = NextResponse.json({ ok: true });
  const isHttps = req.headers.get("x-forwarded-proto") === "https" || req.nextUrl.protocol === "https:";
  const cfg = getCookieConfig(isHttps);
  res.cookies.set(cfg.name, "", { ...cfg, maxAge: 0 });
  return res;
}
