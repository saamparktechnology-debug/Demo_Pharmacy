import { queryOne } from "@db/index";
import { sendMail } from "@/lib/mailer";

const BASE_URL = process.env.NEXT_PUBLIC_APP_URL || "https://panel.mediqoraremedies.com";

export interface StoreMeta {
  store_name: string;
  store_email: string;
  store_phone: string;
  store_address: string;
}

export async function getStoreMeta(): Promise<StoreMeta> {
  const row = await queryOne<Partial<StoreMeta>>(
    "SELECT store_name, store_email, store_phone, store_address FROM settings LIMIT 1"
  );
  return {
    store_name: row?.store_name || "Mediqora Remedies",
    store_email: row?.store_email || "",
    store_phone: row?.store_phone || "",
    store_address: row?.store_address || "",
  };
}

export async function safeSendMail(to: string | null | undefined, subject: string, html: string): Promise<boolean> {
  const addr = String(to || "").trim();
  if (!addr) return false;
  try {
    return await sendMail(addr, subject, html);
  } catch (err) {
    console.error("safeSendMail error:", err);
    return false;
  }
}

export function renderEmailLayout(opts: {
  store: StoreMeta;
  badge: string;
  title: string;
  bodyHtml: string;
  ctaLabel?: string;
  ctaHref?: string;
}): string {
  const { store, badge, title, bodyHtml, ctaLabel, ctaHref } = opts;
  const ctaBlock =
    ctaLabel && ctaHref
      ? `<div style="margin:24px 0 6px;text-align:center">
          <a href="${ctaHref}" style="display:inline-block;background:linear-gradient(135deg,#0f766e,#0b2545);color:#ffffff;text-decoration:none;font-weight:700;font-size:14px;padding:12px 26px;border-radius:10px">${ctaLabel}</a>
        </div>`
      : "";
  return `<!DOCTYPE html>
<html>
<body style="margin:0;padding:0;background:#f1f5f9;font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,Arial,sans-serif;color:#0f172a">
  <div style="max-width:620px;margin:28px auto;background:#ffffff;border-radius:16px;overflow:hidden;border:1px solid #e2e8f0;box-shadow:0 8px 30px rgba(15,23,42,0.06)">
    <div style="background:linear-gradient(135deg,#0b2545 0%,#0f766e 100%);padding:24px 28px;color:#ffffff">
      <div style="display:inline-block;background:rgba(255,255,255,0.16);border:1px solid rgba(255,255,255,0.28);border-radius:999px;padding:3px 12px;font-size:11px;font-weight:700;letter-spacing:0.08em;text-transform:uppercase;margin-bottom:8px">${badge}</div>
      <h1 style="margin:0;font-size:21px;font-weight:800;letter-spacing:-0.01em">${title}</h1>
      <div style="font-size:12px;color:rgba(255,255,255,0.82);margin-top:4px">${store.store_name}</div>
    </div>
    <div style="padding:26px 28px;font-size:14px;line-height:1.65;color:#1e293b">
      ${bodyHtml}
      ${ctaBlock}
    </div>
    <div style="background:#f8fafc;border-top:1px solid #e2e8f0;padding:16px 28px;font-size:12px;color:#64748b;text-align:center">
      <strong style="color:#0f172a">${store.store_name}</strong>
      ${store.store_address ? ` &bull; ${store.store_address}` : ""}
      ${store.store_phone ? `<br/>Ph: ${store.store_phone}` : ""}
      ${store.store_email ? ` &bull; ${store.store_email}` : ""}
    </div>
  </div>
</body>
</html>`;
}

export function accountCreatedTemplate(opts: {
  store: StoreMeta;
  recipientName: string;
  portalLabel: string;
  loginId: string;
  password: string;
  portalPath: string;
}): string {
  return renderEmailLayout({
    store: opts.store,
    badge: `${opts.portalLabel} Account`,
    title: "Your Account Has Been Created",
    ctaLabel: `Open ${opts.portalLabel}`,
    ctaHref: `${BASE_URL}${opts.portalPath}`,
    bodyHtml: `
      <p style="margin-top:0">Hello <strong>${opts.recipientName}</strong>,</p>
      <p>Your <strong>${opts.portalLabel}</strong> account on <strong>${opts.store.store_name}</strong> is ready. Use the credentials below to sign in:</p>
      <div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:14px 18px;margin:16px 0">
        <div style="margin-bottom:6px"><strong>Login ID:</strong> ${opts.loginId}</div>
        <div><strong>Password:</strong> <code style="background:#ccfbf1;padding:2px 8px;border-radius:6px;font-weight:700;color:#0f766e">${opts.password}</code></div>
      </div>
      <p style="font-size:13px;color:#64748b;margin-bottom:0">For security, please change your password after signing in.</p>
    `,
  });
}

