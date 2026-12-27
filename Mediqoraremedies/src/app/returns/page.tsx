"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { money, invNo, dateF, withBase } from "@/lib/format";

export default function ReturnsPage() {
  const [returns, setReturns] = useState<Record<string, unknown>[]>([]);

  async function load() {
    const r = await fetch(withBase("/api/returns"));
    const d = await r.json();
    setReturns(d.returns || []);
  }
  useEffect(() => { load(); }, []);

  async function setStatus(id: number, status: string) {
    await fetch(withBase("/api/returns"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, status }),
    });
    load();
  }

  return (
    <AdminShell title="Returns">
      <div className="page-hdr">
        <div><h1 className="page-title">Returns &amp; Refunds</h1><p className="page-sub">Manage customer return requests</p></div>
      </div>
      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Return #</th><th>Invoice</th><th>Customer</th><th>Reason</th><th className="tr">Refund</th><th>Status</th><th>Date</th><th className="tr">Actions</th></tr></thead>
              <tbody>
                {returns.length === 0 ? (
                  <tr><td colSpan={8} className="tc" style={{ color: "var(--g5)" }}>No returns yet.</td></tr>
                ) : returns.map((r) => (
                  <tr key={String(r.id)}>
                    <td className="fw-600">RET-{String(r.id)}</td>
                    <td>{invNo(Number(r.sale_id))}</td>
                    <td>{String(r.customer_name || "Walk-in")}</td>
                    <td>{String(r.reason || "—")}</td>
                    <td className="tr fw-600">{money(Number(r.refund_amount))}</td>
                    <td><span className={`chip ${r.status === "processed" ? "chip-green" : r.status === "rejected" ? "chip-red" : "chip-orange"}`}>{String(r.status)}</span></td>
                    <td>{dateF(String(r.created_at))}</td>
                    <td className="tr">
                      {r.status === "pending" && (
                        <>
                          <button type="button" className="btn btn-success btn-sm" onClick={() => setStatus(Number(r.id), "processed")}>Approve</button>{" "}
                          <button type="button" className="btn btn-danger btn-sm" onClick={() => setStatus(Number(r.id), "rejected")}>Reject</button>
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
