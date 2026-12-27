"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { withBase } from "@/lib/format";

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Record<string, unknown>[]>([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name: "", contact: "", phone: "", email: "", address: "", gst_no: "", dl_no: "" });
  const [notice, setNotice] = useState("");

  async function load() {
    const r = await fetch(withBase("/api/suppliers"));
    const d = await r.json();
    setSuppliers(d.suppliers || []);
  }
  useEffect(() => { load(); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setNotice("");
    const r = await fetch(withBase("/api/suppliers"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await r.json();
    setModal(false);
    setForm({ name: "", contact: "", phone: "", email: "", address: "", gst_no: "", dl_no: "" });
    if (d.ok && d.account) {
      setNotice(
        `Supplier added & portal account created (Username: ${d.account.username}, Default Password: ${d.account.defaultPassword}). ` +
        (d.mailSent ? "Welcome email sent." : "Connect SMTP App Password in Settings to send welcome emails.")
      );
    }
    load();
  }

  async function remove(id: number) {
    if (!confirm("Delete supplier?")) return;
    await fetch(withBase(`/api/suppliers?id=${id}`), { method: "DELETE" });
    load();
  }

  return (
    <AdminShell title="Suppliers">
      <div className="page-hdr">
        <div><h1 className="page-title">Suppliers</h1><p className="page-sub">{suppliers.length} suppliers</p></div>
        <button type="button" className="btn btn-primary" onClick={() => setModal(true)}>+ Add Supplier</button>
      </div>
      {notice && <div className="alert alert-success">{notice}</div>}
      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Name</th><th>Contact</th><th>Phone</th><th>Email</th><th>GSTIN / DL</th><th className="tr">Actions</th></tr></thead>
              <tbody>
                {suppliers.length === 0 ? (
                  <tr><td colSpan={6} className="tc" style={{ color: "var(--g5)" }}>No suppliers yet.</td></tr>
                ) : suppliers.map((s) => (
                  <tr key={String(s.id)}>
                    <td className="fw-600">{String(s.name)}</td>
                    <td>{String(s.contact || "—")}</td>
                    <td>{String(s.phone || "—")}</td>
                    <td>{String(s.email || "—")}</td>
                    <td>{String(s.gst_no || "—")} / {String(s.dl_no || "—")}</td>
                    <td className="tr"><button type="button" className="btn btn-danger btn-sm" onClick={() => remove(Number(s.id))}>Delete</button></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {modal && (
        <div className="modal-overlay open" onClick={() => setModal(false)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-hdr"><div className="modal-title">Add Supplier</div><button type="button" className="modal-x" onClick={() => setModal(false)}>✕</button></div>
            <form onSubmit={save}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Supplier Name *</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Contact Person</label><input className="form-control" value={form.contact} onChange={(e) => setForm({ ...form, contact: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Email</label><input className="form-control" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">GSTIN</label><input className="form-control" value={form.gst_no} onChange={(e) => setForm({ ...form, gst_no: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">DL No.</label><input className="form-control" value={form.dl_no} onChange={(e) => setForm({ ...form, dl_no: e.target.value })} /></div>
                </div>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-ghost" onClick={() => setModal(false)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Save</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
