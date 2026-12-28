"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { money, dateF, poNo, withBase } from "@/lib/format";

interface PoItem {
  id: number;
  po_id: number;
  medicine_id: number;
  medicine_name: string;
  quantity: number;
  unit: string;
  price: number;
  mrp: number;
}

interface BatchInfo {
  id: number;
  medicine_id: number;
  batch_no: string;
  expiry_date: string;
  purchase_price: number;
  mrp: number;
}

interface ReceiveDraft {
  id: number;
  medicine_name: string;
  quantity: number;
  unit: string;
  batch_no: string;
  expiry_date: string;
  purchase_price: number;
  mrp: number;
}

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<Record<string, unknown>[]>([]);
  const [items, setItems] = useState<PoItem[]>([]);
  const [sups, setSups] = useState<{ id: number; name: string }[]>([]);
  const [meds, setMeds] = useState<{ id: number; name: string }[]>([]);
  const [batches, setBatches] = useState<BatchInfo[]>([]);
  const [modal, setModal] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [medId, setMedId] = useState("");
  const [qty, setQty] = useState(10);
  const [unit, setUnit] = useState("Strip");
  const [price, setPrice] = useState(0);
  const [mrp, setMrp] = useState(0);
  const [notes, setNotes] = useState("");

  // Receive PO modal state
  const [receivePoId, setReceivePoId] = useState<number | null>(null);
  const [receiveDrafts, setReceiveDrafts] = useState<ReceiveDraft[]>([]);
  const [receiving, setReceiving] = useState(false);

  async function load() {
    const [poRes, sRes, mRes, bRes] = await Promise.all([
      fetch(withBase("/api/purchase-orders")).then((r) => r.json()),
      fetch(withBase("/api/suppliers")).then((r) => r.json()),
      fetch(withBase("/api/medicines")).then((r) => r.json()),
      fetch(withBase("/api/batches")).then((r) => r.json()),
    ]);
    setOrders(poRes.orders || []);
    setItems(poRes.items || []);
    setSups(sRes.suppliers || []);
    setMeds(mRes.medicines || []);
    setBatches(bRes.batches || []);
  }
  useEffect(() => { load(); }, []);

  function latestBatchFor(medicineId: number): BatchInfo | undefined {
    return batches.find((b) => Number(b.medicine_id) === medicineId);
  }

  function handleSelectMedicine(val: string) {
    setMedId(val);
    const prev = latestBatchFor(Number(val));
    if (prev) {
      if (Number(prev.purchase_price) > 0) setPrice(Number(prev.purchase_price));
      if (Number(prev.mrp) > 0) setMrp(Number(prev.mrp));
    }
  }

  async function createPO(e: React.FormEvent) {
    e.preventDefault();
    await fetch(withBase("/api/purchase-orders"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        supplier_id: Number(supplierId),
        notes,
        items: [{ medicine_id: Number(medId), quantity: qty, unit, price, mrp }],
      }),
    });
    setModal(false);
    setPrice(0);
    setMrp(0);
    window.dispatchEvent(new Event("mediqora:refresh-badges"));
    load();
  }

  function openReceiveModal(poId: number) {
    const poItems = items.filter((it) => it.po_id === poId);
    const defaultExp = new Date(Date.now() + 365 * 86400000).toISOString().slice(0, 10);
    const drafts: ReceiveDraft[] = poItems.map((it) => {
      const prev = latestBatchFor(Number(it.medicine_id));
      const prevExp = prev?.expiry_date ? String(prev.expiry_date).slice(0, 10) : "";
      const resolvedPrice = Number(it.price) > 0 ? Number(it.price) : Number(prev?.purchase_price || 0);
      const resolvedMrp =
        Number(it.mrp) > 0
          ? Number(it.mrp)
          : Number(prev?.mrp || 0) > 0
          ? Number(prev!.mrp)
          : Math.round(resolvedPrice * 1.2 * 100) / 100;
      return {
        id: it.id,
        medicine_name: it.medicine_name,
        quantity: it.quantity,
        unit: it.unit || "Strip",
        batch_no: prev?.batch_no || `PO${poId}-${it.medicine_id}`,
        expiry_date: prevExp || defaultExp,
        purchase_price: resolvedPrice,
        mrp: resolvedMrp,
      };
    });
    setReceiveDrafts(drafts);
    setReceivePoId(poId);
  }

  async function confirmReceive(e: React.FormEvent) {
    e.preventDefault();
    if (!receivePoId) return;
    setReceiving(true);
    try {
      await fetch(withBase("/api/purchase-orders"), {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          po_id: receivePoId,
          action: "receive",
          items: receiveDrafts.map((d) => ({
            id: d.id,
            batch_no: d.batch_no.trim(),
            expiry_date: d.expiry_date,
            purchase_price: Number(d.purchase_price || 0),
            mrp: Number(d.mrp || 0),
          })),
        }),
      });
      setReceivePoId(null);
      window.dispatchEvent(new Event("mediqora:refresh-badges"));
      load();
    } finally {
      setReceiving(false);
    }
  }

  return (
    <AdminShell title="Purchase Orders">
      <div className="page-hdr">
        <div><h1 className="page-title">Purchase Orders</h1><p className="page-sub">Manage supplier orders and stock receiving</p></div>
        <button type="button" className="btn btn-primary" onClick={() => setModal(true)}>+ Create PO</button>
      </div>
      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>PO #</th><th>Date</th><th>Supplier</th><th>Items (Qty / Unit)</th><th>Status</th><th className="tr">Total</th><th className="tr">Action</th></tr></thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan={7} className="tc" style={{ color: "var(--g5)" }}>No purchase orders yet.</td></tr>
                ) : orders.map((o) => {
                  const poItems = items.filter((it) => it.po_id === Number(o.id));
                  return (
                    <tr key={String(o.id)}>
                      <td className="fw-600">{poNo(Number(o.id))}</td>
                      <td>{dateF(String(o.po_date))}</td>
                      <td>{String(o.supplier_name || "—")}</td>
                      <td>
                        {poItems.length === 0 ? "—" : poItems.map((it) => (
                          <div key={it.id} style={{ fontSize: ".82rem" }}>
                            <strong>{it.medicine_name}</strong> &mdash; {it.quantity} {it.unit || "Strip"}
                          </div>
                        ))}
                      </td>
                      <td><span className={`chip ${o.status === "received" ? "chip-green" : "chip-orange"}`}>{String(o.status)}</span></td>
                      <td className="tr fw-600">{money(Number(o.total))}</td>
                      <td className="tr">
                        {o.status !== "received" && (
                          <button type="button" className="btn btn-success btn-sm" onClick={() => openReceiveModal(Number(o.id))}>Mark Received</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay open" onClick={() => setModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-hdr"><div className="modal-title">Create Purchase Order</div><button type="button" className="modal-x" onClick={() => setModal(false)}>✕</button></div>
            <form onSubmit={createPO}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Supplier *</label>
                  <select className="form-control" value={supplierId} onChange={(e) => setSupplierId(e.target.value)} required>
                    <option value="">— Select Supplier —</option>
                    {sups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Medicine *</label>
                  <select className="form-control" value={medId} onChange={(e) => handleSelectMedicine(e.target.value)} required>
                    <option value="">— Select Medicine —</option>
                    {meds.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Quantity</label><input className="form-control" type="number" min={1} placeholder="1" value={qty || ""} onChange={(e) => setQty(e.target.value === "" ? 0 : Number(e.target.value))} required /></div>
                  <div className="form-group">
                    <label className="form-label">Unit</label>
                    <select className="form-control" value={unit} onChange={(e) => setUnit(e.target.value)}>
                      <option value="Strip">Strip</option>
                      <option value="Box">Box</option>
                      <option value="Bottle">Bottle</option>
                      <option value="Tube">Tube</option>
                      <option value="Vial">Vial</option>
                      <option value="Pack">Pack</option>
                      <option value="Piece">Piece</option>
                    </select>
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Purchase Price (₹)</label><input className="form-control" type="number" step="0.01" placeholder="0" value={price || ""} onChange={(e) => setPrice(e.target.value === "" ? 0 : Number(e.target.value))} /></div>
                  <div className="form-group"><label className="form-label">MRP (₹)</label><input className="form-control" type="number" step="0.01" placeholder="0" value={mrp || ""} onChange={(e) => setMrp(e.target.value === "" ? 0 : Number(e.target.value))} /></div>
                </div>
                <div className="form-group"><label className="form-label">Notes</label><textarea className="form-control" value={notes} onChange={(e) => setNotes(e.target.value)} /></div>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Create PO</button>
              </div>
            </form>
          </div>
        </div>
      )}

      {receivePoId !== null && (
        <div className="modal-overlay open" onClick={() => setReceivePoId(null)}>
          <div className="modal" style={{ maxWidth: 680 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-hdr">
              <div className="modal-title">Receive Stock — {poNo(receivePoId)}</div>
              <button type="button" className="modal-x" onClick={() => setReceivePoId(null)}>✕</button>
            </div>
            <form onSubmit={confirmReceive}>
              <div className="modal-body">
                <p style={{ fontSize: ".83rem", color: "var(--g6)", marginBottom: 14 }}>
                  Verify batch number, expiry date, purchase price, and MRP before adding to stock (pre-filled from previous batch if available).
                </p>
                {receiveDrafts.map((d, idx) => (
                  <div key={d.id} style={{ background: "var(--g1)", padding: 12, borderRadius: "var(--r)", border: "1px solid var(--g3)", marginBottom: 10 }}>
                    <div className="fw-600" style={{ marginBottom: 8, color: "var(--navy)" }}>
                      {d.medicine_name} &mdash; {d.quantity} {d.unit}
                    </div>
                    <div className="form-row-2">
                      <div className="form-group" style={{ marginBottom: 8 }}>
                        <label className="form-label">Batch No</label>
                        <input
                          className="form-control"
                          value={d.batch_no}
                          onChange={(e) => setReceiveDrafts((prev) => prev.map((x, i) => (i === idx ? { ...x, batch_no: e.target.value } : x)))}
                          required
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 8 }}>
                        <label className="form-label">Expiry Date</label>
                        <input
                          type="date"
                          className="form-control"
                          value={d.expiry_date}
                          onChange={(e) => setReceiveDrafts((prev) => prev.map((x, i) => (i === idx ? { ...x, expiry_date: e.target.value } : x)))}
                          required
                        />
                      </div>
                    </div>
                    <div className="form-row-2" style={{ marginBottom: 0 }}>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">Purchase Price (₹)</label>
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          className="form-control"
                          value={d.purchase_price || ""}
                          onChange={(e) => setReceiveDrafts((prev) => prev.map((x, i) => (i === idx ? { ...x, purchase_price: e.target.value === "" ? 0 : Number(e.target.value) } : x)))}
                        />
                      </div>
                      <div className="form-group" style={{ marginBottom: 0 }}>
                        <label className="form-label">MRP (₹)</label>
                        <input
                          type="number"
                          step="0.01"
                          min={0}
                          className="form-control"
                          value={d.mrp || ""}
                          onChange={(e) => setReceiveDrafts((prev) => prev.map((x, i) => (i === idx ? { ...x, mrp: e.target.value === "" ? 0 : Number(e.target.value) } : x)))}
                          required
                        />
                      </div>
                    </div>
                  </div>
                ))}
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-ghost" onClick={() => setReceivePoId(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={receiving}>
                  {receiving ? "Receiving..." : "Confirm & Add to Stock"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
