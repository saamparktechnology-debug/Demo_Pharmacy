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

export default function MedicinesPage() {
  const [meds, setMeds] = useState<Medicine[]>([]);
  const [cats, setCats] = useState<{ id: number; name: string }[]>([]);
  const [search, setSearch] = useState("");
  const [modalOpen, setModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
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
    setForm({ name: "", generic_name: "", company: "", category: "Tablet", hsn_code: "3004", gst_percent: 12, rack_location: "", description: "" });
    setModalOpen(true);
  }

  function openEdit(m: Medicine) {
    setEditingId(m.id);
    setForm({
      name: m.name, generic_name: m.generic_name || "", company: m.company || "",
      category: m.category || "Tablet", hsn_code: m.hsn_code || "",
      gst_percent: Number(m.gst_percent ?? 12), rack_location: m.rack_location || "",
      description: m.description || "",
    });
    setModalOpen(true);
  }

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await fetch(withBase("/api/medicines"), {
      method: editingId ? "PUT" : "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(editingId ? { ...form, id: editingId } : form),
    });
    setModalOpen(false);
    load();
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
          <div className="modal" onClick={(e) => e.stopPropagation()}>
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
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-ghost" onClick={() => setModalOpen(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save Medicine</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
