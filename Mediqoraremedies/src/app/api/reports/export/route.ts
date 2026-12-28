import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { requireApiSession } from "@/lib/api";
import { buildFullReport, buildGstr1Json, buildAuditGstJson, FullReportData } from "@/lib/report-builder";

export const runtime = "nodejs";

const NAVY = "FF0B2545";
const TEAL = "FF0F766E";
const HEADER_BG = "FF1E3A5F";
const ZEBRA_BG = "FFF8FAFC";
const TOTAL_BG = "FFECFEFF";
const BORDER_COLOR = "FFCBD5E1";
const INR_FMT = '"₹"#,##0.00';
const INT_FMT = "#,##0";
const PCT_FMT = '0.00"%"';

const THIN_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: BORDER_COLOR } },
  left: { style: "thin", color: { argb: BORDER_COLOR } },
  bottom: { style: "thin", color: { argb: BORDER_COLOR } },
  right: { style: "thin", color: { argb: BORDER_COLOR } },
};

const TOTAL_BORDER: Partial<ExcelJS.Borders> = {
  top: { style: "thin", color: { argb: TEAL } },
  left: { style: "thin", color: { argb: BORDER_COLOR } },
  bottom: { style: "double", color: { argb: NAVY } },
  right: { style: "thin", color: { argb: BORDER_COLOR } },
};

type ColKind = "text" | "money" | "int" | "pct" | "date" | "center";

interface ColDef {
  header: string;
  key: string;
  width: number;
  kind: ColKind;
}

