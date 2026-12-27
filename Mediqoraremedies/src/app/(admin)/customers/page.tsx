"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { money, withBase } from "@/lib/format";

export default function CustomersPage() {
  const [customers, setCustomers] = useState<Record<string, unknown>[]>([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState({ name: "", phone: "", email: "", address: "", password: "" });

  async function load() {
    const r = await fetch(withBase("/api/customers"));
    const d = await r.json();
    setCustomers(d.customers || []);
  }
  useEffect(() => { load(); }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    await fetch(withBase("/api/customers"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setModal(false);
    setForm({ name: "", phone: "", email: "", address: "", password: "" });
    load();
  }

  return (
    <AdminShell title="Customers">
      <div className="page-hdr">
        <div><h1 className="page-title">Customers</h1><p className="page-sub">{customers.length} customers</p></div>
        <button type="button" className="btn btn-primary" onClick={() => setModal(true)}>+ Add Customer</button>
      </div>
      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Name</th><th>Phone</th><th>Email</th><th>Orders</th><th className="tr">Lifetime Spent</th></tr></thead>
              <tbody>
                {customers.length === 0 ? (
                  <tr><td colSpan={5} className="tc" style={{ color: "var(--g5)" }}>No customers yet.</td></tr>
                ) : customers.map((c) => (
                  <tr key={String(c.id)}>
                    <td className="fw-600">{String(c.name)}</td>
                    <td>{String(c.phone || "—")}</td>
                    <td>{String(c.email || "—")}</td>
                    <td>{String(c.orders_count || 0)}</td>
                    <td className="tr fw-600">{money(Number(c.total_spent))}</td>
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
            <div className="modal-hdr"><div className="modal-title">Add Customer</div><button type="button" className="modal-x" onClick={() => setModal(false)}>✕</button></div>
            <form onSubmit={save}>
              <div className="modal-body">
                <div className="form-group"><label className="form-label">Full Name *</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                <div className="form-row-2">
                  <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} /></div>
                  <div className="form-group"><label className="form-label">Email</label><input className="form-control" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                </div>
                <div className="form-group"><label className="form-label">Address</label><textarea className="form-control" value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Portal Password (optional)</label><input className="form-control" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} /></div>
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
