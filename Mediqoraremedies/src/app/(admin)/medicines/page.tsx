"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { withBase } from "@/lib/format";

interface Medicine {
  id: number;
  name: string;
  generic_name: string;
  company: string;
  category: string;
  hsn_code: string;
  gst_percent: number;
  rack_location: string;
  description: string;
  total_stock: number;
}

interface MedBatch {
  id: number;
  medicine_id: number;
  batch_no: string;
  mfg_date: string | null;
  expiry_date: string | null;
  quantity: number;
  purchase_price: number;
  mrp: number;
  supplier_id: number | null;
  strip_qty: number;
  packing_type: string;
}

export default function MedicinesPage() {
  const [meds, setMeds] = useState<Medicine[]>([]);
  const [cats, setCats] = useState<{ id: number; name: string }[]>([]);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [medBatches, setMedBatches] = useState<MedBatch[]>([]);
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    name: "", generic_name: "", company: "", category: "Tablet",
    hsn_code: "3004", gst_percent: 12, rack_location: "", description: "",
  });

  async function load() {
    const r = await fetch(withBase("/api/medicines"));
    const d = await r.json();
    setMeds(d.medicines || []);
    setCats(d.categories || []);
  }

  useEffect(() => { load(); }, []);

  function openNew() {
    setEditingId(null);
    setMedBatches([]);
    setForm({ name: "", generic_name: "", company: "", category: "Tablet", hsn_code: "3004", gst_percent: 12, rack_location: "", description: "" });
    setModalOpen(true);
  }

  async function openEdit(m: Medicine) {
    setEditingId(m.id);
    setMedBatches([]);
    setForm({
      name: m.name, generic_name: m.generic_name || "", company: m.company || "",
      category: m.category || "Tablet", hsn_code: m.hsn_code || "",
      gst_percent: Number(m.gst_percent ?? 12), rack_location: m.rack_location || "",
      description: m.description || "",
    });
    setModalOpen(true);
    const r = await fetch(withBase(`/api/batches?medicine_id=${m.id}`));
    if (r.ok) {
      const d = await r.json();
      setMedBatches(
        (d.batches || []).map((b: MedBatch) => ({
          ...b,
          mfg_date: b.mfg_date ? String(b.mfg_date).slice(0, 10) : null,
          expiry_date: b.expiry_date ? String(b.expiry_date).slice(0, 10) : "",
          purchase_price: Number(b.purchase_price || 0),
          mrp: Number(b.mrp || 0),
          quantity: Number(b.quantity || 0),
        }))
      );
    }
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    try {
      await fetch(withBase("/api/medicines"), {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(editingId ? { ...form, id: editingId } : form),
      });
      if (editingId && medBatches.length > 0) {
        await Promise.all(
          medBatches.map((b) =>
            fetch(withBase("/api/batches"), {
              method: "PUT",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                id: b.id,
                medicine_id: editingId,
                batch_no: b.batch_no,
                mfg_date: b.mfg_date || null,
                expiry_date: b.expiry_date || null,
                quantity: Number(b.quantity || 0),
                purchase_price: Number(b.purchase_price || 0),
                mrp: Number(b.mrp || 0),
                supplier_id: b.supplier_id || null,
                strip_qty: Number(b.strip_qty || 1),
                packing_type: b.packing_type || "Strip",
              }),
            })
          )
        );
      }
      setModalOpen(false);
      window.dispatchEvent(new Event("mediqora:refresh-badges"));
      load();
    } finally {
      setSaving(false);
    }
  }

  async function remove(id: number) {
    if (!confirm("Delete this medicine?")) return;
    await fetch(withBase(`/api/medicines?id=${id}`), { method: "DELETE" });
    load();
  }

  const filtered = meds.filter((m) =>
    `${m.name} ${m.generic_name} ${m.company} ${m.rack_location}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminShell title="Medicines">
      <div className="page-hdr">
        <div>
          <h1 className="page-title">Medicines Catalog</h1>
          <p className="page-sub">{meds.length} medicines registered</p>
        </div>
        <div className="page-actions">
          <div className="search-bar">
            <input placeholder="Search medicine, salt, rack..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button type="button" className="btn btn-primary" onClick={openNew}>+ Add Medicine</button>
        </div>
      </div>

      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr><th>Medicine</th><th>Generic / Salt</th><th>Category</th><th>HSN / GST</th><th>Rack</th><th>Stock</th><th className="tr">Actions</th></tr>
              </thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={7} className="tc" style={{ color: "var(--g5)" }}>No medicines found.</td></tr>
                ) : filtered.map((m) => (
                  <tr key={m.id}>
                    <td><div className="fw-600">{m.name}</div><div className="text-xs text-muted">{m.company}</div></td>
                    <td>{m.generic_name || "—"}</td>
                    <td><span className="chip chip-navy">{m.category}</span></td>
                    <td>{m.hsn_code || "—"} / {m.gst_percent}%</td>
                    <td>{m.rack_location || "—"}</td>
                    <td>
                      <span className={`chip ${Number(m.total_stock) === 0 ? "chip-red" : Number(m.total_stock) < 10 ? "chip-orange" : "chip-green"}`}>
                        {m.total_stock} units
                      </span>
                    </td>
                    <td className="tr">
                      <button type="button" className="btn btn-ghost btn-sm" onClick={() => openEdit(m)}>Edit</button>{" "}
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => remove(m.id)}>Delete</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modalOpen && (
        <div className="modal-overlay open" onClick={() => setModalOpen(false)}>
          <div className="modal" style={{ maxWidth: editingId && medBatches.length > 0 ? 740 : undefined }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-hdr">
              <div className="modal-title">{editingId ? "Edit Medicine" : "Add Medicine"}</div>
              <button type="button" className="modal-x" onClick={() => setModalOpen(false)}>✕</button>
            </div>
            <form onSubmit={save}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Medicine Name <span className="req">*</span></label>
                  <input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required />
                </div>
                <div className="form-row-2">
                  <div className="form-group">
                    <label className="form-label">Generic Name</label>
                    <input className="form-control" value={form.generic_name} onChange={(e) => setForm({ ...form, generic_name: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">Manufacturer</label>
                    <input className="form-control" value={form.company} onChange={(e) => setForm({ ...form, company: e.target.value })} />
                  </div>
                </div>
                <div className="form-row-3">
                  <div className="form-group">
                    <label className="form-label">Category</label>
                    <select className="form-control" value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                      {(cats.length ? cats : [{ id: 1, name: "Tablet" }, { id: 2, name: "Capsule" }, { id: 3, name: "Syrup" }]).map((c) => (
                        <option key={c.id} value={c.name}>{c.name}</option>
                      ))}
                    </select>
                  </div>
                  <div className="form-group">
                    <label className="form-label">HSN Code</label>
                    <input className="form-control" value={form.hsn_code} onChange={(e) => setForm({ ...form, hsn_code: e.target.value })} />
                  </div>
                  <div className="form-group">
                    <label className="form-label">GST %</label>
                    <input className="form-control" type="number" step="0.01" placeholder="12" value={form.gst_percent || ""} onChange={(e) => setForm({ ...form, gst_percent: e.target.value === "" ? 0 : Number(e.target.value) })} />
                  </div>
                </div>
                <div className="form-group">
                  <label className="form-label">Rack Location</label>
                  <input className="form-control" value={form.rack_location} onChange={(e) => setForm({ ...form, rack_location: e.target.value })} placeholder="e.g. R-04" />
                </div>
                {editingId && medBatches.length > 0 && (
                  <div style={{ marginTop: 14, borderTop: "1px solid var(--g3)", paddingTop: 12 }}>
                    <div className="fw-600" style={{ fontSize: ".86rem", color: "var(--navy)", marginBottom: 8 }}>
                      Batches, Expiry &amp; Pricing ({medBatches.length})
                    </div>
                    <div style={{ display: "flex", flexDirection: "column", gap: 8, maxHeight: 240, overflowY: "auto" }}>
                      {medBatches.map((b, idx) => (
                        <div key={b.id} style={{ background: "var(--g1)", padding: 10, borderRadius: "var(--r)", border: "1px solid var(--g3)" }}>
                          <div className="form-row-2" style={{ marginBottom: 8 }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label" style={{ fontSize: ".72rem" }}>Batch No</label>
                              <input
                                className="form-control"
                                style={{ padding: "5px 8px" }}
                                value={b.batch_no}
                                onChange={(e) => setMedBatches((prev) => prev.map((x, i) => (i === idx ? { ...x, batch_no: e.target.value } : x)))}
                              />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label" style={{ fontSize: ".72rem" }}>Expiry Date</label>
                              <input
                                type="date"
                                className="form-control"
                                style={{ padding: "5px 8px" }}
                                value={b.expiry_date || ""}
                                onChange={(e) => setMedBatches((prev) => prev.map((x, i) => (i === idx ? { ...x, expiry_date: e.target.value } : x)))}
                              />
                            </div>
                          </div>
                          <div className="form-row-3" style={{ marginBottom: 0 }}>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label" style={{ fontSize: ".72rem" }}>Stock Qty</label>
                              <input
                                type="number"
                                min={0}
                                className="form-control"
                                style={{ padding: "5px 8px" }}
                                value={b.quantity || ""}
                                onChange={(e) => setMedBatches((prev) => prev.map((x, i) => (i === idx ? { ...x, quantity: e.target.value === "" ? 0 : Number(e.target.value) } : x)))}
                              />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label" style={{ fontSize: ".72rem" }}>Purchase Price (₹)</label>
                              <input
                                type="number"
                                step="0.01"
                                min={0}
                                className="form-control"
                                style={{ padding: "5px 8px" }}
                                value={b.purchase_price || ""}
                                onChange={(e) => setMedBatches((prev) => prev.map((x, i) => (i === idx ? { ...x, purchase_price: e.target.value === "" ? 0 : Number(e.target.value) } : x)))}
                              />
                            </div>
                            <div className="form-group" style={{ marginBottom: 0 }}>
                              <label className="form-label" style={{ fontSize: ".72rem" }}>MRP (₹)</label>
                              <input
                                type="number"
                                step="0.01"
                                min={0}
                                className="form-control"
                                style={{ padding: "5px 8px" }}
                                value={b.mrp || ""}
                                onChange={(e) => setMedBatches((prev) => prev.map((x, i) => (i === idx ? { ...x, mrp: e.target.value === "" ? 0 : Number(e.target.value) } : x)))}
                              />
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary" disabled={saving}>{saving ? "Saving..." : "Save Medicine"}</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
