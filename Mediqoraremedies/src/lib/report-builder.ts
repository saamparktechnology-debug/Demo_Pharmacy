import { query, queryOne } from "@db/index";

export interface StoreInfo {
  store_name: string;
  store_address: string;
  store_phone: string;
  store_email: string;
  store_gst: string;
  store_dl: string;
  low_qty: number;
  expiry_days: number;
}

export interface SalesRegisterRow {
  id: number;
  invoice_no: string;
  sale_date: string;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  payment_method: string;
  upi_ref: string;
  items_count: number;
  gross_total: number;
  discount_amount: number;
  taxable_value: number;
  cgst: number;
  sgst: number;
  total_gst: number;
  grand_total: number;
  cost_value: number;
  profit: number;
}

export interface ItemizedSaleRow {
  sale_id: number;
  invoice_no: string;
  sale_date: string;
  customer_name: string;
  medicine_name: string;
  category: string;
  batch_no: string;
  hsn_code: string;
  uqc: string;
  gst_percent: number;
  quantity: number;
  mrp: number;
  gross_amount: number;
  discount_share: number;
  net_amount: number;
  taxable_value: number;
  cgst: number;
  sgst: number;
  total_gst: number;
  unit_cost: number;
  line_cost: number;
  line_profit: number;
}

export interface GstSlabRow {
  rate: number;
  invoices_count: number;
  units: number;
  gross_value: number;
  discount_value: number;
  taxable_value: number;
  cgst: number;
  sgst: number;
  total_gst: number;
  net_value: number;
}

export interface HsnRow {
  hsn_code: string;
  description: string;
  uqc: string;
  rate: number;
  qty: number;
  total_value: number;
  taxable_value: number;
  cgst: number;
  sgst: number;
  igst: number;
  cess: number;
  total_tax: number;
}

export interface MonthlyRow {
  month: string;
  cnt: number;
  units: number;
  gross_revenue: number;
  discount: number;
  returns: number;
  taxable: number;
  cgst: number;
  sgst: number;
  gst: number;
  revenue: number;
  net_revenue: number;
  cost: number;
  profit: number;
}

export interface DailyTrendRow {
  date: string;
  invoices: number;
  revenue: number;
  gst: number;
  discount: number;
  returns: number;
  net_revenue: number;
}

export interface PaymentRow {
  payment_method: string;
  cnt: number;
  total: number;
  share_pct: number;
}

export interface TopMedRow {
  medicine_id: number;
  name: string;
  category: string;
  hsn_code: string;
  gst_percent: number;
  units: number;
  revenue: number;
  taxable: number;
  gst: number;
  cost: number;
  profit: number;
  margin_pct: number;
}

export interface CategoryRow {
  category: string;
  units: number;
  revenue: number;
  share_pct: number;
}

export interface PurchaseRow {
  id: number;
  po_no: string;
  po_date: string;
  supplier_name: string;
  supplier_gst: string;
  status: string;
  items_summary: string;
  items_qty: number;
  total: number;
  notes: string;
}

export interface ReturnRow {
  id: number;
  ret_no: string;
  sale_id: number;
  invoice_no: string;
  return_date: string;
  customer_name: string;
  reason: string;
  refund_amount: number;
  status: string;
  stock_adjusted: boolean;
}

export interface InventoryRow {
  id: number;
  medicine_name: string;
  category: string;
  hsn_code: string;
  gst_percent: number;
  batch_no: string;
  expiry_date: string;
  days_left: number;
  quantity: number;
  packing_type: string;
  purchase_price: number;
  mrp: number;
  cost_value: number;
  mrp_value: number;
  supplier_name: string;
  rack_location: string;
  status: "Expired" | "Expiring Soon" | "Low Stock" | "Out of Stock" | "Healthy";
}

export interface CustomerRow {
  id: number;
  name: string;
  phone: string;
  email: string;
  orders_count: number;
  total_spent: number;
  last_order: string;
}

export interface SupplierRow {
  id: number;
  name: string;
  contact: string;
  phone: string;
  email: string;
  gst_no: string;
  dl_no: string;
  po_count: number;
  total_purchased: number;
}

export interface FullReportData {
  meta: {
    store_name: string;
    store_address: string;
    store_phone: string;
    store_email: string;
    store_gst: string;
    gstin_valid: boolean;
    store_dl: string;
    state_code: string;
    from: string;
    to: string;
    is_all_time: boolean;
    period_label: string;
    filing_period: string;
    generated_at: string;
  };
  kpis: {
    invoices_count: number;
    units_sold: number;
    gross_sales: number;
    discounts: number;
    revenue: number;
    returns_count: number;
    returns_pending_count: number;
    returns_amount: number;
    net_revenue: number;
    taxable_value: number;
    cgst: number;
    sgst: number;
    total_gst: number;
    purchase_orders_count: number;
    purchase_received_count: number;
    purchase_total: number;
    cogs: number;
    estimated_profit: number;
    profit_margin_pct: number;
    avg_bill_value: number;
    active_batches: number;
    active_stock_units: number;
    stock_cost_value: number;
    stock_mrp_value: number;
    expiring_soon_count: number;
    expired_count: number;
    low_stock_count: number;
  };
  dailyTrend: DailyTrendRow[];
  monthly: MonthlyRow[];
  paymentBreakdown: PaymentRow[];
  gstSlabs: GstSlabRow[];
  hsnSummary: HsnRow[];
  topMeds: TopMedRow[];
  categoryBreakdown: CategoryRow[];
  salesRegister: SalesRegisterRow[];
  itemizedSales: ItemizedSaleRow[];
  purchases: PurchaseRow[];
  returnsRegister: ReturnRow[];
  inventory: InventoryRow[];
  customers: CustomerRow[];
  suppliers: SupplierRow[];
  docIssue: {
    from_invoice: string;
    to_invoice: string;
    total_issued: number;
    cancelled: number;
    net_issued: number;
  };
}

