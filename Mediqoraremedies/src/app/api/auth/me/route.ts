import { NextResponse } from "next/server";
import { getSession } from "@/lib/auth";
import { queryOne } from "@db/index";

export async function GET() {
  const session = await getSession();
  const settings = await queryOne<{
    store_name: string;
    store_address: string;
    store_phone: string;
    store_email: string;
    store_gst: string;
    store_dl: string;
    low_qty: number;
    expiry_days: number;
  }>("SELECT store_name, store_address, store_phone, store_email, store_gst, store_dl, low_qty, expiry_days FROM settings LIMIT 1");
  return NextResponse.json({ user: session, settings });
}
