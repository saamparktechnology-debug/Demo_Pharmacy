"use client";

import React, { useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { dateF, daysLeft, withBase } from "@/lib/format";

export default function ExpiryPage() {
  const [batches, setBatches] = useState<Record<string, unknown>[]>([]);

  useEffect(() => {
    fetch(withBase("/api/reports?type=expiry"))
      .then((r) => r.json())
      .then((d) => setBatches(d.batches || []));
  }, []);

  const alertCount = batches.filter((b) => daysLeft(String(b.expiry_date)) <= 90).length;

  return (
    <AdminShell title="Expiry Report">
      <div className="page-hdr">
        <div><h1 className="page-title">Expiry Report</h1><p className="page-sub">Batches sorted by nearest expiry date</p></div>
        {alertCount > 0 && (
          <span className="chip chip-red" style={{ fontSize: ".85rem", padding: "6px 12px" }}>
            {alertCount} Expiring / Expired
          </span>
        )}
      </div>
      <div className="card">
        <div className="card-body p0">
          <div className="table-wrap">
            <table className="tbl">
              <thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th>Status</th><th>Stock</th><th>Rack</th><th>Supplier</th></tr></thead>
              <tbody>
                {batches.length === 0 ? (
                  <tr><td colSpan={7} className="tc" style={{ color: "var(--g5)" }}>No active stock batches.</td></tr>
                ) : batches.map((b) => {
                  const d = daysLeft(String(b.expiry_date));
                  return (
                    <tr key={String(b.id)}>
                      <td className="fw-600">{String(b.medicine_name)}</td>
                      <td>{String(b.batch_no)}</td>
                      <td>{dateF(String(b.expiry_date))}</td>
                      <td>
                        <span className={`chip ${d < 0 ? "chip-red" : d <= 30 ? "chip-orange" : d <= 90 ? "chip-blue" : "chip-green"}`}>
                          {d < 0 ? `Expired (${Math.abs(d)}d ago)` : `${d}d left`}
                        </span>
                      </td>
                      <td>{String(b.quantity)} units</td>
                      <td>{String(b.rack_location || "—")}</td>
                      <td>{String(b.supplier_name || "—")}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </AdminShell>
  );
}
