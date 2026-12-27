"use client";

import React, { useEffect, useState } from "react";
import { PortalShell } from "@/components/PortalShell";
import { dateTimeF, withBase } from "@/lib/format";

export default function SupplierContactPage() {
  const [msgs, setMsgs] = useState<Record<string, unknown>[]>([]);
  const [subject, setSubject] = useState("");
  const [message, setMessage] = useState("");

  async function load() {
    const r = await fetch(withBase("/api/messages?channel=supplier"));
    const d = await r.json();
    setMsgs(d.messages || []);
  }
  useEffect(() => { load(); }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    await fetch(withBase("/api/messages"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel: "supplier", subject, message }),
    });
    setSubject("");
    setMessage("");
    load();
  }

  return (
    <PortalShell type="supplier" title="Contact Store">
      <div className="page-hdr"><div><h1 className="page-title">Contact Mediqora Remedies</h1></div></div>
      <div className="dash-grid">
        <div className="card">
          <div className="card-hdr"><div className="card-title">Send Message</div></div>
          <div className="card-body">
            <form onSubmit={send}>
              <div className="form-group"><label className="form-label">Subject *</label><input className="form-control" value={subject} onChange={(e) => setSubject(e.target.value)} required /></div>
              <div className="form-group"><label className="form-label">Message *</label><textarea className="form-control" value={message} onChange={(e) => setMessage(e.target.value)} required /></div>
              <button type="submit" className="btn btn-primary">Send</button>
            </form>
          </div>
        </div>
        <div className="card">
          <div className="card-hdr"><div className="card-title">Sent Messages</div></div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Subject</th><th>Message</th><th>Store Reply</th><th>Date</th></tr></thead>
                <tbody>
                  {msgs.map((m) => (
                    <tr key={String(m.id)}><td className="fw-600">{String(m.subject)}</td><td>{String(m.message)}</td><td>{String(m.reply || "—")}</td><td className="text-xs">{dateTimeF(String(m.created_at))}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