export function forgotPasswordTemplate(opts: {
  store: StoreMeta;
  portalLabel: string;
  otp: string;
}): string {
  return renderEmailLayout({
    store: opts.store,
    badge: "Security Verification",
    title: "Password Reset Code",
    ctaLabel: "Reset Password",
    ctaHref: `${BASE_URL}/forgot-password`,
    bodyHtml: `
      <p style="margin-top:0">We received a request to reset your <strong>${opts.portalLabel}</strong> password.</p>
      <div style="text-align:center;margin:20px 0">
        <div style="display:inline-block;background:#f8fafc;border:2px dashed #0f766e;border-radius:12px;padding:14px 28px;font-size:28px;font-weight:900;letter-spacing:0.25em;color:#0b2545">${opts.otp}</div>
      </div>
      <p style="font-size:13px;color:#64748b;margin-bottom:0">This code is valid for <strong>15 minutes</strong>. If you did not request a password reset, you can safely ignore this email.</p>
    `,
  });
}

export function invoiceReceiptTemplate(opts: {
  store: StoreMeta;
  invoiceNo: string;
  customerName: string;
  paymentMethod: string;
  items: { name: string; qty: number; price: number }[];
  subtotal: number;
  discount: number;
  grandTotal: number;
  newAccount?: { loginId: string; password: string } | null;
}): string {
  const rows = opts.items
    .map(
      (r) =>
        `<tr>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0">${r.name}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center">${r.qty}</td>
          <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right;font-weight:600">&#8377;${r.price.toFixed(2)}</td>
        </tr>`
    )
    .join("");
  const creds = opts.newAccount
    ? `<div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:10px;padding:12px 16px;margin:16px 0">
        <strong style="color:#0f766e">Customer Portal Account Created</strong>
        <p style="margin:6px 0 0;font-size:13px">Track your orders and digital receipts anytime:</p>
        <div style="margin-top:6px;font-size:13px">
          <strong>Login (Email/Phone):</strong> ${opts.newAccount.loginId}<br/>
          <strong>Default Password:</strong> <code>${opts.newAccount.password}</code>
        </div>
      </div>`
    : "";

  return renderEmailLayout({
    store: opts.store,
    badge: `Tax Invoice • ${opts.invoiceNo}`,
    title: "Thank You for Your Purchase",
    ctaLabel: "View My Orders",
    ctaHref: `${BASE_URL}/customer-login`,
    bodyHtml: `
      <p style="margin-top:0">Hello <strong>${opts.customerName || "Customer"}</strong>, here is your digital receipt for <strong>${opts.invoiceNo}</strong> (Paid via <strong>${opts.paymentMethod}</strong>).</p>
      ${creds}
      <table style="width:100%;border-collapse:collapse;margin:14px 0;font-size:13px">
        <thead>
          <tr style="background:#f8fafc;color:#475569;text-transform:uppercase;font-size:11px">
            <th style="padding:8px 10px;text-align:left">Medicine</th>
            <th style="padding:8px 10px;text-align:center">Qty</th>
            <th style="padding:8px 10px;text-align:right">Amount</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;font-size:13px">
        <div style="display:flex;justify-content:space-between;margin-bottom:4px"><span>Subtotal (GST Incl.):</span><strong>&#8377;${opts.subtotal.toFixed(2)}</strong></div>
        <div style="display:flex;justify-content:space-between;margin-bottom:6px"><span>Discount:</span><strong>-&#8377;${opts.discount.toFixed(2)}</strong></div>
        <div style="display:flex;justify-content:space-between;border-top:1px solid #cbd5e1;padding-top:6px;font-size:15px;color:#0b2545"><strong>Grand Total:</strong><strong>&#8377;${opts.grandTotal.toFixed(2)}</strong></div>
      </div>
    `,
  });
}