function addStyledSheet(
  wb: ExcelJS.Workbook,
  sheetName: string,
  meta: FullReportData["meta"],
  columns: ColDef[],
  rows: Record<string, unknown>[],
  options?: {
    totalsRow?: Record<string, unknown>;
    statusKey?: string;
    emptyNote?: string;
  }
) {
  const ws = wb.addWorksheet(sheetName, {
    views: [{ state: "frozen", ySplit: 4 }],
    pageSetup: { orientation: "landscape", fitToPage: true, fitToWidth: 1, fitToHeight: 0, margins: { left: 0.35, right: 0.35, top: 0.45, bottom: 0.45, header: 0.2, footer: 0.2 } },
  });

  const colCount = columns.length;
  const lastCol = ws.getColumn(colCount).letter;

  // Row 1: Brand Title Banner
  ws.mergeCells(`A1:${lastCol}1`);
  const titleCell = ws.getCell("A1");
  titleCell.value = `${meta.store_name} — ${sheetName}`;
  titleCell.font = { name: "Calibri", size: 14, bold: true, color: { argb: "FFFFFFFF" } };
  titleCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
  titleCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(1).height = 30;

  // Row 2: Subtitle Meta Bar
  ws.mergeCells(`A2:${lastCol}2`);
  const subParts = [
    `Period: ${meta.period_label}`,
    meta.store_gst ? `GSTIN: ${meta.store_gst}` : "GSTIN: Not Configured",
    meta.store_dl ? `DL: ${meta.store_dl}` : null,
    `Generated: ${new Date(meta.generated_at).toLocaleString("en-IN", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" })}`,
  ].filter(Boolean);
  const subCell = ws.getCell("A2");
  subCell.value = subParts.join("   |   ");
  subCell.font = { name: "Calibri", size: 9.5, color: { argb: "FFE2E8F0" } };
  subCell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: TEAL } };
  subCell.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  ws.getRow(2).height = 20;

  // Row 3: Spacer
  ws.getRow(3).height = 8;

  // Set column widths
  columns.forEach((c, idx) => {
    ws.getColumn(idx + 1).width = c.width;
  });

  // Row 4: Table Headers
  const hdrRow = ws.getRow(4);
  hdrRow.height = 26;
  columns.forEach((c, idx) => {
    const cell = hdrRow.getCell(idx + 1);
    cell.value = c.header;
    cell.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_BG } };
    cell.border = THIN_BORDER;
    cell.alignment = {
      vertical: "middle",
      horizontal: c.kind === "money" || c.kind === "int" || c.kind === "pct" ? "right" : c.kind === "center" || c.kind === "date" ? "center" : "left",
      wrapText: true,
    };
  });

  // Data Rows
  if (rows.length === 0) {
    ws.mergeCells(`A5:${lastCol}5`);
    const empty = ws.getCell("A5");
    empty.value = options?.emptyNote || "No records found for the selected period.";
    empty.font = { name: "Calibri", size: 10, italic: true, color: { argb: "FF64748B" } };
    empty.alignment = { vertical: "middle", horizontal: "center" };
    empty.border = THIN_BORDER;
    ws.getRow(5).height = 24;
  } else {
    rows.forEach((r, rIdx) => {
      const rowNum = 5 + rIdx;
      const row = ws.getRow(rowNum);
      row.height = 20;
      const isAlt = rIdx % 2 === 1;
      columns.forEach((c, cIdx) => {
        const cell = row.getCell(cIdx + 1);
        const raw = r[c.key];
        cell.value = raw === undefined || raw === null ? "" : (raw as ExcelJS.CellValue);
        cell.font = { name: "Calibri", size: 10, color: { argb: "FF0F172A" } };
        if (isAlt) {
          cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ZEBRA_BG } };
        }
        cell.border = THIN_BORDER;
        if (c.kind === "money") {
          cell.numFmt = INR_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
        } else if (c.kind === "int") {
          cell.numFmt = INT_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
        } else if (c.kind === "pct") {
          cell.numFmt = PCT_FMT;
          cell.alignment = { vertical: "middle", horizontal: "right" };
        } else if (c.kind === "date" || c.kind === "center") {
          cell.alignment = { vertical: "middle", horizontal: "center" };
        } else {
          cell.alignment = { vertical: "middle", horizontal: "left", wrapText: false };
        }

        if (options?.statusKey && c.key === options.statusKey) {
          const val = String(raw || "").toLowerCase();
          cell.font = { name: "Calibri", size: 9.5, bold: true };
          cell.alignment = { vertical: "middle", horizontal: "center" };
          if (val === "expired" || val === "rejected" || val === "out of stock") {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEE2E2" } };
            cell.font = { ...cell.font, color: { argb: "FFB91C1C" } };
          } else if (val === "expiring soon" || val === "low stock" || val === "pending" || val === "quoted" || val === "shipped") {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFFEF3C7" } };
            cell.font = { ...cell.font, color: { argb: "FFB45309" } };
          } else if (val === "healthy" || val === "received" || val === "processed") {
            cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFDCFCE7" } };
            cell.font = { ...cell.font, color: { argb: "FF15803D" } };
          }
        }
      });
    });

    // Enable AutoFilter across header + data
    ws.autoFilter = {
      from: { row: 4, column: 1 },
      to: { row: 4 + rows.length, column: colCount },
    };
  }

  // Totals Row
  if (options?.totalsRow) {
    const tRowNum = Math.max(6, 5 + rows.length);
    const tRow = ws.getRow(tRowNum);
    tRow.height = 23;
    columns.forEach((c, cIdx) => {
      const cell = tRow.getCell(cIdx + 1);
      const val = options.totalsRow![c.key];
      cell.value = val === undefined || val === null ? "" : (val as ExcelJS.CellValue);
      cell.font = { name: "Calibri", size: 10.5, bold: true, color: { argb: NAVY } };
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: TOTAL_BG } };
      cell.border = TOTAL_BORDER;
      if (c.kind === "money") {
        cell.numFmt = INR_FMT;
        cell.alignment = { vertical: "middle", horizontal: "right" };
      } else if (c.kind === "int") {
        cell.numFmt = INT_FMT;
        cell.alignment = { vertical: "middle", horizontal: "right" };
      } else if (c.kind === "pct") {
        cell.numFmt = PCT_FMT;
        cell.alignment = { vertical: "middle", horizontal: "right" };
      } else if (c.kind === "center" || c.kind === "date") {
        cell.alignment = { vertical: "middle", horizontal: "center" };
      } else {
        cell.alignment = { vertical: "middle", horizontal: "left" };
      }
    });
  }

  return ws;
}

