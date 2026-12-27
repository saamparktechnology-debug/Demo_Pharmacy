"use client";

import React, { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { money, dateF, invNo, withBase } from "@/lib/format";

export default function InvoicePage() {
  const params = useParams<{ id: string }>();
  const [data, setData] = useState<{
    sale: Record<string, unknown>;
    items: Record<string, unknown>[];
  } | null>(null);

  useEffect(() => {
    fetch(withBase(`/api/sales?id=${params.id}`))
      .then((r) => r.json())
      .then((d) => { if (d.sale) setData(d); });
  }, [params.id]);

  const s = data?.sale;

  return (
    <AdminShell title="Tax Invoice">
      <div className="page-hdr no-print">
        <div><h1 className="page-title">Invoice {invNo(Number(params.id))}</h1></div>
        <div className="page-actions">
          <Link href="/sales" className="btn btn-ghost">+ New Sale</Link>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print Invoice</button>
        </div>
      </div>

      {!s ? (
        <div className="card"><div className="card-body">Loading invoice...</div></div>
      ) : (
        <div className="card" style={{ maxWidth: 760, margin: "0 auto" }}>
          <div style={{ background: "var(--navy)", color: "#fff", padding: "24px 28px", borderRadius: "var(--rxl) var(--rxl) 0 0" }}>
            <h2 style={{ fontSize: "1.4rem", fontWeight: 800 }}>SAAMPARK Pharmacy</h2>
            <p style={{ fontSize: ".85rem", opacity: 0.85, marginTop: 4 }}>
              Invoice #{invNo(Number(s.id))} &bull; Date: {dateF(String(s.sale_date))}
            </p>
          </div>
          <div className="card-body">
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 12, marginBottom: 18 }}>
              <div>
                <div className="text-xs text-muted">Billed To</div>
                <div className="fw-700">{String(s.customer_name || "Walk-in Customer")}</div>
                {Boolean(s.customer_phone) && <div className="text-sm">{String(s.customer_phone)}</div>}
              </div>
              <div>
                <div className="text-xs text-muted">Payment Mode</div>
                <div className="fw-700">{String(s.payment_method || "cash").toUpperCase()}</div>
              </div>
            </div>

            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Medicine</th><th>Batch</th><th>Qty</th><th className="tr">MRP</th><th className="tr">Amount</th></tr></thead>
                <tbody>
                  {data.items.map((it) => (
                    <tr key={String(it.id)}>
                      <td className="fw-600">{String(it.medicine_name)}</td>
                      <td>{String(it.batch_no)}</td>
                      <td>{String(it.quantity)}</td>
                      <td className="tr">{money(Number(it.mrp))}</td>
                      <td className="tr fw-600">{money(Number(it.price))}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ marginTop: 18, padding: 14, background: "var(--g1)", borderRadius: "var(--r)", border: "1px solid var(--g3)" }}>
              <div style={{ display: "flex", justifyContent: "space-between" }}><span>Taxable Value</span><span>{money(Number(s.total_amount))}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}><span>GST Included</span><span>{money(Number(s.gst_amount))}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between", marginTop: 4 }}><span>Discount</span><span>-{money(Number(s.discount_amount))}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between", fontWeight: 800, fontSize: "1.1rem", borderTop: "1px solid var(--g3)", paddingTop: 8, marginTop: 8 }}>
                <span>Grand Total</span><span>{money(Number(s.grand_total))}</span>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
