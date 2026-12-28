"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { money, dateF, daysLeft, withBase } from "@/lib/format";

interface Batch {
  id: number;
  medicine_id: number;
  medicine_name: string;
  batch_no: string;
  mfg_date: string;
  expiry_date: string;
  quantity: number;
  purchase_price: number;
  mrp: number;
  supplier_id: number | null;
  supplier_name: string | null;
  strip_qty: number;
  packing_type: string;
}

export default function BatchesPage() {
  const [batches, setBatches] = useState<Batch[]>([]);
  const [meds, setMeds] = useState<{ id: number; name: string }[]>([]);
  const [sups, setSups] = useState<{ id: number; name: string }[]>([]);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [form, setForm] = useState({
    medicine_id: "", batch_no: "", mfg_date: "", expiry_date: "",
    quantity: 0, purchase_price: 0, mrp: 0, supplier_id: "", strip_qty: 1, packing_type: "Strip",
  });

  async function load() {
    const [bRes, mRes, sRes] = await Promise.all([
      fetch(withBase("/api/batches")),
      fetch(withBase("/api/medicines")),
      fetch(withBase("/api/suppliers")),
    ]);
    const [bData, mData, sData] = await Promise.all([bRes.json(), mRes.json(), sRes.json()]);
    setBatches(bData.batches || []);
    setMeds(mData.medicines || []);
    setSups(sData.suppliers || []);
  }

  useEffect(() => { load(); }, []);

  function openNew() {
    setEditingId(null);
    setForm({
      medicine_id: "", batch_no: "", mfg_date: "", expiry_date: "",
      quantity: 0, purchase_price: 0, mrp: 0, supplier_id: "", strip_qty: 1, packing_type: "Strip",
    });
    setModalOpen(true);
  }

  function openEdit(b: Batch) {
    setEditingId(b.id);
    setForm({
      medicine_id: String(b.medicine_id),
      batch_no: b.batch_no || "",
      mfg_date: b.mfg_date ? String(b.mfg_date).slice(0, 10) : "",
      expiry_date: b.expiry_date ? String(b.expiry_date).slice(0, 10) : "",
      quantity: Number(b.quantity || 0),
      purchase_price: Number(b.purchase_price || 0),
      mrp: Number(b.mrp || 0),
      supplier_id: b.supplier_id ? String(b.supplier_id) : "",
      strip_qty: Number(b.strip_qty || 1),
      packing_type: b.packing_type || "Strip",
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await fetch(withBase("/api/batches"), {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingId ? { ...form, id: editingId } : form),
    });
    setModalOpen(false);
    window.dispatchEvent(new Event("mediqora:refresh-badges"));
    load();
  }

  async function remove(id: number) {
    if (!confirm("Delete this batch?")) return;
    await fetch(withBase(`/api/batches?id=${id}`), { method: "DELETE" });
    load();
  }

  return (
    <AdminShell title="Batches & Stock">
      <div className="page-hdr">
        <div>
          <h1 className="page-title">Batches &amp; Stock</h1>
          <p className="page-sub">Track batch numbers, expiry dates, and MRP per unit</p>
        </div>
        <button type="button" className="btn btn-primary" onClick={openNew}>+ Add Batch</button>
      </div>

      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr><th>Medicine</th><th>Batch No</th><th>Expiry</th><th>Stock</th><th>Purchase/Unit</th><th>MRP/Unit</th><th>Supplier</th><th className="tr">Actions</th></tr>
              </thead>
              <tbody>
                {batches.length === 0 ? (
                  <tr><td colSpan={8} className="tc" style={{ color: "var(--g5)" }}>No batches added yet.</td></tr>
                ) : batches.map((b) => {
                  const d = daysLeft(b.expiry_date);
                  return (
                    <tr key={b.id}>
                      <td className="fw-600">{b.medicine_name}</td>
                      <td>{b.batch_no}</td>
                      <td>
                        <span className={`chip ${d < 0 ? "chip-red" : d <= 30 ? "chip-orange" : d <= 90 ? "chip-blue" : "chip-green"}`}>
                          {d < 0 ? "Expired" : dateF(b.expiry_date)}
                        </span>
                      </td>
                      <td>
                        <span className={`chip ${b.quantity === 0 ? "chip-red" : b.quantity < 10 ? "chip-orange" : "chip-green"}`}>
                          {b.quantity} units
                        </span>
                      </td>
                      <td>{money(b.purchase_price)}</td>
                      <td className="fw-600">{money(b.mrp)}</td>
                      <td>{b.supplier_name || "—"}</td>
                      <td className="tr">
                        <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(b)}>Edit</button>{" "}
                        <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(b.id)}>Delete</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-overlay open" onClick={() => setModalOpen(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-hdr">
              <div className="modal-title">{editingId ? "Edit Stock Batch" : "Add Stock Batch"}</div>
              <button type="button" className="modal-x" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={save}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Medicine *</label>
                  <select className="form-control" value={form.medicine_id} onChange={(e) => setForm({ ...form, medicine_id: e.target.value })} required>
                    <option value="">— Select Medicine —</option>
                    {meds.map((m) => <option key={m.id} value={m.id}>{m.name}</option>)}
                  </select>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Batch No *</label>
                    <input className="form-control" value={form.batch_no} onChange={(e) => setForm({ ...form, batch_no: e.target.value })} required />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Quantity (Units) *</label>
                    <input className="form-control" type="number" min={editingId ? 0 : 1} placeholder="0" value={form.quantity || ""} onChange={(e) => setForm({ ...form, quantity: e.target.value === "" ? 0 : Number(e.target.value) })} required />
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Mfg Date</label>
                    <input className="form-control" type="date" value={form.mfg_date} onChange={(e) => setForm({ ...form, mfg_date: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Expiry Date *</label>
                    <input className="form-control" type="date" value={form.expiry_date} onChange={(e) => setForm({ ...form, expiry_date: e.target.value })} required />
                  </div>
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Purchase Price/Unit (GST Incl.)</label>
                    <input className="form-control" type="number" step="0.01" placeholder="0" value={form.purchase_price || ""} onChange={(e) => setForm({ ...form, purchase_price: e.target.value === "" ? 0 : Number(e.target.value) })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">MRP/Unit * (GST Incl.)</label>
                    <input className="form-control" type="number" step="0.01" placeholder="0" value={form.mrp || ""} onChange={(e) => setForm({ ...form, mrp: e.target.value === "" ? 0 : Number(e.target.value) })} required />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Supplier</label>
                  <select className="form-control" value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })}>
                    <option value="">— Optional —</option>
                    {sups.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">{editingId ? "Save Batch" : "Add Batch"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
