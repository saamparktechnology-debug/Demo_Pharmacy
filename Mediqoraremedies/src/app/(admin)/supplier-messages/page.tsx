"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { dateTimeF, withBase } from "@/lib/format";

export default function SupplierMessagesPage() {
  const [msgs, setMsgs] = useState<Record<string, unknown>[]>([]);
  const [replyingId, setReplyingId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState("");

  async function load() {
    const r = await fetch(withBase("/api/messages?channel=supplier"));
    const d = await r.json();
    setMsgs(d.messages || []);
  }
  useEffect(() => { load(); }, []);

  async function sendReply(e: React.FormEvent) {
    e.preventDefault();
    if (!replyingId) return;
    await fetch(withBase("/api/messages"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: replyingId, reply: replyText }),
    });
    setReplyingId(null);
    setReplyText("");
    load();
  }

  return (
    <AdminShell title="Supplier Messages">
      <div className="page-hdr">
        <div>
          <h1 className="page-title">Supplier Messages</h1>
          <p className="page-sub">View inquiries and reply to suppliers</p>
        </div>
      </div>

      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead>
                <tr><th>Supplier</th><th>Subject</th><th>Message</th><th>Reply</th><th>Status</th><th>Date</th><th className="tr">Action</th></tr>
              </thead>
              <tbody>
                {msgs.length === 0 ? (
                  <tr><td colSpan={7} className="tc" style={{ color: "var(--g5)" }}>No supplier messages yet.</td></tr>
                ) : msgs.map((m) => (
                  <tr key={String(m.id)}>
                    <td className="fw-600">{String(m.supplier_name || `Supplier #${m.supplier_id}`)}</td>
                    <td className="fw-600">{String(m.subject || "—")}</td>
                    <td>{String(m.message || "")}</td>
                    <td>{String(m.reply || "—")}</td>
                    <td>
                      <span className={`chip ${m.status === "replied" ? "chip-green" : "chip-orange"}`}>
                        {String(m.status || "unread")}
                      </span>
                    </td>
                    <td className="text-xs">{dateTimeF(String(m.created_at))}</td>
                    <td className="tr">
                      <button
                        type="button"
                        className="btn btn-primary btn-sm"
                        onClick={() => { setReplyingId(Number(m.id)); setReplyText(String(m.reply || "")); }}
                      >
                        Reply
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {replyingId && (
        <div className="modal-overlay open" onClick={() => setReplyingId(null)}>
          <div className="modal" onClick={(e) => e.stopPropagation()}>
            <div className="modal-hdr">
              <div className="modal-title">Reply to Supplier</div>
              <button type="button" className="modal-x" onClick={() => setReplyingId(null)}>✕</button>
            </div>
            <form onSubmit={sendReply}>
              <div className="modal-body">
                <div className="form-group">
                  <label className="form-label">Reply Message *</label>
                  <textarea className="form-control" value={replyText} onChange={(e) => setReplyText(e.target.value)} required autoFocus />
                </div>
              </div>
              <div className="modal-foot">
                <button type="button" className="btn btn-ghost" onClick={() => setReplyingId(null)}>Cancel</button>
                <button type="submit" className="btn btn-primary">Send Reply</button>
              </div>
            </form>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
