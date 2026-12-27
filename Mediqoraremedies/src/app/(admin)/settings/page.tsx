"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { withBase } from "@/lib/format";

export default function SettingsPage() {
  const [form, setForm] = useState({
    store_name: "Mediqora Remedies", store_address: "", store_phone: "", store_email: "",
    store_gst: "", store_dl: "", low_qty: 10, expiry_days: 90,
    smtp_host: "", smtp_port: 587, smtp_user: "", smtp_pass: "", smtp_from: "", smtp_name: "", smtp_secure: "tls",
    has_smtp_pass: false,
  });
  const [msg, setMsg] = useState("");

  useEffect(() => {
    fetch(withBase("/api/settings"))
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          setForm((prev) => ({ ...prev, ...d.settings }));
        }
      });
  }, []);

  async function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg("");
    const r = await fetch(withBase("/api/settings"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    if (r.ok) setMsg("Settings saved to MySQL.");
  }

  return (
    <AdminShell title="Settings">
      <div className="page-hdr"><div><h1 className="page-title">Store Settings</h1><p className="page-sub">India GSTIN, Drug Licence, INR &amp; SMTP settings</p></div></div>
      {msg && <div className="alert alert-success">{msg}</div>}
      <form onSubmit={save}>
        <div className="dash-grid">
          <div className="card">
            <div className="card-hdr"><div className="card-title">Pharmacy Details</div></div>
            <div className="card-body">
              <div className="form-group"><label className="form-label">Store Name</label><input className="form-control" value={form.store_name || ""} onChange={(e) => setForm({ ...form, store_name: e.target.value })} required /></div>
              <div className="form-row-2">
                <div className="form-group"><label className="form-label">Email</label><input className="form-control" value={form.store_email || ""} onChange={(e) => setForm({ ...form, store_email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Phone</label><input className="form-control" value={form.store_phone || ""} onChange={(e) => setForm({ ...form, store_phone: e.target.value })} /></div>
              </div>
              <div className="form-group"><label className="form-label">Address</label><textarea className="form-control" value={form.store_address || ""} onChange={(e) => setForm({ ...form, store_address: e.target.value })} /></div>
              <div className="form-row-2">
                <div className="form-group"><label className="form-label">GSTIN (15-digit)</label><input className="form-control" value={form.store_gst || ""} onChange={(e) => setForm({ ...form, store_gst: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Drug Licence (DL) No.</label><input className="form-control" value={form.store_dl || ""} onChange={(e) => setForm({ ...form, store_dl: e.target.value })} /></div>
              </div>
              <div className="form-row-2">
                <div className="form-group"><label className="form-label">Currency</label><input className="form-control" value="â‚¹ INR â€” Indian Rupee" disabled /></div>
                <div className="form-group"><label className="form-label">Low Stock Alert Qty</label><input className="form-control" type="number" placeholder="10" value={form.low_qty || ""} onChange={(e) => setForm({ ...form, low_qty: e.target.value === "" ? 0 : Number(e.target.value) })} /></div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-hdr"><div className="card-title">Database &amp; SMTP</div></div>
            <div className="card-body">
              <div className="alert alert-info">Storage Engine: <strong>MySQL (Pool Connected)</strong></div>
              <div className="form-row-2">
                <div className="form-group"><label className="form-label">SMTP Host</label><input className="form-control" value={form.smtp_host || ""} onChange={(e) => setForm({ ...form, smtp_host: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">SMTP Port</label><input className="form-control" type="number" placeholder="587" value={form.smtp_port || ""} onChange={(e) => setForm({ ...form, smtp_port: e.target.value === "" ? 0 : Number(e.target.value) })} /></div>
              </div>
              <div className="form-row-2">
                <div className="form-group"><label className="form-label">SMTP User (Email)</label><input className="form-control" value={form.smtp_user || ""} onChange={(e) => setForm({ ...form, smtp_user: e.target.value })} placeholder="your@gmail.com" /></div>
                <div className="form-group"><label className="form-label">SMTP App Password</label><input className="form-control" type="password" value={form.smtp_pass || ""} onChange={(e) => setForm({ ...form, smtp_pass: e.target.value })} placeholder={form.has_smtp_pass ? "•••••••• (saved)" : "16-char Gmail App Password"} /></div>
              </div>
              <div className="form-group"><label className="form-label">From Email</label><input className="form-control" value={form.smtp_from || ""} onChange={(e) => setForm({ ...form, smtp_from: e.target.value })} /></div>
              <button type="submit" className="btn btn-primary btn-lg">Save Settings</button>
            </div>
          </div>
        </div>
      </form>
    </AdminShell>
  );
}
