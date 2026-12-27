"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { money, invNo, dateF, withBase } from "@/lib/format";

interface SaleSummary {
  id: number;
  sale_date: string;
  grand_total: number;
  customer_name?: string;
  customer_phone?: string;
}

interface SaleItemRow {
  id: number;
  medicine_name: string;
  batch_no?: string;
  quantity: number;
  mrp: number;
}

export default function ReturnsPage() {
  const [returns, setReturns] = useState<Record<string, unknown>[]>([]);
  const [search, setSearch] = useState("");
  const [showModal, setShowModal] = useState(false);

  // Admin Create Return state
  const [allSales, setAllSales] = useState<SaleSummary[]>([]);
  const [saleSearch, setSaleSearch] = useState("");
  const [selectedSale, setSelectedSale] = useState<SaleSummary | null>(null);
  const [saleItems, setSaleItems] = useState<SaleItemRow[]>([]);
  const [retQtys, setRetQtys] = useState<Record<number, number>>({});
  const [restockQtys, setRestockQtys] = useState<Record<number, number>>({});
  const [stockStep, setStockStep] = useState(false);
  const [returnToStock, setReturnToStock] = useState<boolean | null>(null);
  const [reason, setReason] = useState("");
  const [refundOverride, setRefundOverride] = useState("");
  const [saving, setSaving] = useState(false);
  const [err, setErr] = useState("");

  // Approve pending customer return modal state
  const [approveTarget, setApproveTarget] = useState<Record<string, unknown> | null>(null);
  const [approveItems, setApproveItems] = useState<SaleItemRow[]>([]);
  const [approveRestock, setApproveRestock] = useState<boolean | null>(null);
  const [approveQtys, setApproveQtys] = useState<Record<number, number>>({});
  const [approving, setApproving] = useState(false);

  async function load() {
    const r = await fetch(withBase("/api/returns"));
    const d = await r.json();
    setReturns(d.returns || []);
  }
  useEffect(() => { load(); }, []);

  async function openApproveModal(r: Record<string, unknown>) {
    setApproveTarget(r);
    setApproveRestock(null);
    setApproveItems([]);
    setApproveQtys({});
    const res = await fetch(withBase(`/api/sales?id=${Number(r.sale_id)}`));
    const d = await res.json();
    const items: SaleItemRow[] = d.items || [];
    setApproveItems(items);
    const init: Record<number, number> = {};
    for (const it of items) init[it.id] = it.quantity;
    setApproveQtys(init);
  }

  async function confirmApprove() {
    if (!approveTarget || approveRestock === null) return;
    setApproving(true);
    try {
      const items = approveRestock
        ? approveItems.map((it) => ({
            sale_item_id: it.id,
            restock_qty: Math.min(it.quantity, Math.max(0, approveQtys[it.id] ?? it.quantity)),
          }))
        : [];
      await fetch(withBase("/api/returns"), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: Number(approveTarget.id),
          status: "processed",
          return_to_stock: approveRestock,
          items,
        }),
      });
      setApproveTarget(null);
      window.dispatchEvent(new Event("mediqora:refresh-badges"));
      load();
    } finally {
      setApproving(false);
    }
  }

  async function setStatus(id: number, status: string) {
    await fetch(withBase("/api/returns"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    window.dispatchEvent(new Event("mediqora:refresh-badges"));
    load();
  }

  async function openNewReturn() {
    setShowModal(true);
    setErr("");
    setSelectedSale(null);
    setSaleItems([]);
    setRetQtys({});
    setRestockQtys({});
    setStockStep(false);
    setReturnToStock(null);
    setReason("");
    setRefundOverride("");
    setSaleSearch("");
    const res = await fetch(withBase("/api/sales"));
    const d = await res.json();
    setAllSales(d.sales || []);
  }

  async function pickSale(s: SaleSummary) {
    setSelectedSale(s);
    setErr("");
    const res = await fetch(withBase(`/api/sales?id=${s.id}`));
    const d = await res.json();
    const items: SaleItemRow[] = d.items || [];
    setSaleItems(items);
    const init: Record<number, number> = {};
    for (const it of items) init[it.id] = 0;
    setRetQtys(init);
    setRestockQtys(init);
    setStockStep(false);
    setReturnToStock(null);
    setRefundOverride("");
  }

  const calculatedRefund = saleItems.reduce((sum, it) => {
    const q = retQtys[it.id] || 0;
    return sum + q * Number(it.mrp);
  }, 0);

  function goToStockStep(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSale) return;
    const chosen = Object.entries(retQtys).filter(([, q]) => q > 0);
    if (chosen.length === 0) {
      setErr("Please select at least 1 item quantity to return.");
      return;
    }
    setErr("");
    const initRestock: Record<number, number> = {};
    for (const [siId, q] of chosen) initRestock[Number(siId)] = q;
    setRestockQtys(initRestock);
    setReturnToStock(null);
    setStockStep(true);
  }

  async function confirmReturn() {
    if (!selectedSale || returnToStock === null) return;
    const chosen = Object.entries(retQtys)
      .filter(([, q]) => q > 0)
      .map(([siId, quantity]) => ({
        sale_item_id: Number(siId),
        quantity,
        restock_qty: returnToStock ? Math.min(quantity, Math.max(0, restockQtys[Number(siId)] ?? quantity)) : 0,
      }));
    setSaving(true);
    setErr("");
    try {
      const finalRefund = refundOverride !== "" ? Number(refundOverride) : Math.round(calculatedRefund * 100) / 100;
      const res = await fetch(withBase("/api/returns"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sale_id: selectedSale.id,
          reason: reason.trim() || "Counter return",
          refund_amount: finalRefund,
          status: "processed",
          return_to_stock: returnToStock,
          items: chosen,
        }),
      });
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || "Failed to process return.");
        setSaving(false);
        return;
      }
      setShowModal(false);
      window.dispatchEvent(new Event("mediqora:refresh-badges"));
      load();
    } catch {
      setErr("Network error.");
    } finally {
      setSaving(false);
    }
  }

  const q = search.trim().toLowerCase();
  const filteredReturns = returns.filter((r) => {
    if (!q) return true;
    const inv = invNo(Number(r.sale_id)).toLowerCase();
    const retCode = `ret-${r.id}`;
    const cname = String(r.customer_name || "walk-in").toLowerCase();
    const cphone = String(r.customer_phone || "").toLowerCase();
    return inv.includes(q) || String(r.sale_id) === q || retCode.includes(q) || cname.includes(q) || cphone.includes(q);
  });

  const sq = saleSearch.trim().toLowerCase();
  const matchingSales = allSales
    .filter((s) => {
      if (!sq) return true;
      const inv = invNo(s.id).toLowerCase();
      const cname = String(s.customer_name || "walk-in").toLowerCase();
      const cphone = String(s.customer_phone || "").toLowerCase();
      return inv.includes(sq) || String(s.id) === sq || cname.includes(sq) || cphone.includes(sq);
    })
    .slice(0, 12);

  return (
    <AdminShell title="Returns">
      <div className="page-hdr">
        <div>
          <h1 className="page-title">Returns &amp; Refunds</h1>
          <p className="page-sub">Search by customer name, phone, or invoice ID and manage returns</p>
        </div>
        <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
          <div className="search-bar">
            <input
              placeholder="Search customer name, phone, or invoice ID..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button type="button" className="btn btn-primary" onClick={openNewReturn}>+ New Return</button>
        </div>
      </div>

      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Return #</th><th>Invoice</th><th>Customer</th><th>Reason</th><th className="tr">Refund</th><th>Status</th><th>Date</th><th className="tr">Actions</th></tr></thead>
              <tbody>
                {filteredReturns.length === 0 ? (
                  <tr><td colSpan={8} className="tc" style={{ color: "var(--g5)" }}>No matching returns found.</td></tr>
                ) : filteredReturns.map((r) => (
                  <tr key={String(r.id)}>
                    <td className="fw-600">RET-{String(r.id)}</td>
                    <td className="fw-600">{invNo(Number(r.sale_id))}</td>
                    <td>
                      {String(r.customer_name || "Walk-in")}
                      {r.customer_phone ? <div style={{ fontSize: ".74rem", color: "var(--g5)" }}>{String(r.customer_phone)}</div> : null}
                    </td>
                    <td>{String(r.reason || "—")}</td>
                    <td className="tr fw-600">{money(Number(r.refund_amount))}</td>
                    <td><span className={`chip ${r.status === "processed" ? "chip-green" : r.status === "rejected" ? "chip-red" : "chip-orange"}`}>{String(r.status)}</span></td>
                    <td>{dateF(String(r.created_at))}</td>
                    <td className="tr">
                      {r.status === "pending" && (
                        <>
                          <button type="button" className="btn btn-success btn-sm" onClick={() => openApproveModal(r)}>Approve</button>{" "}
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => setStatus(Number(r.id), "rejected")}>Reject</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {showModal && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9000, background: "rgba(15,23,42,.68)", backdropFilter: "blur(5px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => setShowModal(false)}>
          <div className="card" style={{ width: "100%", maxWidth: 680, maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div className="card-hdr">
              <div className="card-title">Create / Process Return</div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setShowModal(false)}>Close</button>
            </div>
            <div className="card-body">
              {err && <div className="alert alert-danger">{err}</div>}
              {!selectedSale ? (
                <>
                  <div className="form-group">
                    <label className="form-label">Search Invoice by ID, Customer Name, or Phone</label>
                    <input
                      className="form-control"
                      placeholder="e.g. MQR-2026-00001, 1, Phone Test User, 9876543210..."
                      value={saleSearch}
                      onChange={(e) => setSaleSearch(e.target.value)}
                      autoFocus
                    />
                  </div>
                  <div className="table-wrap">
                    <table className="tbl">
                      <thead><tr><th>Invoice</th><th>Customer</th><th>Date</th><th className="tr">Total</th><th className="tr">Select</th></tr></thead>
                      <tbody>
                        {matchingSales.length === 0 ? (
                          <tr><td colSpan={5} className="tc" style={{ color: "var(--g5)" }}>No matching invoices.</td></tr>
                        ) : matchingSales.map((s) => (
                          <tr key={s.id}>
                            <td className="fw-600">{invNo(s.id)}</td>
                            <td>
                              {s.customer_name || "Walk-in"}
                              {s.customer_phone ? <div style={{ fontSize: ".74rem", color: "var(--g5)" }}>{s.customer_phone}</div> : null}
                            </td>
                            <td>{dateF(s.sale_date)}</td>
                            <td className="tr fw-600">{money(s.grand_total)}</td>
                            <td className="tr">
                              <button type="button" className="btn btn-primary btn-sm" onClick={() => pickSale(s)}>Select</button>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : !stockStep ? (
                <form onSubmit={goToStockStep}>
                  <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", background: "var(--g1)", padding: "10px 14px", borderRadius: "var(--r)", border: "1px solid var(--g3)", marginBottom: 14 }}>
                    <div>
                      <div className="fw-600">{invNo(selectedSale.id)} &bull; {selectedSale.customer_name || "Walk-in"}</div>
                      <div style={{ fontSize: ".78rem", color: "var(--g5)" }}>{dateF(selectedSale.sale_date)} &bull; Bill Total: {money(selectedSale.grand_total)}</div>
                    </div>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setSelectedSale(null)}>Change Invoice</button>
                  </div>

                  <div className="table-wrap" style={{ marginBottom: 14 }}>
                    <table className="tbl">
                      <thead><tr><th>Medicine</th><th>Batch</th><th className="tr">Sold Qty</th><th className="tr">MRP</th><th className="tr">Return Qty</th></tr></thead>
                      <tbody>
                        {saleItems.map((it) => (
                          <tr key={it.id}>
                            <td className="fw-600">{it.medicine_name}</td>
                            <td>{it.batch_no || "—"}</td>
                            <td className="tr">{it.quantity}</td>
                            <td className="tr">{money(it.mrp)}</td>
                            <td className="tr">
                              <input
                                type="number"
                                className="form-control"
                                style={{ width: 72, display: "inline-block", padding: "4px 8px", textAlign: "center" }}
                                min={0}
                                max={it.quantity}
                                value={retQtys[it.id] || 0}
                                onChange={(e) => setRetQtys((prev) => ({
                                  ...prev,
                                  [it.id]: Math.min(it.quantity, Math.max(0, Number(e.target.value || 0))),
                                }))}
                              />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  <div className="form-row-2">
                    <div className="form-group">
                      <label className="form-label">Return Reason</label>
                      <input className="form-control" placeholder="e.g. Damaged, Wrong item, Expired..." value={reason} onChange={(e) => setReason(e.target.value)} required />
                    </div>
                    <div className="form-group">
                      <label className="form-label">Refund Amount (Auto: {money(calculatedRefund)})</label>
                      <input
                        type="number"
                        step="0.01"
                        min={0}
                        max={selectedSale.grand_total}
                        className="form-control"
                        placeholder={String(Math.round(calculatedRefund * 100) / 100)}
                        value={refundOverride}
                        onChange={(e) => setRefundOverride(e.target.value)}
                      />
                    </div>
                  </div>

                  <button type="submit" className="btn btn-primary btn-block">
                    Process Return
                  </button>
                </form>
              ) : (
                <div>
                  <div style={{ marginBottom: 14 }}>
                    <div className="fw-600" style={{ fontSize: ".98rem", color: "var(--navy)" }}>Return to Sellable Stock?</div>
                    <p style={{ fontSize: ".84rem", color: "var(--g6)", marginTop: 4 }}>
                      Choose whether the returned medicine(s) should be added back to active batch stock or not (e.g. if damaged/expired).
                    </p>
                  </div>

                  <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
                    <button
                      type="button"
                      className={`btn ${returnToStock === true ? "btn-primary" : "btn-ghost"}`}
                      style={{ padding: "12px 14px", justifyContent: "center" }}
                      onClick={() => setReturnToStock(true)}
                    >
                      Yes, Return to Stock
                    </button>
                    <button
                      type="button"
                      className={`btn ${returnToStock === false ? "btn-danger" : "btn-ghost"}`}
                      style={{ padding: "12px 14px", justifyContent: "center" }}
                      onClick={() => setReturnToStock(false)}
                    >
                      No, Do Not Return to Stock
                    </button>
                  </div>

                  {returnToStock === true && (
                    <div className="table-wrap" style={{ marginBottom: 16 }}>
                      <table className="tbl">
                        <thead><tr><th>Medicine</th><th>Batch</th><th className="tr">Returned Qty</th><th className="tr">Return to Stock Qty</th></tr></thead>
                        <tbody>
                          {saleItems.filter((it) => (retQtys[it.id] || 0) > 0).map((it) => {
                            const maxRet = retQtys[it.id] || 0;
                            return (
                              <tr key={it.id}>
                                <td className="fw-600">{it.medicine_name}</td>
                                <td>{it.batch_no || "—"}</td>
                                <td className="tr">{maxRet}</td>
                                <td className="tr">
                                  <input
                                    type="number"
                                    className="form-control"
                                    style={{ width: 78, display: "inline-block", padding: "4px 8px", textAlign: "center" }}
                                    min={0}
                                    max={maxRet}
                                    value={restockQtys[it.id] ?? maxRet}
                                    onChange={(e) => setRestockQtys((prev) => ({
                                      ...prev,
                                      [it.id]: Math.min(maxRet, Math.max(0, Number(e.target.value || 0))),
                                    }))}
                                  />
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  )}

                  <div style={{ display: "flex", gap: 10 }}>
                    <button type="button" className="btn btn-ghost" onClick={() => setStockStep(false)}>Back</button>
                    <button
                      type="button"
                      className="btn btn-primary"
                      style={{ flex: 1 }}
                      disabled={returnToStock === null || saving}
                      onClick={confirmReturn}
                    >
                      {saving ? "Processing..." : "Confirm & Complete Return"}
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {approveTarget && (
        <div style={{ position: "fixed", inset: 0, zIndex: 9000, background: "rgba(15,23,42,.68)", backdropFilter: "blur(5px)", display: "flex", alignItems: "center", justifyContent: "center", padding: 16 }} onClick={() => setApproveTarget(null)}>
          <div className="card" style={{ width: "100%", maxWidth: 620, maxHeight: "90vh", overflowY: "auto" }} onClick={(e) => e.stopPropagation()}>
            <div className="card-hdr">
              <div className="card-title">Approve Return — RET-{String(approveTarget.id)} ({invNo(Number(approveTarget.sale_id))})</div>
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => setApproveTarget(null)}>Close</button>
            </div>
            <div className="card-body">
              <div style={{ marginBottom: 14 }}>
                <div className="fw-600" style={{ fontSize: ".96rem", color: "var(--navy)" }}>Return to Sellable Stock?</div>
                <p style={{ fontSize: ".84rem", color: "var(--g6)", marginTop: 4 }}>
                  Customer: <strong>{String(approveTarget.customer_name || "Walk-in")}</strong> &bull; Refund: <strong>{money(Number(approveTarget.refund_amount))}</strong>
                </p>
              </div>

              <div style={{ display: "grid", gridTemplateColumns: "1fr 1fr", gap: 10, marginBottom: 16 }}>
                <button
                  type="button"
                  className={`btn ${approveRestock === true ? "btn-primary" : "btn-ghost"}`}
                  style={{ padding: "12px 14px", justifyContent: "center" }}
                  onClick={() => setApproveRestock(true)}
                >
                  Yes, Return to Stock
                </button>
                <button
                  type="button"
                  className={`btn ${approveRestock === false ? "btn-danger" : "btn-ghost"}`}
                  style={{ padding: "12px 14px", justifyContent: "center" }}
                  onClick={() => setApproveRestock(false)}
                >
                  No, Do Not Return to Stock
                </button>
              </div>

              {approveRestock === true && (
                <div className="table-wrap" style={{ marginBottom: 16 }}>
                  <table className="tbl">
                    <thead><tr><th>Medicine</th><th>Batch</th><th className="tr">Sold Qty</th><th className="tr">Return to Stock Qty</th></tr></thead>
                    <tbody>
                      {approveItems.map((it) => (
                        <tr key={it.id}>
                          <td className="fw-600">{it.medicine_name}</td>
                          <td>{it.batch_no || "—"}</td>
                          <td className="tr">{it.quantity}</td>
                          <td className="tr">
                            <input
                              type="number"
                              className="form-control"
                              style={{ width: 78, display: "inline-block", padding: "4px 8px", textAlign: "center" }}
                              min={0}
                              max={it.quantity}
                              value={approveQtys[it.id] ?? it.quantity}
                              onChange={(e) => setApproveQtys((prev) => ({
                                ...prev,
                                [it.id]: Math.min(it.quantity, Math.max(0, Number(e.target.value || 0))),
                              }))}
                            />
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <button
                type="button"
                className="btn btn-primary btn-block"
                disabled={approveRestock === null || approving}
                onClick={confirmApprove}
              >
                {approving ? "Approving..." : "Confirm & Approve Return"}
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
