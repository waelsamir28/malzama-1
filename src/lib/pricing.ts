/* محرك التسعير — نسخة v2:
   سعر الصفحة (أبيض/أسود أو لون) + نوع التجليد لكل سطر (بدون غلاف/ورق/هالك).
   الخصم والتقريب كما كانا. */

export type RoundingMode = "none" | "0.25" | "0.5" | "1";

/** العميل يختار نوع تجليد واحد لكل طبعة: بدون، غلاف+تدبيس، أو تكعيب سلك. */
export type BindingType = "none" | "cover_staple" | "spiral";

export const BINDING_TYPES: { value: BindingType; label: string }[] = [
  { value: "none", label: "بدون تجليد" },
  { value: "cover_staple", label: "غلاف + تدبيس" },
  { value: "spiral", label: "تكعيب سلك" },
];

export function bindingLabel(value: string): string {
  return BINDING_TYPES.find((item) => item.value === value)?.label ?? "بدون تجليد";
}

export interface PricingConfig {
  printBwPrice: number;
  printColorPrice: number;
  coverStaplePrice: number;
  spiralPrice: number;
  discountPercent: number;
  rounding: RoundingMode;
}

export interface PricingInput {
  pages: number;
  copies?: number;
  colorMode?: "bw" | "color";
  binding?: BindingType;
  /** خصم يدوي (جنيه) يُضاف إلى الخصم النسبي */
  manualDiscount?: number;
}

export interface PricingBreakdown {
  pages: number;
  copies: number;
  /** أوراق الطباعة (تقريب للأعلى للوجهين) — للاستهلاك من المخزون */
  sheets: number;
  printCost: number;
  bindingCost: number;
  subtotal: number;
  discount: number;
  total: number;
}

export function bindingPrice(config: PricingConfig, binding: BindingType): number {
  if (binding === "cover_staple") return config.coverStaplePrice;
  if (binding === "spiral") return config.spiralPrice;
  return 0;
}

export function applyRounding(value: number, mode: RoundingMode): number {
  if (mode === "none") return value;
  const step = Number(mode);
  if (!step) return value;
  return Math.round(value / step) * step;
}

export function roundTo(value: number, decimals = 2): number {
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

export function sheetsFor(pages: number, sides: "double" | "single" = "double"): number {
  const safe = Math.max(0, Math.ceil(pages));
  return sides === "double" ? Math.ceil(safe / 2) : safe;
}

export function calculatePrice(input: PricingInput, config: PricingConfig): PricingBreakdown {
  const copies = Math.max(1, input.copies ?? 1);
  const pages = Math.max(0, input.pages);
  const colorMode = input.colorMode ?? "bw";
  const binding = input.binding ?? "none";
  const sheets = sheetsFor(pages);

  const pricePerPage = colorMode === "color" ? config.printColorPrice : config.printBwPrice;
  const printCost = roundTo(pages * copies * pricePerPage);
  const bindingCost = roundTo(copies * bindingPrice(config, binding));

  const subtotal = roundTo(printCost + bindingCost);
  const discount = roundTo(
    subtotal * (config.discountPercent / 100) + (input.manualDiscount ?? 0),
  );
  const total = roundTo(applyRounding(subtotal - discount, config.rounding));

  return { pages, copies, sheets, printCost, bindingCost, subtotal, discount, total };
}

/** التحقق من صحة نطاقات التقسيم: لا تداخل ولا فقد صفحات */
export function validateRanges(
  ranges: { fromPage: number; toPage: number }[],
  totalPages: number,
): { ok: boolean; errors: string[]; uncovered: number[] } {
  const errors: string[] = [];
  const covered = new Set<number>();
  if (!ranges.length) errors.push("أضف نطاق واحد على الأقل");
  ranges.forEach((range, index) => {
    if (!range.fromPage || !range.toPage || range.fromPage < 1) {
      errors.push(`الجزء ${index + 1}: بداية غير صحيحة`);
      return;
    }
    if (range.toPage < range.fromPage) {
      errors.push(`الجزء ${index + 1}: النهاية أقل من البداية`);
      return;
    }
    if (totalPages && range.toPage > totalPages) {
      errors.push(`الجزء ${index + 1}: يتجاوز إجمالي الصفحات (${totalPages})`);
    }
    for (let p = range.fromPage; p <= range.toPage; p += 1) {
      if (covered.has(p)) errors.push(`الصفحة ${p} مكررة في أكثر من جزء`);
      covered.add(p);
    }
  });
  const uncovered: number[] = [];
  for (let p = 1; p <= totalPages; p += 1) if (!covered.has(p)) uncovered.push(p);
  return { ok: errors.length === 0, errors: Array.from(new Set(errors)), uncovered };
}
