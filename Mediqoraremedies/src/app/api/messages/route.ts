import { NextRequest, NextResponse } from "next/server";
import { query, queryOne, execute } from "@db/index";
import { requireApiSession } from "@/lib/api";
import { getStoreMeta, safeSendMail, messageNotificationTemplate } from "@/lib/mail-templates";

export async function GET(req: NextRequest) {
  const channel = req.nextUrl.searchParams.get("channel") || "patient";

  if (channel === "supplier") {
    const auth = await requireApiSession(["admin", "staff", "supplier"]);
    if ("error" in auth) return auth.error;
    const isSup = auth.session.role === "supplier";
    const messages = isSup
      ? await query("SELECT * FROM supplier_messages WHERE supplier_id = ? ORDER BY id DESC", [
          auth.session.supplierId || 0,
        ])
      : await query("SELECT * FROM supplier_messages ORDER BY id DESC");
    return NextResponse.json({ messages });
  }

  const auth = await requireApiSession(["admin", "staff", "customer"]);
  if ("error" in auth) return auth.error;
  const isCust = auth.session.role === "customer";
  const messages = isCust
    ? await query("SELECT * FROM patient_messages WHERE customer_id = ? ORDER BY id DESC", [auth.session.id])
    : await query(
        `SELECT pm.*, c.name AS customer_name, c.phone AS customer_phone
         FROM patient_messages pm LEFT JOIN customers c ON c.id = pm.customer_id
         ORDER BY pm.id DESC`
      );
  return NextResponse.json({ messages });
}

export async function POST(req: NextRequest) {
  const body = await req.json();
  const channel = body.channel || "patient";

  if (channel === "supplier") {
    const auth = await requireApiSession(["supplier", "admin"]);
    if ("error" in auth) return auth.error;
    const subject = String(body.subject || "Supplier Message");
    const msgText = String(body.message || "");
    await execute(
      `INSERT INTO supplier_messages (supplier_id, supplier_name, subject, message, direction, status, created_at)
       VALUES (?, ?, ?, ?, 'in', 'unread', NOW())`,
      [auth.session.supplierId || Number(body.supplier_id || 0), auth.session.name, subject, msgText]
    );
    const store = await getStoreMeta();
    await safeSendMail(
      store.store_email,
      `${store.store_name} — New Message from Supplier ${auth.session.name}`,
      messageNotificationTemplate({
        store,
        badge: "Supplier Message",
        title: `New Message from ${auth.session.name}`,
        senderName: auth.session.name,
        subject,
        message: msgText,
        ctaPath: "/supplier-messages",
      })
    );
    return NextResponse.json({ ok: true });
  }

  const auth = await requireApiSession(["admin", "staff", "customer"]);
  if ("error" in auth) return auth.error;

  const isCust = auth.session.role === "customer";
  const custId = isCust ? auth.session.id : Number(body.customer_id);
  const direction = isCust ? "in" : "out";
  const msgText = String(body.message || "");

  await execute(
    `INSERT INTO patient_messages (customer_id, direction, message, is_read, created_by, created_at)
     VALUES (?, ?, ?, 0, ?, NOW())`,
    [custId, direction, msgText, auth.session.id]
  );

  const store = await getStoreMeta();
  if (isCust) {
    await safeSendMail(
      store.store_email,
      `${store.store_name} — New Customer Message from ${auth.session.name}`,
      messageNotificationTemplate({
        store,
        badge: "Customer Message",
        title: `New Message from ${auth.session.name}`,
        senderName: auth.session.name,
        message: msgText,
        ctaPath: "/patient-messages",
      })
    );
  } else {
    const cust = await queryOne<{ email: string }>("SELECT email FROM customers WHERE id = ?", [custId]);
    if (cust?.email) {
      await safeSendMail(
        cust.email,
        `${store.store_name} — Reply to Your Message`,
        messageNotificationTemplate({
          store,
          badge: "Store Reply",
          title: `Message from ${store.store_name}`,
          senderName: store.store_name,
          message: msgText,
          ctaPath: "/customer/messages",
        })
      );
    }
  }
  return NextResponse.json({ ok: true });
}

export async function PUT(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;
  const body = await req.json();
  const id = Number(body.id);
  const reply = String(body.reply || "").trim();
  if (!id || !reply) {
    return NextResponse.json({ error: "Message ID and reply are required." }, { status: 400 });
  }
  await execute(
    "UPDATE supplier_messages SET reply = ?, replied_at = NOW(), status = 'replied' WHERE id = ?",
    [reply, id]
  );
  const sm = await queryOne<{ supplier_id: number; subject: string }>(
    "SELECT supplier_id, subject FROM supplier_messages WHERE id = ?",
    [id]
  );
  if (sm?.supplier_id) {
    const sup = await queryOne<{ email: string }>("SELECT email FROM suppliers WHERE id = ?", [sm.supplier_id]);
    if (sup?.email) {
      const store = await getStoreMeta();
      await safeSendMail(
        sup.email,
        `${store.store_name} — Reply: ${sm.subject || "Your Message"}`,
        messageNotificationTemplate({
          store,
          badge: "Store Reply",
          title: `Reply from ${store.store_name}`,
          senderName: store.store_name,
          subject: sm.subject,
          message: reply,
          ctaPath: "/supplier/contact",
        })
      );
    }
  }
  return NextResponse.json({ ok: true });
}
