"use client";

import React, { useEffect, useState } from "react";
import { PortalShell } from "@/components/PortalShell";
import { money, dateF, poNo, withBase } from "@/lib/format";

interface PoItem {
  id: number;
  po_id: number;
  medicine_name: string;
  quantity: number;
  unit: string;
}

export default function SupplierOrdersPage() {
  const [orders, setOrders] = useState<Record<string, unknown>[]>([]);
  const [items, setItems] = useState<PoItem[]>([]);

  async function load() {
    const r = await fetch(withBase("/api/purchase-orders"));
    const d = await r.json();
    setOrders(d.orders || []);
    setItems(d.items || []);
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
              <thead><tr><th>PO #</th><th>Date</th><th>Items (Qty / Unit)</th><th>Status</th><th className="tr">Total</th><th className="tr">Action</th></tr></thead>
              <tbody>
                {orders.length === 0 ? (
                  <tr><td colSpan={6} className="tc" style={{ color: "var(--g5)" }}>No purchase orders assigned.</td></tr>
                ) : orders.map((o) => {
                  const poItems = items.filter((it) => it.po_id === Number(o.id));
                  return (
                    <tr key={String(o.id)}>
                      <td className="fw-600">{poNo(Number(o.id))}</td>
                      <td>{dateF(String(o.po_date))}</td>
                      <td>
                        {poItems.length === 0 ? "—" : poItems.map((it) => (
                          <div key={it.id} style={{ fontSize: ".82rem" }}>
                            <strong>{it.medicine_name}</strong> &mdash; {it.quantity} {it.unit || "Strip"}
                          </div>
                        ))}
                      </td>
                      <td><span className="chip chip-blue">{String(o.status)}</span></td>
                      <td className="tr fw-600">{money(Number(o.total))}</td>
                      <td className="tr">
                        {(o.status === "pending" || o.status === "quoted") && (
                          <button type="button" className="btn btn-primary btn-sm" onClick={() => markShipped(Number(o.id))}>Mark Shipped</button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </PortalShell>
  );
}
