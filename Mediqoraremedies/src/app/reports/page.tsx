"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { money, withBase } from "@/lib/format";

export default function ReportsPage() {
  const [data, setData] = useState<{
    monthly: { month: string; cnt: number; revenue: number; gst: number; discount: number }[];
    topMeds: { name: string; units: number; revenue: number }[];
    paymentBreakdown: { payment_method: string; cnt: number; total: number }[];
  } | null>(null);

  useEffect(() => {
    fetch(withBase("/api/reports?type=reports"))
      .then((r) => r.json())
      .then(setData);
  }, []);

  return (
    <AdminShell title="Analytics & Reports">
      <div className="page-hdr"><div><h1 className="page-title">Analytics &amp; Reports</h1><p className="page-sub">Monthly revenue, GST collected, and top-selling medicines</p></div></div>
      <div className="dash-grid">
        <div className="card">
          <div className="card-hdr"><div className="card-title">Monthly Summary</div></div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Month</th><th>Sales</th><th className="tr">GST</th><th className="tr">Revenue</th></tr></thead>
                <tbody>
                  {(data?.monthly || []).map((m) => (
                    <tr key={m.month}><td className="fw-600">{m.month}</td><td>{m.cnt}</td><td className="tr">{money(m.gst)}</td><td className="tr fw-600">{money(m.revenue)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="card-hdr"><div className="card-title">Payment Modes</div></div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Method</th><th>Count</th><th className="tr">Total</th></tr></thead>
                <tbody>
                  {(data?.paymentBreakdown || []).map((p) => (
                    <tr key={p.payment_method}><td className="fw-600">{(p.payment_method || "cash").toUpperCase()}</td><td>{p.cnt}</td><td className="tr fw-600">{money(p.total)}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
        <div className="card col-2">
          <div className="card-hdr"><div className="card-title">Top 20 Medicines</div></div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>#</th><th>Medicine</th><th>Units</th><th className="tr">Revenue</th></tr></thead>
                <tbody>
                  {(data?.topMeds || []).map((t, i) => (
                    <tr key={t.name}><td>{i + 1}</td><td className="fw-600">{t.name}</td><td>{t.units}</td><td className="tr fw-600">{money(t.revenue)}</td></tr>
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
