"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { withBase } from "@/lib/format";

const DEFAULT_TERMS =
  "1. Goods once sold will not be taken back without the original invoice.\n2. Please verify batch number, expiry date, and medicines before leaving the counter.\n3. All disputes are subject to local jurisdiction.";

export default function SettingsPage() {
  const [form, setForm] = useState({
    store_name: "Mediqora Remedies", store_address: "", store_phone: "", store_email: "",
    store_gst: "", store_dl: "", low_qty: 10, expiry_days: 90,
    smtp_host: "", smtp_port: 587, smtp_user: "", smtp_pass: "", smtp_from: "", smtp_name: "", smtp_secure: "tls",
    has_smtp_pass: false,
    invoice_signatory: "",
    invoice_signature_img: "",
    invoice_terms: DEFAULT_TERMS,
  });
  const [msg, setMsg] = useState("");
  const [cats, setCats] = useState<{ id: number; name: string }[]>([]);
  const [newCat, setNewCat] = useState("");
  const [editCatId, setEditCatId] = useState<number | null>(null);
  const [editCatName, setEditCatName] = useState("");
  const [catErr, setCatErr] = useState("");

  async function loadCategories() {
    const r = await fetch(withBase("/api/categories"));
    if (r.ok) {
      const d = await r.json();
      setCats(d.categories || []);
    }
  }

  useEffect(() => {
    fetch(withBase("/api/settings"))
      .then((r) => r.json())
      .then((d) => {
        if (d.settings) {
          setForm((prev) => ({
            ...prev,
            ...d.settings,
            invoice_terms: d.settings.invoice_terms || DEFAULT_TERMS,
          }));
        }
      });
    loadCategories();
  }, []);

  async function addCategory() {
    const name = newCat.trim();
    if (!name) return;
    setCatErr("");
    const r = await fetch(withBase("/api/categories"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const d = await r.json();
    if (!r.ok) {
      setCatErr(d.error || "Failed to add category.");
      return;
    }
    setNewCat("");
    loadCategories();
  }

  async function saveEditCategory(id: number) {
    const name = editCatName.trim();
    if (!name) return;
    setCatErr("");
    const r = await fetch(withBase("/api/categories"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, name }),
    });
    const d = await r.json();
    if (!r.ok) {
      setCatErr(d.error || "Failed to update category.");
      return;
    }
    setEditCatId(null);
    setEditCatName("");
    loadCategories();
  }

  async function deleteCategory(id: number) {
    if (!confirm("Delete this category?")) return;
    setCatErr("");
    await fetch(withBase(`/api/categories?id=${id}`), { method: "DELETE" });
    loadCategories();
  }

  function handleSignatureUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setForm((prev) => ({ ...prev, invoice_signature_img: reader.result as string }));
      }
    };
    reader.readAsDataURL(file);
  }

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
      <div className="page-hdr"><div><h1 className="page-title">Store Settings</h1><p className="page-sub">India GSTIN, Drug Licence, Invoice Signature, Terms &amp; SMTP</p></div></div>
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
                <div className="form-group"><label className="form-label">Currency</label><input className="form-control" value="₹ INR — Indian Rupee" disabled /></div>
                <div className="form-group"><label className="form-label">Low Stock Alert Qty</label><input className="form-control" type="number" placeholder="10" value={form.low_qty || ""} onChange={(e) => setForm({ ...form, low_qty: e.target.value === "" ? 0 : Number(e.target.value) })} /></div>
              </div>
            </div>
          </div>

          <div className="card">
            <div className="card-hdr"><div className="card-title">Invoice Signature &amp; Terms</div></div>
            <div className="card-body">
              <div className="form-group">
                <label className="form-label">Authorized Signatory Name / Title</label>
                <input
                  className="form-control"
                  placeholder="e.g. Supriyo Naskar (Registered Pharmacist)"
                  value={form.invoice_signatory || ""}
                  onChange={(e) => setForm({ ...form, invoice_signatory: e.target.value })}
                />
              </div>
              <div className="form-group">
                <label className="form-label">Digital Signature Image (Optional PNG/JPG)</label>
                <div style={{ display: "flex", gap: 10, alignItems: "center", flexWrap: "wrap" }}>
                  <input type="file" accept="image/*" className="form-control" style={{ flex: 1 }} onChange={handleSignatureUpload} />
                  {form.invoice_signature_img && (
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => setForm({ ...form, invoice_signature_img: "" })}>
                      Clear
                    </button>
                  )}
                </div>
                {form.invoice_signature_img && (
                  <div style={{ marginTop: 8, padding: 8, background: "var(--g1)", border: "1px solid var(--g3)", borderRadius: "var(--r)", display: "inline-block" }}>
                    <img src={form.invoice_signature_img} alt="Digital Signature Preview" style={{ maxHeight: 54, objectFit: "contain" }} />
                  </div>
                )}
              </div>
              <div className="form-group">
                <label className="form-label">Terms &amp; Conditions (Shown on Invoice)</label>
                <textarea
                  className="form-control"
                  rows={4}
                  value={form.invoice_terms || ""}
                  onChange={(e) => setForm({ ...form, invoice_terms: e.target.value })}
                  placeholder={DEFAULT_TERMS}
                />
              </div>
            </div>
          </div>

          <div className="card" style={{ gridColumn: "1 / -1" }}>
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

      <div className="card" style={{ marginTop: 18 }}>
        <div className="card-hdr">
          <div className="card-title">Medicine Categories ({cats.length})</div>
        </div>
        <div className="card-body">
          {catErr && <div className="alert alert-danger">{catErr}</div>}
          <div style={{ display: "flex", gap: 8, marginBottom: 14, flexWrap: "wrap" }}>
            <input
              className="form-control"
              style={{ flex: 1, minWidth: 200 }}
              placeholder="New category name (e.g. Tablet, Syrup, Drops...)"
              value={newCat}
              onChange={(e) => setNewCat(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  addCategory();
                }
              }}
            />
            <button type="button" className="btn btn-primary" onClick={addCategory}>+ Add Category</button>
          </div>
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Category Name</th><th className="tr">Actions</th></tr></thead>
              <tbody>
                {cats.length === 0 ? (
                  <tr><td colSpan={2} className="tc" style={{ color: "var(--g5)" }}>No categories found.</td></tr>
                ) : cats.map((c) => (
                  <tr key={c.id}>
                    <td className="fw-600">
                      {editCatId === c.id ? (
                        <input
                          className="form-control"
                          style={{ maxWidth: 280, padding: "5px 10px" }}
                          value={editCatName}
                          onChange={(e) => setEditCatName(e.target.value)}
                          autoFocus
                        />
                      ) : c.name}
                    </td>
                    <td className="tr">
                      {editCatId === c.id ? (
                        <>
                          <button type="button" className="btn btn-success btn-sm" onClick={() => saveEditCategory(c.id)}>Save</button>{" "}
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => setEditCatId(null)}>Cancel</button>
                        </>
                      ) : (
                        <>
                          <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setEditCatId(c.id); setEditCatName(c.name); }}>Edit</button>{" "}
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => deleteCategory(c.id)}>Delete</button>
                        </>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
