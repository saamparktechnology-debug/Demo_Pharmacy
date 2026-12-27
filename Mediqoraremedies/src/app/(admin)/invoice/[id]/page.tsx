"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { ShieldCheck } from "lucide-react";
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
  invoice_terms?: string;
  invoice_signatory?: string;
  invoice_signature_img?: string;
}

const DEFAULT_TERMS = [
  "1. Goods once sold will not be taken back without the original invoice.",
  "2. Please verify batch number, expiry date, and medicines before leaving the counter.",
  "3. All disputes are subject to local jurisdiction.",
];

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

  const termLines = (store.invoice_terms || "")
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  const termsToShow = termLines.length > 0 ? termLines : DEFAULT_TERMS;
  const storeName = store.store_name || "Mediqora Remedies";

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
        <div className="card" style={{ maxWidth: 840, margin: "0 auto", borderTop: "4px solid var(--teal)" }}>
          <div className="card-body" style={{ padding: "28px 32px" }}>
            {/* Header with Logo & Invoice Meta */}
            <div style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", flexWrap: "wrap", gap: 18, borderBottom: "2px solid var(--g2)", paddingBottom: 20, marginBottom: 20 }}>
              <div style={{ display: "flex", gap: 14, alignItems: "center" }}>
                <div style={{ width: 60, height: 60, borderRadius: 12, background: "linear-gradient(135deg,#0b2545,#0f766e)", padding: 8, display: "flex", alignItems: "center", justifyContent: "center", flexShrink: 0 }}>
                  <img src={withBase("/img/logo.png")} alt={storeName} style={{ width: "100%", height: "100%", objectFit: "contain" }} />
                </div>
                <div>
                  <h2 style={{ margin: 0, color: "var(--navy)", fontSize: "1.4rem", letterSpacing: "-.01em" }}>
                    {storeName}
                  </h2>
                  {store.store_address && <div style={{ fontSize: ".83rem", color: "var(--g6)", marginTop: 3 }}>{store.store_address}</div>}
                  <div style={{ fontSize: ".8rem", color: "var(--g6)", marginTop: 2 }}>
                    {store.store_phone && <>Ph: {store.store_phone} &bull; </>}
                    {store.store_email && <>{store.store_email}</>}
                  </div>
                  {(store.store_gst || store.store_dl) && (
                    <div style={{ fontSize: ".78rem", color: "var(--g5)", marginTop: 2 }}>
                      {store.store_gst && <>GSTIN: <strong>{store.store_gst}</strong></>}
                      {store.store_gst && store.store_dl && " • "}
                      {store.store_dl && <>DL No: <strong>{store.store_dl}</strong></>}
                    </div>
                  )}
                </div>
              </div>

              <div style={{ textAlign: "right", background: "var(--g1)", padding: "12px 16px", borderRadius: "var(--r)", border: "1px solid var(--g3)" }}>
                <div style={{ fontSize: ".72rem", fontWeight: 800, color: "var(--teal)", letterSpacing: ".1em", textTransform: "uppercase" }}>Tax Invoice</div>
                <div style={{ fontSize: "1.15rem", fontWeight: 800, color: "var(--navy)", marginTop: 2 }}>{invNo(sale.id)}</div>
                <div style={{ fontSize: ".82rem", color: "var(--g6)", marginTop: 3 }}>Date: <strong>{dateF(sale.sale_date)}</strong></div>
                <div style={{ fontSize: ".8rem", marginTop: 6 }}>
                  <span className="chip chip-blue">{String(sale.payment_method || "cash").toUpperCase()}</span>
                  {sale.upi_ref ? <span style={{ marginLeft: 6, color: "var(--g5)" }}>Ref: {sale.upi_ref}</span> : null}
                </div>
              </div>
            </div>

            {/* Billed To */}
            <div style={{ background: "var(--g1)", padding: "12px 16px", borderRadius: "var(--r)", border: "1px solid var(--g3)", marginBottom: 20, display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10 }}>
              <div>
                <div style={{ fontSize: ".72rem", fontWeight: 700, color: "var(--g5)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 3 }}>Billed To</div>
                <div className="fw-600" style={{ fontSize: ".98rem", color: "var(--navy)" }}>{sale.customer_name || "Walk-in Customer"}</div>
                {(sale.customer_phone || sale.customer_email) && (
                  <div style={{ fontSize: ".82rem", color: "var(--g6)", marginTop: 2 }}>
                    {sale.customer_phone && <>Ph: {sale.customer_phone}</>}
                    {sale.customer_phone && sale.customer_email && " • "}
                    {sale.customer_email && <>{sale.customer_email}</>}
                  </div>
                )}
              </div>
              <div style={{ textAlign: "right", fontSize: ".8rem", color: "var(--g5)" }}>
                <div>Items: <strong>{items.reduce((s, i) => s + Number(i.quantity), 0)}</strong></div>
                <div>Currency: <strong>INR (₹)</strong></div>
              </div>
            </div>

            {/* Items Table */}
            <div className="table-wrap" style={{ marginBottom: 22 }}>
              <table className="tbl">
                <thead>
                  <tr>
                    <th>#</th>
                    <th>Medicine</th>
                    <th>Batch</th>
                    <th>Expiry</th>
                    <th className="tr">GST%</th>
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
                      <td className="tr">{Number(it.gst_percent ?? 12)}%</td>
                      <td className="tr">{it.quantity}</td>
                      <td className="tr">{money(it.mrp)}</td>
                      <td className="tr fw-600">{money(it.price)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Footer: Terms & Conditions + Totals + Authorized Digital Signature */}
            <div className="invoice-footer-grid" style={{ display: "grid", gridTemplateColumns: "minmax(0,1.25fr) minmax(0,.95fr)", gap: 20, alignItems: "start", borderTop: "1px solid var(--g3)", paddingTop: 18 }}>
              <div>
                <div style={{ fontSize: ".75rem", fontWeight: 700, color: "var(--navy)", textTransform: "uppercase", letterSpacing: ".06em", marginBottom: 6 }}>
                  Terms &amp; Conditions
                </div>
                <div style={{ fontSize: ".78rem", color: "var(--g6)", lineHeight: 1.6 }}>
                  {termsToShow.map((line, i) => (
                    <div key={i}>{line}</div>
                  ))}
                </div>
              </div>

              <div>
                <div style={{ background: "var(--g1)", padding: 14, borderRadius: "var(--r)", border: "1px solid var(--g3)", marginBottom: 16 }}>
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

                {/* Authorized Digital Signature */}
                <div style={{ border: "1px dashed var(--g4)", borderRadius: "var(--r)", padding: "12px 14px", textAlign: "right", background: "#fff" }}>
                  <div style={{ fontSize: ".72rem", fontWeight: 700, color: "var(--g5)", textTransform: "uppercase", letterSpacing: ".05em" }}>
                    For {storeName}
                  </div>
                  {store.invoice_signature_img ? (
                    <div style={{ margin: "6px 0" }}>
                      <img src={store.invoice_signature_img} alt="Authorized Signature" style={{ maxHeight: 48, objectFit: "contain", marginLeft: "auto" }} />
                    </div>
                  ) : (
                    <div style={{ display: "inline-flex", alignItems: "center", gap: 5, margin: "8px 0 4px", padding: "4px 10px", borderRadius: 6, background: "#ecfdf5", color: "#047857", fontSize: ".75rem", fontWeight: 700, border: "1px solid #a7f3d0" }}>
                      <ShieldCheck size={14} /> Digitally Signed &amp; Authorized
                    </div>
                  )}
                  <div style={{ fontSize: ".82rem", fontWeight: 700, color: "var(--navy)", marginTop: 2 }}>
                    {store.invoice_signatory || "Authorized Signatory"}
                  </div>
                  <div style={{ fontSize: ".7rem", color: "var(--g5)" }}>
                    Computer-generated GST invoice
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
