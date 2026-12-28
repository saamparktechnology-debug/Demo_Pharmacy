"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { withBase } from "@/lib/format";

export default function UsersPage() {
  const [users, setUsers] = useState<Record<string, unknown>[]>([]);
  const [supUsers, setSupUsers] = useState<Record<string, unknown>[]>([]);
  const [suppliers, setSuppliers] = useState<{ id: number; name: string }[]>([]);
  const [form, setForm] = useState({ kind: "staff", supplier_id: "", name: "", username: "", email: "", phone: "", role: "staff", password: "" });
  const [err, setErr] = useState("");

  async function load() {
    const r = await fetch(withBase("/api/users"));
    const d = await r.json();
    setUsers(d.users || []);
    setSupUsers(d.supplierUsers || []);
    setSuppliers(d.suppliers || []);
  }
  useEffect(() => { load(); }, []);

  async function create(e: React.FormEvent) {
    e.preventDefault();
    setErr("");
    const r = await fetch(withBase("/api/users"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(form),
    });
    const d = await r.json();
    if (!r.ok) { setErr(d.error || "Error"); return; }
    setForm({ kind: "staff", supplier_id: "", name: "", username: "", email: "", phone: "", role: "staff", password: "" });
    load();
  }

  return (
    <AdminShell title="User Management">
      <div className="page-hdr"><div><h1 className="page-title">User Management</h1><p className="page-sub">Manage admin, staff, and supplier portal accounts</p></div></div>
      {err && <div className="alert alert-danger">{err}</div>}
      <div className="dash-grid">
        <div className="card">
          <div className="card-hdr"><div className="card-title">Create User</div></div>
          <div className="card-body">
            <form onSubmit={create}>
              <div className="form-group">
                <label className="form-label">Account Type</label>
                <select className="form-control" value={form.kind} onChange={(e) => setForm({ ...form, kind: e.target.value })}>
                  <option value="staff">Admin / Staff</option>
                  <option value="supplier">Supplier Portal User</option>
                </select>
              </div>
              {form.kind === "supplier" ? (
                <div className="form-group">
                  <label className="form-label">Supplier *</label>
                  <select className="form-control" value={form.supplier_id} onChange={(e) => setForm({ ...form, supplier_id: e.target.value })} required>
                    <option value="">— Select Supplier —</option>
                    {suppliers.map((s) => <option key={s.id} value={s.id}>{s.name}</option>)}
                  </select>
                </div>
              ) : (
                <div className="form-group">
                  <label className="form-label">Role</label>
                  <select className="form-control" value={form.role} onChange={(e) => setForm({ ...form, role: e.target.value })}>
                    <option value="staff">Staff</option>
                    <option value="admin">Admin</option>
                  </select>
                </div>
              )}
              <div className="form-row-2">
                <div className="form-group"><label className="form-label">Full Name *</label><input className="form-control" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} required /></div>
                <div className="form-group"><label className="form-label">Username *</label><input className="form-control" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} required /></div>
              </div>
              <div className="form-row-2">
                <div className="form-group"><label className="form-label">Email</label><input className="form-control" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} /></div>
                <div className="form-group"><label className="form-label">Password *</label><input className="form-control" type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} required minLength={6} /></div>
              </div>
              <button type="submit" className="btn btn-primary">Create Account</button>
            </form>
          </div>
        </div>

        <div className="card">
          <div className="card-hdr"><div className="card-title">Admin &amp; Staff ({users.length})</div></div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Name</th><th>Username</th><th>Role</th><th>Status</th><th className="tr">Actions</th></tr></thead>
                <tbody>
                  {users.map((u) => {
                    const isSuper = Boolean(u.is_superadmin) || String(u.username).toLowerCase() === "superadmin";
                    return (
                      <tr key={String(u.id)}>
                        <td className="fw-600">
                          {String(u.name)}
                          {u.email ? <div style={{ fontSize: ".74rem", color: "var(--g5)" }}>{String(u.email)}</div> : null}
                        </td>
                        <td>{String(u.username)}</td>
                        <td>
                          {isSuper ? (
                            <span className="chip chip-purple">Super Admin</span>
                          ) : (
                            <span className="chip chip-navy">{String(u.role)}</span>
                          )}
                        </td>
                        <td><span className={`chip ${u.active ? "chip-green" : "chip-red"}`}>{u.active ? "Active" : "Disabled"}</span></td>
                        <td className="tr">
                          {isSuper ? (
                            <span className="chip chip-gray">Protected</span>
                          ) : (
                            <>
                              <button
                                type="button"
                                className="btn btn-ghost btn-sm"
                                onClick={async () => {
                                  await fetch(withBase("/api/users"), {
                                    method: "PUT",
                                    headers: { "Content-Type": "application/json" },
                                    body: JSON.stringify({ id: u.id, active: !u.active }),
                                  });
                                  load();
                                }}
                              >
                                {u.active ? "Disable" : "Enable"}
                              </button>{" "}
                              <button
                                type="button"
                                className="btn btn-danger btn-sm"
                                onClick={async () => {
                                  if (!confirm("Delete this user?")) return;
                                  await fetch(withBase(`/api/users?id=${u.id}`), { method: "DELETE" });
                                  load();
                                }}
                              >
                                Delete
                              </button>
                            </>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
          {supUsers.length > 0 && (
            <>
              <div className="card-hdr" style={{ borderTop: "1px solid var(--g3)" }}><div className="card-title">Supplier Users ({supUsers.length})</div></div>
              <div className="card-body p0">
                <div className="table-wrap">
                  <table className="tbl">
                    <thead><tr><th>Name</th><th>Username</th><th>Supplier</th></tr></thead>
                    <tbody>
                      {supUsers.map((su) => (
                        <tr key={String(su.id)}><td>{String(su.name)}</td><td>{String(su.username)}</td><td>{String(su.supplier_name || "—")}</td></tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </AdminShell>
  );
}