export function round2(n: number): number {
  return Math.round((Number(n) + Number.EPSILON) * 100) / 100;
}

export function toIsoDate(val: unknown): string {
  if (!val) return "";
  if (val instanceof Date) {
    if (isNaN(val.getTime())) return "";
    const y = val.getFullYear();
    const m = String(val.getMonth() + 1).padStart(2, "0");
    const d = String(val.getDate()).padStart(2, "0");
    return `${y}-${m}-${d}`;
  }
  return String(val).slice(0, 10);
}

export function formatInvoiceNo(id: number, dateStr?: string): string {
  const yr = dateStr && /^\d{4}/.test(dateStr) ? dateStr.slice(0, 4) : String(new Date().getFullYear());
  return `MQR-${yr}-${String(id).padStart(5, "0")}`;
}

function mapUqc(packingType: string | null | undefined): string {
  const p = String(packingType || "").toLowerCase();
  if (p.includes("box")) return "BOX";
  if (p.includes("bottle") || p.includes("syrup")) return "BTL";
  if (p.includes("tube")) return "TUB";
  if (p.includes("pack")) return "PAC";
  if (p.includes("strip")) return "PAC";
  if (p.includes("vial") || p.includes("amp")) return "NOS";
  if (p.includes("piece") || p.includes("pcs") || p.includes("unit")) return "PCS";
  return "NOS";
}

function splitGst(totalGst: number): { cgst: number; sgst: number } {
  const rounded = round2(totalGst);
  const cgst = round2(rounded / 2);
  const sgst = round2(rounded - cgst);
  return { cgst, sgst };
}

function isValidGstin(gstin: string): boolean {
  return /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/.test(gstin);
}

function computeFilingPeriod(from: string, to: string, latestDate: string): string {
  const ref = to || from || latestDate || new Date().toISOString().slice(0, 10);
  if (/^\d{4}-\d{2}/.test(ref)) {
    const yyyy = ref.slice(0, 4);
    const mm = ref.slice(5, 7);
    return `${mm}${yyyy}`;
  }
  const now = new Date();
  return `${String(now.getMonth() + 1).padStart(2, "0")}${now.getFullYear()}`;
}

