"use server";

import { db } from "@/db";
import {
  activities,
  backups,
  basketItems,
  bookParts,
  books,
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
} from "@/db/schema";
import { ensureSeeded } from "@/db/seed";
import { calculatePrice, type PricingConfig } from "@/lib/pricing";
import { and, eq, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";

function str(fd: FormData, key: string, fallback = ""): string {
  const value = fd.get(key);
  return typeof value === "string" && value.trim() ? value.trim() : fallback;
}

function num(fd: FormData, key: string, fallback = 0): number {
  const value = Number(fd.get(key));
  return Number.isFinite(value) ? value : fallback;
}

function refresh() {
  revalidatePath("/", "layout");
}

async function log(type: string, message: string) {
  await db.insert(activities).values({ type, message });
}

async function priceConfig(): Promise<PricingConfig & { currency: string }> {
  const rows = await db.select().from(settings).limit(1);
  const s = rows[0];
  return {
    paperPrice: s?.paperPrice ?? 0.9,
    printBwPrice: s?.printBwPrice ?? 0.35,
    printColorPrice: s?.printColorPrice ?? 1.5,
    bindingPrice: s?.bindingPrice ?? 7,
    coverPrice: s?.coverPrice ?? 4,
    wastagePercent: s?.wastagePercent ?? 3,
    discountPercent: s?.discountPercent ?? 0,
    rounding: (["none", "0.25", "0.5", "1"].includes(s?.rounding ?? "") ? s.rounding : "0.25") as PricingConfig["rounding"],
    currency: s?.currency ?? "ج.م",
  };
}

/* ------------------------------- المكتبة ------------------------------- */

export async function createBook(fd: FormData) {
  await ensureSeeded();
  const title = str(fd, "title");
  if (!title) return;
  const pages = Math.max(1, num(fd, "pages", 1));
  const price = Math.max(0, num(fd, "price", 0));
  const [book] = await db
    .insert(books)
    .values({
      title,
      teacherId: num(fd, "teacherId") || null,
      subjectId: num(fd, "subjectId") || null,
      gradeId: num(fd, "gradeId") || null,
      description: str(fd, "description") || null,
      pages,
      price,
      status: str(fd, "status", "available"),
      printNotes: str(fd, "printNotes") || null,
      coverColor: str(fd, "coverColor", "#172554"),
      coverAccent: str(fd, "coverAccent", "#F59E0B"),
      coverStyle: str(fd, "coverStyle", "classic"),
    })
    .returning();

  const partCount = Math.min(6, Math.max(1, num(fd, "partsCount", 1)));
  const size = Math.ceil(pages / partCount);
  for (let p = 0; p < partCount; p += 1) {
    const fromPage = p * size + 1;
    const toPage = Math.min(pages, (p + 1) * size);
    if (fromPage > toPage) break;
    await db.insert(bookParts).values({
      bookId: book.id,
      partNumber: p + 1,
      title: `الجزء ${p + 1}`,
      fromPage,
      toPage,
      pages: toPage - fromPage + 1,
      price: Math.round((price / partCount) * 100) / 100,
    });
  }
  await log("book", `أُضيف كتاب جديد: ${title}`);
  refresh();
}

export async function updateBook(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  const title = str(fd, "title");
  await db
    .update(books)
    .set({
      title,
      teacherId: num(fd, "teacherId") || null,
      subjectId: num(fd, "subjectId") || null,
      gradeId: num(fd, "gradeId") || null,
      description: str(fd, "description") || null,
      pages: Math.max(1, num(fd, "pages", 1)),
      price: Math.max(0, num(fd, "price", 0)),
      status: str(fd, "status", "available"),
      printNotes: str(fd, "printNotes") || null,
      coverColor: str(fd, "coverColor", "#172554"),
      coverAccent: str(fd, "coverAccent", "#F59E0B"),
    })
    .where(eq(books.id, id));
  await log("book", `تم تحديث بيانات الكتاب: ${title || id}`);
  refresh();
}

export async function deleteBook(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(books).where(eq(books.id, id));
  await log("book", "تم حذف كتاب من المكتبة");
  refresh();
  redirect("/library");
}

export async function toggleFavorite(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  const rows = await db.select({ favorite: books.favorite, title: books.title }).from(books).where(eq(books.id, id)).limit(1);
  if (!rows.length) return;
  await db.update(books).set({ favorite: !rows[0].favorite }).where(eq(books.id, id));
  await log("favorite", `${rows[0].favorite ? "إزالة" : "إضافة"} ${rows[0].title} ${rows[0].favorite ? "من" : "إلى"} المفضلة`);
  refresh();
}

export async function addBookPart(fd: FormData) {
  const bookId = num(fd, "bookId");
  const fromPage = Math.max(1, num(fd, "fromPage", 1));
  const toPage = Math.max(fromPage, num(fd, "toPage", fromPage));
  if (!bookId) return;
  const existing = await db.select({ id: bookParts.id }).from(bookParts).where(eq(bookParts.bookId, bookId));
  await db.insert(bookParts).values({
    bookId,
    partNumber: existing.length + 1,
    title: str(fd, "title", `الجزء ${existing.length + 1}`),
    fromPage,
    toPage,
    pages: toPage - fromPage + 1,
    price: Math.max(0, num(fd, "price", 0)),
  });
  await log("book", "تمت إضافة جزء جديد لكتاب");
  refresh();
}

export async function deleteBookPart(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(bookParts).where(eq(bookParts.id, id));
  refresh();
}

/* ------------------------------- التصنيفات ------------------------------- */

export async function createStage(fd: FormData) {
  const name = str(fd, "name");
  if (!name) return;
  const [row] = await db
    .insert(stages)
    .values({ name, description: str(fd, "description") || null, color: str(fd, "color", "#2563EB"), orderIndex: num(fd, "orderIndex", 1) })
    .returning();
  await log("taxonomy", `تمت إضافة مرحلة: ${row.name}`);
  refresh();
}

export async function deleteStage(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(stages).where(eq(stages.id, id));
  refresh();
}

export async function createGrade(fd: FormData) {
  const name = str(fd, "name");
  const stageId = num(fd, "stageId");
  if (!name || !stageId) return;
  await db.insert(grades).values({ name, stageId, orderIndex: num(fd, "orderIndex", 1) });
  await log("taxonomy", `تمت إضافة صف دراسي: ${name}`);
  refresh();
}

export async function deleteGrade(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(grades).where(eq(grades.id, id));
  refresh();
}

export async function createSubject(fd: FormData) {
  const name = str(fd, "name");
  const gradeId = num(fd, "gradeId");
  if (!name || !gradeId) return;
  await db.insert(subjects).values({ name, gradeId });
  await log("taxonomy", `تمت إضافة مادة: ${name}`);
  refresh();
}

export async function deleteSubject(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(subjects).where(eq(subjects.id, id));
  refresh();
}

export async function createTeacher(fd: FormData) {
  const name = str(fd, "name");
  if (!name) return;
  await db.insert(teachers).values({
    name,
    phone: str(fd, "phone") || null,
    subjectName: str(fd, "subjectName") || null,
    notes: str(fd, "notes") || null,
    color: str(fd, "color", "#2563EB"),
  });
  await log("teacher", `تمت إضافة مدرس: ${name}`);
  refresh();
}

export async function deleteTeacher(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(teachers).where(eq(teachers.id, id));
  refresh();
}

/* ------------------------------- السلة ------------------------------- */

export async function addToBasket(fd: FormData) {
  const bookId = num(fd, "bookId");
  if (!bookId) return;
  const rows = await db.select().from(books).where(eq(books.id, bookId)).limit(1);
  if (!rows.length) return;
  const book = rows[0];
  const partId = num(fd, "partId") || null;
  const quantity = Math.max(1, num(fd, "quantity", 1));

  let title = `${book.title} — كامل`;
  let pages = book.pages;
  let unitPrice = book.price;
  if (partId) {
    const partRows = await db.select().from(bookParts).where(eq(bookParts.id, partId)).limit(1);
    if (partRows.length) {
      title = `${book.title} — ${partRows[0].title}`;
      pages = partRows[0].pages;
      unitPrice = partRows[0].price;
    }
  }

  const existing = await db
    .select()
    .from(basketItems)
    .where(and(eq(basketItems.bookId, bookId), partId ? eq(basketItems.partId, partId) : sql`${basketItems.partId} is null`))
    .limit(1);

  if (existing.length) {
    await db
      .update(basketItems)
      .set({ quantity: existing[0].quantity + quantity })
      .where(eq(basketItems.id, existing[0].id));
  } else {
    await db.insert(basketItems).values({ bookId, partId, title, pages, quantity, unitPrice });
  }
  await log("basket", `أُضيف إلى سلة الطالب: ${title}`);
  refresh();
}

export async function updateBasketQty(fd: FormData) {
  const id = num(fd, "id");
  const quantity = Math.max(1, num(fd, "quantity", 1));
  if (!id) return;
  await db.update(basketItems).set({ quantity }).where(eq(basketItems.id, id));
  refresh();
}

export async function removeBasketItem(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(basketItems).where(eq(basketItems.id, id));
  refresh();
}

export async function clearBasket() {
  await db.delete(basketItems);
  refresh();
}

export async function saveBasketAsOrder(fd: FormData) {
  const customerName = str(fd, "customerName");
  if (!customerName) return;
  const config = await priceConfig();
  const items = await db.select().from(basketItems);
  if (!items.length) return;

  let subtotal = 0;
  let discount = 0;
  let total = 0;
  let pagesTotal = 0;
  const lines = items.map((item) => {
    const breakdown = calculatePrice({ pages: item.pages, copies: item.quantity }, config);
    subtotal += breakdown.subtotal;
    discount += breakdown.discount;
    total += breakdown.total;
    pagesTotal += item.pages * item.quantity;
    return { item, breakdown, lineTotal: breakdown.total };
  });

  const manualDiscount = Math.max(0, num(fd, "manualDiscount", 0));
  total = Math.max(0, total - manualDiscount);
  discount += manualDiscount;

  const [order] = await db
    .insert(orders)
    .values({
      orderNumber: `MZ-${Date.now().toString().slice(-6)}`,
      customerName,
      customerPhone: str(fd, "customerPhone") || null,
      status: "new",
      subtotal: Math.round(subtotal * 100) / 100,
      discount: Math.round(discount * 100) / 100,
      total: Math.round(total * 100) / 100,
      pages: pagesTotal,
      notes: str(fd, "notes") || null,
      dueDate: str(fd, "dueDate") || null,
    })
    .returning();

  await db.insert(orderItems).values(
    lines.map(({ item, lineTotal }) => ({
      orderId: order.id,
      bookId: item.bookId,
      partId: item.partId,
      title: item.title,
      pages: item.pages,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      total: lineTotal,
    })),
  );

  await db.delete(basketItems);
  await log("order", `تم إنشاء طلب ${order.orderNumber} للعميل ${customerName}`);
  refresh();
  redirect(`/orders?created=${order.id}`);
}

/* ------------------------------- الطلبات ------------------------------- */

export async function updateOrderStatus(fd: FormData) {
  const id = num(fd, "id");
  const status = str(fd, "status");
  if (!id || !status) return;
  await db.update(orders).set({ status }).where(eq(orders.id, id));
  await log("order", `تم تحديث حالة الطلب رقم ${id} إلى ${status}`);
  refresh();
}

export async function deleteOrder(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(orders).where(eq(orders.id, id));
  refresh();
}

/* ------------------------------- الفواتير ------------------------------- */

export async function createInvoiceFromOrder(fd: FormData) {
  const orderId = num(fd, "orderId");
  if (!orderId) return;
  const rows = await db.select().from(orders).where(eq(orders.id, orderId)).limit(1);
  if (!rows.length) return;
  const order = rows[0];
  const paymentType = str(fd, "paymentType", "cash");
  const paid = Math.max(0, num(fd, "paid", order.total));
  const total = order.total;
  const paidValue = Math.min(paid, total);
  const [invoice] = await db
    .insert(invoices)
    .values({
      invoiceNumber: `INV-${Date.now().toString().slice(-6)}`,
      orderId: order.id,
      customerName: order.customerName,
      customerPhone: order.customerPhone,
      paymentType,
      status: paidValue >= total ? "paid" : paidValue > 0 ? "partial" : "unpaid",
      subtotal: order.subtotal,
      discount: order.discount,
      total,
      paid: paidValue,
      due: Math.max(0, total - paidValue),
      notes: str(fd, "notes") || null,
    })
    .returning();
  await db.insert(invoiceItems).values({
    invoiceId: invoice.id,
    description: `قيمة الطلب ${order.orderNumber}`,
    quantity: 1,
    unitPrice: total,
    total,
  });
  await log("invoice", `تم إصدار فاتورة ${invoice.invoiceNumber} بقيمة ${total} ج.م`);
  refresh();
  redirect(`/sales/${invoice.id}`);
}

export async function recordPayment(fd: FormData) {
  const id = num(fd, "id");
  const amount = Math.max(0, num(fd, "amount", 0));
  if (!id || !amount) return;
  const rows = await db.select().from(invoices).where(eq(invoices.id, id)).limit(1);
  if (!rows.length) return;
  const invoice = rows[0];
  const paid = Math.min(invoice.total, invoice.paid + amount);
  await db
    .update(invoices)
    .set({
      paid,
      due: Math.max(0, invoice.total - paid),
      status: paid >= invoice.total ? "paid" : paid > 0 ? "partial" : "unpaid",
    })
    .where(eq(invoices.id, id));
  await log("invoice", `تم تسجيل دفعة ${amount} ج.م على فاتورة ${invoice.invoiceNumber}`);
  refresh();
}

export async function deleteInvoice(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(invoices).where(eq(invoices.id, id));
  refresh();
}

/* ------------------------------- المخزون ------------------------------- */

export async function createInventoryItem(fd: FormData) {
  const name = str(fd, "name");
  if (!name) return;
  const quantity = Math.max(0, num(fd, "quantity", 0));
  const [item] = await db
    .insert(inventoryItems)
    .values({
      name,
      category: str(fd, "category", "paper"),
      unit: str(fd, "unit", "ورقة"),
      quantity,
      reorderLevel: Math.max(0, num(fd, "reorderLevel", 0)),
      unitCost: Math.max(0, num(fd, "unitCost", 0)),
      supplierId: num(fd, "supplierId") || null,
    })
    .returning();
  if (quantity > 0) {
    await db.insert(stockMovements).values({ itemId: item.id, type: "in", quantity, note: "رصيد افتتاحي" });
  }
  await log("stock", `أُضيف صنف مخزون: ${name}`);
  refresh();
}

export async function adjustStock(fd: FormData) {
  const itemId = num(fd, "itemId");
  const quantity = Math.max(0, num(fd, "quantity", 0));
  const type = str(fd, "type", "in");
  if (!itemId || quantity <= 0) return;
  const rows = await db.select().from(inventoryItems).where(eq(inventoryItems.id, itemId)).limit(1);
  if (!rows.length) return;
  const item = rows[0];
  const next = type === "in" ? item.quantity + quantity : Math.max(0, item.quantity - quantity);
  await db.update(inventoryItems).set({ quantity: next }).where(eq(inventoryItems.id, itemId));
  await db.insert(stockMovements).values({
    itemId,
    type,
    quantity,
    note: str(fd, "note") || (type === "in" ? "توريد" : "صرف"),
  });
  await log("stock", `${type === "in" ? "توريد" : "صرف"} ${quantity} ${item.unit} من ${item.name}`);
  refresh();
}

export async function deleteInventoryItem(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(inventoryItems).where(eq(inventoryItems.id, id));
  refresh();
}

/* ------------------------------- العملاء والموردون ------------------------------- */

export async function createCustomer(fd: FormData) {
  const name = str(fd, "name");
  if (!name) return;
  await db.insert(customers).values({ name, phone: str(fd, "phone") || null, address: str(fd, "address") || null, notes: str(fd, "notes") || null });
  await log("customer", `تمت إضافة عميل: ${name}`);
  refresh();
}

export async function deleteCustomer(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(customers).where(eq(customers.id, id));
  refresh();
}

export async function createSupplier(fd: FormData) {
  const name = str(fd, "name");
  if (!name) return;
  await db.insert(suppliers).values({ name, phone: str(fd, "phone") || null, address: str(fd, "address") || null, notes: str(fd, "notes") || null });
  await log("supplier", `تمت إضافة مورد: ${name}`);
  refresh();
}

export async function deleteSupplier(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(suppliers).where(eq(suppliers.id, id));
  refresh();
}

/* ------------------------------- الطباعة ------------------------------- */

export async function createPrintJob(fd: FormData) {
  const title = str(fd, "title");
  if (!title) return;
  const pages = Math.max(1, num(fd, "pages", 1));
  const copies = Math.max(1, num(fd, "copies", 1));
  await db.insert(printJobs).values({
    title,
    bookId: num(fd, "bookId") || null,
    printer: str(fd, "printer", "HP LaserJet M404"),
    copies,
    sides: str(fd, "sides", "double"),
    colorMode: str(fd, "colorMode", "bw"),
    pages,
    status: "prepared",
    notes: str(fd, "notes") || null,
  });
  await db
    .update(books)
    .set({ printCount: sql`${books.printCount} + 1` })
    .where(num(fd, "bookId") ? eq(books.id, num(fd, "bookId")) : sql`false`);
  await log("print", `تم تجهيز مهمة طباعة: ${title}`);
  refresh();
}

export async function updatePrintStatus(fd: FormData) {
  const id = num(fd, "id");
  const status = str(fd, "status");
  if (!id || !status) return;
  await db.update(printJobs).set({ status }).where(eq(printJobs.id, id));
  const labels: Record<string, string> = {
    opened: "تم فتح الملف في Foxit (لا يعني اكتمال الطباعة)",
    printing: "الطباعة جارية",
    confirmed: "تم تأكيد خروج الورق",
    completed: "اكتملت مهمة الطباعة",
    failed: "فشلت مهمة الطباعة",
    cancelled: "أُلغيت مهمة الطباعة",
  };
  await log("print", labels[status] ?? `تحديث حالة الطباعة إلى ${status}`);
  refresh();
}

/* ------------------------------- PDF ------------------------------- */

export async function saveSplitToBook(fd: FormData) {
  const bookId = num(fd, "bookId");
  const payload = str(fd, "segments");
  const fileName = str(fd, "fileName", "document.pdf");
  const totalPages = Math.max(0, num(fd, "totalPages", 0));
  if (!payload) return;
  let segments: { label: string; fromPage: number; toPage: number }[] = [];
  try {
    const parsed = JSON.parse(payload);
    if (Array.isArray(parsed)) segments = parsed;
  } catch {
    return;
  }
  segments = segments
    .map((s) => ({
      label: String(s.label ?? "جزء"),
      fromPage: Math.max(1, Number(s.fromPage) || 1),
      toPage: Math.max(1, Number(s.toPage) || 1),
    }))
    .filter((s) => s.toPage >= s.fromPage);
  if (!segments.length) return;

  const [doc] = await db
    .insert(pdfDocuments)
    .values({ fileName, pageCount: totalPages, sizeKb: 0, bookId: bookId || null, status: "saved" })
    .returning();

  await db.insert(pdfSegments).values(
    segments.map((s, index) => ({
      documentId: doc.id,
      label: s.label,
      fromPage: s.fromPage,
      toPage: s.toPage,
      orderIndex: index + 1,
    })),
  );

  if (bookId) {
    await db.delete(bookParts).where(eq(bookParts.bookId, bookId));
    await db.insert(bookParts).values(
      segments.map((s, index) => ({
        bookId,
        partNumber: index + 1,
        title: s.label,
        fromPage: s.fromPage,
        toPage: s.toPage,
        pages: s.toPage - s.fromPage + 1,
        price: 0,
      })),
    );
  }
  await log("pdf", `تم حفظ ${segments.length} أجزاء من الملف ${fileName}`);
  refresh();
}

export async function deletePdfDocument(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(pdfDocuments).where(eq(pdfDocuments.id, id));
  refresh();
}

/* ------------------------------- الإعدادات ------------------------------- */

export async function updateSettings(fd: FormData) {
  await ensureSeeded();
  const rows = await db.select({ id: settings.id }).from(settings).limit(1);
  const values = {
    businessName: str(fd, "businessName", "MALZAMA"),
    supportName: str(fd, "supportName", "م/ وائل الجمال"),
    supportPhone: str(fd, "supportPhone", "01222355769"),
    heroTitle: str(fd, "heroTitle", "مكتبتك التعليمية في مكان واحد"),
    heroSubtitle: str(fd, "heroSubtitle", ""),
    heroGreeting: str(fd, "heroGreeting", "أهلاً بك في MALZAMA"),
    heroStyle: str(fd, "heroStyle", "gradient"),
    heroImageUrl: str(fd, "heroImageUrl") || null,
    heroShowStats: fd.get("heroShowStats") === "on",
    theme: str(fd, "theme", "light"),
    paperPrice: Math.max(0, num(fd, "paperPrice", 0.9)),
    printBwPrice: Math.max(0, num(fd, "printBwPrice", 0.35)),
    printColorPrice: Math.max(0, num(fd, "printColorPrice", 1.5)),
    bindingPrice: Math.max(0, num(fd, "bindingPrice", 7)),
    coverPrice: Math.max(0, num(fd, "coverPrice", 4)),
    wastagePercent: Math.max(0, num(fd, "wastagePercent", 3)),
    discountPercent: Math.max(0, num(fd, "discountPercent", 0)),
    rounding: str(fd, "rounding", "0.25"),
    foxitPath: str(fd, "foxitPath", ""),
    defaultPrinter: str(fd, "defaultPrinter", ""),
    invoiceFooter: str(fd, "invoiceFooter", ""),
    currency: str(fd, "currency", "ج.م"),
    updatedAt: new Date(),
  };
  if (rows.length) {
    await db.update(settings).set(values).where(eq(settings.id, rows[0].id));
  } else {
    await db.insert(settings).values(values);
  }
  await log("settings", "تم تحديث إعدادات البرنامج");
  refresh();
}

export async function updateLibraryView(view: string) {
  const allowed = ["bookshelf", "grid", "list", "compact"];
  if (!allowed.includes(view)) return;
  const rows = await db.select({ id: settings.id }).from(settings).limit(1);
  if (rows.length) await db.update(settings).set({ libraryView: view }).where(eq(settings.id, rows[0].id));
  refresh();
}

/* ------------------------------- النسخ الاحتياطي ------------------------------- */

export async function createBackup(fd: FormData) {
  await ensureSeeded();
  const kind = str(fd, "kind", "manual");
  const [settingsRow] = await db.select().from(settings).limit(1);
  const counts = await db.execute(sql`
    select
      (select count(*) from books) as books,
      (select count(*) from orders) as orders,
      (select count(*) from invoices) as invoices,
      (select count(*) from customers) as customers,
      (select count(*) from inventory_items) as inventory
  `);
  const row = (counts.rows[0] ?? {}) as Record<string, string | number>;
  const payload = {
    createdAt: new Date().toISOString(),
    settings: settingsRow ?? null,
    counts: Object.fromEntries(Object.entries(row).map(([k, v]) => [k, Number(v)])),
  };
  const sizeKb = Math.max(8, Math.round(JSON.stringify(payload).length / 1024) + 120);
  const tablesCount = Object.keys(payload.counts).length;
  const [backup] = await db
    .insert(backups)
    .values({ label: `نسخة ${kind === "auto" ? "تلقائية" : "يدوية"} — ${new Date().toLocaleString("ar-EG")}`, kind, sizeKb, tablesCount, payload })
    .returning();
  await log("backup", `تم إنشاء نسخة احتياطية #${backup.id}`);
  refresh();
}

export async function restoreSettingsFromBackup(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  const rows = await db.select().from(backups).where(eq(backups.id, id)).limit(1);
  if (!rows.length) return;
  const payload = rows[0].payload as { settings?: Record<string, unknown> } | null;
  const saved = payload?.settings;
  const settingsRows = await db.select({ id: settings.id }).from(settings).limit(1);
  if (saved && settingsRows.length) {
    const values = { ...saved } as unknown as Partial<typeof settings.$inferInsert>;
    delete values.id;
    delete values.updatedAt;
    await db.update(settings).set(values).where(eq(settings.id, settingsRows[0].id));
    await log("backup", `تمت استعادة إعدادات النسخة #${id}`);
  }
  refresh();
}

export async function deleteBackup(fd: FormData) {
  const id = num(fd, "id");
  if (!id) return;
  await db.delete(backups).where(eq(backups.id, id));
  refresh();
}