export function purchaseOrderTemplate(opts: {
  store: StoreMeta;
  badge: string;
  title: string;
  poNumber: string;
  supplierName: string;
  status: string;
  total: number;
  notes?: string;
  items?: { name: string; qty: number; unit: string; price: number }[];
  ctaLabel: string;
  ctaPath: string;
}): string {
  const itemsTable =
    opts.items && opts.items.length > 0
      ? `<table style="width:100%;border-collapse:collapse;margin:14px 0;font-size:13px">
          <thead>
            <tr style="background:#f8fafc;color:#475569;text-transform:uppercase;font-size:11px">
              <th style="padding:8px 10px;text-align:left">Medicine</th>
              <th style="padding:8px 10px;text-align:center">Qty / Unit</th>
              <th style="padding:8px 10px;text-align:right">Rate</th>
            </tr>
          </thead>
          <tbody>
            ${opts.items
              .map(
                (i) =>
                  `<tr>
                    <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0">${i.name}</td>
                    <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:center">${i.qty} ${i.unit}</td>
                    <td style="padding:8px 10px;border-bottom:1px solid #e2e8f0;text-align:right">&#8377;${i.price.toFixed(2)}</td>
                  </tr>`
              )
              .join("")}
          </tbody>
        </table>`
      : "";

  return renderEmailLayout({
    store: opts.store,
    badge: opts.badge,
    title: opts.title,
    ctaLabel: opts.ctaLabel,
    ctaHref: `${BASE_URL}${opts.ctaPath}`,
    bodyHtml: `
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:12px 16px;margin-bottom:14px">
        <div><strong>PO Number:</strong> ${opts.poNumber}</div>
        <div><strong>Supplier:</strong> ${opts.supplierName}</div>
        <div><strong>Status:</strong> <span style="text-transform:uppercase;font-weight:700;color:#0f766e">${opts.status}</span></div>
        <div><strong>Order Total:</strong> &#8377;${opts.total.toFixed(2)}</div>
        ${opts.notes ? `<div><strong>Notes:</strong> ${opts.notes}</div>` : ""}
      </div>
      ${itemsTable}
    `,
  });
}

export function returnNotificationTemplate(opts: {
  store: StoreMeta;
  badge: string;
  title: string;
  returnId: number;
  invoiceNo: string;
  customerName: string;
  refundAmount: number;
  status: string;
  reason?: string;
  ctaPath: string;
}): string {
  return renderEmailLayout({
    store: opts.store,
    badge: opts.badge,
    title: opts.title,
    ctaLabel: "View Return Details",
    ctaHref: `${BASE_URL}${opts.ctaPath}`,
    bodyHtml: `
      <div style="background:#f8fafc;border:1px solid #e2e8f0;border-radius:10px;padding:14px 18px">
        <div><strong>Return #:</strong> RET-${opts.returnId}</div>
        <div><strong>Invoice:</strong> ${opts.invoiceNo}</div>
        <div><strong>Customer:</strong> ${opts.customerName}</div>
        <div><strong>Refund Amount:</strong> &#8377;${opts.refundAmount.toFixed(2)}</div>
        <div><strong>Status:</strong> <span style="text-transform:uppercase;font-weight:700;color:#0f766e">${opts.status}</span></div>
        ${opts.reason ? `<div><strong>Reason:</strong> ${opts.reason}</div>` : ""}
      </div>
    `,
  });
}

export function messageNotificationTemplate(opts: {
  store: StoreMeta;
  badge: string;
  title: string;
  senderName: string;
  subject?: string;
  message: string;
  ctaPath: string;
}): string {
  return renderEmailLayout({
    store: opts.store,
    badge: opts.badge,
    title: opts.title,
    ctaLabel: "Open Messages",
    ctaHref: `${BASE_URL}${opts.ctaPath}`,
    bodyHtml: `
      <p style="margin-top:0"><strong>From:</strong> ${opts.senderName}</p>
      ${opts.subject ? `<p><strong>Subject:</strong> ${opts.subject}</p>` : ""}
      <div style="background:#f8fafc;border-left:4px solid #0f766e;padding:12px 16px;border-radius:6px;white-space:pre-line">${opts.message}</div>
    `,
  });
}
