"use client";

import React, { useEffect, useState, useCallback } from "react";
import Link from "next/link";
import {
  FileSpreadsheet,
  FileJson,
  Download,
  Eye,
  Copy,
  Check,
  TrendingUp,
  IndianRupee,
  Receipt,
  RotateCcw,
  Percent,
  Package,
  AlertTriangle,
  ShoppingBag,
  BarChart3,
  Layers,
  X,
} from "lucide-react";
import { AdminShell } from "@/components/AdminShell";
import { money, dateF, withBase } from "@/lib/format";
import type { FullReportData } from "@/lib/report-builder";

type PresetKey = "this_month" | "last_month" | "quarter" | "this_fy" | "all";
type TabKey = "overview" | "gst" | "sales" | "purchases" | "inventory";

function pad(n: number) {
  return String(n).padStart(2, "0");
}
function iso(d: Date) {
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

function getPresetRange(key: PresetKey): { from: string; to: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  if (key === "this_month") {
    return { from: iso(new Date(y, m, 1)), to: iso(new Date(y, m + 1, 0)) };
  }
  if (key === "last_month") {
    return { from: iso(new Date(y, m - 1, 1)), to: iso(new Date(y, m, 0)) };
  }
  if (key === "quarter") {
    const qStart = Math.floor(m / 3) * 3;
    return { from: iso(new Date(y, qStart, 1)), to: iso(new Date(y, qStart + 3, 0)) };
  }
  if (key === "this_fy") {
    // Indian Financial Year: 1 Apr to 31 Mar
    const fyStartYear = m >= 3 ? y : y - 1;
    return { from: `${fyStartYear}-04-01`, to: `${fyStartYear + 1}-03-31` };
  }
  return { from: "", to: "" };
}

function statusChip(status: string): string {
  const s = status.toLowerCase();
  if (s === "expired" || s === "rejected" || s === "out of stock") return "chip-red";
  if (s === "expiring soon" || s === "low stock" || s === "pending" || s === "quoted" || s === "shipped") return "chip-orange";
  if (s === "healthy" || s === "received" || s === "processed") return "chip-green";
  return "chip-gray";
}

function formatMonthLabel(ym: string): string {
  if (!/^\d{4}-\d{2}$/.test(ym)) return ym;
  const [y, m] = ym.split("-").map(Number);
  return new Date(y, m - 1, 1).toLocaleDateString("en-IN", { month: "short", year: "numeric" });
}

export default function ReportsPage() {
  const [preset, setPreset] = useState<PresetKey>("all");
  const [from, setFrom] = useState("");
  const [to, setTo] = useState("");
  const [tab, setTab] = useState<TabKey>("overview");
  const [data, setData] = useState<(FullReportData & { gstr1Preview?: Record<string, unknown> }) | null>(null);
  const [loading, setLoading] = useState(true);
  const [err, setErr] = useState("");
  const [saleSearch, setSaleSearch] = useState("");
  const [invSearch, setInvSearch] = useState("");
  const [downloading, setDownloading] = useState<string | null>(null);

  // JSON preview modal state
  const [jsonModal, setJsonModal] = useState(false);
  const [jsonKind, setJsonKind] = useState<"gstr1" | "audit">("gstr1");
  const [jsonPayloads, setJsonPayloads] = useState<{ gstr1: unknown; audit: unknown } | null>(null);
  const [jsonLoading, setJsonLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadReport = useCallback(async (f: string, t: string) => {
    setLoading(true);
    setErr("");
    try {
      const qs = new URLSearchParams({ type: "reports" });
      if (f) qs.set("from", f);
      if (t) qs.set("to", t);
      const res = await fetch(withBase(`/api/reports?${qs.toString()}`));
      const d = await res.json();
      if (!res.ok) {
        setErr(d.error || "Failed to load analytics report.");
        setData(null);
      } else {
        setData(d);
      }
    } catch {
      setErr("Network error while loading analytics.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadReport("", "");
  }, [loadReport]);

  function applyPreset(key: PresetKey) {
    setPreset(key);
    const range = getPresetRange(key);
    setFrom(range.from);
    setTo(range.to);
    loadReport(range.from, range.to);
  }

  function applyCustomRange(e: React.FormEvent) {
    e.preventDefault();
    setPreset("all");
    loadReport(from, to);
  }

  async function downloadExport(format: "excel" | "gstr1" | "gst_json") {
    setDownloading(format);
    setErr("");
    try {
      const qs = new URLSearchParams({ format });
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      const res = await fetch(withBase(`/api/reports/export?${qs.toString()}`));
      if (!res.ok) {
        const d = await res.json().catch(() => ({}));
        setErr(d.error || "Export failed.");
        return;
      }
      const blob = await res.blob();
      const cd = res.headers.get("content-disposition") || "";
      const match = cd.match(/filename="([^"]+)"/);
      const fallback =
        format === "excel"
          ? "Mediqora_Full_Report.xlsx"
          : format === "gstr1"
          ? "GSTR1_Report.json"
          : "Mediqora_GST_Audit.json";
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = match?.[1] || fallback;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch {
      setErr("Failed to download file.");
    } finally {
      setDownloading(null);
    }
  }

  async function openJsonPreview(kind: "gstr1" | "audit" = "gstr1") {
    setJsonKind(kind);
    setJsonModal(true);
    setCopied(false);
    setJsonLoading(true);
    try {
      const qs = new URLSearchParams({ format: "gstr1_preview" });
      if (from) qs.set("from", from);
      if (to) qs.set("to", to);
      const res = await fetch(withBase(`/api/reports/export?${qs.toString()}`));
      const d = await res.json();
      if (res.ok) {
        setJsonPayloads({ gstr1: d.gstr1, audit: d.audit });
      }
    } finally {
      setJsonLoading(false);
    }
  }

  const activeJsonText = jsonPayloads
    ? JSON.stringify(jsonKind === "gstr1" ? jsonPayloads.gstr1 : jsonPayloads.audit, null, 2)
    : "";

  async function copyJson() {
    if (!activeJsonText) return;
    try {
      await navigator.clipboard.writeText(activeJsonText);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  }

  const k = data?.kpis;
  const meta = data?.meta;

  // Trend chart data (use daily if <= 45 points, otherwise monthly chronological)
  const useMonthlyChart = (data?.dailyTrend.length || 0) > 45;
  const chartPoints = useMonthlyChart
    ? [...(data?.monthly || [])].reverse().map((m) => ({
        label: formatMonthLabel(m.month),
        revenue: m.revenue,
        gst: m.gst,
        sub: `${m.cnt} inv`,
      }))
    : (data?.dailyTrend || []).map((d) => ({
        label: d.date.slice(5),
        revenue: d.revenue,
        gst: d.gst,
        sub: `${d.invoices} inv`,
      }));
  const maxChartVal = Math.max(1, ...chartPoints.map((p) => p.revenue));

  const filteredSales = (data?.salesRegister || []).filter((s) => {
    const q = saleSearch.trim().toLowerCase();
    if (!q) return true;
    return `${s.invoice_no} ${s.customer_name} ${s.customer_phone} ${s.payment_method}`.toLowerCase().includes(q);
  });

  const filteredInventory = (data?.inventory || []).filter((b) => {
    const q = invSearch.trim().toLowerCase();
    if (!q) return true;
    return `${b.medicine_name} ${b.batch_no} ${b.category} ${b.status} ${b.supplier_name}`.toLowerCase().includes(q);
  });

  return (
    <AdminShell title="Analytics & Reports">
      <div className="page-hdr">
        <div>
          <h1 className="page-title">Analytics &amp; GST Reports</h1>
          <p className="page-sub">
            {meta ? `Period: ${meta.period_label} • Filing FP: ${meta.filing_period}` : "Revenue, profit, GST slabs, HSN summary, Excel & GSTR-1 JSON exports"}
          </p>
        </div>
        <div className="page-actions" style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <button
            type="button"
            className="btn btn-primary"
            disabled={downloading !== null || loading}
            onClick={() => downloadExport("excel")}
          >
            <FileSpreadsheet size={16} />
            {downloading === "excel" ? "Building Excel..." : "Full Excel (.xlsx)"}
          </button>
          <button
            type="button"
            className="btn btn-success"
            disabled={downloading !== null || loading}
            onClick={() => downloadExport("gstr1")}
          >
            <FileJson size={16} />
            {downloading === "gstr1" ? "Exporting..." : "GSTR-1 JSON"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={downloading !== null || loading}
            onClick={() => downloadExport("gst_json")}
          >
            <Download size={16} />
            {downloading === "gst_json" ? "Exporting..." : "Full GST JSON"}
          </button>
          <button
            type="button"
            className="btn btn-ghost"
            disabled={loading}
            onClick={() => openJsonPreview("gstr1")}
          >
            <Eye size={16} /> Preview JSON
          </button>
        </div>
      </div>

      {/* Period Filter Bar */}
      <div className="card" style={{ marginBottom: 18 }}>
        <div className="card-body" style={{ padding: "12px 16px" }}>
          <div className="rep-filter-row">
            <div className="rep-presets">
              {(
                [
                  ["this_month", "This Month"],
                  ["last_month", "Last Month"],
                  ["quarter", "This Quarter"],
                  ["this_fy", "This FY"],
                  ["all", "All Time"],
                ] as [PresetKey, string][]
              ).map(([key, label]) => (
                <button
                  key={key}
                  type="button"
                  className={`btn btn-sm ${preset === key && (key === "all" ? !from && !to : true) ? "btn-primary" : "btn-ghost"}`}
                  onClick={() => applyPreset(key)}
                >
                  {label}
                </button>
              ))}
            </div>
            <form onSubmit={applyCustomRange} className="rep-date-form">
              <input type="date" className="form-control" style={{ padding: "6px 10px" }} value={from} onChange={(e) => setFrom(e.target.value)} aria-label="From date" />
              <span style={{ fontSize: ".8rem", color: "var(--g5)" }}>to</span>
              <input type="date" className="form-control" style={{ padding: "6px 10px" }} value={to} onChange={(e) => setTo(e.target.value)} aria-label="To date" />
              <button type="submit" className="btn btn-primary btn-sm">Apply</button>
            </form>
          </div>
        </div>
      </div>

      {err && <div className="alert alert-danger">{err}</div>}

      {/* GST Readiness Warning */}
      {meta && !meta.gstin_valid && (
        <div className="alert alert-warning" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <span>
            <AlertTriangle size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />
            <strong>GSTIN Check:</strong>{" "}
            {meta.store_gst
              ? `"${meta.store_gst}" is not a valid 15-character GSTIN format.`
              : "Store GSTIN is not configured yet. GSTR-1 JSON will export with UNREGISTERED until you add it."}
          </span>
          <Link href="/settings" className="btn btn-ghost btn-sm">Update in Settings</Link>
        </div>
      )}

      {/* KPI Grid */}
      <div className="rep-kpi-grid">
        <div className="stat s-green">
          <div className="stat-ico"><IndianRupee size={18} /></div>
          <div className="stat-lbl">Net Revenue</div>
          <div className="stat-val rep-kpi-val">{money(k?.net_revenue)}</div>
          <div className="stat-sub">After {money(k?.returns_amount)} returns</div>
        </div>
        <div className="stat s-navy">
          <div className="stat-ico"><Receipt size={18} /></div>
          <div className="stat-lbl">Sales Revenue</div>
          <div className="stat-val rep-kpi-val">{money(k?.revenue)}</div>
          <div className="stat-sub">{k?.invoices_count ?? 0} invoices &bull; {k?.units_sold ?? 0} units</div>
        </div>
        <div className="stat s-teal">
          <div className="stat-ico"><Percent size={18} /></div>
          <div className="stat-lbl">Output GST</div>
          <div className="stat-val rep-kpi-val">{money(k?.total_gst)}</div>
          <div className="stat-sub">CGST {money(k?.cgst)} &bull; SGST {money(k?.sgst)}</div>
        </div>
        <div className="stat s-blue">
          <div className="stat-ico"><Layers size={18} /></div>
          <div className="stat-lbl">Taxable Value</div>
          <div className="stat-val rep-kpi-val">{money(k?.taxable_value)}</div>
          <div className="stat-sub">Discounts {money(k?.discounts)}</div>
        </div>
        <div className="stat s-green">
          <div className="stat-ico"><TrendingUp size={18} /></div>
          <div className="stat-lbl">Est. Gross Profit</div>
          <div className="stat-val rep-kpi-val">{money(k?.estimated_profit)}</div>
          <div className="stat-sub">Margin {(k?.profit_margin_pct ?? 0).toFixed(1)}%</div>
        </div>
        <div className="stat s-orange">
          <div className="stat-ico"><ShoppingBag size={18} /></div>
          <div className="stat-lbl">PO Purchases</div>
          <div className="stat-val rep-kpi-val">{money(k?.purchase_total)}</div>
          <div className="stat-sub">{k?.purchase_received_count ?? 0} received of {k?.purchase_orders_count ?? 0}</div>
        </div>
        <div className="stat s-purple">
          <div className="stat-ico"><Package size={18} /></div>
          <div className="stat-lbl">Active Stock (Cost)</div>
          <div className="stat-val rep-kpi-val">{money(k?.stock_cost_value)}</div>
          <div className="stat-sub">MRP {money(k?.stock_mrp_value)} &bull; {k?.active_stock_units ?? 0} units</div>
        </div>
        <div className="stat s-red">
          <div className="stat-ico"><RotateCcw size={18} /></div>
          <div className="stat-lbl">Alerts &amp; Returns</div>
          <div className="stat-val rep-kpi-val">{(k?.expiring_soon_count ?? 0) + (k?.expired_count ?? 0) + (k?.low_stock_count ?? 0)}</div>
          <div className="stat-sub">{k?.expired_count ?? 0} exp &bull; {k?.expiring_soon_count ?? 0} soon &bull; {k?.low_stock_count ?? 0} low</div>
        </div>
      </div>

      {/* Tabs */}
      <div className="rep-tabs">
        {(
          [
            ["overview", "Overview & Charts", <BarChart3 key="o" size={15} />],
            ["gst", "GST & HSN (GSTR-1)", <Percent key="g" size={15} />],
            ["sales", `Sales Register (${data?.salesRegister.length ?? 0})`, <Receipt key="s" size={15} />],
            ["purchases", `Purchases & Returns`, <ShoppingBag key="p" size={15} />],
            ["inventory", `Medicines & Stock`, <Package key="i" size={15} />],
          ] as [TabKey, string, React.ReactNode][]
        ).map(([key, label, icon]) => (
          <button
            key={key}
            type="button"
            className={`rep-tab ${tab === key ? "active" : ""}`}
            onClick={() => setTab(key)}
          >
            {icon}
            <span>{label}</span>
          </button>
        ))}
      </div>

      {loading ? (
        <div className="card"><div className="card-body tc" style={{ padding: 40, color: "var(--g5)" }}>Loading analytics &amp; GST data...</div></div>
      ) : !data ? null : (
        <>
          {/* OVERVIEW TAB */}
          {tab === "overview" && (
            <div className="dash-grid">
              <div className="card col-2">
                <div className="card-hdr">
                  <div className="card-title">
                    {useMonthlyChart ? "Monthly Revenue & GST Trend" : "Daily Revenue & GST Trend"}
                  </div>
                  <div style={{ display: "flex", gap: 14, fontSize: ".75rem", color: "var(--g6)" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: "linear-gradient(180deg,#0f766e,#0b2545)" }} /> Revenue
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <span style={{ width: 10, height: 10, borderRadius: 3, background: "#f59e0b" }} /> GST
                    </span>
                  </div>
                </div>
                <div className="card-body">
                  {chartPoints.length === 0 ? (
                    <div className="tc" style={{ color: "var(--g5)", padding: "36px 0" }}>
                      No sales recorded in this period yet. Once you bill orders in POS, trends will appear here.
                    </div>
                  ) : (
                    <div className="rep-chart-scroll">
                      <div className="rep-chart-bars">
                        {chartPoints.map((pt, i) => {
                          const revH = Math.max(4, Math.round((pt.revenue / maxChartVal) * 180));
                          const gstH = pt.gst > 0 ? Math.max(3, Math.round((pt.gst / maxChartVal) * 180)) : 0;
                          return (
                            <div key={i} className="rep-bar-group" title={`${pt.label}: Revenue ${money(pt.revenue)}, GST ${money(pt.gst)} (${pt.sub})`}>
                              <div className="rep-bar-stack">
                                <div className="rep-bar rep-bar-rev" style={{ height: revH }} />
                                {gstH > 0 && <div className="rep-bar rep-bar-gst" style={{ height: gstH }} />}
                              </div>
                              <div className="rep-bar-lbl">{pt.label}</div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-hdr"><div className="card-title">Payment Modes</div></div>
                <div className="card-body">
                  {data.paymentBreakdown.length === 0 ? (
                    <div className="tc" style={{ color: "var(--g5)", padding: "18px 0" }}>No payments yet.</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {data.paymentBreakdown.map((p) => (
                        <div key={p.payment_method}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".84rem", marginBottom: 4 }}>
                            <span className="fw-600">{p.payment_method.toUpperCase()} <span style={{ color: "var(--g5)", fontWeight: 400 }}>({p.cnt})</span></span>
                            <span className="fw-600">{money(p.total)} <span style={{ color: "var(--g5)", fontSize: ".76rem" }}>({p.share_pct}%)</span></span>
                          </div>
                          <div className="rep-progress"><div className="rep-progress-fill" style={{ width: `${Math.min(100, p.share_pct)}%` }} /></div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-hdr"><div className="card-title">Sales by Category</div></div>
                <div className="card-body">
                  {data.categoryBreakdown.length === 0 ? (
                    <div className="tc" style={{ color: "var(--g5)", padding: "18px 0" }}>No category data yet.</div>
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
                      {data.categoryBreakdown.map((c) => (
                        <div key={c.category}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".84rem", marginBottom: 4 }}>
                            <span className="fw-600">{c.category} <span style={{ color: "var(--g5)", fontWeight: 400 }}>({c.units} u)</span></span>
                            <span className="fw-600">{money(c.revenue)} <span style={{ color: "var(--g5)", fontSize: ".76rem" }}>({c.share_pct}%)</span></span>
                          </div>
                          <div className="rep-progress"><div className="rep-progress-fill rep-fill-navy" style={{ width: `${Math.min(100, c.share_pct)}%` }} /></div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="card col-2">
                <div className="card-hdr"><div className="card-title">Monthly Summary</div></div>
                <div className="card-body p0">
                  <div className="table-wrap">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Month</th>
                          <th className="tr">Invoices</th>
                          <th className="tr">Units</th>
                          <th className="tr">Taxable</th>
                          <th className="tr">CGST</th>
                          <th className="tr">SGST</th>
                          <th className="tr">Total GST</th>
                          <th className="tr">Returns</th>
                          <th className="tr">Net Revenue</th>
                          <th className="tr">Est. Profit</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.monthly.length === 0 ? (
                          <tr><td colSpan={10} className="tc" style={{ color: "var(--g5)" }}>No monthly records yet.</td></tr>
                        ) : data.monthly.map((m) => (
                          <tr key={m.month}>
                            <td className="fw-600">{formatMonthLabel(m.month)}</td>
                            <td className="tr">{m.cnt}</td>
                            <td className="tr">{m.units}</td>
                            <td className="tr">{money(m.taxable)}</td>
                            <td className="tr">{money(m.cgst)}</td>
                            <td className="tr">{money(m.sgst)}</td>
                            <td className="tr">{money(m.gst)}</td>
                            <td className="tr text-red">{m.returns > 0 ? `-${money(m.returns)}` : "—"}</td>
                            <td className="tr fw-600 text-green">{money(m.net_revenue)}</td>
                            <td className="tr fw-600">{money(m.profit)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* GST & HSN TAB */}
          {tab === "gst" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div className="card" style={{ borderLeft: "4px solid var(--teal)" }}>
                <div className="card-hdr">
                  <div className="card-title">GSTR-1 Filing Summary</div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button type="button" className="btn btn-success btn-sm" onClick={() => downloadExport("gstr1")}>
                      <FileJson size={14} /> Download GSTR-1 JSON
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openJsonPreview("gstr1")}>
                      <Eye size={14} /> Inspect JSON
                    </button>
                  </div>
                </div>
                <div className="card-body">
                  <div className="rep-gst-meta">
                    <div><span>GSTIN</span><strong>{data.meta.store_gst || "UNREGISTERED"}</strong></div>
                    <div><span>Filing Period (FP)</span><strong>{data.meta.filing_period}</strong></div>
                    <div><span>Place of Supply</span><strong>{data.meta.state_code} (INTRA)</strong></div>
                    <div><span>Output CGST</span><strong>{money(data.kpis.cgst)}</strong></div>
                    <div><span>Output SGST</span><strong>{money(data.kpis.sgst)}</strong></div>
                    <div><span>Total Output GST</span><strong style={{ color: "var(--teal)" }}>{money(data.kpis.total_gst)}</strong></div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-hdr"><div className="card-title">GST Rate Slab Breakdown (GSTR-1 Table 7 — B2CS)</div></div>
                <div className="card-body p0">
                  <div className="table-wrap">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>GST Rate</th>
                          <th>Supply</th>
                          <th className="tc">POS</th>
                          <th className="tr">Invoices</th>
                          <th className="tr">Units</th>
                          <th className="tr">Gross Value</th>
                          <th className="tr">Discount</th>
                          <th className="tr">Taxable Value</th>
                          <th className="tr">CGST</th>
                          <th className="tr">SGST</th>
                          <th className="tr">Total GST</th>
                          <th className="tr">Net Value</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.gstSlabs.length === 0 ? (
                          <tr><td colSpan={12} className="tc" style={{ color: "var(--g5)" }}>No taxable sales in this period.</td></tr>
                        ) : data.gstSlabs.map((s) => (
                          <tr key={s.rate}>
                            <td className="fw-600"><span className="chip chip-teal">{s.rate}%</span></td>
                            <td>INTRA</td>
                            <td className="tc">{data.meta.state_code}</td>
                            <td className="tr">{s.invoices_count}</td>
                            <td className="tr">{s.units}</td>
                            <td className="tr">{money(s.gross_value)}</td>
                            <td className="tr">{money(s.discount_value)}</td>
                            <td className="tr fw-600">{money(s.taxable_value)}</td>
                            <td className="tr">{money(s.cgst)}</td>
                            <td className="tr">{money(s.sgst)}</td>
                            <td className="tr fw-600">{money(s.total_gst)}</td>
                            <td className="tr fw-600">{money(s.net_value)}</td>
                          </tr>
                        ))}
                      </tbody>
                      {data.gstSlabs.length > 0 && (
                        <tfoot>
                          <tr style={{ background: "#ecfeff", fontWeight: 700 }}>
                            <td colSpan={4}>TOTAL</td>
                            <td className="tr">{data.kpis.units_sold}</td>
                            <td className="tr">{money(data.kpis.gross_sales)}</td>
                            <td className="tr">{money(data.kpis.discounts)}</td>
                            <td className="tr">{money(data.kpis.taxable_value)}</td>
                            <td className="tr">{money(data.kpis.cgst)}</td>
                            <td className="tr">{money(data.kpis.sgst)}</td>
                            <td className="tr">{money(data.kpis.total_gst)}</td>
                            <td className="tr">{money(data.kpis.revenue)}</td>
                          </tr>
                        </tfoot>
                      )}
                    </table>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-hdr"><div className="card-title">HSN-wise Summary (GSTR-1 Table 12)</div></div>
                <div className="card-body p0">
                  <div className="table-wrap">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>HSN Code</th>
                          <th>Description</th>
                          <th className="tc">UQC</th>
                          <th className="tr">GST %</th>
                          <th className="tr">Total Qty</th>
                          <th className="tr">Total Value</th>
                          <th className="tr">Taxable Value</th>
                          <th className="tr">CGST</th>
                          <th className="tr">SGST</th>
                          <th className="tr">Total Tax</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.hsnSummary.length === 0 ? (
                          <tr><td colSpan={10} className="tc" style={{ color: "var(--g5)" }}>No HSN summary data in this period.</td></tr>
                        ) : data.hsnSummary.map((h, i) => (
                          <tr key={`${h.hsn_code}-${h.rate}-${h.uqc}-${i}`}>
                            <td className="fw-600">{h.hsn_code}</td>
                            <td>{h.description}</td>
                            <td className="tc"><span className="chip chip-gray">{h.uqc}</span></td>
                            <td className="tr">{h.rate}%</td>
                            <td className="tr">{h.qty}</td>
                            <td className="tr">{money(h.total_value)}</td>
                            <td className="tr fw-600">{money(h.taxable_value)}</td>
                            <td className="tr">{money(h.cgst)}</td>
                            <td className="tr">{money(h.sgst)}</td>
                            <td className="tr fw-600">{money(h.total_tax)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-hdr"><div className="card-title">Documents Issued (GSTR-1 Table 13)</div></div>
                <div className="card-body p0">
                  <div className="table-wrap">
                    <table className="tbl">
                      <thead>
                        <tr>
                          <th>Nature of Document</th>
                          <th>Serial From</th>
                          <th>Serial To</th>
                          <th className="tr">Total Number</th>
                          <th className="tr">Cancelled</th>
                          <th className="tr">Net Issued</th>
                        </tr>
                      </thead>
                      <tbody>
                        <tr>
                          <td className="fw-600">Invoices for outward supply</td>
                          <td>{data.docIssue.from_invoice || "—"}</td>
                          <td>{data.docIssue.to_invoice || "—"}</td>
                          <td className="tr">{data.docIssue.total_issued}</td>
                          <td className="tr">{data.docIssue.cancelled}</td>
                          <td className="tr fw-600">{data.docIssue.net_issued}</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* SALES REGISTER TAB */}
          {tab === "sales" && (
            <div className="card">
              <div className="card-hdr">
                <div className="card-title">Sales Invoice Register ({filteredSales.length})</div>
                <div className="search-bar" style={{ maxWidth: 300 }}>
                  <input placeholder="Search invoice, customer, phone..." value={saleSearch} onChange={(e) => setSaleSearch(e.target.value)} />
                </div>
              </div>
              <div className="card-body p0">
                <div className="table-wrap">
                  <table className="tbl">
                    <thead>
                      <tr>
                        <th>Invoice</th>
                        <th>Date</th>
                        <th>Customer</th>
                        <th className="tc">Payment</th>
                        <th className="tr">Qty</th>
                        <th className="tr">Discount</th>
                        <th className="tr">Taxable</th>
                        <th className="tr">CGST</th>
                        <th className="tr">SGST</th>
                        <th className="tr">Total</th>
                        <th className="tr">Profit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {filteredSales.length === 0 ? (
                        <tr><td colSpan={11} className="tc" style={{ color: "var(--g5)" }}>No invoices found for this filter.</td></tr>
                      ) : filteredSales.map((s) => (
                        <tr key={s.id}>
                          <td className="fw-600"><Link href={`/invoice/${s.id}`} style={{ color: "var(--teal)" }}>{s.invoice_no}</Link></td>
                          <td>{dateF(s.sale_date)}</td>
                          <td>
                            {s.customer_name}
                            {s.customer_phone && <div style={{ fontSize: ".73rem", color: "var(--g5)" }}>{s.customer_phone}</div>}
                          </td>
                          <td className="tc"><span className="chip chip-blue">{s.payment_method}</span></td>
                          <td className="tr">{s.items_count}</td>
                          <td className="tr">{s.discount_amount > 0 ? money(s.discount_amount) : "—"}</td>
                          <td className="tr">{money(s.taxable_value)}</td>
                          <td className="tr">{money(s.cgst)}</td>
                          <td className="tr">{money(s.sgst)}</td>
                          <td className="tr fw-600">{money(s.grand_total)}</td>
                          <td className="tr text-green">{money(s.profit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}

          {/* PURCHASES & RETURNS TAB */}
          {tab === "purchases" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div className="card">
                <div className="card-hdr">
                  <div className="card-title">Purchase Orders Register ({data.purchases.length})</div>
                  <span className="chip chip-orange">Received Total: {money(data.kpis.purchase_total)}</span>
                </div>
                <div className="card-body p0">
                  <div className="table-wrap">
                    <table className="tbl">
                      <thead>
                        <tr><th>PO #</th><th>Date</th><th>Supplier</th><th>GSTIN</th><th>Items</th><th className="tr">Qty</th><th className="tc">Status</th><th className="tr">Total</th></tr>
                      </thead>
                      <tbody>
                        {data.purchases.length === 0 ? (
                          <tr><td colSpan={8} className="tc" style={{ color: "var(--g5)" }}>No purchase orders in this period.</td></tr>
                        ) : data.purchases.map((p) => (
                          <tr key={p.id}>
                            <td className="fw-600">{p.po_no}</td>
                            <td>{dateF(p.po_date)}</td>
                            <td>{p.supplier_name}</td>
                            <td>{p.supplier_gst || "—"}</td>
                            <td style={{ fontSize: ".8rem", maxWidth: 260 }}>{p.items_summary || "—"}</td>
                            <td className="tr">{p.items_qty}</td>
                            <td className="tc"><span className={`chip ${statusChip(p.status)}`}>{p.status}</span></td>
                            <td className="tr fw-600">{money(p.total)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-hdr">
                  <div className="card-title">Returns &amp; Refunds Register ({data.returnsRegister.length})</div>
                  <span className="chip chip-red">Processed Refunds: {money(data.kpis.returns_amount)}</span>
                </div>
                <div className="card-body p0">
                  <div className="table-wrap">
                    <table className="tbl">
                      <thead>
                        <tr><th>Return #</th><th>Invoice</th><th>Date</th><th>Customer</th><th>Reason</th><th className="tc">Restocked</th><th className="tc">Status</th><th className="tr">Refund</th></tr>
                      </thead>
                      <tbody>
                        {data.returnsRegister.length === 0 ? (
                          <tr><td colSpan={8} className="tc" style={{ color: "var(--g5)" }}>No returns in this period.</td></tr>
                        ) : data.returnsRegister.map((r) => (
                          <tr key={r.id}>
                            <td className="fw-600">{r.ret_no}</td>
                            <td>{r.invoice_no}</td>
                            <td>{dateF(r.return_date)}</td>
                            <td>{r.customer_name}</td>
                            <td>{r.reason || "—"}</td>
                            <td className="tc">{r.stock_adjusted ? "Yes" : "No"}</td>
                            <td className="tc"><span className={`chip ${statusChip(r.status)}`}>{r.status}</span></td>
                            <td className="tr fw-600">{money(r.refund_amount)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* INVENTORY & MEDICINES TAB */}
          {tab === "inventory" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 18 }}>
              <div className="card">
                <div className="card-hdr"><div className="card-title">Top 25 Selling Medicines</div></div>
                <div className="card-body p0">
                  <div className="table-wrap">
                    <table className="tbl">
                      <thead>
                        <tr><th>#</th><th>Medicine</th><th>Category</th><th className="tc">HSN</th><th className="tr">GST%</th><th className="tr">Units</th><th className="tr">Taxable</th><th className="tr">GST</th><th className="tr">Revenue</th><th className="tr">Profit</th><th className="tr">Margin</th></tr>
                      </thead>
                      <tbody>
                        {data.topMeds.length === 0 ? (
                          <tr><td colSpan={11} className="tc" style={{ color: "var(--g5)" }}>No medicine sales in this period.</td></tr>
                        ) : data.topMeds.map((t, i) => (
                          <tr key={t.medicine_id}>
                            <td>{i + 1}</td>
                            <td className="fw-600">{t.name}</td>
                            <td><span className="chip chip-navy">{t.category}</span></td>
                            <td className="tc">{t.hsn_code}</td>
                            <td className="tr">{t.gst_percent}%</td>
                            <td className="tr">{t.units}</td>
                            <td className="tr">{money(t.taxable)}</td>
                            <td className="tr">{money(t.gst)}</td>
                            <td className="tr fw-600">{money(t.revenue)}</td>
                            <td className="tr text-green fw-600">{money(t.profit)}</td>
                            <td className="tr">{t.margin_pct.toFixed(1)}%</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-hdr">
                  <div className="card-title">Current Stock &amp; Expiry Valuation ({filteredInventory.length})</div>
                  <div className="search-bar" style={{ maxWidth: 280 }}>
                    <input placeholder="Search medicine, batch, status..." value={invSearch} onChange={(e) => setInvSearch(e.target.value)} />
                  </div>
                </div>
                <div className="card-body p0">
                  <div className="table-wrap">
                    <table className="tbl">
                      <thead>
                        <tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th className="tr">Qty</th><th className="tr">Cost/U</th><th className="tr">MRP/U</th><th className="tr">Cost Val</th><th className="tr">MRP Val</th><th className="tc">Status</th></tr>
                      </thead>
                      <tbody>
                        {filteredInventory.length === 0 ? (
                          <tr><td colSpan={9} className="tc" style={{ color: "var(--g5)" }}>No stock batches found.</td></tr>
                        ) : filteredInventory.map((b) => (
                          <tr key={b.id}>
                            <td className="fw-600">{b.medicine_name}<div style={{ fontSize: ".72rem", color: "var(--g5)" }}>{b.category} &bull; Rack: {b.rack_location}</div></td>
                            <td>{b.batch_no}</td>
                            <td>{b.expiry_date ? dateF(b.expiry_date) : "—"}</td>
                            <td className="tr">{b.quantity}</td>
                            <td className="tr">{money(b.purchase_price)}</td>
                            <td className="tr">{money(b.mrp)}</td>
                            <td className="tr">{money(b.cost_value)}</td>
                            <td className="tr fw-600">{money(b.mrp_value)}</td>
                            <td className="tc"><span className={`chip ${statusChip(b.status)}`}>{b.status}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}
        </>
      )}

      {/* GST JSON Preview Modal */}
      {jsonModal && (
        <div className="modal-overlay open" onClick={() => setJsonModal(false)}>
          <div className="modal" style={{ maxWidth: 820 }} onClick={(e) => e.stopPropagation()}>
            <div className="modal-hdr">
              <div className="modal-title" style={{ display: "flex", alignItems: "center", gap: 8 }}>
                <FileJson size={18} /> GST JSON Preview
              </div>
              <button type="button" className="modal-x" onClick={() => setJsonModal(false)} aria-label="Close"><X size={18} /></button>
            </div>
            <div className="modal-body">
              <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", flexWrap: "wrap", gap: 8, marginBottom: 12 }}>
                <div style={{ display: "flex", gap: 6, flexWrap: "wrap" }}>
                  <button
                    type="button"
                    className={`btn btn-sm ${jsonKind === "gstr1" ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => setJsonKind("gstr1")}
                  >
                    GSTR-1 Portal JSON (GST3.1.6)
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${jsonKind === "audit" ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => setJsonKind("audit")}
                  >
                    Complete GST &amp; Audit JSON
                  </button>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={copyJson} disabled={!activeJsonText}>
                    {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}
                  </button>
                  <button type="button" className="btn btn-success btn-sm" onClick={() => downloadExport(jsonKind === "gstr1" ? "gstr1" : "gst_json")}>
                    <Download size={14} /> Download .json
                  </button>
                </div>
              </div>
              {jsonLoading ? (
                <div className="tc" style={{ padding: 30, color: "var(--g5)" }}>Formatting clean GST JSON...</div>
              ) : (
                <pre className="rep-json-pre">{activeJsonText}</pre>
              )}
            </div>
          </div>
        </div>
      )}
    </AdminShell>
  );
}
