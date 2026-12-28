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
  Percent,
  Package,
  AlertTriangle,
  ShoppingBag,
  BarChart3,
  Layers,
  ShieldCheck,
  CalendarRange,
  ArrowRight,
  RotateCcw,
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
function shortMoney(v: number): string {
  if (v >= 10000000) return `₹${(v / 10000000).toFixed(1)}Cr`;
  if (v >= 100000) return `₹${(v / 100000).toFixed(1)}L`;
  if (v >= 1000) return `₹${(v / 1000).toFixed(1)}k`;
  return `₹${Math.round(v)}`;
}

function getPresetRange(key: PresetKey): { from: string; to: string } {
  const now = new Date();
  const y = now.getFullYear();
  const m = now.getMonth();
  if (key === "this_month") return { from: iso(new Date(y, m, 1)), to: iso(new Date(y, m + 1, 0)) };
  if (key === "last_month") return { from: iso(new Date(y, m - 1, 1)), to: iso(new Date(y, m, 0)) };
  if (key === "quarter") {
    const qStart = Math.floor(m / 3) * 3;
    return { from: iso(new Date(y, qStart, 1)), to: iso(new Date(y, qStart + 3, 0)) };
  }
  if (key === "this_fy") {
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

function EmptyState({
  icon,
  title,
  sub,
  action,
}: {
  icon: React.ReactNode;
  title: string;
  sub: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="rep-empty">
      <div className="rep-empty-ico">{icon}</div>
      <div className="rep-empty-title">{title}</div>
      <div className="rep-empty-sub">{sub}</div>
      {action}
    </div>
  );
}

const BAR_COLORS = ["", "rep-fill-navy", "rep-fill-blue", "rep-fill-amber", "rep-fill-purple"];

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
  const [selectedBarIdx, setSelectedBarIdx] = useState<number | null>(null);

  // JSON preview modal state
  const [jsonModal, setJsonModal] = useState(false);
  const [jsonKind, setJsonKind] = useState<"gstr1" | "audit">("gstr1");
  const [jsonPayloads, setJsonPayloads] = useState<{ gstr1: unknown; audit: unknown } | null>(null);
  const [jsonLoading, setJsonLoading] = useState(false);
  const [copied, setCopied] = useState(false);

  const loadReport = useCallback(async (f: string, t: string) => {
    setLoading(true);
    setErr("");
    setSelectedBarIdx(null);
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
    setPreset(from || to ? "this_month" : "all");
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
  const activeJsonLines = activeJsonText ? activeJsonText.split("\n").length : 0;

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

  const useMonthlyChart = (data?.dailyTrend.length || 0) > 45;
  const chartPoints = useMonthlyChart
    ? [...(data?.monthly || [])].reverse().map((m) => ({
        label: formatMonthLabel(m.month),
        revenue: m.revenue,
        gst: m.gst,
        net: m.net_revenue,
        invoices: m.cnt,
      }))
    : (data?.dailyTrend || []).map((d) => ({
        label: d.date.slice(5),
        revenue: d.revenue,
        gst: d.gst,
        net: d.net_revenue,
        invoices: d.invoices,
      }));
  const maxChartVal = Math.max(1, ...chartPoints.map((p) => p.revenue));
  const activeBar =
    selectedBarIdx !== null && chartPoints[selectedBarIdx]
      ? chartPoints[selectedBarIdx]
      : chartPoints.length > 0
      ? chartPoints[chartPoints.length - 1]
      : null;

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

  const totalAlerts = (k?.expiring_soon_count ?? 0) + (k?.expired_count ?? 0) + (k?.low_stock_count ?? 0);

  return (
    <AdminShell title="Analytics & Reports">
      {/* Branded Hero Header & Export Actions */}
      <div className="rep-hero">
        <div className="rep-hero-info">
          <h1 className="rep-hero-title">Analytics &amp; GST Reports</h1>
          <p className="rep-hero-sub">
            Revenue intelligence, profit margins, HSN tax slabs, styled Excel workbook &amp; GSTR-1 JSON
          </p>
          <div className="rep-hero-pills">
            <span className="rep-hero-pill">
              <CalendarRange size={12} /> {meta?.period_label || "All Time"}
            </span>
            <span className="rep-hero-pill">FP: {meta?.filing_period || "—"}</span>
            {meta && (
              <span className={`rep-hero-pill ${meta.gstin_valid ? "ok" : "warn"}`}>
                {meta.gstin_valid ? <ShieldCheck size={12} /> : <AlertTriangle size={12} />}
                {meta.gstin_valid ? meta.store_gst : "Verify GSTIN"}
              </span>
            )}
          </div>
        </div>

        <div className="rep-export-bar">
          <button
            type="button"
            className="rep-exp-btn excel"
            disabled={downloading !== null || loading}
            onClick={() => downloadExport("excel")}
          >
            <FileSpreadsheet size={15} />
            <span>{downloading === "excel" ? "Building..." : "Excel (.xlsx)"}</span>
          </button>
          <button
            type="button"
            className="rep-exp-btn gstr1"
            disabled={downloading !== null || loading}
            onClick={() => downloadExport("gstr1")}
          >
            <FileJson size={15} />
            <span>{downloading === "gstr1" ? "Exporting..." : "GSTR-1 JSON"}</span>
          </button>
          <button
            type="button"
            className="rep-exp-btn"
            disabled={downloading !== null || loading}
            onClick={() => downloadExport("gst_json")}
          >
            <Download size={15} />
            <span>{downloading === "gst_json" ? "Exporting..." : "Audit JSON"}</span>
          </button>
          <button
            type="button"
            className="rep-exp-btn"
            disabled={loading}
            onClick={() => openJsonPreview("gstr1")}
          >
            <Eye size={15} />
            <span>Preview JSON</span>
          </button>
        </div>
      </div>

      {/* Period Filter Strip */}
      <div className="rep-filter-card">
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
            ).map(([key, label]) => {
              const isAct = key === "all" ? !from && !to : preset === key;
              return (
                <button
                  key={key}
                  type="button"
                  className={`rep-preset-btn ${isAct ? "active" : ""}`}
                  onClick={() => applyPreset(key)}
                >
                  {label}
                </button>
              );
            })}
          </div>
          <form onSubmit={applyCustomRange} className="rep-date-form">
            <div className="rep-date-field">
              <label htmlFor="rep-from">From</label>
              <input id="rep-from" type="date" className="form-control" value={from} onChange={(e) => setFrom(e.target.value)} />
            </div>
            <div className="rep-date-field">
              <label htmlFor="rep-to">To</label>
              <input id="rep-to" type="date" className="form-control" value={to} onChange={(e) => setTo(e.target.value)} />
            </div>
            <button type="submit" className="btn btn-primary btn-sm rep-date-apply" style={{ minHeight: 36 }}>
              Apply
            </button>
          </form>
        </div>
      </div>

      {err && <div className="alert alert-danger">{err}</div>}

      {meta && !meta.gstin_valid && (
        <div className="alert-warning" style={{ display: "flex", alignItems: "center", justifyContent: "space-between", flexWrap: "wrap", gap: 8 }}>
          <span>
            <AlertTriangle size={15} style={{ verticalAlign: "-2px", marginRight: 6 }} />
            <strong>GSTIN Notice:</strong>{" "}
            {meta.store_gst
              ? `"${meta.store_gst}" does not match a 15-digit Indian GSTIN.`
              : "Add your 15-digit GSTIN in Settings so GSTR-1 JSON exports properly."}
          </span>
          <Link href="/settings" className="btn btn-ghost btn-sm">Open Settings</Link>
        </div>
      )}

      {/* KPI Section: Primary Highlight Row + Secondary Mini Tiles */}
      {loading && !data ? (
        <div className="rep-kpi-primary">
          {[0, 1, 2, 3].map((i) => <div key={i} className="rep-skel" style={{ height: 118 }} />)}
        </div>
      ) : (
        <>
          <div className="rep-kpi-primary">
            <div className="rep-kpi-card green">
              <div className="rep-kpi-top">
                <span className="rep-kpi-lbl">Net Revenue</span>
                <span className="rep-kpi-ico green"><IndianRupee size={16} /></span>
              </div>
              <div className="rep-kpi-val">{money(k?.net_revenue)}</div>
              <div className="rep-kpi-foot">
                <span>After {money(k?.returns_amount)} returns</span>
                <span className="rep-mini-pill">{k?.invoices_count ?? 0} inv</span>
              </div>
            </div>

            <div className="rep-kpi-card teal">
              <div className="rep-kpi-top">
                <span className="rep-kpi-lbl">Output GST</span>
                <span className="rep-kpi-ico teal"><Percent size={16} /></span>
              </div>
              <div className="rep-kpi-val">{money(k?.total_gst)}</div>
              <div className="rep-kpi-foot">
                <div className="rep-mini-pills">
                  <span className="rep-mini-pill">CGST {money(k?.cgst)}</span>
                  <span className="rep-mini-pill">SGST {money(k?.sgst)}</span>
                </div>
              </div>
            </div>

            <div className="rep-kpi-card blue">
              <div className="rep-kpi-top">
                <span className="rep-kpi-lbl">Est. Gross Profit</span>
                <span className="rep-kpi-ico blue"><TrendingUp size={16} /></span>
              </div>
              <div className="rep-kpi-val">{money(k?.estimated_profit)}</div>
              <div className="rep-kpi-foot">
                <span>COGS {money(k?.cogs)}</span>
                <span className="rep-mini-pill green">{(k?.profit_margin_pct ?? 0).toFixed(1)}% margin</span>
              </div>
            </div>

            <div className="rep-kpi-card purple">
              <div className="rep-kpi-top">
                <span className="rep-kpi-lbl">Active Stock Value</span>
                <span className="rep-kpi-ico purple"><Package size={16} /></span>
              </div>
              <div className="rep-kpi-val">{money(k?.stock_cost_value)}</div>
              <div className="rep-kpi-foot">
                <span>MRP {money(k?.stock_mrp_value)}</span>
                <span className="rep-mini-pill">{k?.active_stock_units ?? 0} units</span>
              </div>
            </div>
          </div>

          <div className="rep-kpi-secondary">
            <div className="rep-sec-tile">
              <div className="rep-sec-ico navy"><Receipt size={16} /></div>
              <div className="rep-sec-body">
                <div className="rep-sec-lbl">Gross Sales</div>
                <div className="rep-sec-val">{money(k?.gross_sales)}</div>
                <div className="rep-sec-sub">{k?.units_sold ?? 0} units &bull; Avg {money(k?.avg_bill_value)}</div>
              </div>
            </div>
            <div className="rep-sec-tile">
              <div className="rep-sec-ico blue"><Layers size={16} /></div>
              <div className="rep-sec-body">
                <div className="rep-sec-lbl">Taxable Value</div>
                <div className="rep-sec-val">{money(k?.taxable_value)}</div>
                <div className="rep-sec-sub">Discounts {money(k?.discounts)}</div>
              </div>
            </div>
            <div className="rep-sec-tile">
              <div className="rep-sec-ico orange"><ShoppingBag size={16} /></div>
              <div className="rep-sec-body">
                <div className="rep-sec-lbl">PO Purchases</div>
                <div className="rep-sec-val">{money(k?.purchase_total)}</div>
                <div className="rep-sec-sub">{k?.purchase_received_count ?? 0}/{k?.purchase_orders_count ?? 0} received</div>
              </div>
            </div>
            <Link href="/expiry" className="rep-sec-tile">
              <div className="rep-sec-ico red"><RotateCcw size={16} /></div>
              <div className="rep-sec-body">
                <div className="rep-sec-lbl">Stock Alerts</div>
                <div className="rep-sec-val">{totalAlerts}</div>
                <div className="rep-sec-sub">{k?.expired_count ?? 0} exp &bull; {k?.expiring_soon_count ?? 0} soon &bull; {k?.low_stock_count ?? 0} low</div>
              </div>
            </Link>
          </div>
        </>
      )}

      {/* Segmented Scrollable Tabs */}
      <div className="rep-tabs-wrap" role="tablist">
        {(
          [
            ["overview", "Overview", null, <BarChart3 key="o" size={14} />],
            ["gst", "GST & HSN", data?.gstSlabs.length || null, <Percent key="g" size={14} />],
            ["sales", "Sales Register", data?.salesRegister.length || 0, <Receipt key="s" size={14} />],
            ["purchases", "Purchases & Returns", (data?.purchases.length ?? 0) + (data?.returnsRegister.length ?? 0), <ShoppingBag key="p" size={14} />],
            ["inventory", "Medicines & Stock", data?.inventory.length ?? 0, <Package key="i" size={14} />],
          ] as [TabKey, string, number | null, React.ReactNode][]
        ).map(([key, label, cnt, icon]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            className={`rep-tab ${tab === key ? "active" : ""}`}
            onClick={() => setTab(key)}
          >
            {icon}
            <span>{label}</span>
            {cnt !== null && cnt > 0 && <span className="rep-tab-cnt">{cnt}</span>}
          </button>
        ))}
      </div>

      {/* Tab Content */}
      {loading ? (
        <div className="card"><div className="card-body"><div className="rep-skel" style={{ height: 260 }} /></div></div>
      ) : !data ? null : (
        <>
          {/* OVERVIEW TAB */}
          {tab === "overview" && (
            <div className="dash-grid">
              <div className="card col-2">
                <div className="card-hdr">
                  <div className="card-title">{useMonthlyChart ? "Monthly Revenue & GST Trend" : "Daily Revenue & GST Trend"}</div>
                  <div style={{ display: "flex", gap: 12, fontSize: ".74rem", color: "var(--g6)" }}>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <span style={{ width: 9, height: 9, borderRadius: 3, background: "linear-gradient(180deg,#14b8a6,#0b2545)" }} /> Revenue
                    </span>
                    <span style={{ display: "inline-flex", alignItems: "center", gap: 5 }}>
                      <span style={{ width: 9, height: 9, borderRadius: 3, background: "#f59e0b" }} /> GST
                    </span>
                  </div>
                </div>
                <div className="card-body">
                  {chartPoints.length === 0 ? (
                    <EmptyState
                      icon={<BarChart3 size={22} />}
                      title="No sales trend yet"
                      sub="Start billing in POS to visualize daily & monthly revenue and GST trends."
                      action={<Link href="/sales" className="btn btn-primary btn-sm">Open POS <ArrowRight size={13} /></Link>}
                    />
                  ) : (
                    <div className="rep-chart-area">
                      <div className="rep-chart-grid">
                        <div className="rep-yaxis">
                          <span>{shortMoney(maxChartVal)}</span>
                          <span>{shortMoney(maxChartVal / 2)}</span>
                          <span>₹0</span>
                        </div>
                        <div className="rep-chart-scroll">
                          <div className="rep-chart-canvas">
                            {chartPoints.map((pt, i) => {
                              const revH = Math.max(4, Math.round((pt.revenue / maxChartVal) * 182));
                              const gstH = pt.gst > 0 ? Math.max(3, Math.round((pt.gst / maxChartVal) * 182)) : 0;
                              const sel = selectedBarIdx === i || (selectedBarIdx === null && i === chartPoints.length - 1);
                              return (
                                <button
                                  key={i}
                                  type="button"
                                  className={`rep-bar-group ${sel ? "selected" : ""}`}
                                  onClick={() => setSelectedBarIdx(i)}
                                  onMouseEnter={() => setSelectedBarIdx(i)}
                                  aria-label={`${pt.label}: ${money(pt.revenue)}`}
                                >
                                  <div className="rep-bar-stack">
                                    <div className="rep-bar rep-bar-rev" style={{ height: revH }} />
                                    {gstH > 0 && <div className="rep-bar rep-bar-gst" style={{ height: gstH }} />}
                                  </div>
                                </button>
                              );
                            })}
                          </div>
                          <div className="rep-chart-labels">
                            {chartPoints.map((pt, i) => {
                              const sel = selectedBarIdx === i || (selectedBarIdx === null && i === chartPoints.length - 1);
                              return <span key={i} className={`rep-chart-lbl ${sel ? "selected" : ""}`}>{pt.label}</span>;
                            })}
                          </div>
                        </div>
                      </div>
                      {activeBar && (
                        <div className="rep-chart-active">
                          <strong style={{ color: "var(--navy)" }}>{activeBar.label}</strong>
                          <div style={{ display: "flex", gap: 14, flexWrap: "wrap", fontVariantNumeric: "tabular-nums" }}>
                            <span>Invoices: <strong>{activeBar.invoices}</strong></span>
                            <span>Revenue: <strong className="text-green">{money(activeBar.revenue)}</strong></span>
                            <span>GST: <strong style={{ color: "#b45309" }}>{money(activeBar.gst)}</strong></span>
                            <span>Net: <strong>{money(activeBar.net)}</strong></span>
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-hdr"><div className="card-title">Payment Modes</div></div>
                <div className="card-body">
                  {data.paymentBreakdown.length === 0 ? (
                    <EmptyState icon={<IndianRupee size={20} />} title="No payments yet" sub="Payment method shares will appear after sales." />
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
                      {data.paymentBreakdown.map((p, idx) => (
                        <div key={p.payment_method}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".83rem", marginBottom: 5, gap: 8 }}>
                            <span className="fw-600">{p.payment_method.toUpperCase()} <span style={{ color: "var(--g5)", fontWeight: 500 }}>({p.cnt})</span></span>
                            <span className="fw-600" style={{ fontVariantNumeric: "tabular-nums" }}>{money(p.total)} <span className="rep-mini-pill" style={{ marginLeft: 4 }}>{p.share_pct}%</span></span>
                          </div>
                          <div className="rep-progress">
                            <div className={`rep-progress-fill ${BAR_COLORS[idx % BAR_COLORS.length]}`} style={{ width: `${Math.min(100, p.share_pct)}%` }} />
                          </div>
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
                    <EmptyState icon={<Layers size={20} />} title="No category data" sub="Category revenue breakdown updates automatically from sales." />
                  ) : (
                    <div style={{ display: "flex", flexDirection: "column", gap: 13 }}>
                      {data.categoryBreakdown.map((c, idx) => (
                        <div key={c.category}>
                          <div style={{ display: "flex", justifyContent: "space-between", fontSize: ".83rem", marginBottom: 5, gap: 8 }}>
                            <span className="fw-600">{c.category} <span style={{ color: "var(--g5)", fontWeight: 500 }}>({c.units} u)</span></span>
                            <span className="fw-600" style={{ fontVariantNumeric: "tabular-nums" }}>{money(c.revenue)} <span className="rep-mini-pill" style={{ marginLeft: 4 }}>{c.share_pct}%</span></span>
                          </div>
                          <div className="rep-progress">
                            <div className={`rep-progress-fill ${BAR_COLORS[(idx + 1) % BAR_COLORS.length]}`} style={{ width: `${Math.min(100, c.share_pct)}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              <div className="card col-2">
                <div className="card-hdr"><div className="card-title">Monthly Summary</div></div>
                <div className="card-body p0">
                  {data.monthly.length === 0 ? (
                    <EmptyState icon={<CalendarRange size={20} />} title="No monthly records" sub="Monthly GST, returns, and profit summaries will appear here." />
                  ) : (
                    <>
                      <div className="table-wrap rep-desktop-tbl">
                        <table className="tbl">
                          <thead>
                            <tr>
                              <th>Month</th><th className="tr">Invoices</th><th className="tr">Units</th>
                              <th className="tr">Taxable</th><th className="tr">CGST</th><th className="tr">SGST</th>
                              <th className="tr">Total GST</th><th className="tr">Returns</th><th className="tr">Net Rev</th><th className="tr">Profit</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.monthly.map((m) => (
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
                      <div className="rep-mobile-cards">
                        {data.monthly.map((m) => (
                          <div key={m.month} className="rep-mcard">
                            <div className="rep-mcard-top">
                              <div><div className="rep-mcard-title">{formatMonthLabel(m.month)}</div><div className="rep-mcard-sub">{m.cnt} invoices &bull; {m.units} units</div></div>
                              <span className="chip chip-green">{money(m.net_revenue)}</span>
                            </div>
                            <div className="rep-mcard-grid">
                              <div className="rep-mcard-kv"><span>Taxable</span><strong>{money(m.taxable)}</strong></div>
                              <div className="rep-mcard-kv"><span>GST</span><strong className="teal">{money(m.gst)}</strong></div>
                              <div className="rep-mcard-kv"><span>Profit</span><strong className="green">{money(m.profit)}</strong></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* GST & HSN TAB */}
          {tab === "gst" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="card" style={{ borderTop: "3px solid var(--teal)" }}>
                <div className="card-hdr">
                  <div className="card-title">GSTR-1 Filing Summary</div>
                  <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
                    <button type="button" className="btn btn-success btn-sm" onClick={() => downloadExport("gstr1")}>
                      <FileJson size={14} /> GSTR-1 JSON
                    </button>
                    <button type="button" className="btn btn-ghost btn-sm" onClick={() => openJsonPreview("gstr1")}>
                      <Eye size={14} /> Inspect JSON
                    </button>
                  </div>
                </div>
                <div className="card-body">
                  <div className="rep-gst-meta">
                    <div className="rep-gst-box"><span>GSTIN</span><strong>{data.meta.store_gst || "UNREGISTERED"}</strong></div>
                    <div className="rep-gst-box"><span>Filing Period (FP)</span><strong>{data.meta.filing_period}</strong></div>
                    <div className="rep-gst-box"><span>Place of Supply</span><strong>{data.meta.state_code} (INTRA)</strong></div>
                    <div className="rep-gst-box"><span>Output CGST</span><strong>{money(data.kpis.cgst)}</strong></div>
                    <div className="rep-gst-box"><span>Output SGST</span><strong>{money(data.kpis.sgst)}</strong></div>
                    <div className="rep-gst-box accent"><span>Total Output GST</span><strong style={{ color: "var(--teal)" }}>{money(data.kpis.total_gst)}</strong></div>
                  </div>
                </div>
              </div>

              <div className="card">
                <div className="card-hdr"><div className="card-title">GST Rate Slab Breakdown (GSTR-1 Table 7 — B2CS)</div></div>
                <div className="card-body p0">
                  {data.gstSlabs.length === 0 ? (
                    <EmptyState icon={<Percent size={20} />} title="No taxable sales" sub="GST slab totals (0%, 5%, 12%, 18%, 28%) appear once invoices exist." />
                  ) : (
                    <>
                      <div className="table-wrap rep-desktop-tbl">
                        <table className="tbl">
                          <thead>
                            <tr>
                              <th>Rate</th><th>Supply</th><th className="tc">POS</th><th className="tr">Invoices</th>
                              <th className="tr">Units</th><th className="tr">Gross</th><th className="tr">Discount</th>
                              <th className="tr">Taxable</th><th className="tr">CGST</th><th className="tr">SGST</th>
                              <th className="tr">Total GST</th><th className="tr">Net Value</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.gstSlabs.map((s) => (
                              <tr key={s.rate}>
                                <td><span className="chip chip-teal">{s.rate}%</span></td>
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
                          <tfoot>
                            <tr className="rep-tfoot-row">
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
                        </table>
                      </div>
                      <div className="rep-mobile-cards">
                        {data.gstSlabs.map((s) => (
                          <div key={s.rate} className="rep-mcard">
                            <div className="rep-mcard-top">
                              <div><span className="chip chip-teal">{s.rate}% GST</span> <span style={{ fontSize: ".75rem", color: "var(--g5)", marginLeft: 4 }}>INTRA &bull; POS {data.meta.state_code}</span></div>
                              <strong style={{ color: "var(--navy)" }}>{money(s.net_value)}</strong>
                            </div>
                            <div className="rep-mcard-grid">
                              <div className="rep-mcard-kv"><span>Taxable</span><strong>{money(s.taxable_value)}</strong></div>
                              <div className="rep-mcard-kv"><span>CGST</span><strong>{money(s.cgst)}</strong></div>
                              <div className="rep-mcard-kv"><span>SGST</span><strong>{money(s.sgst)}</strong></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-hdr"><div className="card-title">HSN-wise Summary (GSTR-1 Table 12)</div></div>
                <div className="card-body p0">
                  {data.hsnSummary.length === 0 ? (
                    <EmptyState icon={<Layers size={20} />} title="No HSN entries" sub="HSN-wise tax totals appear automatically from billed medicines." />
                  ) : (
                    <>
                      <div className="table-wrap rep-desktop-tbl">
                        <table className="tbl">
                          <thead>
                            <tr>
                              <th>HSN Code</th><th>Description</th><th className="tc">UQC</th><th className="tr">Rate</th>
                              <th className="tr">Qty</th><th className="tr">Total Val</th><th className="tr">Taxable</th>
                              <th className="tr">CGST</th><th className="tr">SGST</th><th className="tr">Total Tax</th>
                            </tr>
                          </thead>
                          <tbody>
                            {data.hsnSummary.map((h, i) => (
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
                      <div className="rep-mobile-cards">
                        {data.hsnSummary.map((h, i) => (
                          <div key={`${h.hsn_code}-${h.rate}-${i}`} className="rep-mcard">
                            <div className="rep-mcard-top">
                              <div><div className="rep-mcard-title">HSN {h.hsn_code} <span className="chip chip-gray" style={{ marginLeft: 4 }}>{h.uqc}</span></div><div className="rep-mcard-sub">{h.description} &bull; {h.qty} qty &bull; {h.rate}%</div></div>
                              <strong style={{ color: "var(--teal)" }}>{money(h.total_tax)}</strong>
                            </div>
                            <div className="rep-mcard-grid">
                              <div className="rep-mcard-kv"><span>Taxable</span><strong>{money(h.taxable_value)}</strong></div>
                              <div className="rep-mcard-kv"><span>CGST</span><strong>{money(h.cgst)}</strong></div>
                              <div className="rep-mcard-kv"><span>SGST</span><strong>{money(h.sgst)}</strong></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-hdr"><div className="card-title">Documents Issued (GSTR-1 Table 13)</div></div>
                <div className="card-body p0">
                  <div className="table-wrap rep-desktop-tbl">
                    <table className="tbl">
                      <thead>
                        <tr><th>Nature of Document</th><th>Serial From</th><th>Serial To</th><th className="tr">Total</th><th className="tr">Cancelled</th><th className="tr">Net Issued</th></tr>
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
                  <div className="rep-mobile-cards">
                    <div className="rep-mcard">
                      <div className="rep-mcard-title">Invoices for outward supply</div>
                      <div className="rep-mcard-sub">{data.docIssue.from_invoice || "—"} → {data.docIssue.to_invoice || "—"}</div>
                      <div className="rep-mcard-grid">
                        <div className="rep-mcard-kv"><span>Total</span><strong>{data.docIssue.total_issued}</strong></div>
                        <div className="rep-mcard-kv"><span>Cancelled</span><strong>{data.docIssue.cancelled}</strong></div>
                        <div className="rep-mcard-kv"><span>Net Issued</span><strong className="green">{data.docIssue.net_issued}</strong></div>
                      </div>
                    </div>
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
                <div className="search-bar" style={{ maxWidth: 280 }}>
                  <input placeholder="Search invoice, customer, phone..." value={saleSearch} onChange={(e) => setSaleSearch(e.target.value)} />
                </div>
              </div>
              <div className="card-body p0">
                {filteredSales.length === 0 ? (
                  <EmptyState
                    icon={<Receipt size={20} />}
                    title="No invoices found"
                    sub={saleSearch ? "Try clearing your search filter." : "No sales recorded in the selected date range."}
                    action={!saleSearch ? <Link href="/sales" className="btn btn-primary btn-sm">New Sale / POS</Link> : undefined}
                  />
                ) : (
                  <>
                    <div className="table-wrap rep-desktop-tbl">
                      <table className="tbl">
                        <thead>
                          <tr>
                            <th>Invoice</th><th>Date</th><th>Customer</th><th className="tc">Payment</th>
                            <th className="tr">Qty</th><th className="tr">Discount</th><th className="tr">Taxable</th>
                            <th className="tr">CGST</th><th className="tr">SGST</th><th className="tr">Total</th><th className="tr">Profit</th>
                          </tr>
                        </thead>
                        <tbody>
                          {filteredSales.map((s) => (
                            <tr key={s.id}>
                              <td className="fw-600"><Link href={`/invoice/${s.id}`} style={{ color: "var(--teal)" }}>{s.invoice_no}</Link></td>
                              <td>{dateF(s.sale_date)}</td>
                              <td>{s.customer_name}{s.customer_phone && <div style={{ fontSize: ".72rem", color: "var(--g5)" }}>{s.customer_phone}</div>}</td>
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
                    <div className="rep-mobile-cards">
                      {filteredSales.map((s) => (
                        <div key={s.id} className="rep-mcard">
                          <div className="rep-mcard-top">
                            <div>
                              <Link href={`/invoice/${s.id}`} className="rep-mcard-title" style={{ color: "var(--teal)" }}>{s.invoice_no}</Link>
                              <div className="rep-mcard-sub">{s.customer_name} &bull; {dateF(s.sale_date)}</div>
                            </div>
                            <span className="chip chip-blue">{s.payment_method}</span>
                          </div>
                          <div className="rep-mcard-grid">
                            <div className="rep-mcard-kv"><span>Total</span><strong>{money(s.grand_total)}</strong></div>
                            <div className="rep-mcard-kv"><span>GST</span><strong className="teal">{money(s.total_gst)}</strong></div>
                            <div className="rep-mcard-kv"><span>Profit</span><strong className="green">{money(s.profit)}</strong></div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </>
                )}
              </div>
            </div>
          )}

          {/* PURCHASES & RETURNS TAB */}
          {tab === "purchases" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="card">
                <div className="card-hdr">
                  <div className="card-title">Purchase Orders ({data.purchases.length})</div>
                  <span className="chip chip-orange">Received: {money(data.kpis.purchase_total)}</span>
                </div>
                <div className="card-body p0">
                  {data.purchases.length === 0 ? (
                    <EmptyState icon={<ShoppingBag size={20} />} title="No purchase orders" sub="Purchase orders for this period will appear here." />
                  ) : (
                    <>
                      <div className="table-wrap rep-desktop-tbl">
                        <table className="tbl">
                          <thead><tr><th>PO #</th><th>Date</th><th>Supplier</th><th>GSTIN</th><th>Items</th><th className="tr">Qty</th><th className="tc">Status</th><th className="tr">Total</th></tr></thead>
                          <tbody>
                            {data.purchases.map((p) => (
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
                      <div className="rep-mobile-cards">
                        {data.purchases.map((p) => (
                          <div key={p.id} className="rep-mcard">
                            <div className="rep-mcard-top">
                              <div><div className="rep-mcard-title">{p.po_no} &bull; {p.supplier_name}</div><div className="rep-mcard-sub">{dateF(p.po_date)} &bull; {p.items_qty} qty</div></div>
                              <span className={`chip ${statusChip(p.status)}`}>{p.status}</span>
                            </div>
                            <div className="rep-mcard-grid">
                              <div className="rep-mcard-kv"><span>Total</span><strong>{money(p.total)}</strong></div>
                              <div className="rep-mcard-kv" style={{ gridColumn: "span 2" }}><span>Items</span><strong>{p.items_summary || "—"}</strong></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-hdr">
                  <div className="card-title">Returns &amp; Refunds ({data.returnsRegister.length})</div>
                  <span className="chip chip-red">Refunds: {money(data.kpis.returns_amount)}</span>
                </div>
                <div className="card-body p0">
                  {data.returnsRegister.length === 0 ? (
                    <EmptyState icon={<RotateCcw size={20} />} title="No returns recorded" sub="Customer & counter returns for this period will appear here." />
                  ) : (
                    <>
                      <div className="table-wrap rep-desktop-tbl">
                        <table className="tbl">
                          <thead><tr><th>Return #</th><th>Invoice</th><th>Date</th><th>Customer</th><th>Reason</th><th className="tc">Restocked</th><th className="tc">Status</th><th className="tr">Refund</th></tr></thead>
                          <tbody>
                            {data.returnsRegister.map((r) => (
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
                      <div className="rep-mobile-cards">
                        {data.returnsRegister.map((r) => (
                          <div key={r.id} className="rep-mcard">
                            <div className="rep-mcard-top">
                              <div><div className="rep-mcard-title">{r.ret_no} &bull; {r.invoice_no}</div><div className="rep-mcard-sub">{r.customer_name} &bull; {dateF(r.return_date)}</div></div>
                              <span className={`chip ${statusChip(r.status)}`}>{r.status}</span>
                            </div>
                            <div className="rep-mcard-grid">
                              <div className="rep-mcard-kv"><span>Refund</span><strong className="red">{money(r.refund_amount)}</strong></div>
                              <div className="rep-mcard-kv"><span>Restocked</span><strong>{r.stock_adjusted ? "Yes" : "No"}</strong></div>
                              <div className="rep-mcard-kv"><span>Reason</span><strong>{r.reason || "—"}</strong></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>
            </div>
          )}

          {/* INVENTORY & MEDICINES TAB */}
          {tab === "inventory" && (
            <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
              <div className="card">
                <div className="card-hdr"><div className="card-title">Top 25 Selling Medicines</div></div>
                <div className="card-body p0">
                  {data.topMeds.length === 0 ? (
                    <EmptyState icon={<TrendingUp size={20} />} title="No medicine sales yet" sub="Top performers and margin rankings appear after POS sales." />
                  ) : (
                    <>
                      <div className="table-wrap rep-desktop-tbl">
                        <table className="tbl">
                          <thead><tr><th>#</th><th>Medicine</th><th>Category</th><th className="tc">HSN</th><th className="tr">GST%</th><th className="tr">Units</th><th className="tr">Taxable</th><th className="tr">GST</th><th className="tr">Revenue</th><th className="tr">Profit</th><th className="tr">Margin</th></tr></thead>
                          <tbody>
                            {data.topMeds.map((t, i) => (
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
                      <div className="rep-mobile-cards">
                        {data.topMeds.map((t, i) => (
                          <div key={t.medicine_id} className="rep-mcard">
                            <div className="rep-mcard-top">
                              <div><div className="rep-mcard-title">#{i + 1} {t.name}</div><div className="rep-mcard-sub">{t.category} &bull; HSN {t.hsn_code} &bull; {t.units} units</div></div>
                              <span className="chip chip-green">{t.margin_pct.toFixed(1)}%</span>
                            </div>
                            <div className="rep-mcard-grid">
                              <div className="rep-mcard-kv"><span>Revenue</span><strong>{money(t.revenue)}</strong></div>
                              <div className="rep-mcard-kv"><span>GST</span><strong className="teal">{money(t.gst)}</strong></div>
                              <div className="rep-mcard-kv"><span>Profit</span><strong className="green">{money(t.profit)}</strong></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-hdr">
                  <div className="card-title">Current Stock &amp; Expiry Valuation ({filteredInventory.length})</div>
                  <div className="search-bar" style={{ maxWidth: 260 }}>
                    <input placeholder="Search medicine, batch, status..." value={invSearch} onChange={(e) => setInvSearch(e.target.value)} />
                  </div>
                </div>
                <div className="card-body p0">
                  {filteredInventory.length === 0 ? (
                    <EmptyState icon={<Package size={20} />} title="No stock batches found" sub="Add medicines and batches to track inventory valuation & expiry." />
                  ) : (
                    <>
                      <div className="table-wrap rep-desktop-tbl">
                        <table className="tbl">
                          <thead><tr><th>Medicine</th><th>Batch</th><th>Expiry</th><th className="tr">Qty</th><th className="tr">Cost/U</th><th className="tr">MRP/U</th><th className="tr">Cost Val</th><th className="tr">MRP Val</th><th className="tc">Status</th></tr></thead>
                          <tbody>
                            {filteredInventory.map((b) => (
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
                      <div className="rep-mobile-cards">
                        {filteredInventory.map((b) => (
                          <div key={b.id} className="rep-mcard">
                            <div className="rep-mcard-top">
                              <div><div className="rep-mcard-title">{b.medicine_name}</div><div className="rep-mcard-sub">Batch {b.batch_no} &bull; Exp {b.expiry_date ? dateF(b.expiry_date) : "—"}</div></div>
                              <span className={`chip ${statusChip(b.status)}`}>{b.status}</span>
                            </div>
                            <div className="rep-mcard-grid">
                              <div className="rep-mcard-kv"><span>Qty</span><strong>{b.quantity} u</strong></div>
                              <div className="rep-mcard-kv"><span>Cost Val</span><strong>{money(b.cost_value)}</strong></div>
                              <div className="rep-mcard-kv"><span>MRP Val</span><strong className="teal">{money(b.mrp_value)}</strong></div>
                            </div>
                          </div>
                        ))}
                      </div>
                    </>
                  )}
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
                {activeJsonLines > 0 && <span className="chip chip-gray">{activeJsonLines} lines</span>}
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
                    GSTR-1 Portal (GST3.1.6)
                  </button>
                  <button
                    type="button"
                    className={`btn btn-sm ${jsonKind === "audit" ? "btn-primary" : "btn-ghost"}`}
                    onClick={() => setJsonKind("audit")}
                  >
                    Complete GST Audit
                  </button>
                </div>
                <div style={{ display: "flex", gap: 6 }}>
                  <button type="button" className="btn btn-ghost btn-sm" onClick={copyJson} disabled={!activeJsonText}>
                    {copied ? <><Check size={14} /> Copied</> : <><Copy size={14} /> Copy</>}
                  </button>
                  <button type="button" className="btn btn-success btn-sm" onClick={() => downloadExport(jsonKind === "gstr1" ? "gstr1" : "gst_json")}>
                    <Download size={14} /> Download
                  </button>
                </div>
              </div>
              {jsonLoading ? (
                <div className="rep-skel" style={{ height: 240 }} />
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