function humanDate(iso: string): string {
  if (!iso) return "";
  const dt = new Date(`${iso}T00:00:00`);
  if (isNaN(dt.getTime())) return iso;
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export async function buildFullReport(rawFrom?: string | null, rawTo?: string | null): Promise<FullReportData> {
  const from = rawFrom && /^\d{4}-\d{2}-\d{2}$/.test(rawFrom) ? rawFrom : "";
  const to = rawTo && /^\d{4}-\d{2}-\d{2}$/.test(rawTo) ? rawTo : "";
  const isAllTime = !from && !to;

  const saleConds: string[] = [];
  const saleParams: string[] = [];
  if (from) {
    saleConds.push("s.sale_date >= ?");
    saleParams.push(from);
  }
  if (to) {
    saleConds.push("s.sale_date <= ?");
    saleParams.push(to);
  }
  const saleWhere = saleConds.length ? `WHERE ${saleConds.join(" AND ")}` : "";

  const poConds: string[] = [];
  const poParams: string[] = [];
  if (from) {
    poConds.push("po.po_date >= ?");
    poParams.push(from);
  }
  if (to) {
    poConds.push("po.po_date <= ?");
    poParams.push(to);
  }
  const poWhere = poConds.length ? `WHERE ${poConds.join(" AND ")}` : "";

  const retConds: string[] = [];
  const retParams: string[] = [];
  if (from) {
    retConds.push("DATE(r.created_at) >= ?");
    retParams.push(from);
  }
  if (to) {
    retConds.push("DATE(r.created_at) <= ?");
    retParams.push(to);
  }
  const retWhere = retConds.length ? `WHERE ${retConds.join(" AND ")}` : "";

  const [storeRow, rawSales, rawSaleItems, rawPos, rawPoItems, rawReturns, rawInventory, rawCustomers, rawSuppliers] =
    await Promise.all([
      queryOne<Partial<StoreInfo>>(
        "SELECT store_name, store_address, store_phone, store_email, store_gst, store_dl, low_qty, expiry_days FROM settings LIMIT 1"
      ),
      query<{
        id: number;
        sale_date: unknown;
        total_amount: number;
        gst_amount: number;
        discount_amount: number;
        grand_total: number;
        payment_method: string;
        upi_ref: string | null;
        customer_name: string | null;
        customer_phone: string | null;
        customer_email: string | null;
      }>(
        `SELECT s.id, s.sale_date, s.total_amount, s.gst_amount, s.discount_amount, s.grand_total,
                s.payment_method, s.upi_ref,
                c.name AS customer_name, c.phone AS customer_phone, c.email AS customer_email
         FROM sales s
         LEFT JOIN customers c ON c.id = s.customer_id
         ${saleWhere}
         ORDER BY s.sale_date ASC, s.id ASC`,
        saleParams
      ),
      query<{
        id: number;
        sale_id: number;
        sale_date: unknown;
        customer_name: string | null;
        medicine_id: number;
        medicine_name: string | null;
        category: string | null;
        hsn_code: string | null;
        gst_percent: number | null;
        batch_no: string | null;
        packing_type: string | null;
        purchase_price: number | null;
        quantity: number;
        mrp: number;
        price: number;
      }>(
        `SELECT si.id, si.sale_id, s.sale_date, c.name AS customer_name,
                si.medicine_id, m.name AS medicine_name, m.category, m.hsn_code, m.gst_percent,
                b.batch_no, b.packing_type, b.purchase_price,
                si.quantity, si.mrp, si.price
         FROM sales_items si
         JOIN sales s ON s.id = si.sale_id
         LEFT JOIN customers c ON c.id = s.customer_id
         LEFT JOIN medicines m ON m.id = si.medicine_id
         LEFT JOIN batches b ON b.id = si.batch_id
         ${saleWhere}
         ORDER BY s.sale_date ASC, si.sale_id ASC, si.id ASC`,
        saleParams
      ),
      query<{
        id: number;
        po_date: unknown;
        status: string;
        total: number;
        notes: string | null;
        supplier_name: string | null;
        supplier_gst: string | null;
      }>(
        `SELECT po.id, po.po_date, po.status, po.total, po.notes,
                sp.name AS supplier_name, sp.gst_no AS supplier_gst
         FROM purchase_orders po
         LEFT JOIN suppliers sp ON sp.id = po.supplier_id
         ${poWhere}
         ORDER BY po.po_date DESC, po.id DESC`,
        poParams
      ),
      query<{ po_id: number; quantity: number; unit: string | null; medicine_name: string | null }>(
        `SELECT pi.po_id, pi.quantity, pi.unit, m.name AS medicine_name
         FROM po_items pi
         JOIN purchase_orders po ON po.id = pi.po_id
         LEFT JOIN medicines m ON m.id = pi.medicine_id
         ${poWhere}`,
        poParams
      ),
      query<{
        id: number;
        sale_id: number;
        sale_date: unknown;
        created_at: unknown;
        reason: string | null;
        refund_amount: number;
        status: string;
        stock_adjusted: number;
        customer_name: string | null;
      }>(
        `SELECT r.id, r.sale_id, s.sale_date, r.created_at, r.reason, r.refund_amount,
                r.status, r.stock_adjusted, c.name AS customer_name
         FROM \`returns\` r
         LEFT JOIN sales s ON s.id = r.sale_id
         LEFT JOIN customers c ON c.id = r.customer_id
         ${retWhere}
         ORDER BY r.id DESC`,
        retParams
      ),
      query<{
        id: number;
        batch_no: string;
        expiry_date: unknown;
        quantity: number;
        packing_type: string | null;
        purchase_price: number;
        mrp: number;
        medicine_name: string | null;
        category: string | null;
        hsn_code: string | null;
        gst_percent: number | null;
        rack_location: string | null;
        supplier_name: string | null;
      }>(
        `SELECT b.id, b.batch_no, b.expiry_date, b.quantity, b.packing_type, b.purchase_price, b.mrp,
                m.name AS medicine_name, m.category, m.hsn_code, m.gst_percent, m.rack_location,
                sp.name AS supplier_name
         FROM batches b
         LEFT JOIN medicines m ON m.id = b.medicine_id
         LEFT JOIN suppliers sp ON sp.id = b.supplier_id
         ORDER BY b.expiry_date ASC, m.name ASC`
      ),
      query<{
        id: number;
        name: string;
        phone: string | null;
        email: string | null;
        orders_count: number;
        total_spent: number;
        last_order: unknown;
      }>(
        `SELECT c.id, c.name, c.phone, c.email,
                COUNT(s.id) AS orders_count,
                COALESCE(SUM(s.grand_total), 0) AS total_spent,
                MAX(s.sale_date) AS last_order
         FROM customers c
         LEFT JOIN sales s ON s.customer_id = c.id ${saleConds.length ? "AND " + saleConds.join(" AND ") : ""}
         GROUP BY c.id, c.name, c.phone, c.email
         ORDER BY total_spent DESC, c.name ASC`,
        saleParams
      ),
      query<{
        id: number;
        name: string;
        contact: string | null;
        phone: string | null;
        email: string | null;
        gst_no: string | null;
        dl_no: string | null;
        po_count: number;
        total_purchased: number;
      }>(
        `SELECT sp.id, sp.name, sp.contact, sp.phone, sp.email, sp.gst_no, sp.dl_no,
                COUNT(po.id) AS po_count,
                COALESCE(SUM(CASE WHEN po.status = 'received' THEN po.total ELSE 0 END), 0) AS total_purchased
         FROM suppliers sp
         LEFT JOIN purchase_orders po ON po.supplier_id = sp.id ${poConds.length ? "AND " + poConds.join(" AND ") : ""}
         GROUP BY sp.id, sp.name, sp.contact, sp.phone, sp.email, sp.gst_no, sp.dl_no
         ORDER BY total_purchased DESC, sp.name ASC`,
        poParams
      ),
    ]);

  const storeGst = String(storeRow?.store_gst || "").trim().toUpperCase();
  const gstinValid = isValidGstin(storeGst);
  const stateCode = /^\d{2}/.test(storeGst) ? storeGst.slice(0, 2) : "16";
  const lowQty = Number(storeRow?.low_qty ?? 10);
  const expiryDays = Number(storeRow?.expiry_days ?? 90);

  // Group raw sale items by sale_id to compute exact discount-adjusted taxable/CGST/SGST
  const itemsBySale = new Map<number, typeof rawSaleItems>();
  for (const it of rawSaleItems) {
    const arr = itemsBySale.get(it.sale_id) || [];
    arr.push(it);
    itemsBySale.set(it.sale_id, arr);
  }

  const itemizedSales: ItemizedSaleRow[] = [];
  const salesRegister: SalesRegisterRow[] = [];

  const slabMap = new Map<
    number,
    { invoices: Set<number>; units: number; gross: number; discount: number; taxable: number; cgst: number; sgst: number; totalGst: number; net: number }
  >();
  const hsnMap = new Map<
    string,
    { hsn_code: string; desc: string; uqc: string; rate: number; qty: number; totalVal: number; taxable: number; cgst: number; sgst: number; totalTax: number }
  >();
  const topMedMap = new Map<
    number,
    { medicine_id: number; name: string; category: string; hsn_code: string; gst_percent: number; units: number; revenue: number; taxable: number; gst: number; cost: number }
  >();
  const catMap = new Map<string, { units: number; revenue: number }>();
  const dayMap = new Map<string, { invoices: number; revenue: number; gst: number; discount: number; returns: number }>();
  const monthMap = new Map<
    string,
    { cnt: number; units: number; gross: number; discount: number; returns: number; taxable: number; cgst: number; sgst: number; gst: number; revenue: number; cost: number }
  >();
  const payMap = new Map<string, { cnt: number; total: number }>();

  let totalUnitsSold = 0;
  let totalGrossSales = 0;
  let totalDiscounts = 0;
  let totalRevenue = 0;
  let totalTaxable = 0;
  let totalCgst = 0;
  let totalSgst = 0;
  let totalGst = 0;
  let totalCogs = 0;

  for (const s of rawSales) {
    const sDate = toIsoDate(s.sale_date);
    const invCode = formatInvoiceNo(s.id, sDate);
    const sItems = itemsBySale.get(s.id) || [];
    const grand = round2(Number(s.grand_total || 0));
    const disc = round2(Number(s.discount_amount || 0));
    const grossSum = sItems.length > 0 ? round2(sItems.reduce((acc, x) => acc + Number(x.price || 0), 0)) : round2(grand + disc);
    const netFactor = grossSum > 0 ? Math.max(0, (grossSum - disc) / grossSum) : 1;

    let invTaxable = 0;
    let invCgst = 0;
    let invSgst = 0;
    let invGst = 0;
    let invCost = 0;
    let invUnits = 0;

    if (sItems.length > 0) {
      for (const it of sItems) {
        const qty = Number(it.quantity || 0);
        const grossAmt = round2(Number(it.price || 0));
        const netAmt = round2(grossAmt * netFactor);
        const discShare = round2(grossAmt - netAmt);
        const rate = round2(Number(it.gst_percent ?? 12));
        const taxVal = round2(netAmt / (1 + rate / 100));
        const lineGst = round2(netAmt - taxVal);
        const { cgst, sgst } = splitGst(lineGst);
        const unitCost = round2(Number(it.purchase_price || 0));
        const lineCost = round2(unitCost * qty);
        const lineProfit = round2(taxVal - lineCost);
        const hsn = String(it.hsn_code || "3004").trim() || "3004";
        const uqc = mapUqc(it.packing_type);
        const medName = it.medicine_name || `Medicine #${it.medicine_id}`;
        const category = it.category || "General";

        itemizedSales.push({
          sale_id: s.id,
          invoice_no: invCode,
          sale_date: sDate,
          customer_name: s.customer_name || "Walk-in Customer",
          medicine_name: medName,
          category,
          batch_no: it.batch_no || "",
          hsn_code: hsn,
          uqc,
          gst_percent: rate,
          quantity: qty,
          mrp: round2(Number(it.mrp || 0)),
          gross_amount: grossAmt,
          discount_share: discShare,
          net_amount: netAmt,
          taxable_value: taxVal,
          cgst,
          sgst,
          total_gst: lineGst,
          unit_cost: unitCost,
          line_cost: lineCost,
          line_profit: lineProfit,
        });

        invTaxable += taxVal;
        invCgst += cgst;
        invSgst += sgst;
        invGst += lineGst;
        invCost += lineCost;
        invUnits += qty;

        // Slab bucket
        const slab = slabMap.get(rate) || {
          invoices: new Set<number>(),
          units: 0,
          gross: 0,
          discount: 0,
          taxable: 0,
          cgst: 0,
          sgst: 0,
          totalGst: 0,
          net: 0,
        };
        slab.invoices.add(s.id);
        slab.units += qty;
        slab.gross += grossAmt;
        slab.discount += discShare;
        slab.taxable += taxVal;
        slab.cgst += cgst;
        slab.sgst += sgst;
        slab.totalGst += lineGst;
        slab.net += netAmt;
        slabMap.set(rate, slab);

        // HSN bucket (grouped by hsn_code + rate + uqc per GSTN Table 12 rules)
        const hsnKey = `${hsn}|${rate}|${uqc}`;
        const hEntry = hsnMap.get(hsnKey) || {
          hsn_code: hsn,
          desc: hsn === "3004" ? "Pharmaceutical Medicaments" : medName,
          uqc,
          rate,
          qty: 0,
          totalVal: 0,
          taxable: 0,
          cgst: 0,
          sgst: 0,
          totalTax: 0,
        };
        hEntry.qty += qty;
        hEntry.totalVal += netAmt;
        hEntry.taxable += taxVal;
        hEntry.cgst += cgst;
        hEntry.sgst += sgst;
        hEntry.totalTax += lineGst;
        hsnMap.set(hsnKey, hEntry);

        // Top Medicine bucket
        const tm = topMedMap.get(it.medicine_id) || {
          medicine_id: it.medicine_id,
          name: medName,
          category,
          hsn_code: hsn,
          gst_percent: rate,
          units: 0,
          revenue: 0,
          taxable: 0,
          gst: 0,
          cost: 0,
        };
        tm.units += qty;
        tm.revenue += netAmt;
        tm.taxable += taxVal;
        tm.gst += lineGst;
        tm.cost += lineCost;
        topMedMap.set(it.medicine_id, tm);

        // Category bucket
        const cat = catMap.get(category) || { units: 0, revenue: 0 };
        cat.units += qty;
        cat.revenue += netAmt;
        catMap.set(category, cat);
      }
    } else {
      // Fallback when no sales_items rows exist
      invTaxable = round2(Number(s.total_amount || 0));
      invGst = round2(Number(s.gst_amount || 0));
      const sp = splitGst(invGst);
      invCgst = sp.cgst;
      invSgst = sp.sgst;
    }

    invTaxable = round2(invTaxable);
    invCgst = round2(invCgst);
    invSgst = round2(invSgst);
    invGst = round2(invGst);
    invCost = round2(invCost);
    const invProfit = round2(invTaxable - invCost);

    salesRegister.push({
      id: s.id,
      invoice_no: invCode,
      sale_date: sDate,
      customer_name: s.customer_name || "Walk-in Customer",
      customer_phone: s.customer_phone || "",
      customer_email: s.customer_email || "",
      payment_method: (s.payment_method || "cash").toUpperCase(),
      upi_ref: s.upi_ref || "",
      items_count: invUnits,
      gross_total: grossSum,
      discount_amount: disc,
      taxable_value: invTaxable,
      cgst: invCgst,
      sgst: invSgst,
      total_gst: invGst,
      grand_total: grand,
      cost_value: invCost,
      profit: invProfit,
    });

    totalUnitsSold += invUnits;
    totalGrossSales += grossSum;
    totalDiscounts += disc;
    totalRevenue += grand;
    totalTaxable += invTaxable;
    totalCgst += invCgst;
    totalSgst += invSgst;
    totalGst += invGst;
    totalCogs += invCost;

    // Daily trend
    if (sDate) {
      const dt = dayMap.get(sDate) || { invoices: 0, revenue: 0, gst: 0, discount: 0, returns: 0 };
      dt.invoices += 1;
      dt.revenue += grand;
      dt.gst += invGst;
      dt.discount += disc;
      dayMap.set(sDate, dt);
    }

    // Monthly bucket
    const ym = sDate ? sDate.slice(0, 7) : "Unknown";
    const mo = monthMap.get(ym) || {
      cnt: 0,
      units: 0,
      gross: 0,
      discount: 0,
      returns: 0,
      taxable: 0,
      cgst: 0,
      sgst: 0,
      gst: 0,
      revenue: 0,
      cost: 0,
    };
    mo.cnt += 1;
    mo.units += invUnits;
    mo.gross += grossSum;
    mo.discount += disc;
    mo.taxable += invTaxable;
    mo.cgst += invCgst;
    mo.sgst += invSgst;
    mo.gst += invGst;
    mo.revenue += grand;
    mo.cost += invCost;
    monthMap.set(ym, mo);

    // Payment bucket
    const pm = (s.payment_method || "cash").toLowerCase();
    const pRec = payMap.get(pm) || { cnt: 0, total: 0 };
    pRec.cnt += 1;
    pRec.total += grand;
    payMap.set(pm, pRec);
  }

  // Returns register
  let totalReturnsAmount = 0;
  let pendingReturnsCount = 0;
  const returnsRegister: ReturnRow[] = rawReturns.map((r) => {
    const rDate = toIsoDate(r.created_at);
    const sDate = toIsoDate(r.sale_date);
    const refund = round2(Number(r.refund_amount || 0));
    if (r.status === "processed") {
      totalReturnsAmount += refund;
      if (rDate) {
        const dt = dayMap.get(rDate) || { invoices: 0, revenue: 0, gst: 0, discount: 0, returns: 0 };
        dt.returns += refund;
        dayMap.set(rDate, dt);
        const ym = rDate.slice(0, 7);
        const mo = monthMap.get(ym);
        if (mo) mo.returns += refund;
      }
    } else if (r.status === "pending") {
      pendingReturnsCount += 1;
    }
    return {
      id: r.id,
      ret_no: `RET-${String(r.id).padStart(4, "0")}`,
      sale_id: r.sale_id,
      invoice_no: formatInvoiceNo(r.sale_id, sDate || rDate),
      return_date: rDate,
      customer_name: r.customer_name || "Walk-in Customer",
      reason: r.reason || "",
      refund_amount: refund,
      status: r.status,
      stock_adjusted: Boolean(r.stock_adjusted),
    };
  });

  // Purchase orders register
  const poItemsMap = new Map<number, { summary: string[]; qty: number }>();
  for (const pi of rawPoItems) {
    const rec = poItemsMap.get(pi.po_id) || { summary: [], qty: 0 };
    rec.summary.push(`${pi.medicine_name || "Item"} (${pi.quantity} ${pi.unit || "Strip"})`);
    rec.qty += Number(pi.quantity || 0);
    poItemsMap.set(pi.po_id, rec);
  }
  let purchaseTotal = 0;
  let purchaseReceivedCount = 0;
  const purchases: PurchaseRow[] = rawPos.map((po) => {
    const tot = round2(Number(po.total || 0));
    if (po.status === "received") {
      purchaseTotal += tot;
      purchaseReceivedCount += 1;
    }
    const pi = poItemsMap.get(po.id);
    return {
      id: po.id,
      po_no: `PO-${String(po.id).padStart(5, "0")}`,
      po_date: toIsoDate(po.po_date),
      supplier_name: po.supplier_name || "—",
      supplier_gst: po.supplier_gst || "",
      status: po.status,
      items_summary: pi ? pi.summary.join(", ") : "",
      items_qty: pi ? pi.qty : 0,
      total: tot,
      notes: po.notes || "",
    };
  });

  // Inventory valuation
  const nowMs = Date.now();
  let activeBatches = 0;
  let activeStockUnits = 0;
  let stockCostValue = 0;
  let stockMrpValue = 0;
  let expiringSoonCount = 0;
  let expiredCount = 0;
  let lowStockCount = 0;

  const inventory: InventoryRow[] = rawInventory.map((b) => {
    const expStr = toIsoDate(b.expiry_date);
    const dLeft = expStr ? Math.ceil((new Date(`${expStr}T00:00:00`).getTime() - nowMs) / 86400000) : 9999;
    const qty = Number(b.quantity || 0);
    const pp = round2(Number(b.purchase_price || 0));
    const mrp = round2(Number(b.mrp || 0));
    const costVal = round2(qty * pp);
    const mrpVal = round2(qty * mrp);

    let status: InventoryRow["status"] = "Healthy";
    if (qty <= 0) status = "Out of Stock";
    else if (expStr && dLeft < 0) {
      status = "Expired";
      expiredCount += 1;
    } else if (expStr && dLeft <= expiryDays) {
      status = "Expiring Soon";
      expiringSoonCount += 1;
    } else if (qty <= lowQty) {
      status = "Low Stock";
      lowStockCount += 1;
    }

    if (qty > 0 && dLeft >= 0) {
      activeBatches += 1;
      activeStockUnits += qty;
      stockCostValue += costVal;
      stockMrpValue += mrpVal;
    }

    return {
      id: b.id,
      medicine_name: b.medicine_name || "Unknown",
      category: b.category || "General",
      hsn_code: b.hsn_code || "3004",
      gst_percent: round2(Number(b.gst_percent ?? 12)),
      batch_no: b.batch_no,
      expiry_date: expStr,
      days_left: expStr ? dLeft : 0,
      quantity: qty,
      packing_type: b.packing_type || "Strip",
      purchase_price: pp,
      mrp,
      cost_value: costVal,
      mrp_value: mrpVal,
      supplier_name: b.supplier_name || "—",
      rack_location: b.rack_location || "—",
      status,
    };
  });

  const gstSlabs: GstSlabRow[] = Array.from(slabMap.entries())
    .sort((a, b) => a[0] - b[0])
    .map(([rate, v]) => ({
      rate,
      invoices_count: v.invoices.size,
      units: v.units,
      gross_value: round2(v.gross),
      discount_value: round2(v.discount),
      taxable_value: round2(v.taxable),
      cgst: round2(v.cgst),
      sgst: round2(v.sgst),
      total_gst: round2(v.totalGst),
      net_value: round2(v.net),
    }));

  const hsnSummary: HsnRow[] = Array.from(hsnMap.values())
    .sort((a, b) => a.hsn_code.localeCompare(b.hsn_code) || a.rate - b.rate)
    .map((h) => ({
      hsn_code: h.hsn_code,
      description: h.desc,
      uqc: h.uqc,
      rate: h.rate,
      qty: h.qty,
      total_value: round2(h.totalVal),
      taxable_value: round2(h.taxable),
      cgst: round2(h.cgst),
      sgst: round2(h.sgst),
      igst: 0,
      cess: 0,
      total_tax: round2(h.totalTax),
    }));

  const topMeds: TopMedRow[] = Array.from(topMedMap.values())
    .sort((a, b) => b.revenue - a.revenue || b.units - a.units)
    .slice(0, 25)
    .map((m) => {
      const profit = round2(m.taxable - m.cost);
      const margin = m.taxable > 0 ? round2((profit / m.taxable) * 100) : 0;
      return {
        medicine_id: m.medicine_id,
        name: m.name,
        category: m.category,
        hsn_code: m.hsn_code,
        gst_percent: m.gst_percent,
        units: m.units,
        revenue: round2(m.revenue),
        taxable: round2(m.taxable),
        gst: round2(m.gst),
        cost: round2(m.cost),
        profit,
        margin_pct: margin,
      };
    });

  const catRevTotal = Array.from(catMap.values()).reduce((s, c) => s + c.revenue, 0);
  const categoryBreakdown: CategoryRow[] = Array.from(catMap.entries())
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .map(([category, c]) => ({
      category,
      units: c.units,
      revenue: round2(c.revenue),
      share_pct: catRevTotal > 0 ? round2((c.revenue / catRevTotal) * 100) : 0,
    }));

  const dailyTrend: DailyTrendRow[] = Array.from(dayMap.entries())
    .sort((a, b) => a[0].localeCompare(b[0]))
    .map(([date, d]) => ({
      date,
      invoices: d.invoices,
      revenue: round2(d.revenue),
      gst: round2(d.gst),
      discount: round2(d.discount),
      returns: round2(d.returns),
      net_revenue: round2(d.revenue - d.returns),
    }));

  const monthly: MonthlyRow[] = Array.from(monthMap.entries())
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([month, m]) => ({
      month,
      cnt: m.cnt,
      units: m.units,
      gross_revenue: round2(m.gross),
      discount: round2(m.discount),
      returns: round2(m.returns),
      taxable: round2(m.taxable),
      cgst: round2(m.cgst),
      sgst: round2(m.sgst),
      gst: round2(m.gst),
      revenue: round2(m.revenue),
      net_revenue: round2(m.revenue - m.returns),
      cost: round2(m.cost),
      profit: round2(m.taxable - m.cost),
    }));

  const paymentBreakdown: PaymentRow[] = Array.from(payMap.entries())
    .sort((a, b) => b[1].total - a[1].total)
    .map(([payment_method, p]) => ({
      payment_method,
      cnt: p.cnt,
      total: round2(p.total),
      share_pct: totalRevenue > 0 ? round2((p.total / totalRevenue) * 100) : 0,
    }));

  const customers: CustomerRow[] = rawCustomers.map((c) => ({
    id: c.id,
    name: c.name,
    phone: c.phone || "",
    email: c.email || "",
    orders_count: Number(c.orders_count || 0),
    total_spent: round2(Number(c.total_spent || 0)),
    last_order: toIsoDate(c.last_order),
  }));

  const suppliers: SupplierRow[] = rawSuppliers.map((sp) => ({
    id: sp.id,
    name: sp.name,
    contact: sp.contact || "",
    phone: sp.phone || "",
    email: sp.email || "",
    gst_no: sp.gst_no || "",
    dl_no: sp.dl_no || "",
    po_count: Number(sp.po_count || 0),
    total_purchased: round2(Number(sp.total_purchased || 0)),
  }));

  const netRevenue = round2(totalRevenue - totalReturnsAmount);
  const estimatedProfit = round2(totalTaxable - totalCogs);
  const profitMarginPct = totalTaxable > 0 ? round2((estimatedProfit / totalTaxable) * 100) : 0;
  const avgBillValue = rawSales.length > 0 ? round2(totalRevenue / rawSales.length) : 0;
  const latestSaleDate = salesRegister.length > 0 ? salesRegister[salesRegister.length - 1].sale_date : "";
  const filingPeriod = computeFilingPeriod(from, to, latestSaleDate);
  const periodLabel = isAllTime
    ? "All Time"
    : from && to
    ? `${humanDate(from)} – ${humanDate(to)}`
    : from
    ? `From ${humanDate(from)}`
    : `Up to ${humanDate(to)}`;

  const firstInv = salesRegister.length > 0 ? salesRegister[0].invoice_no : "";
  const lastInv = salesRegister.length > 0 ? salesRegister[salesRegister.length - 1].invoice_no : "";

  return {
    meta: {
      store_name: storeRow?.store_name || "Mediqora Remedies",
      store_address: storeRow?.store_address || "",
      store_phone: storeRow?.store_phone || "",
      store_email: storeRow?.store_email || "",
      store_gst: storeGst,
      gstin_valid: gstinValid,
      store_dl: storeRow?.store_dl || "",
      state_code: stateCode,
      from,
      to,
      is_all_time: isAllTime,
      period_label: periodLabel,
      filing_period: filingPeriod,
      generated_at: new Date().toISOString(),
    },
    kpis: {
      invoices_count: rawSales.length,
      units_sold: totalUnitsSold,
      gross_sales: round2(totalGrossSales),
      discounts: round2(totalDiscounts),
      revenue: round2(totalRevenue),
      returns_count: returnsRegister.filter((r) => r.status === "processed").length,
      returns_pending_count: pendingReturnsCount,
      returns_amount: round2(totalReturnsAmount),
      net_revenue: netRevenue,
      taxable_value: round2(totalTaxable),
      cgst: round2(totalCgst),
      sgst: round2(totalSgst),
      total_gst: round2(totalGst),
      purchase_orders_count: purchases.length,
      purchase_received_count: purchaseReceivedCount,
      purchase_total: round2(purchaseTotal),
      cogs: round2(totalCogs),
      estimated_profit: estimatedProfit,
      profit_margin_pct: profitMarginPct,
      avg_bill_value: avgBillValue,
      active_batches: activeBatches,
      active_stock_units: activeStockUnits,
      stock_cost_value: round2(stockCostValue),
      stock_mrp_value: round2(stockMrpValue),
      expiring_soon_count: expiringSoonCount,
      expired_count: expiredCount,
      low_stock_count: lowStockCount,
    },
    dailyTrend,
    monthly,
    paymentBreakdown,
    gstSlabs,
    hsnSummary,
    topMeds,
    categoryBreakdown,
    salesRegister: [...salesRegister].reverse(),
    itemizedSales,
    purchases,
    returnsRegister,
    inventory,
    customers,
    suppliers,
    docIssue: {
      from_invoice: firstInv,
      to_invoice: lastInv,
      total_issued: salesRegister.length,
      cancelled: 0,
      net_issued: salesRegister.length,
    },
  };
}

