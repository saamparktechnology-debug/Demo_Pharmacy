"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { dateTimeF, withBase } from "@/lib/format";

export default function PatientMessagesPage() {
  const [msgs, setMsgs] = useState<Record<string, unknown>[]>([]);
  const [customers, setCustomers] = useState<{ id: number; name: string }[]>([]);
  const [customerId, setCustomerId] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const [mRes, cRes] = await Promise.all([
      fetch(withBase("/api/messages?channel=patient")).then((r) => r.json()),
      fetch(withBase("/api/customers")).then((r) => r.json()),
    ]);
    setMsgs(mRes.messages || []);
    setCustomers(cRes.customers || []);
  }
  useEffect(() => { load(); }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    await fetch(withBase("/api/messages"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel: "patient", customer_id: Number(customerId), message }),
    });
    setMessage("");
    load();
  }

  return (
    <AdminShell title="Customer Messages">
      <div className="page-hdr"><div><h1 className="page-title">Customer Messages</h1><p className="page-sub">Communicate with registered customers</p></div></div>
      <div className="dash-grid">
        <div className="card">
          <div className="card-hdr"><div className="card-title">Send Message</div></div>
          <div className="card-body">
            <form onSubmit={send}>
              <div className="form-group">
                <label className="form-label">Customer *</label>
                <select className="form-control" value={customerId} onChange={(e) => setCustomerId(e.target.value)} required>
                  <option value="">— Select Customer —</option>
                  {customers.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Message *</label><textarea className="form-control" value={message} onChange={(e) => setMessage(e.target.value)} required /></div>
              <button type="submit" className="btn btn-primary">Send Message</button>
            </form>
          </div>
        </div>
        <div className="card">
          <div className="card-hdr"><div className="card-title">Message History</div></div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Customer</th><th>Dir</th><th>Message</th><th>Date</th></tr></thead>
                <tbody>
                  {msgs.length === 0 ? (
                    <tr><td colSpan={4} className="tc" style={{ color: "var(--g5)" }}>No messages yet.</td></tr>
                  ) : msgs.map((m) => (
                    <tr key={String(m.id)}>
                      <td className="fw-600">{String(m.customer_name || `#${m.customer_id}`)}</td>
                      <td><span className={`chip ${m.direction === "in" ? "chip-blue" : "chip-green"}`}>{m.direction === "in" ? "From Customer" : "Sent"}</span></td>
                      <td>{String(m.message)}</td>
                      <td className="text-xs">{dateTimeF(String(m.created_at))}</td>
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
