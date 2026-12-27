"use client";

import React, { useEffect, useState } from "react";
import { PortalShell } from "@/components/PortalShell";
import { money, dateF, invNo, withBase } from "@/lib/format";

export default function CustomerOrdersPage() {
  const [sales, setSales] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    fetch(withBase("/api/sales")).then((r) => r.json()).then((d) => setSales(d.sales || []));
  }, []);

  return (
    <PortalShell type="customer" title="My Orders">
      <div className="page-hdr"><div><h1 className="page-title">My Orders</h1></div></div>
      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Invoice</th><th>Date</th><th>Payment</th><th className="tr">Total</th></tr></thead>
              <tbody>
                {sales.length === 0 ? (
                  <tr><td colSpan={4} className="tc" style={{ color: "var(--g5)" }}>No orders found.</td></tr>
                ) : sales.map((s) => (
                  <tr key={String(s.id)}>
                    <td className="fw-600">{invNo(Number(s.id))}</td>
                    <td>{dateF(String(s.sale_date))}</td>
                    <td>{String(s.payment_method || "cash").toUpperCase()}</td>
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
