"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { PortalShell } from "@/components/PortalShell";
import { money, dateF, poNo, withBase } from "@/lib/format";

export default function SupplierDashboardPage() {
  const [orders, setOrders] = useState<Record<string, unknown>[]>([]);
  useEffect(() => {
    fetch(withBase("/api/purchase-orders")).then((r) => r.json()).then((d) => setOrders(d.orders || []));
  }, []);

  return (
    <PortalShell type="supplier" title="Supplier Dashboard">
      <div className="page-hdr">
        <div><h1 className="page-title">Supplier Dashboard</h1><p className="page-sub">Overview of your purchase orders</p></div>
        <Link href="/supplier/orders" className="btn btn-primary">View Orders</Link>
      </div>
      <div className="stats-row" style={{ gridTemplateColumns: "repeat(3,minmax(0,1fr))" }}>
        <div className="stat s-navy"><div className="stat-lbl">Total Orders</div><div className="stat-val">{orders.length}</div></div>
        <div className="stat s-orange"><div className="stat-lbl">Pending</div><div className="stat-val">{orders.filter((o) => o.status === "pending").length}</div></div>
        <div className="stat s-green"><div className="stat-lbl">Received</div><div className="stat-val">{orders.filter((o) => o.status === "received").length}</div></div>
      </div>
      <div className="card">
        <div className="card-hdr"><div className="card-title">Recent Purchase Orders</div></div>
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>PO #</th><th>Date</th><th>Status</th><th className="tr">Total</th></tr></thead>
              <tbody>
                {orders.slice(0, 8).map((o) => (
                  <tr key={String(o.id)}>
                    <td className="fw-600">{poNo(Number(o.id))}</td>
                    <td>{dateF(String(o.po_date))}</td>
                    <td><span className="chip chip-blue">{String(o.status)}</span></td>
                    <td className="tr fw-600">{money(Number(o.total))}</td>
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