/**
 * Clean, strict GSTN GSTR-1 Offline Tool compatible JSON payload.
 * Uses Table 7 (b2cs), Table 12 (hsn), and Table 13 (doc_issue).
 */
export function buildGstr1Json(data: FullReportData) {
  const b2cs = data.gstSlabs.map((slab) => ({
    sply_ty: "INTRA",
    rt: slab.rate,
    typ: "OE",
    pos: data.meta.state_code,
    txval: round2(slab.taxable_value),
    camt: round2(slab.cgst),
    samt: round2(slab.sgst),
    csamt: 0,
  }));

  const hsnData = data.hsnSummary.map((h, idx) => ({
    num: idx + 1,
    hsn_sc: h.hsn_code,
    desc: h.description.slice(0, 30),
    uqc: h.uqc,
    qty: round2(h.qty),
    rt: h.rate,
    txval: round2(h.taxable_value),
    iamt: 0,
    camt: round2(h.cgst),
    samt: round2(h.sgst),
    csamt: 0,
  }));

  const payload: Record<string, unknown> = {
    gstin: data.meta.store_gst || "UNREGISTERED",
    fp: data.meta.filing_period,
    version: "GST3.1.6",
    hash: "hash",
    b2cs,
    hsn: { data: hsnData },
  };

  if (data.docIssue.total_issued > 0) {
    payload.doc_issue = {
      doc_det: [
        {
          doc_num: 1,
          docs: [
            {
              num: 1,
              from: data.docIssue.from_invoice,
              to: data.docIssue.to_invoice,
              totnum: data.docIssue.total_issued,
              cancel: data.docIssue.cancelled,
              net_issue: data.docIssue.net_issued,
            },
          ],
        },
      ],
    };
  }

  return payload;
}

