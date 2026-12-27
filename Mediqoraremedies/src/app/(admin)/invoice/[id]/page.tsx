"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { money, dateF, invNo, withBase } from "@/lib/format";

interface SaleDetail {
  id: number;
  sale_date: string;
  total_amount: number;
  gst_amount: number;
  discount_amount: number;
  grand_total: number;
  payment_method: string;
  upi_ref?: string;
  customer_name?: string;
  customer_phone?: string;
  customer_email?: string;
  customer_address?: string;
}

interface SaleItem {
  id: number;
  medicine_name: string;
  hsn_code?: string;
  gst_percent?: number;
  batch_no?: string;
  expiry_date?: string;
  quantity: number;
  mrp: number;
  price: number;
}

interface StoreSettings {
  store_name?: string;
  store_address?: string;
  store_phone?: string;
  store_email?: string;
  store_gst?: string;
  store_dl?: string;
}

export default function InvoicePage() {
  const params = useParams<{ id: string }>();
  const id = params?.id;
  const [sale, setSale] = useState<SaleDetail | null>(null);
  const [items, setItems] = useState<SaleItem[]>([]);
  const [store, setStore] = useState<StoreSettings>({});
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");

  useEffect(() => {
    if (!id) return;
    Promise.all([
      fetch(withBase(`/api/sales?id=${encodeURIComponent(id)}`)).then((r) => r.json()),
      fetch(withBase("/api/auth/me")).then((r) => r.json()),
    ])
      .then(([sData, meData]) => {
        if (sData.error) {
          setErr(sData.error);
        } else {
          setSale(sData.sale || null);
          setItems(sData.items || []);
        }
        if (meData.settings) setStore(meData.settings);
      })
      .catch(() => setErr("Failed to load invoice."))
      .finally(() => setLoading(false));
  }, [id]);

  return (
    <AdminShell title="Tax Invoice">
      <div className="page-hdr no-print">
        <div>
          <h1 className="page-title">{sale ? invNo(sale.id) : "Tax Invoice"}</h1>
          <p className="page-sub">GST-compliant pharmacy invoice receipt</p>
        </div>
        <div style={{ display: "flex", gap: 8 }}>
          <Link href="/sales" className="btn btn-ghost">+ New Sale</Link>
          <Link href="/sales-history" className="btn btn-ghost">Sales History</Link>
          <button type="button" className="btn btn-primary" onClick={() => window.print()}>Print Invoice</button>
        </div>
      </div>

      {loading ? (
        <div className="card"><div className="card-body">Loading invoice...</div></div>
      ) : err || !sale ? (
        <div className="alert alert-danger">{err || "Invoice not found."}</div>
      ) : (
        <div className="card" style={{ maxWidth: 820, margin: "0 auto" }}>
          <div className="card-body" style={{ padding: 28 }}>
            <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 16, borderBottom: "2px solid var(--g2)", paddingBottom: 18, marginBottom: 18 }}>
              <div>
                <h2 style={{ margin: 0, color: "var(--navy)", fontSize: "1.35rem" }}>
                  {store.store_name || "Mediqora Remedies"}
                </h2>
                {store.store_address && <div style={{ fontSize: ".84rem", color: "var(--g6)", marginTop: 4 }}>{store.store_address}</div>}
                <div style={{ fontSize: ".82rem", color: "var(--g6)", marginTop: 2 }}>
                  {store.store_phone && <>Ph: {store.store_phone} &bull; </>}
                  {store.store_email && <>{store.store_email}</>}
                </div>
                <div style={{ fontSize: ".8rem", color: "var(--g5)", marginTop: 2 }}>
                  {store.store_gst && <>GSTIN: {store.store_gst} &bull; </>}
                  {store.store_dl && <>DL No: {store.store_dl}</>}
                </div>
              </div>
              <div style={{ textAlign: "right" }}>
                <div style={{ fontSize: ".78rem", fontWeight: 700, color: "var(--teal)", letterSpacing: ".08em", textTransform: "uppercase" }}>Tax Invoice</div>
                <div style={{ fontSize: "1.1rem", fontWeight: 800, color: "var(--navy)", marginTop: 2 }}>{invNo(sale.id)}</div>
                <div style={{ fontSize: ".84rem", color: "var(--g6)", marginTop: 2 }}>Date: {dateF(sale.sale_date)}</div>
                <div style={{ fontSize: ".82rem", marginTop: 4 }}>
                  <span className="chip chip-blue">{String(sale.payment_method || "cash").toUpperCase()}</span>
                  {sale.upi_ref ? <span style={{ marginLeft: 6, color: "var(--g5)" }}>Ref: {sale.upi_ref}</span> : null}
                </div>
              </div>
            </div>

            <div style={{ background: "var(--g1)", padding: "12px 16px", borderRadius: "var(--r)", border: "1px solid var(--g3)", marginBottom: 18 }}>
              <div style={{ fontSize: ".75rem", fontWeight: 700, color: "var(--g5)", textTransform: "uppercase", marginBottom: 4 }}>Billed To</div>
              <div className="fw-600">{sale.customer_name || "Walk-in Customer"}</div>
              {(sale.customer_phone || sale.customer_email) && (
                <div style={{ fontSize: ".82rem", color: "var(--g6)", marginTop: 2 }}>
                  {sale.customer_phone && <>Ph: {sale.customer_phone}</>}
                  {sale.customer_phone && sale.customer_email && " • "}
                  {sale.customer_email && <>{sale.customer_email}</>}
                </div>
              )}
            </div>

            <div className="table-wrap" style={{ marginBottom: 18 }}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Medicine</th>
                    <th>Batch</th>
                    <th>Expiry</th>
                    <th>GST%</th>
                    <th className="tr">Qty</th>
                    <th className="tr">MRP</th>
                    <th className="tr">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((it, idx) => (
                    <tr key={it.id}>
                      <td>{idx + 1}</td>
                      <td className="fw-600">
                        {it.medicine_name}
                        {it.hsn_code ? <div style={{ fontSize: ".72rem", color: "var(--g5)" }}>HSN: {it.hsn_code}</div> : null}
                      </td>
                      <td>{it.batch_no || "—"}</td>
                      <td>{it.expiry_date ? dateF(it.expiry_date) : "—"}</td>
                      <td>{Number(it.gst_percent ?? 12)}%</td>
                      <td className="tr">{it.quantity}</td>
                      <td className="tr">{money(it.mrp)}</td>
                      <td className="tr fw-600">{money(it.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div style={{ display: "flex", justifyContent: "flex-end" }}>
              <div style={{ width: 280, background: "var(--g1)", padding: 14, borderRadius: "var(--r)", border: "1px solid var(--g3)" }}>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".84rem", marginBottom: 4 }}>
                  <span>Taxable Value</span><span>{money(sale.total_amount)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".84rem", marginBottom: 4 }}>
                  <span>GST Included</span><span>{money(sale.gst_amount)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".84rem", marginBottom: 4 }}>
                  <span>Discount</span><span>-{money(sale.discount_amount)}</span>
                </div>
                <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.08rem", fontWeight: 800, color: "var(--navy)", borderTop: "1px solid var(--g3)", paddingTop: 8, marginTop: 8 }}>
                  <span>Grand Total</span><span>{money(sale.grand_total)}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
