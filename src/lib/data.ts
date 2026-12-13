import { db } from "@/db";
import {
  activities,
  backups,
  books,
  bookParts,
  basketItems,
  customers,
  grades,
  inventoryItems,
  invoiceItems,
  invoices,
  orderItems,
  orders,
  pdfDocuments,
  pdfSegments,
  printJobs,
  settings,
  stages,
  stockMovements,
  subjects,
  suppliers,
  teachers,
  type Settings,
} from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { calculatePrice, type PricingBreakdown, type PricingConfig } from "@/lib/pricing";
import { and, asc, desc, eq, sql } from "drizzle-orm";

/** بداية اليوم بالتوقيت المحلي (ميلي ثانية) — محاكاة current_date في SQL. */
function startOfTodayMs(): number {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** تاريخ اليوم بصيغة YYYY-MM-DD بالتوقيت المحلي. */
function todayIsoDate(): string {
  const d = new Date();
  const month = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${d.getFullYear()}-${month}-${day}`;
}

export async function getSettings(): Promise<Settings> {
  await ensureSeeded();
  const rows = await db.select().from(settings).limit(1);
  if (rows.length) return rows[0];
  const inserted = await db.insert(settings).values({}).returning();
  return inserted[0];
}

export function pricingFromSettings(s: Settings): PricingConfig {
  return {
    paperPrice: s.paperPrice,
    printBwPrice: s.printBwPrice,
    printColorPrice: s.printColorPrice,
    bindingPrice: s.bindingPrice,
    coverPrice: s.coverPrice,
    wastagePercent: s.wastagePercent,
    discountPercent: s.discountPercent,
    rounding: (["none", "0.25", "0.5", "1"].includes(s.rounding) ? s.rounding : "0.25") as PricingConfig["rounding"],
  };
}

export interface LibraryPart {
  id: number;
  partNumber: number;
  title: string;
  fromPage: number;
  toPage: number;
  pages: number;
  price: number;
}

export interface LibraryBook {
  id: number;
  title: string;
  description: string | null;
  pages: number;
  price: number;
  status: string;
  favorite: boolean;
  coverColor: string;
  coverAccent: string;
  coverStyle: string;
  printCount: number;
  printNotes: string | null;
  createdAt: Date;
  teacherId: number | null;
  teacherName: string | null;
  teacherColor: string | null;
  subjectId: number | null;
  subjectName: string | null;
  gradeId: number | null;
  gradeName: string | null;
  stageName: string | null;
  stageColor: string | null;
  parts: LibraryPart[];
}

export async function getLibraryBooks(): Promise<LibraryBook[]> {
  await ensureSeeded();
  const rows = await db
    .select({
      id: books.id,
      title: books.title,
      description: books.description,
      pages: books.pages,
      price: books.price,
      status: books.status,
      favorite: books.favorite,
      coverColor: books.coverColor,
      coverAccent: books.coverAccent,
      coverStyle: books.coverStyle,
      printCount: books.printCount,
      printNotes: books.printNotes,
      createdAt: books.createdAt,
      teacherId: books.teacherId,
      teacherName: teachers.name,
      teacherColor: teachers.color,
      subjectId: books.subjectId,
      subjectName: subjects.name,
      gradeId: books.gradeId,
      gradeName: grades.name,
      stageName: stages.name,
      stageColor: stages.color,
    })
    .from(books)
    .leftJoin(teachers, eq(books.teacherId, teachers.id))
    .leftJoin(subjects, eq(books.subjectId, subjects.id))
    .leftJoin(grades, eq(books.gradeId, grades.id))
    .leftJoin(stages, eq(grades.stageId, stages.id))
    .orderBy(desc(books.createdAt));

  const parts = await db.select().from(bookParts).orderBy(asc(bookParts.partNumber));
  return rows.map((row) => ({
    ...row,
    parts: parts
      .filter((p) => p.bookId === row.id)
      .map((p) => ({
        id: p.id,
        partNumber: p.partNumber,
        title: p.title,
        fromPage: p.fromPage,
        toPage: p.toPage,
        pages: p.pages,
        price: p.price,
      })),
  }));
}

export async function getBook(id: number) {
  await ensureSeeded();
  const rows = await getLibraryBooks();
  return rows.find((b) => b.id === id) ?? null;
}

export async function getTaxonomy() {
  await ensureSeeded();
  const stageRows = await db.select().from(stages).orderBy(asc(stages.orderIndex));
  const gradeRows = await db.select().from(grades).orderBy(asc(grades.orderIndex));
  const subjectRows = await db.select().from(subjects).orderBy(asc(subjects.id));
  return stageRows.map((stage) => ({
    ...stage,
    grades: gradeRows
      .filter((g) => g.stageId === stage.id)
      .map((grade) => ({
        ...grade,
        subjects: subjectRows.filter((s) => s.gradeId === grade.id),
      })),
  }));
}

export type Taxonomy = Awaited<ReturnType<typeof getTaxonomy>>;

export async function getTeachers() {
  await ensureSeeded();
  const rows = await db
    .select({
      id: teachers.id,
      name: teachers.name,
      phone: teachers.phone,
      subjectName: teachers.subjectName,
      notes: teachers.notes,
      color: teachers.color,
      createdAt: teachers.createdAt,
      booksCount: sql<number>`count(distinct ${books.id})`,
      pagesTotal: sql<number>`coalesce(sum(${books.pages}), 0)`,
    })
    .from(teachers)
    .leftJoin(books, eq(books.teacherId, teachers.id))
    .groupBy(teachers.id)
    .orderBy(asc(teachers.id));
  return rows;
}

export async function getDashboard() {
  await ensureSeeded();
  const [bookStats] = await db
    .select({
      booksCount: sql<number>`count(*)`,
      pages: sql<number>`coalesce(sum(${books.pages}), 0)`,
      favorites: sql<number>`count(*) filter (where ${books.favorite})`,
    })
    .from(books);

  const [partStats] = await db
    .select({ partsCount: sql<number>`count(*)` })
    .from(bookParts);

  const [orderStats] = await db
    .select({
      total: sql<number>`count(*)`,
      open: sql<number>`count(*) filter (where ${orders.status} in ('new','review','printing'))`,
      revenue: sql<number>`coalesce(sum(${orders.total}), 0)`,
      today: sql<number>`count(*) filter (where ${orders.createdAt} >= ${startOfTodayMs()})`,
    })
    .from(orders);

  const [invoiceStats] = await db
    .select({
      revenue: sql<number>`coalesce(sum(${invoices.total}), 0)`,
      paid: sql<number>`coalesce(sum(${invoices.paid}), 0)`,
      due: sql<number>`coalesce(sum(${invoices.due}), 0)`,
      count: sql<number>`count(*)`,
    })
    .from(invoices);

  const [printStats] = await db
    .select({
      active: sql<number>`count(*) filter (where ${printJobs.status} in ('prepared','opened','printing','confirmed'))`,
      done: sql<number>`count(*) filter (where ${printJobs.status} = 'completed')`,
    })
    .from(printJobs);

  const lowStock = await db
    .select()
    .from(inventoryItems)
    .where(sql`${inventoryItems.quantity} <= ${inventoryItems.reorderLevel}`)
    .orderBy(asc(inventoryItems.quantity));

  const recentActivities = await db.select().from(activities).orderBy(desc(activities.createdAt)).limit(6);

  const recentOrders = await db.select().from(orders).orderBy(desc(orders.createdAt)).limit(5);

  const topBooks = await db
    .select({
      id: books.id,
      title: books.title,
      printCount: books.printCount,
      coverColor: books.coverColor,
      coverAccent: books.coverAccent,
      teacherName: teachers.name,
    })
    .from(books)
    .leftJoin(teachers, eq(books.teacherId, teachers.id))
    .orderBy(desc(books.printCount))
    .limit(5);

  const [basketStats] = await db
    .select({ count: sql<number>`count(*)` })
    .from(basketItems);

  return {
    booksCount: bookStats?.booksCount ?? 0,
    pages: bookStats?.pages ?? 0,
    favorites: bookStats?.favorites ?? 0,
    partsCount: partStats?.partsCount ?? 0,
    ordersTotal: orderStats?.total ?? 0,
    ordersOpen: orderStats?.open ?? 0,
    ordersToday: orderStats?.today ?? 0,
    revenue: invoiceStats?.revenue ?? 0,
    paid: invoiceStats?.paid ?? 0,
    due: invoiceStats?.due ?? 0,
    invoicesCount: invoiceStats?.count ?? 0,
    activePrintJobs: printStats?.active ?? 0,
    completedPrintJobs: printStats?.done ?? 0,
    lowStock,
    recentActivities,
    recentOrders,
    topBooks,
    basketCount: basketStats?.count ?? 0,
  };
}

export interface BasketLine {
  id: number;
  bookId: number;
  partId: number | null;
  title: string;
  pages: number;
  quantity: number;
  unitPrice: number;
  bookTitle: string;
  coverColor: string;
  coverAccent: string;
  breakdown: PricingBreakdown;
  lineTotal: number;
}

export async function getBasket(): Promise<{
  lines: BasketLine[];
  config: PricingConfig;
  settings: Settings;
  totals: { pages: number; sheets: number; subtotal: number; discount: number; total: number };
}> {
  const configRow = await getSettings();
  const config = pricingFromSettings(configRow);
  const rows = await db
    .select({
      id: basketItems.id,
      bookId: basketItems.bookId,
      partId: basketItems.partId,
      title: basketItems.title,
      pages: basketItems.pages,
      quantity: basketItems.quantity,
      unitPrice: basketItems.unitPrice,
      bookTitle: books.title,
      coverColor: books.coverColor,
      coverAccent: books.coverAccent,
    })
    .from(basketItems)
    .leftJoin(books, eq(basketItems.bookId, books.id))
    .orderBy(asc(basketItems.addedAt));

  const lines: BasketLine[] = rows.map((row) => {
    const breakdown = calculatePrice({ pages: row.pages, copies: row.quantity }, config);
    return {
      ...row,
      bookTitle: row.bookTitle ?? row.title,
      coverColor: row.coverColor ?? "#172554",
      coverAccent: row.coverAccent ?? "#F59E0B",
      breakdown,
      lineTotal: breakdown.total,
    };
  });

  const totals = lines.reduce(
    (acc, line) => ({
      pages: acc.pages + line.pages * line.quantity,
      sheets: acc.sheets + line.breakdown.sheets,
      subtotal: acc.subtotal + line.breakdown.subtotal,
      discount: acc.discount + line.breakdown.discount,
      total: acc.total + line.lineTotal,
    }),
    { pages: 0, sheets: 0, subtotal: 0, discount: 0, total: 0 },
  );

  return { lines, config, settings: configRow, totals };
}

export async function getOrders() {
  await ensureSeeded();
  const rows = await db.select().from(orders).orderBy(desc(orders.createdAt));
  const items = await db.select().from(orderItems);
  return rows.map((order) => ({
    ...order,
    items: items.filter((i) => i.orderId === order.id),
  }));
}

export async function getInvoices() {
  await ensureSeeded();
  const rows = await db.select().from(invoices).orderBy(desc(invoices.createdAt));
  const items = await db.select().from(invoiceItems);
  return rows.map((invoice) => ({
    ...invoice,
    items: items.filter((i) => i.invoiceId === invoice.id),
  }));
}

export async function getInvoice(id: number) {
  await ensureSeeded();
  const rows = await db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
  if (!rows.length) return null;
  const items = await db.select().from(invoiceItems).where(eq(invoiceItems.invoiceId, id));
  return { ...rows[0], items };
}

export async function getInventory() {
  await ensureSeeded();
  const rows = await db
    .select({
      id: inventoryItems.id,
      name: inventoryItems.name,
      category: inventoryItems.category,
      unit: inventoryItems.unit,
      quantity: inventoryItems.quantity,
      reorderLevel: inventoryItems.reorderLevel,
      unitCost: inventoryItems.unitCost,
      supplierId: inventoryItems.supplierId,
      supplierName: suppliers.name,
    })
    .from(inventoryItems)
    .leftJoin(suppliers, eq(inventoryItems.supplierId, suppliers.id))
    .orderBy(asc(inventoryItems.name));
  const movements = await db
    .select({
      id: stockMovements.id,
      itemId: stockMovements.itemId,
      type: stockMovements.type,
      quantity: stockMovements.quantity,
      note: stockMovements.note,
      createdAt: stockMovements.createdAt,
      itemName: inventoryItems.name,
      unit: inventoryItems.unit,
    })
    .from(stockMovements)
    .leftJoin(inventoryItems, eq(stockMovements.itemId, inventoryItems.id))
    .orderBy(desc(stockMovements.createdAt))
    .limit(12);
  return { items: rows, movements };
}

export async function getPrintJobs() {
  await ensureSeeded();
  return db
    .select({
      id: printJobs.id,
      title: printJobs.title,
      bookId: printJobs.bookId,
      printer: printJobs.printer,
      copies: printJobs.copies,
      sides: printJobs.sides,
      colorMode: printJobs.colorMode,
      pages: printJobs.pages,
      status: printJobs.status,
      notes: printJobs.notes,
      createdAt: printJobs.createdAt,
      bookTitle: books.title,
    })
    .from(printJobs)
    .leftJoin(books, eq(printJobs.bookId, books.id))
    .orderBy(desc(printJobs.createdAt));
}

export async function getParties() {
  await ensureSeeded();
  const customerRows = await db.select().from(customers).orderBy(asc(customers.name));
  const supplierRows = await db.select().from(suppliers).orderBy(asc(suppliers.name));
  const invoiceRows = await db.select().from(invoices);
  return {
    customers: customerRows.map((customer) => {
      const related = invoiceRows.filter((i) => i.customerName === customer.name);
      return {
        ...customer,
        invoicesCount: related.length,
        totalSpent: related.reduce((sum, i) => sum + i.total, 0),
        balance: related.reduce((sum, i) => sum + i.due, 0),
      };
    }),
    suppliers: supplierRows,
  };
}

export async function getPdfDocuments() {
  await ensureSeeded();
  const docs = await db
    .select({
      id: pdfDocuments.id,
      fileName: pdfDocuments.fileName,
      pageCount: pdfDocuments.pageCount,
      sizeKb: pdfDocuments.sizeKb,
      status: pdfDocuments.status,
      bookId: pdfDocuments.bookId,
      createdAt: pdfDocuments.createdAt,
      bookTitle: books.title,
    })
    .from(pdfDocuments)
    .leftJoin(books, eq(pdfDocuments.bookId, books.id))
    .orderBy(desc(pdfDocuments.createdAt));
  const segments = await db.select().from(pdfSegments).orderBy(asc(pdfSegments.orderIndex));
  return docs.map((doc) => ({
    ...doc,
    segments: segments.filter((s) => s.documentId === doc.id),
  }));
}

export async function getBackups() {
  await ensureSeeded();
  return db.select().from(backups).orderBy(desc(backups.createdAt)).limit(10);
}

export async function getReports() {
  await ensureSeeded();
  const invoiceRows = await db.select().from(invoices).orderBy(desc(invoices.createdAt));
  const orderRows = await db.select().from(orders);
  const monthly = new Map<string, { month: string; total: number; paid: number; count: number }>();
  for (const invoice of invoiceRows) {
    const key = new Date(invoice.createdAt).toLocaleDateString("ar-EG", { month: "long", year: "numeric" });
    const existing = monthly.get(key) ?? { month: key, total: 0, paid: 0, count: 0 };
    existing.total += invoice.total;
    existing.paid += invoice.paid;
    existing.count += 1;
    monthly.set(key, existing);
  }

  const topTeachers = await db
    .select({
      name: teachers.name,
      color: teachers.color,
      booksCount: sql<number>`count(${books.id})`,
      pagesTotal: sql<number>`coalesce(sum(${books.pages}), 0)`,
    })
    .from(teachers)
    .leftJoin(books, eq(books.teacherId, teachers.id))
    .groupBy(teachers.id)
    .orderBy(desc(sql`coalesce(sum(${books.pages}), 0)`))
    .limit(6);

  const statusBreakdown = orderRows.reduce<Record<string, number>>((acc, order) => {
    acc[order.status] = (acc[order.status] ?? 0) + 1;
    return acc;
  }, {});

  const [paperUsage] = await db
    .select({
      sheets: sql<number>`coalesce(sum(((${orderItems.pages} + 1) / 2) * ${orderItems.quantity}), 0)`,
    })
    .from(orderItems);

  const pagesBySubject = await db
    .select({
      subject: subjects.name,
      pages: sql<number>`coalesce(sum(${books.pages}), 0)`,
    })
    .from(books)
    .leftJoin(subjects, eq(books.subjectId, subjects.id))
    .groupBy(subjects.name)
    .orderBy(desc(sql`coalesce(sum(${books.pages}), 0)`));

  const [totals] = await db
    .select({
      total: sql<number>`coalesce(sum(${invoices.total}), 0)`,
      paid: sql<number>`coalesce(sum(${invoices.paid}), 0)`,
      due: sql<number>`coalesce(sum(${invoices.due}), 0)`,
    })
    .from(invoices);

  const lateOrders = await db
    .select()
    .from(orders)
    .where(and(sql`${orders.status} in ('new','review','printing')`, sql`${orders.dueDate} < ${todayIsoDate()}`))
    .limit(6);

  return {
    monthly: Array.from(monthly.values()),
    topTeachers,
    statusBreakdown,
    paperSheets: paperUsage?.sheets ?? 0,
    pagesBySubject,
    totals: totals ?? { total: 0, paid: 0, due: 0 },
    lateOrders,
    invoicesCount: invoiceRows.length,
    ordersCount: orderRows.length,
  };
}