/**
 * Neat, human- and CA-readable complete GST & Financial Audit JSON.
 */
export function buildAuditGstJson(data: FullReportData) {
  return {
    report_info: {
      business_name: data.meta.store_name,
      gstin: data.meta.store_gst || null,
      gstin_format_valid: data.meta.gstin_valid,
      drug_licence_no: data.meta.store_dl || null,
      state_code: data.meta.state_code,
      address: data.meta.store_address || null,
      phone: data.meta.store_phone || null,
      email: data.meta.store_email || null,
      period: data.meta.period_label,
      from_date: data.meta.from || null,
      to_date: data.meta.to || null,
      filing_period_mmyyyy: data.meta.filing_period,
      currency: "INR",
      generated_at: data.meta.generated_at,
    },
    financial_summary: {
      total_invoices: data.kpis.invoices_count,
      total_units_sold: data.kpis.units_sold,
      gross_sales_incl_gst: data.kpis.gross_sales,
      total_discounts: data.kpis.discounts,
      sales_revenue_after_discount: data.kpis.revenue,
      processed_returns_count: data.kpis.returns_count,
      processed_returns_amount: data.kpis.returns_amount,
      net_revenue: data.kpis.net_revenue,
      total_taxable_value: data.kpis.taxable_value,
      total_cgst: data.kpis.cgst,
      total_sgst: data.kpis.sgst,
      total_igst: 0,
      total_output_gst: data.kpis.total_gst,
      purchases_received_count: data.kpis.purchase_received_count,
      purchases_total: data.kpis.purchase_total,
      cost_of_goods_sold: data.kpis.cogs,
      estimated_gross_profit: data.kpis.estimated_profit,
      profit_margin_percent: data.kpis.profit_margin_pct,
    },
    gstr1_summary: {
      b2cs: data.gstSlabs.map((s) => ({
        supply_type: "INTRA",
        place_of_supply: data.meta.state_code,
        gst_rate_percent: s.rate,
        invoices: s.invoices_count,
        units: s.units,
        taxable_value: s.taxable_value,
        cgst: s.cgst,
        sgst: s.sgst,
        igst: 0,
        total_gst: s.total_gst,
        gross_value_before_discount: s.gross_value,
        discount_value: s.discount_value,
        net_invoice_value: s.net_value,
      })),
      hsn_table_12: data.hsnSummary,
      documents_issued_table_13: data.docIssue,
    },
    payment_modes: data.paymentBreakdown,
    monthly_summary: data.monthly,
    invoices: [...data.salesRegister].reverse().map((s) => ({
      invoice_no: s.invoice_no,
      date: s.sale_date,
      customer_name: s.customer_name,
      customer_phone: s.customer_phone || null,
      payment_method: s.payment_method,
      upi_ref: s.upi_ref || null,
      items_qty: s.items_count,
      gross_amount: s.gross_total,
      discount: s.discount_amount,
      taxable_value: s.taxable_value,
      cgst: s.cgst,
      sgst: s.sgst,
      total_gst: s.total_gst,
      grand_total: s.grand_total,
    })),
    returns: data.returnsRegister,
    purchases: data.purchases,
    gstr1_portal_payload: buildGstr1Json(data),
  };
}
