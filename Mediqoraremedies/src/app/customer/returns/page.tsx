"use client";

import React, { useEffect, useState } from "react";
import { PortalShell } from "@/components/PortalShell";
import { money, invNo, withBase } from "@/lib/format";

export default function CustomerReturnsPage() {
  const [returns, setReturns] = useState<Record<string, unknown>[]>([]);
  const [sales, setSales] = useState<Record<string, unknown>[]>([]);
  const [saleId, setSaleId] = useState("");
  const [reason, setReason] = useState("");

  async function load() {
    const [rRes, sRes] = await Promise.all([
      fetch(withBase("/api/returns")).then((r) => r.json()),
      fetch(withBase("/api/sales")).then((r) => r.json()),
    ]);
    setReturns(rRes.returns || []);
    setSales(sRes.sales || []);
  }
  useEffect(() => { load(); }, []);

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    await fetch(withBase("/api/returns"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sale_id: Number(saleId), reason }),
    });
    setSaleId("");
    setReason("");
    load();
  }

  return (
    <PortalShell type="customer" title="Return Request">
      <div className="page-hdr"><div><h1 className="page-title">Return Requests</h1></div></div>
      <div className="dash-grid">
        <div className="card">
          <div className="card-hdr"><div className="card-title">Request Return</div></div>
          <div className="card-body">
            <form onSubmit={submit}>
              <div className="form-group">
                <label className="form-label">Select Invoice *</label>
                <select className="form-control" value={saleId} onChange={(e) => setSaleId(e.target.value)} required>
                  <option value="">— Select Invoice —</option>
                  {sales.map((s) => <option key={String(s.id)} value={String(s.id)}>{invNo(Number(s.id))} ({money(Number(s.grand_total))})</option>)}
                </select>
              </div>
              <div className="form-group"><label className="form-label">Reason *</label><textarea className="form-control" value={reason} onChange={(e) => setReason(e.target.value)} required /></div>
              <button type="submit" className="btn btn-primary">Submit Request</button>
            </form>
          </div>
        </div>
        <div className="card">
          <div className="card-hdr"><div className="card-title">My Requests</div></div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Invoice</th><th>Reason</th><th>Status</th></tr></thead>
                <tbody>
                  {returns.map((r) => (
                    <tr key={String(r.id)}><td>{invNo(Number(r.sale_id))}</td><td>{String(r.reason)}</td><td><span className="chip chip-orange">{String(r.status)}</span></td></tr>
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
