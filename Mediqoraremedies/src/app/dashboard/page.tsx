"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { money, dateF, invNo, withBase } from "@/lib/format";
import {
  IndianRupee, Truck, Activity, RotateCcw, Calendar,
  TrendingUp, Pill, Package, Users, Building2
} from "lucide-react";

interface DashData {
  stats: Record<string, number>;
  chart7: { d: string; total: number }[];
  topMeds: { name: string; qty: number }[];
  recentSales: { id: number; sale_date: string; grand_total: number; payment_method: string; customer_name: string | null }[];
}

export default function DashboardPage() {
  const [data, setData] = useState<DashData | null>(null);

  useEffect(() => {
    fetch(withBase("/api/dashboard"))
      .then((r) => r.json())
      .then((d) => { if (d.stats) setData(d); })
      .catch(() => {});
  }, []);

  const s = data?.stats;
  const maxChart = Math.max(1, ...(data?.chart7.map((c) => Number(c.total)) || [1]));

  return (
    <AdminShell title="Dashboard">
      <div className="page-hdr">
        <div>
          <h1 className="page-title">Pharmacy Overview</h1>
          <p className="page-sub">{new Date().toLocaleDateString("en-IN", { weekday: "long", day: "numeric", month: "long", year: "numeric" })}</p>
        </div>
        <div className="page-actions">
          <Link href="/batches" className="btn btn-ghost">+ Add Stock</Link>
          <Link href="/sales" className="btn btn-primary">+ New Sale</Link>
        </div>
      </div>

      <div className="stats-row">
        <div className="stat s-green">
          <div className="stat-ico"><IndianRupee size={19} /></div>
          <div className="stat-lbl">Net Revenue</div>
          <div className="stat-val">{money(s?.netRevenue)}</div>
          <div className="stat-note">After {s?.processedReturns ?? 0} return(s)</div>
        </div>
        <div className="stat s-red">
          <div className="stat-ico"><Truck size={19} /></div>
          <div className="stat-lbl">PO Expenses</div>
          <div className="stat-val">{money(s?.poExpenses)}</div>
          <div className="stat-note">{s?.receivedPOs ?? 0} received POs</div>
        </div>
        <div className={`stat ${(s?.netProfit ?? 0) >= 0 ? "s-blue" : "s-orange"}`}>
          <div className="stat-ico"><Activity size={19} /></div>
          <div className="stat-lbl">Net Profit</div>
          <div className="stat-val">{money(s?.netProfit)}</div>
          <div className="stat-note">{(s?.netProfit ?? 0) >= 0 ? "Profit" : "Loss"}</div>
        </div>
        <div className="stat s-orange">
          <div className="stat-ico"><RotateCcw size={19} /></div>
          <div className="stat-lbl">Returns</div>
          <div className="stat-val">{money(s?.returnsRefund)}</div>
          <div className="stat-note">{s?.pendingReturns ?? 0} pending</div>
        </div>
        <div className="stat s-green">
          <div className="stat-ico"><Calendar size={19} /></div>
          <div className="stat-lbl">Today Net</div>
          <div className="stat-val">{money(s?.todayNet)}</div>
          <div className="stat-note">{s?.todayCount ?? 0} sale(s)</div>
        </div>
        <div className="stat s-teal">
          <div className="stat-ico"><TrendingUp size={19} /></div>
          <div className="stat-lbl">Month Net</div>
          <div className="stat-val">{money(s?.monthNet)}</div>
          <div className="stat-note">{s?.monthCount ?? 0} sale(s)</div>
        </div>
        <div className="stat s-navy">
          <div className="stat-ico"><Pill size={19} /></div>
          <div className="stat-lbl">Medicines</div>
          <div className="stat-val">{s?.medicinesCount ?? 0}</div>
          <div className="stat-note">{s?.batchesCount ?? 0} batches</div>
        </div>
        <div className="stat s-orange">
          <div className="stat-ico"><Package size={19} /></div>
          <div className="stat-lbl">Stock Units</div>
          <div className="stat-val">{s?.stockUnits ?? 0}</div>
          <div className="stat-note">{s?.lowStockBatches ?? 0} low</div>
        </div>
        <div className="stat s-purple">
          <div className="stat-ico"><Users size={19} /></div>
          <div className="stat-lbl">Customers</div>
          <div className="stat-val">{s?.customersCount ?? 0}</div>
          <div className="stat-note">Registered</div>
        </div>
        <div className="stat s-navy">
          <div className="stat-ico"><Building2 size={19} /></div>
          <div className="stat-lbl">Suppliers</div>
          <div className="stat-val">{s?.suppliersCount ?? 0}</div>
          <div className="stat-note">{s?.pendingPOs ?? 0} pending POs</div>
        </div>
      </div>

      <div className="dash-grid">
        <div className="card">
          <div className="card-hdr">
            <div className="card-title">Revenue &mdash; Last 7 Days</div>
            <span className="chip chip-teal">{money(data?.chart7.reduce((a, b) => a + Number(b.total), 0))}</span>
          </div>
          <div className="card-body">
            {(!data || data.chart7.length === 0) ? (
              <p style={{ color: "var(--g5)", fontSize: ".86rem" }}>No sales in the last 7 days.</p>
            ) : (
              <div style={{ display: "flex", alignItems: "flex-end", gap: 8, height: 120 }}>
                {data.chart7.map((c) => {
                  const pct = Math.max(8, Math.round((Number(c.total) / maxChart) * 100));
                  return (
                    <div key={c.d} style={{ flex: 1, display: "flex", flexDirection: "column", alignItems: "center", gap: 4 }}>
                      <div
                        title={`${c.d}: ${money(c.total)}`}
                        style={{ width: "100%", height: `${pct}%`, background: "var(--navy)", borderRadius: "5px 5px 0 0", opacity: 0.85 }}
                      />
                      <span style={{ fontSize: ".65rem", color: "var(--g5)" }}>{c.d.slice(5)}</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>

        <div className="card">
          <div className="card-hdr">
            <div className="card-title">Top Medicines</div>
            <Link href="/reports" className="btn btn-ghost btn-sm">Report</Link>
          </div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Medicine</th><th className="tr">Units Sold</th></tr></thead>
                <tbody>
                  {(!data || data.topMeds.length === 0) ? (
                    <tr><td colSpan={2} className="tc" style={{ color: "var(--g5)" }}>No sales yet.</td></tr>
                  ) : data.topMeds.map((m) => (
                    <tr key={m.name}><td>{m.name}</td><td className="tr fw-600">{m.qty}</td></tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="card col-2">
          <div className="card-hdr">
            <div className="card-title">Recent Sales</div>
            <Link href="/sales-history" className="btn btn-ghost btn-sm">View All</Link>
          </div>
          <div className="card-body p0">
            <div className="table-wrap">
              <table className="tbl">
                <thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th>Payment</th><th className="tr">Total</th></tr></thead>
                <tbody>
                  {(!data || data.recentSales.length === 0) ? (
                    <tr><td colSpan={5} className="tc" style={{ color: "var(--g5)" }}>No sales recorded yet.</td></tr>
                  ) : data.recentSales.map((r) => (
                    <tr key={r.id}>
                      <td><Link href={`/invoice/${r.id}`} className="fw-600">{invNo(r.id)}</Link></td>
                      <td>{dateF(r.sale_date)}</td>
                      <td>{r.customer_name || "Walk-in"}</td>
                      <td><span className="chip chip-blue">{(r.payment_method || "cash").toUpperCase()}</span></td>
                      <td className="tr fw-600">{money(r.grand_total)}</td>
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
