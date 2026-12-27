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
  const [customers, setCustomers] = useState<{ id: number; name: string; phone: string; email?: string }[]>([]);
  const [search, setSearch] = useState("");
  const [cart, setCart] = useState<CartItem[]>([]);
  const [custId, setCustId] = useState("");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [custEmail, setCustEmail] = useState("");
  const [showCustSuggest, setShowCustSuggest] = useState(false);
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
          customer_name: custId ? "" : custName.trim(),
          customer_phone: custId ? "" : custPhone.trim(),
          customer_email: custId ? "" : custEmail.trim(),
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
      window.dispatchEvent(new Event("mediqora:refresh-badges"));
      router.push(`/invoice/${data.id}`);
    } catch {
      setErr("Network error.");
      setSubmitting(false);
    }
  }

  const filtered = batches
    .filter((b) => `${b.medicine_name} ${b.batch_no}`.toLowerCase().includes(search.toLowerCase()))
    .sort((a, b) => a.medicine_name.localeCompare(b.medicine_name, undefined, { sensitivity: "base" }));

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
        <div className="card" style={{ alignSelf: "start" }}>
          <div className="card-hdr"><div className="card-title">Available Stock ({filtered.length})</div></div>
          <div className="card-body p0">
            <div className="table-wrap" style={{ maxHeight: "calc(100vh - 230px)", overflowY: "auto" }}>
              <table className="tbl">
                <thead style={{ position: "sticky", top: 0, zIndex: 2 }}><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Stock</th><th>MRP</th><th className="tr">Add</th></tr></thead>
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
                        {(() => {
                          const inCart = cart.find((c) => c.batch_id === b.id)?.qty || 0;
                          const atMax = inCart >= b.quantity;
                          return (
                            <button
                              type="button"
                              className="btn btn-primary btn-sm"
                              disabled={atMax}
                              onClick={() => addToCart(b)}
                            >
                              {atMax ? "Max" : inCart > 0 ? `+ Add (${inCart})` : "+ Add"}
                            </button>
                          );
                        })()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="card" style={{ position: "sticky", top: 84, alignSelf: "start" }}>
          <div className="card-hdr">
            <div className="card-title">
              Bill Cart{" "}
              {cart.length > 0 && (
                <span className="chip chip-blue" style={{ marginLeft: 6 }}>
                  {cart.reduce((s, i) => s + i.qty, 0)} items
                </span>
              )}
            </div>
            {cart.length > 0 && (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setCart([])}>Clear All</button>
            )}
          </div>
          <div className="card-body">
            {cart.length === 0 ? (
              <div style={{ color: "var(--g5)", fontSize: ".88rem", textAlign: "center", padding: "24px 12px", background: "var(--g1)", borderRadius: "var(--r)", border: "1px dashed var(--g3)", marginBottom: 16 }}>
                Select medicines from the left list to start billing.
              </div>
            ) : (
              <div style={{ display: "flex", flexDirection: "column", gap: 10, marginBottom: 16, maxHeight: 280, overflowY: "auto", paddingRight: 4 }}>
                {cart.map((i) => (
                  <div key={i.batch_id} style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 8, padding: "10px 12px", background: "var(--g1)", borderRadius: "var(--r)", border: "1px solid var(--g3)" }}>
                    <div style={{ minWidth: 0, flex: 1 }}>
                      <div className="fw-600" style={{ fontSize: ".86rem", whiteSpace: "nowrap", overflow: "hidden", textOverflow: "ellipsis" }}>{i.name}</div>
                      <div style={{ fontSize: ".74rem", color: "var(--g5)" }}>{i.batch_no} &bull; {money(i.mrp)}/unit</div>
                    </div>
                    <div style={{ display: "flex", alignItems: "center", gap: 4 }}>
                      <button type="button" className="btn btn-ghost btn-sm" style={{ padding: "4px 8px" }} onClick={() => updateQty(i.batch_id, i.qty - 1)}>-</button>
                      <input
                        type="number"
                        className="form-control"
                        style={{ width: 52, padding: "4px 6px", textAlign: "center" }}
                        min={1}
                        max={i.maxQty}
                        value={i.qty}
                        onChange={(e) => updateQty(i.batch_id, Number(e.target.value))}
                      />
                      <button type="button" className="btn btn-ghost btn-sm" style={{ padding: "4px 8px" }} disabled={i.qty >= i.maxQty} onClick={() => updateQty(i.batch_id, i.qty + 1)}>+</button>
                    </div>
                    <div style={{ textAlign: "right", minWidth: 68 }}>
                      <div className="fw-600" style={{ fontSize: ".85rem" }}>{money(i.mrp * i.qty)}</div>
                      <button type="button" style={{ background: "none", border: "none", color: "var(--red)", fontSize: ".72rem", cursor: "pointer", padding: 0 }} onClick={() => updateQty(i.batch_id, 0)}>Remove</button>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="form-group">
              <label className="form-label">Customer (Optional)</label>
              <select className="form-control" value={custId} onChange={(e) => setCustId(e.target.value)}>
                <option value="">Walk-in / Type Customer Below</option>
                {customers.map((c) => <option key={c.id} value={c.id}>{c.name} ({c.phone || "No Phone"})</option>)}
              </select>
            </div>
            {!custId && (
              <div style={{ background: "var(--g1)", padding: 12, borderRadius: "var(--r)", border: "1px solid var(--g3)", marginBottom: 12 }}>
                <div style={{ fontSize: ".76rem", fontWeight: 700, color: "var(--g6)", marginBottom: 8 }}>
                  New / Walk-in Customer Details (All Optional)
                </div>
                <div className="form-group" style={{ marginBottom: 8, position: "relative" }}>
                  <input
                    className="form-control"
                    placeholder="Customer Name (2+ letters)"
                    value={custName}
                    onFocus={() => setShowCustSuggest(true)}
                    onBlur={() => setTimeout(() => setShowCustSuggest(false), 180)}
                    onChange={(e) => {
                      setCustName(e.target.value);
                      setShowCustSuggest(true);
                    }}
                  />
                  {showCustSuggest && custName.trim().length >= 2 && (() => {
                    const q = custName.trim().toLowerCase();
                    const matches = customers
                      .filter((c) => `${c.name} ${c.phone || ""} ${c.email || ""}`.toLowerCase().includes(q))
                      .slice(0, 6);
                    if (matches.length === 0) return null;
                    return (
                      <div style={{ position: "absolute", left: 0, right: 0, top: "100%", zIndex: 50, background: "#fff", border: "1px solid var(--g3)", borderRadius: "var(--r)", boxShadow: "0 8px 24px rgba(15,23,42,.12)", marginTop: 4, maxHeight: 200, overflowY: "auto" }}>
                        {matches.map((c) => (
                          <button
                            key={c.id}
                            type="button"
                            onMouseDown={(e) => {
                              e.preventDefault();
                              setCustId(String(c.id));
                              setCustName(c.name);
                              setCustPhone(c.phone || "");
                              setCustEmail(c.email || "");
                              setShowCustSuggest(false);
                            }}
                            style={{ display: "block", width: "100%", textAlign: "left", padding: "8px 12px", background: "none", border: "none", borderBottom: "1px solid var(--g2)", cursor: "pointer", fontSize: ".82rem" }}
                          >
                            <div className="fw-600" style={{ color: "var(--navy)" }}>{c.name}</div>
                            <div style={{ fontSize: ".73rem", color: "var(--g5)" }}>
                              {c.phone || "No Phone"}{c.email ? ` • ${c.email}` : ""}
                            </div>
                          </button>
                        ))}
                      </div>
                    );
                  })()}
                </div>
                <div className="form-row-2" style={{ marginBottom: 0 }}>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <input className="form-control" placeholder="Phone (Optional)" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} />
                  </div>
                  <div className="form-group" style={{ marginBottom: 0 }}>
                    <input type="email" className="form-control" placeholder="Email (Optional)" value={custEmail} onChange={(e) => setCustEmail(e.target.value)} />
                  </div>
                </div>
              </div>
            )}
            <div className="form-row-2">
              <div className="form-group">
                <label className="form-label">Discount %</label>
                <input className="form-control" type="number" min={0} max={100} step="0.5" placeholder="0" value={discPct || ""} onChange={(e) => setDiscPct(e.target.value === "" ? 0 : Number(e.target.value))} />
                <div style={{ display: "flex", gap: 4, marginTop: 6 }}>
                  {[0, 5, 10, 15].map((p) => (
                    <button
                      key={p}
                      type="button"
                      className={`btn btn-sm ${discPct === p ? "btn-primary" : "btn-ghost"}`}
                      style={{ padding: "3px 8px", fontSize: ".72rem" }}
                      onClick={() => setDiscPct(p)}
                    >
                      {p}%
                    </button>
                  ))}
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Payment Method</label>
                <div style={{ display: "flex", flexWrap: "wrap", gap: 5 }}>
                  {[
                    { id: "cash", label: "Cash" },
                    { id: "upi", label: "UPI" },
                    { id: "card", label: "Card" },
                    { id: "cheque", label: "Cheque" },
                    { id: "credit", label: "Credit" },
                  ].map((pm) => (
                    <button
                      key={pm.id}
                      type="button"
                      className={`btn btn-sm ${paymentMethod === pm.id ? "btn-primary" : "btn-ghost"}`}
                      style={{ padding: "5px 10px", fontSize: ".76rem" }}
                      onClick={() => setPaymentMethod(pm.id)}
                    >
                      {pm.label}
                    </button>
                  ))}
                </div>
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