async function buildExcelBuffer(data: FullReportData): Promise<Buffer> {
  const wb = new ExcelJS.Workbook();
  wb.creator = data.meta.store_name;
  wb.created = new Date();
  wb.title = `${data.meta.store_name} — Full Analytics & GST Report`;

  // 1. Executive Summary
  const sumWs = wb.addWorksheet("Executive Summary", {
    views: [{ showGridLines: true }],
    pageSetup: { orientation: "portrait", fitToPage: true, fitToWidth: 1, fitToHeight: 1 },
  });
  sumWs.getColumn(1).width = 34;
  sumWs.getColumn(2).width = 24;
  sumWs.getColumn(3).width = 32;
  sumWs.getColumn(4).width = 22;

  sumWs.mergeCells("A1:D1");
  const sTitle = sumWs.getCell("A1");
  sTitle.value = `${data.meta.store_name} — Executive Analytics & GST Report`;
  sTitle.font = { name: "Calibri", size: 15, bold: true, color: { argb: "FFFFFFFF" } };
  sTitle.fill = { type: "pattern", pattern: "solid", fgColor: { argb: NAVY } };
  sTitle.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sumWs.getRow(1).height = 34;

  sumWs.mergeCells("A2:D2");
  const sSub = sumWs.getCell("A2");
  sSub.value = `${data.meta.store_address || "India"}   |   Ph: ${data.meta.store_phone || "—"}   |   ${data.meta.store_email || "—"}`;
  sSub.font = { name: "Calibri", size: 10, color: { argb: "FFE2E8F0" } };
  sSub.fill = { type: "pattern", pattern: "solid", fgColor: { argb: TEAL } };
  sSub.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
  sumWs.getRow(2).height = 22;

  sumWs.getRow(3).height = 10;

  const infoPairs: [string, string, string, string][] = [
    ["Report Period", data.meta.period_label, "GST Filing Period (MMYYYY)", data.meta.filing_period],
    ["GSTIN", data.meta.store_gst || "Not Set", "GSTIN Format Check", data.meta.gstin_valid ? "Valid 15-Digit" : "Missing / Verify"],
    ["Drug Licence (DL) No.", data.meta.store_dl || "—", "Place of Supply (State Code)", data.meta.state_code],
  ];
  infoPairs.forEach((p, idx) => {
    const r = sumWs.getRow(4 + idx);
    r.height = 21;
    [0, 1, 2, 3].forEach((ci) => {
      const c = r.getCell(ci + 1);
      c.value = p[ci];
      c.border = THIN_BORDER;
      c.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      if (ci === 0 || ci === 2) {
        c.font = { name: "Calibri", size: 10, bold: true, color: { argb: NAVY } };
        c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFF1F5F9" } };
      } else {
        c.font = { name: "Calibri", size: 10, color: { argb: "FF0F172A" } };
      }
    });
  });

  sumWs.getRow(7).height = 12;

  const kpiHdr = sumWs.getRow(8);
  kpiHdr.height = 24;
  ["SALES & TAX METRIC", "VALUE", "INVENTORY & PURCHASE METRIC", "VALUE"].forEach((h, i) => {
    const c = kpiHdr.getCell(i + 1);
    c.value = h;
    c.font = { name: "Calibri", size: 10, bold: true, color: { argb: "FFFFFFFF" } };
    c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: HEADER_BG } };
    c.border = THIN_BORDER;
    c.alignment = { vertical: "middle", horizontal: i % 2 === 1 ? "right" : "left", indent: i % 2 === 0 ? 1 : 0 };
  });

  const kpiPairs: [string, number, string, string, number, string][] = [
    ["Total Invoices Issued", data.kpis.invoices_count, INT_FMT, "Purchase Orders (Total)", data.kpis.purchase_orders_count, INT_FMT],
    ["Total Units Sold", data.kpis.units_sold, INT_FMT, "POs Received", data.kpis.purchase_received_count, INT_FMT],
    ["Gross Sales (MRP Incl. GST)", data.kpis.gross_sales, INR_FMT, "Total Purchases (Received)", data.kpis.purchase_total, INR_FMT],
    ["Total Discounts Given", data.kpis.discounts, INR_FMT, "Cost of Goods Sold (COGS)", data.kpis.cogs, INR_FMT],
    ["Sales Revenue (After Discount)", data.kpis.revenue, INR_FMT, "Estimated Gross Profit", data.kpis.estimated_profit, INR_FMT],
    ["Processed Returns / Refunds", data.kpis.returns_amount, INR_FMT, "Gross Profit Margin", data.kpis.profit_margin_pct, PCT_FMT],
    ["Net Revenue (Sales - Returns)", data.kpis.net_revenue, INR_FMT, "Active Stock Units", data.kpis.active_stock_units, INT_FMT],
    ["Total Taxable Value", data.kpis.taxable_value, INR_FMT, "Stock Value (at Purchase Cost)", data.kpis.stock_cost_value, INR_FMT],
    ["Output CGST", data.kpis.cgst, INR_FMT, "Stock Value (at MRP)", data.kpis.stock_mrp_value, INR_FMT],
    ["Output SGST", data.kpis.sgst, INR_FMT, "Expiring Soon Batches", data.kpis.expiring_soon_count, INT_FMT],
    ["Total Output GST (CGST+SGST)", data.kpis.total_gst, INR_FMT, "Expired Stock Batches", data.kpis.expired_count, INT_FMT],
    ["Average Invoice Value", data.kpis.avg_bill_value, INR_FMT, "Low Stock Batches", data.kpis.low_stock_count, INT_FMT],
  ];
  kpiPairs.forEach((p, idx) => {
    const r = sumWs.getRow(9 + idx);
    r.height = 21;
    const vals: [string | number, string | null][] = [
      [p[0], null],
      [p[1], p[2]],
      [p[3], null],
      [p[4], p[5]],
    ];
    vals.forEach(([v, fmt], ci) => {
      const c = r.getCell(ci + 1);
      c.value = v;
      c.border = THIN_BORDER;
      if (idx % 2 === 1) c.fill = { type: "pattern", pattern: "solid", fgColor: { argb: ZEBRA_BG } };
      if (ci % 2 === 0) {
        c.font = { name: "Calibri", size: 10, bold: idx === 6 || idx === 10, color: { argb: "FF1E293B" } };
        c.alignment = { vertical: "middle", horizontal: "left", indent: 1 };
      } else {
        c.numFmt = fmt!;
        c.font = { name: "Calibri", size: 10.5, bold: true, color: { argb: NAVY } };
        c.alignment = { vertical: "middle", horizontal: "right" };
      }
    });
  });

  // 2. Sales Register
  addStyledSheet(
    wb,
    "Sales Register",
    data.meta,
    [
      { header: "Invoice No", key: "invoice_no", width: 18, kind: "text" },
      { header: "Date", key: "sale_date", width: 13, kind: "date" },
      { header: "Customer", key: "customer_name", width: 22, kind: "text" },
      { header: "Phone", key: "customer_phone", width: 15, kind: "center" },
      { header: "Payment", key: "payment_method", width: 12, kind: "center" },
      { header: "UPI Ref", key: "upi_ref", width: 16, kind: "text" },
      { header: "Qty", key: "items_count", width: 8, kind: "int" },
      { header: "Gross (MRP)", key: "gross_total", width: 14, kind: "money" },
      { header: "Discount", key: "discount_amount", width: 13, kind: "money" },
      { header: "Taxable Value", key: "taxable_value", width: 15, kind: "money" },
      { header: "CGST", key: "cgst", width: 12, kind: "money" },
      { header: "SGST", key: "sgst", width: 12, kind: "money" },
      { header: "Total GST", key: "total_gst", width: 13, kind: "money" },
      { header: "Grand Total", key: "grand_total", width: 15, kind: "money" },
      { header: "Est. Profit", key: "profit", width: 14, kind: "money" },
    ],
    data.salesRegister as unknown as Record<string, unknown>[],
    {
      totalsRow: {
        invoice_no: "TOTAL",
        sale_date: `${data.kpis.invoices_count} Invoices`,
        items_count: data.kpis.units_sold,
        gross_total: data.kpis.gross_sales,
        discount_amount: data.kpis.discounts,
        taxable_value: data.kpis.taxable_value,
        cgst: data.kpis.cgst,
        sgst: data.kpis.sgst,
        total_gst: data.kpis.total_gst,
        grand_total: data.kpis.revenue,
        profit: data.kpis.estimated_profit,
      },
    }
  );

  // 3. GST Rate Summary
  addStyledSheet(
    wb,
    "GST Rate Summary",
    data.meta,
    [
      { header: "GST Rate (%)", key: "rate", width: 14, kind: "pct" },
      { header: "Supply Type", key: "supply_type", width: 14, kind: "center" },
      { header: "POS Code", key: "pos", width: 12, kind: "center" },
      { header: "Invoices", key: "invoices_count", width: 11, kind: "int" },
      { header: "Units Sold", key: "units", width: 12, kind: "int" },
      { header: "Gross Value", key: "gross_value", width: 15, kind: "money" },
      { header: "Discount", key: "discount_value", width: 13, kind: "money" },
      { header: "Taxable Value", key: "taxable_value", width: 16, kind: "money" },
      { header: "CGST", key: "cgst", width: 14, kind: "money" },
      { header: "SGST", key: "sgst", width: 14, kind: "money" },
      { header: "IGST", key: "igst", width: 12, kind: "money" },
      { header: "Total GST", key: "total_gst", width: 14, kind: "money" },
      { header: "Net Value", key: "net_value", width: 15, kind: "money" },
    ],
    data.gstSlabs.map((s) => ({ ...s, supply_type: "INTRA", pos: data.meta.state_code, igst: 0 })),
    {
      totalsRow: {
        rate: "",
        supply_type: "TOTAL",
        units: data.kpis.units_sold,
        gross_value: data.kpis.gross_sales,
        discount_value: data.kpis.discounts,
        taxable_value: data.kpis.taxable_value,
        cgst: data.kpis.cgst,
        sgst: data.kpis.sgst,
        igst: 0,
        total_gst: data.kpis.total_gst,
        net_value: data.kpis.revenue,
      },
    }
  );

  // 4. HSN Summary (GSTR-1 Table 12)
  addStyledSheet(
    wb,
    "HSN Summary",
    data.meta,
    [
      { header: "HSN Code", key: "hsn_code", width: 14, kind: "center" },
      { header: "Description", key: "description", width: 32, kind: "text" },
      { header: "UQC", key: "uqc", width: 10, kind: "center" },
      { header: "GST Rate (%)", key: "rate", width: 14, kind: "pct" },
      { header: "Total Qty", key: "qty", width: 12, kind: "int" },
      { header: "Total Value", key: "total_value", width: 15, kind: "money" },
      { header: "Taxable Value", key: "taxable_value", width: 16, kind: "money" },
      { header: "CGST", key: "cgst", width: 13, kind: "money" },
      { header: "SGST", key: "sgst", width: 13, kind: "money" },
      { header: "IGST", key: "igst", width: 12, kind: "money" },
      { header: "Cess", key: "cess", width: 11, kind: "money" },
      { header: "Total Tax", key: "total_tax", width: 14, kind: "money" },
    ],
    data.hsnSummary as unknown as Record<string, unknown>[],
    {
      totalsRow: {
        hsn_code: "TOTAL",
        qty: data.hsnSummary.reduce((s, h) => s + h.qty, 0),
        total_value: data.kpis.revenue,
        taxable_value: data.kpis.taxable_value,
        cgst: data.kpis.cgst,
        sgst: data.kpis.sgst,
        igst: 0,
        cess: 0,
        total_tax: data.kpis.total_gst,
      },
    }
  );

  // 5. Itemized Sales
  addStyledSheet(
    wb,
    "Itemized Sales",
    data.meta,
    [
      { header: "Invoice No", key: "invoice_no", width: 18, kind: "text" },
      { header: "Date", key: "sale_date", width: 13, kind: "date" },
      { header: "Customer", key: "customer_name", width: 20, kind: "text" },
      { header: "Medicine", key: "medicine_name", width: 24, kind: "text" },
      { header: "Category", key: "category", width: 13, kind: "text" },
      { header: "Batch", key: "batch_no", width: 14, kind: "center" },
      { header: "HSN", key: "hsn_code", width: 11, kind: "center" },
      { header: "UQC", key: "uqc", width: 8, kind: "center" },
      { header: "GST%", key: "gst_percent", width: 10, kind: "pct" },
      { header: "Qty", key: "quantity", width: 8, kind: "int" },
      { header: "MRP/Unit", key: "mrp", width: 12, kind: "money" },
      { header: "Discount Share", key: "discount_share", width: 14, kind: "money" },
      { header: "Taxable Value", key: "taxable_value", width: 14, kind: "money" },
      { header: "CGST", key: "cgst", width: 11, kind: "money" },
      { header: "SGST", key: "sgst", width: 11, kind: "money" },
      { header: "Net Amount", key: "net_amount", width: 14, kind: "money" },
      { header: "Cost", key: "line_cost", width: 12, kind: "money" },
      { header: "Profit", key: "line_profit", width: 12, kind: "money" },
    ],
    data.itemizedSales as unknown as Record<string, unknown>[],
    {
      totalsRow: {
        invoice_no: "TOTAL",
        quantity: data.kpis.units_sold,
        discount_share: data.kpis.discounts,
        taxable_value: data.kpis.taxable_value,
        cgst: data.kpis.cgst,
        sgst: data.kpis.sgst,
        net_amount: data.kpis.revenue,
        line_cost: data.kpis.cogs,
        line_profit: data.kpis.estimated_profit,
      },
    }
  );

  // 6. Monthly Summary
  addStyledSheet(
    wb,
    "Monthly Summary",
    data.meta,
    [
      { header: "Month", key: "month", width: 12, kind: "center" },
      { header: "Invoices", key: "cnt", width: 11, kind: "int" },
      { header: "Units Sold", key: "units", width: 12, kind: "int" },
      { header: "Gross Sales", key: "gross_revenue", width: 15, kind: "money" },
      { header: "Discount", key: "discount", width: 13, kind: "money" },
      { header: "Taxable Value", key: "taxable", width: 15, kind: "money" },
      { header: "CGST", key: "cgst", width: 13, kind: "money" },
      { header: "SGST", key: "sgst", width: 13, kind: "money" },
      { header: "Total GST", key: "gst", width: 13, kind: "money" },
      { header: "Revenue", key: "revenue", width: 15, kind: "money" },
      { header: "Returns", key: "returns", width: 13, kind: "money" },
      { header: "Net Revenue", key: "net_revenue", width: 15, kind: "money" },
      { header: "Est. Profit", key: "profit", width: 14, kind: "money" },
    ],
    data.monthly as unknown as Record<string, unknown>[],
    {
      totalsRow: {
        month: "TOTAL",
        cnt: data.kpis.invoices_count,
        units: data.kpis.units_sold,
        gross_revenue: data.kpis.gross_sales,
        discount: data.kpis.discounts,
        taxable: data.kpis.taxable_value,
        cgst: data.kpis.cgst,
        sgst: data.kpis.sgst,
        gst: data.kpis.total_gst,
        revenue: data.kpis.revenue,
        returns: data.kpis.returns_amount,
        net_revenue: data.kpis.net_revenue,
        profit: data.kpis.estimated_profit,
      },
    }
  );

  // 7. Purchase Register
  addStyledSheet(
    wb,
    "Purchase Register",
    data.meta,
    [
      { header: "PO No", key: "po_no", width: 14, kind: "center" },
      { header: "Date", key: "po_date", width: 13, kind: "date" },
      { header: "Supplier", key: "supplier_name", width: 24, kind: "text" },
      { header: "Supplier GSTIN", key: "supplier_gst", width: 19, kind: "center" },
      { header: "Items Summary", key: "items_summary", width: 34, kind: "text" },
      { header: "Total Qty", key: "items_qty", width: 11, kind: "int" },
      { header: "Status", key: "status", width: 13, kind: "center" },
      { header: "Total Amount", key: "total", width: 16, kind: "money" },
    ],
    data.purchases as unknown as Record<string, unknown>[],
    {
      statusKey: "status",
      totalsRow: {
        po_no: "TOTAL (Received)",
        items_qty: data.purchases.reduce((s, p) => s + p.items_qty, 0),
        total: data.kpis.purchase_total,
      },
    }
  );

  // 8. Returns & Refunds
  addStyledSheet(
    wb,
    "Returns & Refunds",
    data.meta,
    [
      { header: "Return No", key: "ret_no", width: 14, kind: "center" },
      { header: "Invoice No", key: "invoice_no", width: 18, kind: "center" },
      { header: "Date", key: "return_date", width: 13, kind: "date" },
      { header: "Customer", key: "customer_name", width: 22, kind: "text" },
      { header: "Reason", key: "reason", width: 30, kind: "text" },
      { header: "Restocked", key: "restocked_label", width: 12, kind: "center" },
      { header: "Status", key: "status", width: 13, kind: "center" },
      { header: "Refund Amount", key: "refund_amount", width: 15, kind: "money" },
    ],
    data.returnsRegister.map((r) => ({ ...r, restocked_label: r.stock_adjusted ? "Yes" : "No" })),
    {
      statusKey: "status",
      totalsRow: {
        ret_no: "TOTAL (Processed)",
        refund_amount: data.kpis.returns_amount,
      },
    }
  );

  // 9. Top Medicines
  addStyledSheet(
    wb,
    "Top Medicines",
    data.meta,
    [
      { header: "Medicine", key: "name", width: 26, kind: "text" },
      { header: "Category", key: "category", width: 14, kind: "text" },
      { header: "HSN", key: "hsn_code", width: 12, kind: "center" },
      { header: "GST%", key: "gst_percent", width: 10, kind: "pct" },
      { header: "Units Sold", key: "units", width: 12, kind: "int" },
      { header: "Taxable Value", key: "taxable", width: 15, kind: "money" },
      { header: "GST", key: "gst", width: 13, kind: "money" },
      { header: "Net Revenue", key: "revenue", width: 15, kind: "money" },
      { header: "Cost", key: "cost", width: 14, kind: "money" },
      { header: "Profit", key: "profit", width: 14, kind: "money" },
      { header: "Margin%", key: "margin_pct", width: 12, kind: "pct" },
    ],
    data.topMeds as unknown as Record<string, unknown>[]
  );

  // 10. Payment Modes
  addStyledSheet(
    wb,
    "Payment Modes",
    data.meta,
    [
      { header: "Payment Method", key: "method_label", width: 20, kind: "center" },
      { header: "Invoices Count", key: "cnt", width: 16, kind: "int" },
      { header: "Total Collected", key: "total", width: 18, kind: "money" },
      { header: "Share (%)", key: "share_pct", width: 14, kind: "pct" },
    ],
    data.paymentBreakdown.map((p) => ({ ...p, method_label: p.payment_method.toUpperCase() })),
    {
      totalsRow: {
        method_label: "TOTAL",
        cnt: data.kpis.invoices_count,
        total: data.kpis.revenue,
        share_pct: data.kpis.revenue > 0 ? 100 : 0,
      },
    }
  );

  // 11. Inventory & Expiry
  addStyledSheet(
    wb,
    "Inventory & Expiry",
    data.meta,
    [
      { header: "Medicine", key: "medicine_name", width: 24, kind: "text" },
      { header: "Category", key: "category", width: 13, kind: "text" },
      { header: "HSN", key: "hsn_code", width: 11, kind: "center" },
      { header: "Batch No", key: "batch_no", width: 15, kind: "center" },
      { header: "Expiry Date", key: "expiry_date", width: 13, kind: "date" },
      { header: "Days Left", key: "days_left", width: 11, kind: "int" },
      { header: "Qty", key: "quantity", width: 9, kind: "int" },
      { header: "Purchase/Unit", key: "purchase_price", width: 14, kind: "money" },
      { header: "MRP/Unit", key: "mrp", width: 12, kind: "money" },
      { header: "Cost Value", key: "cost_value", width: 14, kind: "money" },
      { header: "MRP Value", key: "mrp_value", width: 14, kind: "money" },
      { header: "Rack", key: "rack_location", width: 10, kind: "center" },
      { header: "Supplier", key: "supplier_name", width: 20, kind: "text" },
      { header: "Status", key: "status", width: 14, kind: "center" },
    ],
    data.inventory as unknown as Record<string, unknown>[],
    {
      statusKey: "status",
      totalsRow: {
        medicine_name: "ACTIVE STOCK TOTAL",
        quantity: data.kpis.active_stock_units,
        cost_value: data.kpis.stock_cost_value,
        mrp_value: data.kpis.stock_mrp_value,
      },
    }
  );

  // 12. Customers & Suppliers
  addStyledSheet(
    wb,
    "Customers",
    data.meta,
    [
      { header: "Customer Name", key: "name", width: 26, kind: "text" },
      { header: "Phone", key: "phone", width: 16, kind: "center" },
      { header: "Email", key: "email", width: 28, kind: "text" },
      { header: "Orders", key: "orders_count", width: 12, kind: "int" },
      { header: "Total Spent", key: "total_spent", width: 16, kind: "money" },
      { header: "Last Order Date", key: "last_order", width: 15, kind: "date" },
    ],
    data.customers as unknown as Record<string, unknown>[]
  );

  addStyledSheet(
    wb,
    "Suppliers",
    data.meta,
    [
      { header: "Supplier Name", key: "name", width: 26, kind: "text" },
      { header: "Contact Person", key: "contact", width: 20, kind: "text" },
      { header: "Phone", key: "phone", width: 16, kind: "center" },
      { header: "Email", key: "email", width: 26, kind: "text" },
      { header: "GSTIN", key: "gst_no", width: 19, kind: "center" },
      { header: "DL No.", key: "dl_no", width: 16, kind: "center" },
      { header: "PO Count", key: "po_count", width: 11, kind: "int" },
      { header: "Total Purchased", key: "total_purchased", width: 16, kind: "money" },
    ],
    data.suppliers as unknown as Record<string, unknown>[]
  );

  const out = await wb.xlsx.writeBuffer();
  return Buffer.from(out);
}

