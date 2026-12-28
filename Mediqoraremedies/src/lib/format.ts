export function money(v: number | string | null | undefined): string {
  const num = Number(v ?? 0);
  return "\u20B9" + num.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function dateF(d: string | null | undefined): string {
  if (!d) return "\u2014";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return String(d);
  return dt.toLocaleDateString("en-IN", { day: "2-digit", month: "short", year: "numeric" });
}

export function dateTimeF(d: string | null | undefined): string {
  if (!d) return "\u2014";
  const dt = new Date(d);
  if (isNaN(dt.getTime())) return String(d);
  return dt.toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}

export function daysLeft(exp: string | null | undefined): number {
  if (!exp) return 0;
  return Math.ceil((new Date(exp).getTime() - Date.now()) / 86400000);
}

export function invNo(id: number): string {
  const yr = new Date().getFullYear();
  return `MQR-${yr}-${String(id).padStart(5, "0")}`;
}

export function poNo(id: number): string {
  return `PO-${String(id).padStart(5, "0")}`;
}

export function withBase(path: string): string {
  const base = process.env.NEXT_PUBLIC_BASE_PATH || "";
  return `${base}${path.startsWith("/") ? path : "/" + path}`;
}
