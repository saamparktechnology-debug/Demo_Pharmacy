"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { dateTimeF, withBase } from "@/lib/format";

export default function AdjustStockPage() {
  const [batches, setBatches] = useState<{ id: number; medicine_name: string; batch_no: string; quantity: number }[]>([]);
  const [adjustments, setAdjustments] = useState<{ id: number; medicine_name: string; batch_no: string; type: string; quantity: number; old_qty: number; new_qty: number; reason: string; created_at: string }[]>([]);
  const [form, setForm] = useState({ batch_id: "", type: "add", quantity: 1, reason: "" });
  const [msg, setMsg] = useState("");

  async function load() {
    const r = await fetch(withBase("/api/batches"));
    const d = await r.json();
    setBatches(d.batches || []);
    setAdjustments(d.adjustments || []);
  }

  useEffect(() => { load(); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const r = await fetch(withBase("/api/batches"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...form, action: "adjust" }),
    });
    if (r.ok) {
      setMsg("Stock adjusted.");
      setForm({ batch_id: "", type: "add", quantity: 1, reason: "" });
      load();
    }
  }

  return (
    <AdminShell title="Stock Adjustment">
      <div className="page-hdr">
        <div><h1 className="page-title">Stock Adjustment</h1><p className="page-sub">Record damaged, expired, or manual stock corrections</p></div>
      </div>
      {msg && <div className="alert alert-success">{msg}</div>}
      <div className="dash-grid">
        <div className="card">
          <div className="card-hdr"><div className="card-title">New Adjustment</div></div>
          <div className="card-body">
            <form onSubmit={submit}>
              <div className="form-group">
                <label className="form-label">Batch *</label>
                <select className="form-control" value={form.batch_id} onChange={(e) => setForm({ ...form, batch_id: e.target.value })} required>
                  <option value="">— Select Batch —</option>
                  {batches.map((b) => <option key={b.id} value={b.id}>{b.medicine_name} ({b.batch_no}) — {b.quantity} units</option>)}
                </select>
              </div>
              <div className="form-row-2">
                <div className="form-group">
                  <label className="form-label">Type</label>
                  <select className="form-control" value={form.type} onChange={(e) => setForm({ ...form, type: e.target.value })}>
                    <option value="add">Add (+)</option>
                    <option value="deduct">Deduct (-)</option>
                  </select>
                </div>
                <div className="form-group">
                  <label className="form-label">Quantity</label>
                  <input className="form-control" type="number" min={1} placeholder="1" value={form.quantity || ""} onChange={(e) => setForm({ ...form, quantity: e.target.value === "" ? 0 : Number(e.target.value) })} required />
                </div>
              </div>
              <div className="form-group">
                <label className="form-label">Reason</label>
                <input className="form-control" value={form.reason} onChange={(e) => setForm({ ...form, reason: e.target.value })} placeholder="Damaged / Audit / Expired" required />
              </div>
              <button type="submit" className="btn btn-primary">Apply Adjustment</button>
            </form>
          </div>
        </div>
        <div className="card">
          <div className="card-hdr"><div className="card-title">Recent Adjustments</div></div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Medicine</th><th>Type</th><th>Change</th><th>Reason</th><th>Date</th></tr></thead>
                <tbody>
                  {adjustments.length === 0 ? (
                    <tr><td colSpan={5} className="tc" style={{ color: "var(--g5)" }}>No adjustments yet.</td></tr>
                  ) : adjustments.map((a) => (
                    <tr key={a.id}>
                      <td><div className="fw-600">{a.medicine_name}</div><div className="text-xs text-muted">{a.batch_no}</div></td>
                      <td><span className={`chip ${a.type === "add" ? "chip-green" : "chip-red"}`}>{a.type}</span></td>
                      <td>{a.old_qty} → {a.new_qty}</td>
                      <td>{a.reason}</td>
                      <td className="text-xs">{dateTimeF(a.created_at)}</td>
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
