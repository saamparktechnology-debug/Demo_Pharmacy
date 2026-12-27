import { NextRequest, NextResponse } from "next/server";
import bcrypt from "bcryptjs";
import { query, queryOne, transaction } from "@db/index";
import { requireApiSession } from "@/lib/api";
import { sendMail } from "@/lib/mailer";
import { invNo, money } from "@/lib/format";

export async function GET(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff", "customer"]);
  if ("error" in auth) return auth.error;

  const saleId = req.nextUrl.searchParams.get("id");
  if (saleId) {
    const sale = await queryOne(
      `SELECT s.*, c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email, c.address AS customer_address
       FROM sales s
       LEFT JOIN customers c ON c.id = s.customer_id
       WHERE s.id = ?`,
      [Number(saleId)]
    );
    if (!sale) return NextResponse.json({ error: "Invoice not found" }, { status: 404 });
    if (auth.session.role === "customer" && (sale as { customer_id: number }).customer_id !== auth.session.id) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    const items = await query(
      `SELECT si.*, m.name AS medicine_name, m.hsn_code, m.gst_percent, b.batch_no, b.expiry_date
       FROM sales_items si
       LEFT JOIN medicines m ON m.id = si.medicine_id
       LEFT JOIN batches b ON b.id = si.batch_id
       WHERE si.sale_id = ?`,
      [Number(saleId)]
    );
    return NextResponse.json({ sale, items });
  }

  const isCust = auth.session.role === "customer";
  const sales = isCust
    ? await query(
        `SELECT s.*, c.name AS customer_name FROM sales s
         LEFT JOIN customers c ON c.id = s.customer_id
         WHERE s.customer_id = ? ORDER BY s.id DESC`,
        [auth.session.id]
      )
    : await query(
        `SELECT s.*, c.name AS customer_name, c.phone AS customer_phone FROM sales s
         LEFT JOIN customers c ON c.id = s.customer_id
         ORDER BY s.id DESC`
      );
  return NextResponse.json({ sales });
}

