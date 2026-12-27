"use client";

import React, { useEffect, useState } from "react";
import { PortalShell } from "@/components/PortalShell";
import { dateTimeF, withBase } from "@/lib/format";

export default function CustomerMessagesPage() {
  const [msgs, setMsgs] = useState<Record<string, unknown>[]>([]);
  const [message, setMessage] = useState("");

  async function load() {
    const r = await fetch(withBase("/api/messages?channel=patient"));
    const d = await r.json();
    setMsgs(d.messages || []);
  }
  useEffect(() => { load(); }, []);

  async function send(e: React.FormEvent) {
    e.preventDefault();
    await fetch(withBase("/api/messages"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ channel: "patient", message }),
    });
    setMessage("");
    load();
  }

  return (
    <PortalShell type="customer" title="Messages">
      <div className="page-hdr"><div><h1 className="page-title">Messages &amp; Prescriptions</h1></div></div>
      <div className="dash-grid">
        <div className="card">
          <div className="card-hdr"><div className="card-title">Message Pharmacy</div></div>
          <div className="card-body">
            <form onSubmit={send}>
              <div className="form-group"><label className="form-label">Message *</label><textarea className="form-control" value={message} onChange={(e) => setMessage(e.target.value)} required /></div>
              <button type="submit" className="btn btn-primary">Send</button>
            </form>
          </div>
        </div>
        <div className="card">
          <div className="card-hdr"><div className="card-title">Conversation</div></div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>From</th><th>Message</th><th>Date</th></tr></thead>
                <tbody>
                  {msgs.map((m) => (
                    <tr key={String(m.id)}>
                      <td><span className={`chip ${m.direction === "in" ? "chip-blue" : "chip-green"}`}>{m.direction === "in" ? "You" : "Pharmacy"}</span></td>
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
    </PortalShell>
  );
}
