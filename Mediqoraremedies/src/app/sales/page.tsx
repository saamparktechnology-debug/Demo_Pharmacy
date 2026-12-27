"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { AdminShell } from "@/components/AdminShell";
import { money, dateF, withBase } from "@/lib/format";

interface ActiveBatch {
  id: number;
  medicine_id: number;
  medicine_name: string;
  batch_no: string;
  expiry_date: string;
  quantity: number;
  mrp: number;
  gst_percent: number;
}

interface CartItem {
  batch_id: number;
  medicine_id: number;
  name: string;
  batch_no: string;
  mrp: number;
  qty: number;
  maxQty: number;
}

export default function SalesPOSPage() {
  const router = useRouter();
  const [batches, setBatches] = useState<ActiveBatch[]>([]);
  const [customers, setCustomers] = useState<{ id: number; name: string; phone: string }[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [custId, setCustId] = useState("");
  const [discPct, setDiscPct] = useState(0);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [upiRef, setUpiRef] = useState("");
  const [err, setErr] = useState("");
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch(withBase("/api/batches?active=1")).then((r) => r.json()),
      fetch(withBase("/api/customers")).then((r) => r.json()),
    ]).then(([b, c]) => {
      setBatches(b.batches || []);
      setCustomers(c.customers || []);
    });
  }, []);

  function addToCart(b: ActiveBatch) {
    setCart((prev) => {
      const existing = prev.find((i) => i.batch_id === b.id);
      if (existing) {
        if (existing.qty >= b.quantity) return prev;
        return prev.map((i) => (i.batch_id === b.id ? { ...i, qty: i.qty + 1 } : i));
      }
      return [
        ...prev,
        {
          batch_id: b.id,
          medicine_id: b.medicine_id,
          name: b.medicine_name,
          batch_no: b.batch_no,
          mrp: Number(b.mrp),
          qty: 1,
          maxQty: b.quantity,
        },
      ];
    });
  }

  function updateQty(batchId: number, qty: number) {
    if (qty <= 0) {
      setCart((prev) => prev.filter((i) => i.batch_id !== batchId));
      return;
    }
    setCart((prev) => prev.map((i) => (i.batch_id === batchId ? { ...i, qty: Math.min(qty, i.maxQty) } : i)));
  }

  const inclTotal = cart.reduce((s, i) => s + i.mrp * i.qty, 0);
  const discAmt = Math.min(inclTotal, Math.round(inclTotal * (Math.max(0, discPct) / 100) * 100) / 100);
  const grandTotal = Math.max(0, inclTotal - discAmt);

  async function checkout() {
    if (cart.length === 0) return;
    setErr("");
    setSubmitting(true);
    try {
      const res = await fetch(withBase("/api/sales"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          items: cart.map((i) => ({ batch_id: i.batch_id, qty: i.qty })),
          customer_id: custId ? Number(custId) : null,
          discount_pct: discPct,
          payment_method: paymentMethod,
          upi_ref: upiRef,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setErr(data.error || "Failed to complete sale.");
        setSubmitting(false);
        return;
      }
      router.push(`/invoice/${data.id}`);
    } catch {
      setErr("Network error.");
      setSubmitting(false);
    }
  }

  const filtered = batches.filter((b) =>
    `${b.medicine_name} ${b.batch_no}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminShell title="New Sale / POS">
      <div className="page-hdr">
        <div>
          <h1 className="page-title">Point of Sale (POS)</h1>
          <p className="page-sub">Select active batches to add to bill (GST-inclusive MRP)</p>
        </div>
        <div className="search-bar">
          <input placeholder="Search medicine or batch..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {err && <div className="alert alert-danger">{err}</div>}

      <div className="pos-grid">
        <div className="card">
          <div className="card-hdr"><div className="card-title">Available Stock ({filtered.length})</div></div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Stock</th><th>MRP</th><th className="tr">Add</th></tr></thead>
                <tbody>
                  {filtered.length === 0 ? (
                    <tr><td colSpan={6} className="tc" style={{ color: "var(--g5)" }}>No active stock available.</td></tr>
                  ) : filtered.map((b) => (
                    <tr key={b.id}>
                      <td className="fw-600">{b.medicine_name}</td>
                      <td>{b.batch_no}</td>
                      <td>{dateF(b.expiry_date)}</td>
                      <td><span className="chip chip-green">{b.quantity}</span></td>
                      <td className="fw-600">{money(b.mrp)}</td>
                      <td className="tr">
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => addToCart(b)}>+ Add</button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-hdr">
            <div className="card-title">Bill Cart ({cart.length})</div>
            {cart.length > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCart([])}>Clear</button>
            )}
          </div>
          <div className="card-body">
            {cart.length === 0 ? (
              <p style={{ color: "var(--g5)", fontSize: ".88rem", textAlign: "center", padding: "18px 0" }}>Cart is empty.</p>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16 }}>
                {cart.map((i) => (
                  <div key={i.batch_id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, paddingBottom: 10, borderBottom: "1px solid var(--g3)" }}>
                    <div style={{ minWidth: 0 }}>
                      <div className="fw-600" style={{ fontSize: ".86rem" }}>{i.name}</div>
                      <div style={{ fontSize: ".74rem", color: "var(--g5)" }}>{i.batch_no} &bull; {money(i.mrp)}</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 6 }}>
                      <input
                        type="number"
                        className="form-control"
                        style={{ width: 64, padding: "5px 8px" }}
                        min={1}
                        max={i.maxQty}
                        value={i.qty}
                        onChange={(e) => updateQty(i.batch_id, Number(e.target.value))}
                      />
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => updateQty(i.batch_id, 0)}>✕</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Customer (Optional)</label>
              <select className="form-control" value={custId} onChange={(e) => setCustId(e.target.value)}>
                <option value="">Walk-in Customer</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.phone})</option>)}
              </select>
            </div>
            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Discount %</label>
                <input className="form-control" type="number" min={0} max={100} step="0.5" placeholder="0" value={discPct || ""} onChange={(e) => setDiscPct(e.target.value === "" ? 0 : Number(e.target.value))} />
              </div>
              <div className="form-group">
                <label className="form-label">Payment</label>
                <select className="form-control" value={paymentMethod} onChange={(e) => setPaymentMethod(e.target.value)}>
                  <option value="cash">Cash</option>
                  <option value="upi">UPI</option>
                  <option value="card">Card</option>
                  <option value="cheque">Cheque</option>
                  <option value="credit">Credit</option>
                </select>
              </div>
            </div>
            {paymentMethod === "upi" && (
              <div className="form-group">
                <label className="form-label">UPI Reference</label>
                <input className="form-control" value={upiRef} onChange={(e) => setUpiRef(e.target.value)} placeholder="UTR / Ref No." />
              </div>
            )}

            <div style={{ background: "var(--g1)", padding: 14, borderRadius: "var(--r)", border: "1px solid var(--g3)", marginBottom: 14 }}>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".85rem" }}><span>Subtotal (GST Incl.)</span><span>{money(inclTotal)}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".85rem", marginTop: 4 }}><span>Discount</span><span>-{money(discAmt)}</span></div>
              <div style={{ display: "flex", justifyContent: "space-between", fontSize: "1.05rem", fontWeight: 800, color: "var(--navy)", borderTop: "1px solid var(--g3)", paddingTop: 8, marginTop: 8 }}>
                <span>Grand Total</span><span>{money(grandTotal)}</span>
              </div>
            </div>

            <button type="button" className="btn btn-primary btn-block btn-lg" disabled={cart.length === 0 || submitting} onClick={checkout}>
              {submitting ? "Processing..." : "Finalize Sale & Print Invoice"}
            </button>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
