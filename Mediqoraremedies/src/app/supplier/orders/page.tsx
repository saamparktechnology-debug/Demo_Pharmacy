"use client";

import React, { useEffect, useState } from "react";
import { PortalShell } from "@/components/PortalShell";
import { money, dateF, poNo, withBase } from "@/lib/format";

export default function SupplierOrdersPage() {
  const [orders, setOrders] = useState<Record<string, unknown>[]>([]);
  async function load() {
    const r = await fetch(withBase("/api/purchase-orders"));
    const d = await r.json();
    setOrders(d.orders || []);
  }
  useEffect(() => { load(); }, []);

  async function markShipped(poId: number) {
    await fetch(withBase("/api/purchase-orders"), {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ po_id: poId, action: "ship" }),
    });
    load();
  }

  return (
    <PortalShell type="supplier" title="Purchase Orders">
      <div className="page-hdr"><div><h1 className="page-title">Purchase Orders</h1><p className="page-sub">Track and ship orders for Mediqora Remedies</p></div></div>
      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>PO #</th><th>Date</th><th>Status</th><th className="tr">Total</th><th className="tr">Action</th></tr></thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan={5} className="tc" style={{ color: "var(--g5)" }}>No purchase orders assigned.</td></tr>
                ) : orders.map((o) => (
                  <tr key={String(o.id)}>
                    <td className="fw-600">{poNo(Number(o.id))}</td>
                    <td>{dateF(String(o.po_date))}</td>
                    <td><span className="chip chip-blue">{String(o.status)}</span></td>
                    <td className="tr fw-600">{money(Number(o.total))}</td>
                    <td className="tr">
                      {(o.status === "pending" || o.status === "quoted") && (
                        <button type="button" className="btn btn-primary btn-sm" onClick={() => markShipped(Number(o.id))}>Mark Shipped</button>
                      )}
                    </td>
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