export async function GET(req: NextRequest) {
  const auth = await requireApiSession(["admin"]);
  if ("error" in auth) return auth.error;

  const format = req.nextUrl.searchParams.get("format") || "excel";
  const from = req.nextUrl.searchParams.get("from");
  const to = req.nextUrl.searchParams.get("to");

  const data = await buildFullReport(from, to);
  const safeRange = data.meta.is_all_time
    ? "All_Time"
    : `${data.meta.from || "Start"}_to_${data.meta.to || "Today"}`;

  if (format === "gstr1") {
    const payload = buildGstr1Json(data);
    const gstTag = data.meta.store_gst ? data.meta.store_gst.replace(/[^A-Z0-9]/g, "") : "UNREG";
    const filename = `GSTR1_${gstTag}_${data.meta.filing_period}.json`;
    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (format === "gst_json") {
    const payload = buildAuditGstJson(data);
    const filename = `Mediqora_GST_Audit_${safeRange}.json`;
    return new NextResponse(JSON.stringify(payload, null, 2), {
      status: 200,
      headers: {
        "Content-Type": "application/json; charset=utf-8",
        "Content-Disposition": `attachment; filename="${filename}"`,
        "Cache-Control": "no-store",
      },
    });
  }

  if (format === "gstr1_preview") {
    return NextResponse.json({
      gstr1: buildGstr1Json(data),
      audit: buildAuditGstJson(data),
    });
  }

  const buffer = await buildExcelBuffer(data);
  const filename = `Mediqora_Full_Report_${safeRange}.xlsx`;
  return new NextResponse(new Uint8Array(buffer), {
    status: 200,
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="${filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
