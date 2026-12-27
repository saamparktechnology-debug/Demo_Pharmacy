"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { money, withBase } from "@/lib/format";

export default function DiscountsPage() {
  const [discounts, setDiscounts] = useState<Record<string, unknown>[]>([]);
  const [form, setForm] = useState({ name: "", type: "percent", value: 5, min_amount: 0 });

  async function load() {
    const r = await fetch(withBase("/api/discounts"));
    const d = await r.json();
    setDiscounts(d.discounts || []);
  }
  useEffect(() => { load(); }, []);

  async function add(e: React.FormEvent) {
    e.preventDefault();
    await fetch(withBase("/api/discounts"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    setForm({ name: "", type: "percent", value: 5, min_amount: 0 });
    load();
  }

  async function toggle(id: number, active: number) {
    await fetch(withBase("/api/discounts"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, active: !active }),
    });
    load();
  }

  return (
    <AdminShell title="Discounts">
      <div className="page-hdr"><div><h1 className="page-title">Discounts</h1><p className="page-sub">Configure POS discount rules</p></div></div>
      <div className="dash-grid">
        <div className="card">
          <div className="card-hdr"><div className="card-title">Add Discount</div></div>
          <div className="card-body">
            <form onSubmit={add}>
              <div className="form-group"><label className="form-label">Rule Name *</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
              <div className="form-row-2">
                <div className="form-group"><label className="form-label">Type</label><select className="form-control" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}><option value="percent">Percent (%)</option><option value="flat">Flat (₹)</option></select></div>
                <div className="form-group"><label className="form-label">Value</label><input className="form-control" type="number" step="0.01" placeholder="0" value={form.value || ""} onChange={(e) => setForm({ ...form, value: e.target.value === "" ? 0 : Number(e.target.value) })} required /></div>
              </div>
              <div className="form-group"><label className="form-label">Min Bill (₹)</label><input className="form-control" type="number" placeholder="0" value={form.min_amount || ""} onChange={(e) => setForm({ ...form, min_amount: e.target.value === "" ? 0 : Number(e.target.value) })} /></div>
              <button type="submit" className="btn btn-primary">Save Rule</button>
            </form>
          </div>
        </div>
        <div className="card">
          <div className="card-hdr"><div className="card-title">Active Rules</div></div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Name</th><th>Value</th><th>Min Bill</th><th>Status</th><th className="tr">Action</th></tr></thead>
                <tbody>
                  {discounts.map((d) => (
                    <tr key={String(d.id)}>
                      <td className="fw-600">{String(d.name)}</td>
                      <td>{d.type === "percent" ? `${d.value}%` : money(Number(d.value))}</td>
                      <td>{money(Number(d.min_amount))}</td>
                      <td><span className={`chip ${d.active ? "chip-green" : "chip-gray"}`}>{d.active ? "Active" : "Inactive"}</span></td>
                      <td className="tr"><button type="button" className="btn btn-ghost btn-sm" onClick={() => toggle(Number(d.id), Number(d.active))}>Toggle</button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
