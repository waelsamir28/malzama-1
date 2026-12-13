/**
 * MALZAMA Pricing Engine
 * محرك تسعير مستقل وقابل للاختبار: الورق + الطباعة + التجليد + الهالك + الخصم + التقريب.
 */

export type RoundingMode = "none" | "0.25" | "0.5" | "1";

export interface PricingConfig {
  paperPrice: number;
  printBwPrice: number;
  printColorPrice: number;
  bindingPrice: number;
  coverPrice: number;
  wastagePercent: number;
  discountPercent: number;
  rounding: RoundingMode;
}

export interface PricingInput {
  pages: number;
  copies?: number;
  sides?: "single" | "double";
  colorMode?: "bw" | "color";
  binding?: boolean;
  cover?: boolean;
  manualDiscount?: number;
}

export interface PricingBreakdown {
  pages: number;
  copies: number;
  sides: "single" | "double";
  colorMode: "bw" | "color";
  sheets: number;
  printCost: number;
  paperCost: number;
  bindingCost: number;
  coverCost: number;
  wastage: number;
  subtotal: number;
  discount: number;
  total: number;
  rounding: RoundingMode;
}

export const defaultPricing: PricingConfig = {
  paperPrice: 0.9,
  printBwPrice: 0.35,
  printColorPrice: 1.5,
  bindingPrice: 7,
  coverPrice: 4,
  wastagePercent: 3,
  discountPercent: 0,
  rounding: "0.25",
};

export function roundPrice(value: number, mode: RoundingMode = "0.25"): number {
  if (!Number.isFinite(value)) return 0;
  if (mode === "none") return Math.round(value * 100) / 100;
  let step = 1;
  if (mode === "0.25") step = 0.25;
  else if (mode === "0.5") step = 0.5;
  return Math.round(value / step) * step;
}

/** عدد الأوراق: الوجهان = تقريب عدد الصفحات ÷ 2 لأعلى */
export function sheetsFor(pages: number, sides: "single" | "double" = "double", copies = 1): number {
  const safePages = Math.max(0, Math.floor(pages || 0));
  const perCopy = sides === "double" ? Math.ceil(safePages / 2) : safePages;
  return perCopy * Math.max(1, copies);
}

export function calculatePrice(
  input: PricingInput,
  config: PricingConfig = defaultPricing,
): PricingBreakdown {
  const pages = Math.max(0, Math.floor(input.pages || 0));
  const copies = Math.max(1, Math.floor(input.copies || 1));
  const sides = input.sides ?? "double";
  const colorMode = input.colorMode ?? "bw";
  const sheets = sheetsFor(pages, sides, copies);

  const pricePerSheet = config.paperPrice + (colorMode === "color" ? config.printColorPrice : config.printBwPrice);
  const printAndPaper = sheets * pricePerSheet;
  const printCost = sheets * (colorMode === "color" ? config.printColorPrice : config.printBwPrice);
  const paperCost = sheets * config.paperPrice;
  const bindingCost = input.binding === false ? 0 : config.bindingPrice * copies;
  const coverCost = input.cover === false ? 0 : config.coverPrice * copies;
  const wastage = ((printAndPaper + bindingCost + coverCost) * (config.wastagePercent || 0)) / 100;
  const gross = printAndPaper + bindingCost + coverCost + wastage;
  const percentDiscount = (gross * (config.discountPercent || 0)) / 100;
  const discount = (input.manualDiscount ?? 0) + percentDiscount;
  const net = Math.max(0, gross - discount);
  const total = roundPrice(net, config.rounding);

  return {
    pages,
    copies,
    sides,
    colorMode,
    sheets,
    printCost: round2(printCost),
    paperCost: round2(paperCost),
    bindingCost: round2(bindingCost),
    coverCost: round2(coverCost),
    wastage: round2(wastage),
    subtotal: round2(gross),
    discount: round2(discount),
    total,
    rounding: config.rounding,
  };
}

function round2(n: number) {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/** التحقق من صحة نطاقات التقسيم: لا تداخل ولا فقد صفحات */
export function validateRanges(
  ranges: { fromPage: number; toPage: number }[],
  totalPages: number,
): { ok: boolean; errors: string[]; uncovered: number[] } {
  const errors: string[] = [];
  const covered = new Set<number>();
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