export async function POST(req: NextRequest) {
  const auth = await requireApiSession(["admin", "staff"]);
  if ("error" in auth) return auth.error;

  const body = await req.json();
  const items = Array.isArray(body.items) ? body.items : [];
  if (items.length === 0) {
    return NextResponse.json({ error: "Cart is empty." }, { status: 400 });
  }

  const custName = String(body.customer_name || "").trim();
  const custPhone = String(body.customer_phone || "").trim();
  const custEmail = String(body.customer_email || "").trim().toLowerCase();

  try {
    const result = await transaction(async (conn) => {
      let sub = 0;
      let gstAmt = 0;
      let inclTotal = 0;

      const resolved: { medicine_id: number; batch_id: number; name: string; qty: number; mrp: number; price: number }[] = [];

      for (const item of items) {
        const batchId = Number(item.batch_id);
        const qty = Math.max(1, Number(item.qty || 1));

        const [bRows] = await conn.query(
          `SELECT b.id, b.medicine_id, b.quantity, b.mrp, b.expiry_date, m.name AS med_name, m.gst_percent
           FROM batches b
           JOIN medicines m ON m.id = b.medicine_id
           WHERE b.id = ? FOR UPDATE`,
          [batchId]
        );
        const batch = (bRows as {
          id: number;
          medicine_id: number;
          quantity: number;
          mrp: number;
          expiry_date: string;
          med_name: string;
          gst_percent: number;
        }[])[0];

        if (!batch) throw new Error("Batch not found.");
        if (batch.expiry_date && batch.expiry_date < new Date().toISOString().slice(0, 10)) {
          throw new Error(`${batch.med_name} is expired.`);
        }
        if (batch.quantity < qty) {
          throw new Error(`Insufficient stock for ${batch.med_name}.`);
        }

        const mrp = Number(batch.mrp);
        const price = Math.round(mrp * qty * 100) / 100;
        const gstPct = Number(batch.gst_percent ?? 18);
        const baseAmt = Math.round((price / (1 + gstPct / 100)) * 100) / 100;
        const itemGst = Math.round((price - baseAmt) * 100) / 100;

        sub += baseAmt;
        gstAmt += itemGst;
        inclTotal += price;
        resolved.push({ medicine_id: batch.medicine_id, batch_id: batchId, name: batch.med_name, qty, mrp, price });
      }

      sub = Math.round(sub * 100) / 100;
      gstAmt = Math.round(gstAmt * 100) / 100;
      inclTotal = Math.round(inclTotal * 100) / 100;

      let discAmt = Math.max(0, Number(body.discount_amt || 0));
      const discPct = Math.max(0, Number(body.discount_pct || 0));
      if (discPct > 0) {
        discAmt = Math.round(inclTotal * (discPct / 100) * 100) / 100;
      }
      discAmt = Math.min(discAmt, inclTotal);
      const grand = Math.max(0, Math.round((inclTotal - discAmt) * 100) / 100);

      let finalCustomerId: number | null = body.customer_id ? Number(body.customer_id) : null;
      let finalCustomerName = custName;
      let finalCustomerEmail = custEmail;
      let finalCustomerPhone = custPhone;
      let createdNewCustomer = false;

      if (finalCustomerId) {
        const [cRows] = await conn.query("SELECT id, name, email, phone FROM customers WHERE id = ? LIMIT 1", [finalCustomerId]);
        const c = (cRows as { id: number; name: string; email: string | null; phone: string | null }[])[0];
        if (c) {
          finalCustomerName = c.name;
          finalCustomerEmail = c.email || "";
          finalCustomerPhone = c.phone || "";
        }
      } else if (custName || custPhone || custEmail) {
        const conds: string[] = [];
        const cParams: string[] = [];
        if (custPhone) {
          conds.push("(phone <> '' AND phone = ?)");
          cParams.push(custPhone);
        }
        if (custEmail) {
          conds.push("(email <> '' AND LOWER(email) = LOWER(?))");
          cParams.push(custEmail);
        }
        let existing: { id: number; name: string; email: string | null; phone: string | null; password: string | null } | undefined;
        if (conds.length > 0) {
          const [eRows] = await conn.query(
            `SELECT id, name, email, phone, password FROM customers WHERE ${conds.join(" OR ")} LIMIT 1`,
            cParams
          );
          existing = (eRows as typeof existing[])[0];
        }

        if (existing) {
          finalCustomerId = existing.id;
          finalCustomerName = existing.name;
          finalCustomerEmail = existing.email || custEmail;
          finalCustomerPhone = existing.phone || custPhone;
          const setCols: string[] = [];
          const setVals: (string | number)[] = [];
          if (!existing.email && custEmail) { setCols.push("email = ?"); setVals.push(custEmail); }
          if (!existing.phone && custPhone) { setCols.push("phone = ?"); setVals.push(custPhone); }
          if (!existing.password) {
            setCols.push("password = ?");
            setVals.push(await bcrypt.hash("123456", 10));
            createdNewCustomer = true;
          }
          if (setCols.length > 0) {
            await conn.execute(`UPDATE customers SET ${setCols.join(", ")}, updated_at = NOW() WHERE id = ?`, [...setVals, existing.id]);
          }
        } else {
          const resolvedName = custName || (custPhone ? `Customer ${custPhone}` : custEmail.split("@")[0]);
          const defaultHash = await bcrypt.hash("123456", 10);
          const [cRes] = await conn.execute(
            `INSERT INTO customers (name, phone, email, address, password, active, verified, created_at, updated_at)
             VALUES (?, ?, ?, '', ?, 1, 1, NOW(), NOW())`,
            [resolvedName, custPhone, custEmail, defaultHash]
          );
          finalCustomerId = (cRes as { insertId: number }).insertId;
          finalCustomerName = resolvedName;
          createdNewCustomer = true;
        }
      }

      const [res] = await conn.execute(
        `INSERT INTO sales (customer_id, sale_date, total_amount, gst_amount, discount_amount, discount_id, grand_total, payment_method, upi_ref, cheque_no, cheque_bank, cheque_date, created_by, created_at)
         VALUES (?, CURDATE(), ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW())`,
        [
          finalCustomerId,
          sub,
          gstAmt,
          discAmt,
          body.discount_id ? Number(body.discount_id) : null,
          grand,
          String(body.payment_method || "cash"),
          String(body.upi_ref || ""),
          String(body.cheque_no || ""),
          String(body.cheque_bank || ""),
          body.cheque_date || null,
          auth.session.id,
        ]
      );
      const id = (res as { insertId: number }).insertId;

      for (const r of resolved) {
        await conn.execute(
          `INSERT INTO sales_items (sale_id, medicine_id, batch_id, quantity, mrp, price) VALUES (?, ?, ?, ?, ?, ?)`,
          [id, r.medicine_id, r.batch_id, r.qty, r.mrp, r.price]
        );
        await conn.execute("UPDATE batches SET quantity = quantity - ?, updated_at = NOW() WHERE id = ?", [
          r.qty,
          r.batch_id,
        ]);
      }

      return {
        id,
        resolved,
        inclTotal,
        discAmt,
        grand,
        paymentMethod: String(body.payment_method || "cash").toUpperCase(),
        finalCustomerName,
        finalCustomerEmail,
        finalCustomerPhone,
        createdNewCustomer,
      };
    });

    let mailSent = false;
    if (result.finalCustomerEmail) {
      try {
        const itemsHtml = result.resolved
          .map(
            (r) =>
              `<tr><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0">${r.name}</td><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;text-align:center">${r.qty}</td><td style="padding:6px 10px;border-bottom:1px solid #e2e8f0;text-align:right">${money(r.price)}</td></tr>`
          )
          .join("");
        const credsHtml = result.createdNewCustomer
          ? `<div style="background:#f0fdfa;border:1px solid #99f6e4;border-radius:8px;padding:12px 16px;margin:16px 0">
              <strong style="color:#0f766e">Customer Portal Account Created</strong>
              <p style="margin:6px 0 0;font-size:14px">You can view your orders and receipts anytime at our Customer Portal:</p>
              <ul style="margin:6px 0 0;padding-left:18px;font-size:14px">
                <li><strong>Login (Email or Phone):</strong> ${result.finalCustomerEmail}${result.finalCustomerPhone ? ` / ${result.finalCustomerPhone}` : ""}</li>
                <li><strong>Default Password:</strong> 123456</li>
              </ul>
            </div>`
          : "";
        mailSent = await sendMail(
          result.finalCustomerEmail,
          `Mediqora Remedies — Invoice Receipt ${invNo(result.id)}`,
          `<div style="font-family:Arial,sans-serif;line-height:1.6;color:#0f172a;max-width:600px">
            <h2 style="color:#0f766e;margin-bottom:4px">Mediqora Remedies — Invoice Receipt</h2>
            <p style="margin-top:0;color:#475569">Invoice: <strong>${invNo(result.id)}</strong> &bull; Payment: <strong>${result.paymentMethod}</strong></p>
            <p>Hello <strong>${result.finalCustomerName || "Customer"}</strong>, thank you for your purchase.</p>
            ${credsHtml}
            <table style="width:100%;border-collapse:collapse;margin:12px 0;font-size:14px">
              <thead><tr style="background:#f8fafc"><th style="padding:8px 10px;text-align:left">Medicine</th><th style="padding:8px 10px;text-align:center">Qty</th><th style="padding:8px 10px;text-align:right">Amount</th></tr></thead>
              <tbody>${itemsHtml}</tbody>
            </table>
            <p style="text-align:right;font-size:14px;margin:4px 0">Subtotal: ${money(result.inclTotal)}</p>
            <p style="text-align:right;font-size:14px;margin:4px 0">Discount: -${money(result.discAmt)}</p>
            <p style="text-align:right;font-size:16px;font-weight:bold;color:#0f172a;margin:6px 0">Grand Total: ${money(result.grand)}</p>
          </div>`
        );
      } catch (mailErr) {
        console.error("Customer receipt mail failed:", mailErr);
      }
    }

    return NextResponse.json({
      ok: true,
      id: result.id,
      customerCreated: result.createdNewCustomer,
      mailSent,
    });
  } catch (err) {
    return NextResponse.json(
      { error: err instanceof Error ? err.message : "Failed to finalize sale." },
      { status: 400 }
    );
  }
}
