import crypto from "crypto";
import { cookies } from "next/headers";

export type PortalRole = "admin" | "staff" | "supplier" | "customer";

export interface SessionPayload {
  id: number;
  name: string;
  role: PortalRole;
  supplierId?: number;
  exp: number;
}

const COOKIE_NAME = "SAAMPARK_PHARMACY_SID";
const SESSION_TTL_SEC = 7200;

function getSecret(): string {
  return process.env.AUTH_SECRET || "saampark_pharmacy_dev_secret_change_in_production_2026";
}

export function signToken(payload: Omit<SessionPayload, "exp">): string {
  const full: SessionPayload = {
    ...payload,
    exp: Math.floor(Date.now() / 1000) + SESSION_TTL_SEC,
  };
  const data = Buffer.from(JSON.stringify(full)).toString("base64url");
  const sig = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  return `${data}.${sig}`;
}

export function verifyToken(token: string | undefined): SessionPayload | null {
  if (!token || !token.includes(".")) return null;
  const [data, sig] = token.split(".");
  const expected = crypto.createHmac("sha256", getSecret()).update(data).digest("base64url");
  if (sig.length !== expected.length) return null;
  if (!crypto.timingSafeEqual(Buffer.from(sig), Buffer.from(expected))) return null;
  try {
    const parsed = JSON.parse(Buffer.from(data, "base64url").toString("utf8")) as SessionPayload;
    if (!parsed.exp || parsed.exp < Math.floor(Date.now() / 1000)) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<SessionPayload | null> {
  const jar = await cookies();
  const raw = jar.get(COOKIE_NAME)?.value;
  return verifyToken(raw);
}

export function getCookieConfig(isHttps = false) {
  return {
    name: COOKIE_NAME,
    httpOnly: true,
    sameSite: "lax" as const,
    path: process.env.NEXT_PUBLIC_BASE_PATH || "/",
    maxAge: SESSION_TTL_SEC,
    secure: isHttps,
  };
}
