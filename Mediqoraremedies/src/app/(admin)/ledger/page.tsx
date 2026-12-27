"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { money, dateF, invNo, poNo, withBase } from "@/lib/format";

interface Entry {
  date: string;
  ref: string;
  type: string;
  party: string;
  credit: number;
  debit: number;
}

export default function LedgerPage() {
  const [entries, setEntries] = useState<Entry[]>([]);

  useEffect(() => {
    fetch(withBase("/api/reports?type=ledger"))
      .then((r) => r.json())
      .then((d) => {
        const list: Entry[] = [];
        for (const s of d.sales || []) list.push({ date: s.sale_date, ref: invNo(s.id), type: "Sale", party: s.party || "Walk-in", credit: Number(s.grand_total), debit: 0 });
        for (const p of d.pos || []) list.push({ date: p.po_date, ref: poNo(p.id), type: "Purchase", party: p.party || "Supplier", credit: 0, debit: Number(p.total) });
        for (const r of d.returns || []) list.push({ date: r.created_at, ref: `RET-${r.id}`, type: "Refund", party: r.party || "Customer", credit: 0, debit: Number(r.refund_amount) });
        list.sort((a, b) => (a.date < b.date ? 1 : -1));
        setEntries(list);
      });
  }, []);

  const totalCr = entries.reduce((s, e) => s + e.credit, 0);
  const totalDb = entries.reduce((s, e) => s + e.debit, 0);

  return (
    <AdminShell title="Account Ledger">
      <div className="page-hdr"><div><h1 className="page-title">Account Ledger</h1><p className="page-sub">Income, purchases, and refunds</p></div></div>
      <div className="stats-row" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}>
        <div className="stat s-green"><div className="stat-lbl">Total Credit (In)</div><div className="stat-val">{money(totalCr)}</div></div>
        <div className="stat s-red"><div className="stat-lbl">Total Debit (Out)</div><div className="stat-val">{money(totalDb)}</div></div>
        <div className="stat s-navy"><div className="stat-lbl">Net Balance</div><div className="stat-val">{money(totalCr - totalDb)}</div></div>
      </div>
      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Date</th><th>Ref</th><th>Type</th><th>Party</th><th className="tr">Debit</th><th className="tr">Credit</th></tr></thead>
              <tbody>
                {entries.length === 0 ? (
                  <tr><td colSpan={6} className="tc" style={{ color: "var(--g5)" }}>No transactions yet.</td></tr>
                ) : entries.map((e, idx) => (
                  <tr key={idx}>
                    <td>{dateF(e.date)}</td>
                    <td className="fw-600">{e.ref}</td>
                    <td><span className={`chip ${e.credit > 0 ? "chip-green" : "chip-orange"}`}>{e.type}</span></td>
                    <td>{e.party}</td>
                    <td className="tr text-red">{e.debit > 0 ? money(e.debit) : "—"}</td>
                    <td className="tr text-green fw-600">{e.credit > 0 ? money(e.credit) : "—"}</td>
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
