const numberLocale = "ar-EG-u-nu-latn";

export function egp(value: number, currency = "ج.م"): string {
  const n = Number.isFinite(value) ? value : 0;
  const formatted = n.toLocaleString(numberLocale, {
    minimumFractionDigits: n % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${formatted} ${currency}`;
}

export function arNum(value: number): string {
  return (Number.isFinite(value) ? value : 0).toLocaleString(numberLocale);
}

export function arDate(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString(numberLocale, { year: "numeric", month: "long", day: "numeric" });
}

export function arDateTime(value: Date | string | null | undefined): string {
  if (!value) return "—";
  const date = typeof value === "string" ? new Date(value) : value;
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleString(numberLocale, {
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

export function bookStatusLabel(status: string): { label: string; tone: string } {
  switch (status) {
    case "available":
      return { label: "متاح", tone: "emerald" };
    case "printing":
      return { label: "قيد الطباعة", tone: "amber" };
    case "draft":
      return { label: "مسودة", tone: "slate" };
    case "archived":
      return { label: "مؤرشف", tone: "rose" };
    default:
      return { label: status, tone: "slate" };
  }
}

export const orderStatuses = [
  { value: "new", label: "طلب جديد", tone: "blue" },
  { value: "review", label: "مراجعة", tone: "amber" },
  { value: "printing", label: "قيد الطباعة", tone: "violet" },
  { value: "ready", label: "جاهز للاستلام", tone: "emerald" },
  { value: "delivered", label: "تم التسليم", tone: "slate" },
  { value: "cancelled", label: "ملغي", tone: "rose" },
] as const;

export function orderStatusLabel(status: string) {
  return orderStatuses.find((s) => s.value === status) ?? { value: status, label: status, tone: "slate" };
}

export const printStatuses = [
  { value: "prepared", label: "تم التجهيز", tone: "slate" },
  { value: "opened", label: "مفتوح في Foxit", tone: "amber" },
  { value: "printing", label: "جاري الطباعة", tone: "violet" },
  { value: "confirmed", label: "تأكيد الطباعة", tone: "blue" },
  { value: "completed", label: "مكتمل", tone: "emerald" },
  { value: "failed", label: "فشل", tone: "rose" },
  { value: "cancelled", label: "ملغي", tone: "slate" },
] as const;

export function printStatusLabel(status: string) {
  return printStatuses.find((s) => s.value === status) ?? { value: status, label: status, tone: "slate" };
}

export function invoiceStatusLabel(status: string) {
  switch (status) {
    case "paid":
      return { label: "مدفوعة", tone: "emerald" };
    case "partial":
      return { label: "مدفوعة جزئياً", tone: "amber" };
    case "unpaid":
      return { label: "آجلة", tone: "rose" };
    default:
      return { label: status, tone: "slate" };
  }
}

export function initials(name: string): string {
  const clean = (name || "").replace(/^(م|أ|د)\/\s*/, "").trim();
  const parts = clean.split(/\s+/).filter(Boolean);
  if (!parts.length) return "؟";
  return parts.slice(0, 2).map((p) => p[0]).join("");
}
