"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { withBase } from "@/lib/format";

interface LogEntry {
  id: string;
  ts: string;
  module: string;
  action: string;
  details: string;
  actor: string;
}

export default function ActivityLogPage() {
  const [logs, setLogs] = useState<LogEntry[]>([]);
  const [search, setSearch] = useState("");
  const [modFilter, setModFilter] = useState("all");
  const [loading, setLoading] = useState(true);

  async function load() {
    setLoading(true);
    try {
      const r = await fetch(withBase("/api/activity-log"));
      const d = await r.json();
      setLogs(d.logs || []);
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => { load(); }, []);

  const modules = Array.from(new Set(logs.map((l) => l.module)));
  const q = search.trim().toLowerCase();
  const filtered = logs.filter((l) => {
    if (modFilter !== "all" && l.module !== modFilter) return false;
    if (!q) return true;
    return `${l.module} ${l.action} ${l.details} ${l.actor}`.toLowerCase().includes(q);
  });

  function fmtDateTime(val: string) {
    const d = new Date(val);
    if (Number.isNaN(d.getTime())) return "—";
    return d.toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  }

  return (
    <AdminShell title="Activity Log">
      <div className="page-hdr">
        <div>
          <h1 className="page-title">Full Activity Log</h1>
          <p className="page-sub">Audit trail of sales, POs, stock adjustments, returns, messages, and logins</p>
        </div>
        <div className="page-actions">
          <div className="search-bar">
            <input placeholder="Search activity, medicine, user..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <select className="form-control" style={{ width: "auto", minWidth: 160 }} value={modFilter} onChange={(e) => setModFilter(e.target.value)}>
            <option value="all">All Modules</option>
            {modules.map((m) => <option key={m} value={m}>{m}</option>)}
          </select>
          <button type="button" className="btn btn-ghost" onClick={load}>Refresh</button>
        </div>
      </div>

      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr><th>Date &amp; Time</th><th>Module</th><th>Action</th><th>Details</th><th>User / Actor</th></tr>
              </thead>
              <tbody>
                {loading ? (
                  <tr><td colSpan={5} className="tc" style={{ color: "var(--g5)" }}>Loading activity log...</td></tr>
                ) : filtered.length === 0 ? (
                  <tr><td colSpan={5} className="tc" style={{ color: "var(--g5)" }}>No activity recorded yet.</td></tr>
                ) : filtered.map((l) => (
                  <tr key={l.id}>
                    <td style={{ whiteSpace: "nowrap", fontSize: ".8rem", color: "var(--g6)" }}>{fmtDateTime(l.ts)}</td>
                    <td><span className="chip chip-blue">{l.module}</span></td>
                    <td className="fw-600">{l.action}</td>
                    <td style={{ fontSize: ".83rem" }}>{l.details}</td>
                    <td><span className="chip chip-gray">{l.actor}</span></td>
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
