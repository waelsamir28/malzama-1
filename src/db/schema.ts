import { integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

/* ------------------------------------------------------------------ */
/* أعمدة مشتركة                                                       */
/* ------------------------------------------------------------------ */

function idCol() {
  return integer("id", { mode: "number" }).primaryKey({ autoIncrement: true });
}

function tsCol(name = "created_at") {
  return integer(name, { mode: "timestamp_ms" }).notNull().defaultNow();
}

function boolCol(name: string) {
  return integer(name, { mode: "boolean" }).notNull().default(false);
}

/* ------------------------------------------------------------------ */
/* الهيكل التعليمي                                                     */
/* ------------------------------------------------------------------ */

export const stages = sqliteTable("stages", {
  id: idCol(),
  name: text("name").notNull(),
  description: text("description"),
  color: text("color").notNull().default("#2563EB"),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: tsCol(),
});

export const grades = sqliteTable("grades", {
  id: idCol(),
  stageId: integer("stage_id")
    .notNull()
    .references(() => stages.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: tsCol(),
});

export const subjects = sqliteTable("subjects", {
  id: idCol(),
  gradeId: integer("grade_id")
    .notNull()
    .references(() => grades.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: tsCol(),
});

export const teachers = sqliteTable("teachers", {
  id: idCol(),
  name: text("name").notNull(),
  phone: text("phone"),
  subjectName: text("subject_name"),
  notes: text("notes"),
  color: text("color").notNull().default("#2563EB"),
  createdAt: tsCol(),
});

/* ------------------------------------------------------------------ */
/* المكتبة الرقمية                                                     */
/* ------------------------------------------------------------------ */

export const books = sqliteTable("books", {
  id: idCol(),
  title: text("title").notNull(),
  teacherId: integer("teacher_id").references(() => teachers.id, {
    onDelete: "set null",
  }),
  subjectId: integer("subject_id").references(() => subjects.id, {
    onDelete: "set null",
  }),
  gradeId: integer("grade_id").references(() => grades.id, {
    onDelete: "set null",
  }),
  description: text("description"),
  pages: integer("pages").notNull().default(0),
  price: real("price").notNull().default(0),
  status: text("status").notNull().default("available"),
  printNotes: text("print_notes"),
  printCount: integer("print_count").notNull().default(0),
  coverColor: text("cover_color").notNull().default("#172554"),
  coverAccent: text("cover_accent").notNull().default("#F59E0B"),
  coverStyle: text("cover_style").notNull().default("classic"),
  favorite: boolCol("favorite"),
  createdAt: tsCol(),
});

export const bookParts = sqliteTable("book_parts", {
  id: idCol(),
  bookId: integer("book_id")
    .notNull()
    .references(() => books.id, { onDelete: "cascade" }),
  partNumber: integer("part_number").notNull().default(1),
  title: text("title").notNull(),
  fromPage: integer("from_page").notNull().default(1),
  toPage: integer("to_page").notNull().default(1),
  pages: integer("pages").notNull().default(1),
  price: real("price").notNull().default(0),
  createdAt: tsCol(),
});

export const favorites = sqliteTable(
  "favorites",
  {
    id: idCol(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    createdAt: tsCol(),
  },
  (t) => [uniqueIndex("favorites_book_unique").on(t.bookId)],
);

export const basketItems = sqliteTable(
  "basket_items",
  {
    id: idCol(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    partId: integer("part_id").references(() => bookParts.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    pages: integer("pages").notNull().default(0),
    quantity: integer("quantity").notNull().default(1),
    unitPrice: real("unit_price").notNull().default(0),
    addedAt: tsCol("added_at"),
  },
  (t) => [uniqueIndex("basket_part_unique").on(t.bookId, t.partId)],
);

/* ------------------------------------------------------------------ */
/* الأطراف التجارية                                                    */
/* ------------------------------------------------------------------ */

export const customers = sqliteTable("customers", {
  id: idCol(),
  name: text("name").notNull(),
  phone: text("phone"),
  address: text("address"),
  notes: text("notes"),
  createdAt: tsCol(),
});

export const suppliers = sqliteTable("suppliers", {
  id: idCol(),
  name: text("name").notNull(),
  phone: text("phone"),
  address: text("address"),
  notes: text("notes"),
  createdAt: tsCol(),
});

export const inventoryItems = sqliteTable("inventory_items", {
  id: idCol(),
  name: text("name").notNull(),
  category: text("category").notNull().default("paper"),
  unit: text("unit").notNull().default("ورقة"),
  quantity: real("quantity").notNull().default(0),
  reorderLevel: real("reorder_level").notNull().default(0),
  unitCost: real("unit_cost").notNull().default(0),
  supplierId: integer("supplier_id").references(() => suppliers.id, {
    onDelete: "set null",
  }),
  createdAt: tsCol(),
});

export const stockMovements = sqliteTable("stock_movements", {
  id: idCol(),
  itemId: integer("item_id")
    .notNull()
    .references(() => inventoryItems.id, { onDelete: "cascade" }),
  type: text("type").notNull().default("in"),
  quantity: real("quantity").notNull().default(0),
  note: text("note"),
  createdAt: tsCol(),
});

/* ------------------------------------------------------------------ */
/* الطلبات والمبيعات                                                   */
/* ------------------------------------------------------------------ */

export const orders = sqliteTable("orders", {
  id: idCol(),
  orderNumber: text("order_number").notNull().unique(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone"),
  status: text("status").notNull().default("new"),
  subtotal: real("subtotal").notNull().default(0),
  discount: real("discount").notNull().default(0),
  total: real("total").notNull().default(0),
  pages: integer("pages").notNull().default(0),
  notes: text("notes"),
  dueDate: text("due_date"),
  createdAt: tsCol(),
});

export const orderItems = sqliteTable("order_items", {
  id: idCol(),
  orderId: integer("order_id")
    .notNull()
    .references(() => orders.id, { onDelete: "cascade" }),
  bookId: integer("book_id").references(() => books.id, {
    onDelete: "set null",
  }),
  partId: integer("part_id").references(() => bookParts.id, {
    onDelete: "set null",
  }),
  title: text("title").notNull(),
  pages: integer("pages").notNull().default(0),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: real("unit_price").notNull().default(0),
  total: real("total").notNull().default(0),
});

export const invoices = sqliteTable("invoices", {
  id: idCol(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  orderId: integer("order_id").references(() => orders.id, {
    onDelete: "set null",
  }),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone"),
  paymentType: text("payment_type").notNull().default("cash"),
  status: text("status").notNull().default("paid"),
  subtotal: real("subtotal").notNull().default(0),
  discount: real("discount").notNull().default(0),
  total: real("total").notNull().default(0),
  paid: real("paid").notNull().default(0),
  due: real("due").notNull().default(0),
  notes: text("notes"),
  createdAt: tsCol(),
});

export const invoiceItems = sqliteTable("invoice_items", {
  id: idCol(),
  invoiceId: integer("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: real("unit_price").notNull().default(0),
  total: real("total").notNull().default(0),
});

/* ------------------------------------------------------------------ */
/* الطباعة و PDF                                                       */
/* ------------------------------------------------------------------ */

export const printJobs = sqliteTable("print_jobs", {
  id: idCol(),
  title: text("title").notNull(),
  bookId: integer("book_id").references(() => books.id, {
    onDelete: "set null",
  }),
  printer: text("printer").notNull().default("HP LaserJet"),
  copies: integer("copies").notNull().default(1),
  sides: text("sides").notNull().default("double"),
  colorMode: text("color_mode").notNull().default("bw"),
  pages: integer("pages").notNull().default(0),
  status: text("status").notNull().default("prepared"),
  notes: text("notes"),
  createdAt: tsCol(),
});

export const pdfDocuments = sqliteTable("pdf_documents", {
  id: idCol(),
  fileName: text("file_name").notNull(),
  pageCount: integer("page_count").notNull().default(0),
  sizeKb: integer("size_kb").notNull().default(0),
  bookId: integer("book_id").references(() => books.id, {
    onDelete: "set null",
  }),
  status: text("status").notNull().default("imported"),
  createdAt: tsCol(),
});

export const pdfSegments = sqliteTable("pdf_segments", {
  id: idCol(),
  documentId: integer("document_id")
    .notNull()
    .references(() => pdfDocuments.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  fromPage: integer("from_page").notNull().default(1),
  toPage: integer("to_page").notNull().default(1),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: tsCol(),
});

export const activities = sqliteTable("activities", {
  id: idCol(),
  type: text("type").notNull().default("info"),
  message: text("message").notNull(),
  createdAt: tsCol(),
});

export const backups = sqliteTable("backups", {
  id: idCol(),
  label: text("label").notNull(),
  kind: text("kind").notNull().default("manual"),
  sizeKb: integer("size_kb").notNull().default(0),
  tablesCount: integer("tables_count").notNull().default(0),
  payload: text("payload", { mode: "json" }),
  createdAt: tsCol(),
});

/* ------------------------------------------------------------------ */
/* الإعدادات (صف واحد)                                                 */
/* ------------------------------------------------------------------ */

export const settings = sqliteTable("settings", {
  id: idCol(),
  businessName: text("business_name").notNull().default("MALZAMA"),
  supportName: text("support_name").notNull().default("م/ وائل الجمال"),
  supportPhone: text("support_phone").notNull().default("01222355769"),
  heroTitle: text("hero_title").notNull().default("مكتبتك التعليمية في مكان واحد"),
  heroSubtitle: text("hero_subtitle")
    .notNull()
    .default("مذكرات وكتب تعليمية منظمة، جاهزة للتقسيم والطباعة والتجليد"),
  heroGreeting: text("hero_greeting").notNull().default("أهلاً بك في MALZAMA"),
  heroStyle: text("hero_style").notNull().default("gradient"),
  heroImageUrl: text("hero_image_url"),
  heroShowStats: boolCol("hero_show_stats"),
  libraryView: text("library_view").notNull().default("bookshelf"),
  theme: text("theme").notNull().default("light"),
  paperPrice: real("paper_price").notNull().default(0.9),
  printBwPrice: real("print_bw_price").notNull().default(0.35),
  printColorPrice: real("print_color_price").notNull().default(1.5),
  bindingPrice: real("binding_price").notNull().default(7),
  coverPrice: real("cover_price").notNull().default(4),
  wastagePercent: real("wastage_percent").notNull().default(3),
  discountPercent: real("discount_percent").notNull().default(0),
  rounding: text("rounding").notNull().default("0.25"),
  foxitPath: text("foxit_path")
    .notNull()
    .default("C:\\Program Files\\Foxit\\FoxitPDFReader\\FoxitPDFReader.exe"),
  defaultPrinter: text("default_printer").notNull().default("HP LaserJet M404"),
  invoiceFooter: text("invoice_footer")
    .notNull()
    .default("شكراً لثقتكم في MALZAMA — الدعم الفني: 01222355769"),
  currency: text("currency").notNull().default("ج.م"),
  updatedAt: tsCol("updated_at"),
});

export type Book = typeof books.$inferSelect;
export type BookPart = typeof bookParts.$inferSelect;
export type Stage = typeof stages.$inferSelect;
export type Grade = typeof grades.$inferSelect;
export type Subject = typeof subjects.$inferSelect;
export type Teacher = typeof teachers.$inferSelect;
export type Order = typeof orders.$inferSelect;
export type Invoice = typeof invoices.$inferSelect;
export type Settings = typeof settings.$inferSelect;
export type InventoryItem = typeof inventoryItems.$inferSelect;
export type PrintJob = typeof printJobs.$inferSelect;
export type BasketItem = typeof basketItems.$inferSelect;
export type PdfDocument = typeof pdfDocuments.$inferSelect;
export type PdfSegment = typeof pdfSegments.$inferSelect;
export type Activity = typeof activities.$inferSelect;
export type Customer = typeof customers.$inferSelect;
export type Supplier = typeof suppliers.$inferSelect;
export type StockMovement = typeof stockMovements.$inferSelect;
export type Backup = typeof backups.$inferSelect;
