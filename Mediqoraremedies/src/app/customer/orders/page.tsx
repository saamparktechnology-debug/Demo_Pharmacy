"use client";

import React, { Suspense, useEffect, useState } from "react";
import { useSearchParams } from "next/navigation";
import { PortalShell } from "@/components/PortalShell";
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
}

interface SaleItem {
  id: number;
  medicine_name: string;
  batch_no?: string;
  expiry_date?: string;
  quantity: number;
  mrp: number;
  price: number;
}

function CustomerOrdersInner() {
  const params = useSearchParams();
  const initialId = params.get("id");
  const [sales, setSales] = useState<Record<string, unknown>[]>([]);
  const [selected, setSelected] = useState<{ sale: SaleDetail; items: SaleItem[] } | null>(null);
  const [loadingReceipt, setLoadingReceipt] = useState(false);

  useEffect(() => {
    fetch(withBase("/api/sales")).then((r) => r.json()).then((d) => setSales(d.sales || []));
  }, []);

  async function openReceipt(saleId: number) {
    setLoadingReceipt(true);
    try {
      const res = await fetch(withBase(`/api/sales?id=${saleId}`));
      const d = await res.json();
      if (res.ok && d.sale) {
        setSelected({ sale: d.sale, items: d.items || [] });
      }
    } finally {
      setLoadingReceipt(false);
    }
  }

  useEffect(() => {
    if (initialId) openReceipt(Number(initialId));
  }, [initialId]);

  return (
    <PortalShell type="customer" title="My Orders">
      <div className="page-hdr">
        <div>
          <h1 className="page-title">My Orders</h1>
          <p className="page-sub">Click any order to view and print your receipt</p>
        </div>
      </div>

      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Invoice</th><th>Date</th><th>Payment</th><th className="tr">Total</th><th className="tr">Receipt</th></tr></thead>
              <tbody>
                {sales.length === 0 ? (
                  <tr><td colSpan={5} className="tc" style={{ color: "var(--g5)" }}>No orders found.</td></tr>
                ) : sales.map((s) => {
                  const sid = Number(s.id);
                  return (
                    <tr key={sid} style={{ cursor: "pointer" }} onClick={() => openReceipt(sid)}>
                      <td className="fw-600" style={{ color: "var(--teal)" }}>{invNo(sid)}</td>
                      <td>{dateF(String(s.sale_date))}</td>
                      <td><span className="chip chip-blue">{String(s.payment_method || "cash").toUpperCase()}</span></td>
                      <td className="tr fw-600">{money(Number(s.grand_total))}</td>
                      <td className="tr">
                        <button type="button" className="btn btn-primary btn-sm" onClick={(e) => { e.stopPropagation(); openReceipt(sid); }}>
                          View Receipt
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {(loadingReceipt || selected) && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9000, background: "rgba(15,23,42,.68)", backdropFilter: "blur(5px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => setSelected(null)}>
          <div className="card" style={{ width: "100%", maxWidth: 640, maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div className="card-hdr">
              <div className="card-title">{selected ? `Order Receipt — ${invNo(selected.sale.id)}` : "Loading Receipt..."}</div>
              <div style={{ display: "flex", gap: 8 }}>
                {selected && <button type="button" className="btn btn-primary btn-sm" onClick={() => window.print()}>Print</button>}
                <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelected(null)}>Close</button>
              </div>
            </div>
            {loadingReceipt ? (
              <div className="card-body">Loading order details...</div>
            ) : selected && (
              <div className="card-body">
                <div style={{ display: "flex", justifyContent: "space-between", flexWrap: "wrap", gap: 10, marginBottom: 14, fontSize: ".86rem" }}>
                  <div><strong>Date:</strong> {dateF(selected.sale.sale_date)}</div>
                  <div><strong>Payment:</strong> {String(selected.sale.payment_method || "cash").toUpperCase()}{selected.sale.upi_ref ? ` (${selected.sale.upi_ref})` : ""}</div>
                </div>
                <div className="table-wrap" style={{ marginBottom: 14 }}>
                  <table className="tbl">
                    <thead><tr><th>Medicine</th><th>Batch</th><th className="tr">Qty</th><th className="tr">MRP</th><th className="tr">Amount</th></tr></thead>
                    <tbody>
                      {selected.items.map((it) => (
                        <tr key={it.id}>
                          <td className="fw-600">{it.medicine_name}</td>
                          <td>{it.batch_no || "—"}</td>
                          <td className="tr">{it.quantity}</td>
                          <td className="tr">{money(it.mrp)}</td>
                          <td className="tr fw-600">{money(it.price)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
                <div style={{ background: "var(--g1)", padding: 12, borderRadius: "var(--r)", border: "1px solid var(--g3)" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".84rem" }}><span>Taxable Value</span><span>{money(selected.sale.total_amount)}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".84rem", marginTop: 4 }}><span>GST Included</span><span>{money(selected.sale.gst_amount)}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".84rem", marginTop: 4 }}><span>Discount</span><span>-{money(selected.sale.discount_amount)}</span></div>
                  <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.02rem", fontWeight: 800, color: "var(--navy)", borderTop: "1px solid var(--g3)", paddingTop: 8, marginTop: 8 }}>
                    <span>Grand Total</span><span>{money(selected.sale.grand_total)}</span>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </PortalShell>
  );
}

export default function CustomerOrdersPage() {
  return (
    <Suspense fallback={<div style={{ padding: 24 }}>Loading orders...</div>}>
      <CustomerOrdersInner />
    </Suspense>
  );
}
