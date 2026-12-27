"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { PortalShell } from "@/components/PortalShell";
import { money, dateF, invNo, withBase } from "@/lib/format";

export default function CustomerDashboardPage() {
  const [sales, setSales] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    fetch(withBase("/api/sales")).then((r) => r.json()).then((d) => setSales(d.sales || []));
  }, []);

  const totalSpent = sales.reduce((s, r) => s + Number(r.grand_total || 0), 0);

  return (
    <PortalShell type="customer" title="My Dashboard">
      <div className="page-hdr">
        <div><h1 className="page-title">Customer Dashboard</h1><p className="page-sub">Your orders and pharmacy receipts</p></div>
        <Link href="/customer/orders" className="btn btn-primary">View Orders</Link>
      </div>
      <div className="stats-row" style={{ gridTemplateColumns: "repeat(2,minmax(0,1fr))" }}>
        <div className="stat s-navy"><div className="stat-lbl">Total Orders</div><div className="stat-val">{sales.length}</div></div>
        <div className="stat s-green"><div className="stat-lbl">Total Spent</div><div className="stat-val">{money(totalSpent)}</div></div>
      </div>
      <div className="card">
        <div className="card-hdr"><div className="card-title">Recent Purchases</div></div>
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Invoice</th><th>Date</th><th>Payment</th><th className="tr">Amount</th></tr></thead>
              <tbody>
                {sales.length === 0 ? (
                  <tr><td colSpan={4} className="tc" style={{ color: "var(--g5)" }}>No purchases yet.</td></tr>
                ) : sales.slice(0, 6).map((s) => (
                  <tr key={String(s.id)}>
                    <td className="fw-600"><Link href={`/customer/orders?id=${s.id}`} style={{ color: "var(--teal)" }}>{invNo(Number(s.id))}</Link></td>
                    <td>{dateF(String(s.sale_date))}</td>
                    <td><span className="chip chip-blue">{String(s.payment_method || "cash").toUpperCase()}</span></td>
                    <td className="tr fw-600">{money(Number(s.grand_total))}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
