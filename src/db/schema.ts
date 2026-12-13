import {
  boolean,
  doublePrecision,
  integer,
  jsonb,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";

/* ------------------------------------------------------------------ */
/* الهيكل التعليمي                                                     */
/* ------------------------------------------------------------------ */

export const stages = pgTable("stages", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  description: text("description"),
  color: text("color").notNull().default("#2563EB"),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const grades = pgTable("grades", {
  id: serial("id").primaryKey(),
  stageId: integer("stage_id")
    .notNull()
    .references(() => stages.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const subjects = pgTable("subjects", {
  id: serial("id").primaryKey(),
  gradeId: integer("grade_id")
    .notNull()
    .references(() => grades.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const teachers = pgTable("teachers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  subjectName: text("subject_name"),
  notes: text("notes"),
  color: text("color").notNull().default("#2563EB"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* المكتبة الرقمية                                                     */
/* ------------------------------------------------------------------ */

export const books = pgTable("books", {
  id: serial("id").primaryKey(),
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
  price: doublePrecision("price").notNull().default(0),
  status: text("status").notNull().default("available"),
  printNotes: text("print_notes"),
  printCount: integer("print_count").notNull().default(0),
  coverColor: text("cover_color").notNull().default("#172554"),
  coverAccent: text("cover_accent").notNull().default("#F59E0B"),
  coverStyle: text("cover_style").notNull().default("classic"),
  favorite: boolean("favorite").notNull().default(false),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const bookParts = pgTable("book_parts", {
  id: serial("id").primaryKey(),
  bookId: integer("book_id")
    .notNull()
    .references(() => books.id, { onDelete: "cascade" }),
  partNumber: integer("part_number").notNull().default(1),
  title: text("title").notNull(),
  fromPage: integer("from_page").notNull().default(1),
  toPage: integer("to_page").notNull().default(1),
  pages: integer("pages").notNull().default(1),
  price: doublePrecision("price").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const favorites = pgTable(
  "favorites",
  {
    id: serial("id").primaryKey(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("favorites_book_unique").on(t.bookId)],
);

export const basketItems = pgTable(
  "basket_items",
  {
    id: serial("id").primaryKey(),
    bookId: integer("book_id")
      .notNull()
      .references(() => books.id, { onDelete: "cascade" }),
    partId: integer("part_id").references(() => bookParts.id, {
      onDelete: "set null",
    }),
    title: text("title").notNull(),
    pages: integer("pages").notNull().default(0),
    quantity: integer("quantity").notNull().default(1),
    unitPrice: doublePrecision("unit_price").notNull().default(0),
    addedAt: timestamp("added_at").notNull().defaultNow(),
  },
  (t) => [uniqueIndex("basket_part_unique").on(t.bookId, t.partId)],
);

/* ------------------------------------------------------------------ */
/* الأطراف التجارية                                                    */
/* ------------------------------------------------------------------ */

export const customers = pgTable("customers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  address: text("address"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const suppliers = pgTable("suppliers", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  phone: text("phone"),
  address: text("address"),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const inventoryItems = pgTable("inventory_items", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  category: text("category").notNull().default("paper"),
  unit: text("unit").notNull().default("ورقة"),
  quantity: doublePrecision("quantity").notNull().default(0),
  reorderLevel: doublePrecision("reorder_level").notNull().default(0),
  unitCost: doublePrecision("unit_cost").notNull().default(0),
  supplierId: integer("supplier_id").references(() => suppliers.id, {
    onDelete: "set null",
  }),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const stockMovements = pgTable("stock_movements", {
  id: serial("id").primaryKey(),
  itemId: integer("item_id")
    .notNull()
    .references(() => inventoryItems.id, { onDelete: "cascade" }),
  type: text("type").notNull().default("in"),
  quantity: doublePrecision("quantity").notNull().default(0),
  note: text("note"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* الطلبات والمبيعات                                                   */
/* ------------------------------------------------------------------ */

export const orders = pgTable("orders", {
  id: serial("id").primaryKey(),
  orderNumber: text("order_number").notNull().unique(),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone"),
  status: text("status").notNull().default("new"),
  subtotal: doublePrecision("subtotal").notNull().default(0),
  discount: doublePrecision("discount").notNull().default(0),
  total: doublePrecision("total").notNull().default(0),
  pages: integer("pages").notNull().default(0),
  notes: text("notes"),
  dueDate: text("due_date"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const orderItems = pgTable("order_items", {
  id: serial("id").primaryKey(),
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
  unitPrice: doublePrecision("unit_price").notNull().default(0),
  total: doublePrecision("total").notNull().default(0),
});

export const invoices = pgTable("invoices", {
  id: serial("id").primaryKey(),
  invoiceNumber: text("invoice_number").notNull().unique(),
  orderId: integer("order_id").references(() => orders.id, {
    onDelete: "set null",
  }),
  customerName: text("customer_name").notNull(),
  customerPhone: text("customer_phone"),
  paymentType: text("payment_type").notNull().default("cash"),
  status: text("status").notNull().default("paid"),
  subtotal: doublePrecision("subtotal").notNull().default(0),
  discount: doublePrecision("discount").notNull().default(0),
  total: doublePrecision("total").notNull().default(0),
  paid: doublePrecision("paid").notNull().default(0),
  due: doublePrecision("due").notNull().default(0),
  notes: text("notes"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const invoiceItems = pgTable("invoice_items", {
  id: serial("id").primaryKey(),
  invoiceId: integer("invoice_id")
    .notNull()
    .references(() => invoices.id, { onDelete: "cascade" }),
  description: text("description").notNull(),
  quantity: integer("quantity").notNull().default(1),
  unitPrice: doublePrecision("unit_price").notNull().default(0),
  total: doublePrecision("total").notNull().default(0),
});

/* ------------------------------------------------------------------ */
/* الطباعة و PDF                                                       */
/* ------------------------------------------------------------------ */

export const printJobs = pgTable("print_jobs", {
  id: serial("id").primaryKey(),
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
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const pdfDocuments = pgTable("pdf_documents", {
  id: serial("id").primaryKey(),
  fileName: text("file_name").notNull(),
  pageCount: integer("page_count").notNull().default(0),
  sizeKb: integer("size_kb").notNull().default(0),
  bookId: integer("book_id").references(() => books.id, {
    onDelete: "set null",
  }),
  status: text("status").notNull().default("imported"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const pdfSegments = pgTable("pdf_segments", {
  id: serial("id").primaryKey(),
  documentId: integer("document_id")
    .notNull()
    .references(() => pdfDocuments.id, { onDelete: "cascade" }),
  label: text("label").notNull(),
  fromPage: integer("from_page").notNull().default(1),
  toPage: integer("to_page").notNull().default(1),
  orderIndex: integer("order_index").notNull().default(0),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const activities = pgTable("activities", {
  id: serial("id").primaryKey(),
  type: text("type").notNull().default("info"),
  message: text("message").notNull(),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

export const backups = pgTable("backups", {
  id: serial("id").primaryKey(),
  label: text("label").notNull(),
  kind: text("kind").notNull().default("manual"),
  sizeKb: integer("size_kb").notNull().default(0),
  tablesCount: integer("tables_count").notNull().default(0),
  payload: jsonb("payload"),
  createdAt: timestamp("created_at").notNull().defaultNow(),
});

/* ------------------------------------------------------------------ */
/* الإعدادات (صف واحد)                                                 */
/* ------------------------------------------------------------------ */

export const settings = pgTable("settings", {
  id: serial("id").primaryKey(),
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
  heroShowStats: boolean("hero_show_stats").notNull().default(true),
  libraryView: text("library_view").notNull().default("bookshelf"),
  theme: text("theme").notNull().default("light"),
  paperPrice: doublePrecision("paper_price").notNull().default(0.9),
  printBwPrice: doublePrecision("print_bw_price").notNull().default(0.35),
  printColorPrice: doublePrecision("print_color_price").notNull().default(1.5),
  bindingPrice: doublePrecision("binding_price").notNull().default(7),
  coverPrice: doublePrecision("cover_price").notNull().default(4),
  wastagePercent: doublePrecision("wastage_percent").notNull().default(3),
  discountPercent: doublePrecision("discount_percent").notNull().default(0),
  rounding: text("rounding").notNull().default("0.25"),
  foxitPath: text("foxit_path").notNull().default("C:\\Program Files\\Foxit\\FoxitPDFReader\\FoxitPDFReader.exe"),
  defaultPrinter: text("default_printer").notNull().default("HP LaserJet M404"),
  invoiceFooter: text("invoice_footer")
    .notNull()
    .default("شكراً لثقتكم في MALZAMA — الدعم الفني: 01222355769"),
  currency: text("currency").notNull().default("ج.م"),
  updatedAt: timestamp("updated_at").notNull().defaultNow(),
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
