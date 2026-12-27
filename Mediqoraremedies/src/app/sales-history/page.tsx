"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { money, dateF, invNo, withBase } from "@/lib/format";

export default function SalesHistoryPage() {
  const [sales, setSales] = useState<Record<string, unknown>[]>([]);
  const [search, setSearch] = useState("");

  useEffect(() => {
    fetch(withBase("/api/sales"))
      .then((r) => r.json())
      .then((d) => setSales(d.sales || []));
  }, []);

  const filtered = sales.filter((s) =>
    `${invNo(Number(s.id))} ${s.customer_name || "Walk-in"} ${s.payment_method}`.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <AdminShell title="Sales History">
      <div className="page-hdr">
        <div><h1 className="page-title">Sales History</h1><p className="page-sub">{sales.length} invoices</p></div>
        <div className="page-actions">
          <div className="search-bar"><input placeholder="Search invoice or customer..." value={search} onChange={(e) => setSearch(e.target.value)} /></div>
          <Link href="/sales" className="btn btn-primary">+ New Sale</Link>
        </div>
      </div>

      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Invoice</th><th>Date</th><th>Customer</th><th>Payment</th><th className="tr">GST</th><th className="tr">Discount</th><th className="tr">Grand Total</th><th className="tr">View</th></tr></thead>
              <tbody>
                {filtered.length === 0 ? (
                  <tr><td colSpan={8} className="tc" style={{ color: "var(--g5)" }}>No sales found.</td></tr>
                ) : filtered.map((s) => (
                  <tr key={String(s.id)}>
                    <td className="fw-600">{invNo(Number(s.id))}</td>
                    <td>{dateF(String(s.sale_date))}</td>
                    <td>{String(s.customer_name || "Walk-in")}</td>
                    <td><span className="chip chip-blue">{String(s.payment_method || "cash").toUpperCase()}</span></td>
                    <td className="tr">{money(Number(s.gst_amount))}</td>
                    <td className="tr">{money(Number(s.discount_amount))}</td>
                    <td className="tr fw-700">{money(Number(s.grand_total))}</td>
                    <td className="tr"><Link href={`/invoice/${s.id}`} className="btn btn-ghost btn-sm">Invoice</Link></td>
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
