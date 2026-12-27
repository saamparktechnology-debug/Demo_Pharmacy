"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { money, dateF, poNo, withBase } from "@/lib/format";

interface PoItem {
  id: number;
  po_id: number;
  medicine_name: string;
  quantity: number;
  unit: string;
  price: number;
}

export default function PurchaseOrdersPage() {
  const [orders, setOrders] = useState<Record<string, unknown>[]>([]);
  const [items, setItems] = useState<PoItem[]>([]);
  const [sups, setSups] = useState<{ id: number; name: string }[]>([]);
  const [meds, setMeds] = useState<{ id: number; name: string }[]>([]);
  const [modal, setModal] = useState(false);
  const [supplierId, setSupplierId] = useState("");
  const [medId, setMedId] = useState("");
  const [qty, setQty] = useState(10);
  const [unit, setUnit] = useState("Strip");
  const [price, setPrice] = useState(0);
  const [notes, setNotes] = useState("");

  async function load() {
    const [poRes, sRes, mRes] = await Promise.all([
      fetch(withBase("/api/purchase-orders")).then((r) => r.json()),
      fetch(withBase("/api/suppliers")).then((r) => r.json()),
      fetch(withBase("/api/medicines")).then((r) => r.json()),
    ]);
    setOrders(poRes.orders || []);
    setItems(poRes.items || []);
    setSups(sRes.suppliers || []);
    setMeds(mRes.medicines || []);
  }
  useEffect(() => { load(); }, []);

  async function createPO(e: React.FormEvent) {
    e.preventDefault();
    await fetch(withBase("/api/purchase-orders"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ supplier_id: Number(supplierId), notes, items: [{ medicine_id: Number(medId), quantity: qty, unit, price }] }),
    });
    setModal(false);
    load();
  }

  async function receivePO(poId: number) {
    await fetch(withBase("/api/purchase-orders"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ po_id: poId, action: "receive" }),
    });
    load();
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
                          <button type="button" className="btn btn-success btn-sm" onClick={() => receivePO(Number(o.id))}>Mark Received</button>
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
                  <select className="form-control" value={medId} onChange={(e) => setMedId(e.target.value)} required>
                    <option value="">— Select Medicine —</option>
                    {meds.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-row-3">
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
                  <div className="form-group"><label className="form-label">Unit Price (₹)</label><input className="form-control" type="number" step="0.01" placeholder="0" value={price || ""} onChange={(e) => setPrice(e.target.value === "" ? 0 : Number(e.target.value))} /></div>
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
    </AdminShell>
  );
}
