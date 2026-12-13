import { db } from "@/db";
import {
  activities,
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
import { calculatePrice } from "@/lib/pricing";
import { eq } from "drizzle-orm";

let seedPromise: Promise<void> | null = null;

export async function ensureSettings() {
  const rows = await db.select().from(settings).limit(1);
  if (rows.length) return rows[0];
  const inserted = await db.insert(settings).values({}).returning();
  return inserted[0];
}

export async function ensureSeeded(): Promise<void> {
  if (!seedPromise) {
    seedPromise = seed().catch((error) => {
      seedPromise = null;
      console.error("MALZAMA seed failed", error);
    });
  }
  return seedPromise;
}

async function seed() {
  const existing = await db.select({ id: stages.id }).from(stages).limit(1);
  if (existing.length) {
    await ensureSettings();
    return;
  }

  const stageRows = await db
    .insert(stages)
    .values([
      { name: "المرحلة الابتدائية", description: "من الصف الأول إلى السادس الابتدائي", color: "#2563EB", orderIndex: 1 },
      { name: "المرحلة الإعدادية", description: "الصفوف الإعدادية الثلاثة", color: "#7C3AED", orderIndex: 2 },
      { name: "المرحلة الثانوية", description: "الثانوية العامة وما يعادلها", color: "#F59E0B", orderIndex: 3 },
    ])
    .returning();

  const gradePlan: Record<string, string[]> = {
    "المرحلة الابتدائية": ["الأول الابتدائي", "الثاني الابتدائي", "الثالث الابتدائي", "الرابع الابتدائي", "الخامس الابتدائي", "السادس الابتدائي"],
    "المرحلة الإعدادية": ["الأول الإعدادي", "الثاني الإعدادي", "الثالث الإعدادي"],
    "المرحلة الثانوية": ["الأول الثانوي", "الثاني الثانوي", "الثالث الثانوي"],
  };

  const gradeRows: { id: number; name: string; stageName: string }[] = [];
  for (const stage of stageRows) {
    const names = gradePlan[stage.name] ?? [];
    const inserted = await db
      .insert(grades)
      .values(names.map((name, index) => ({ stageId: stage.id, name, orderIndex: index + 1 })))
      .returning();
    inserted.forEach((g) => gradeRows.push({ id: g.id, name: g.name, stageName: stage.name }));
  }

  const subjectNames = ["اللغة العربية", "الرياضيات", "العلوم", "اللغة الإنجليزية", "الدراسات الاجتماعية"];
  const subjectRows: { id: number; gradeId: number; name: string }[] = [];
  for (const grade of gradeRows) {
    const inserted = await db
      .insert(subjects)
      .values(subjectNames.map((name) => ({ gradeId: grade.id, name })))
      .returning();
    inserted.forEach((s) => subjectRows.push({ id: s.id, gradeId: s.gradeId, name: s.name }));
  }

  const teacherRows = await db
    .insert(teachers)
    .values([
      { name: "أ. محمد عبد الله", phone: "01001234567", subjectName: "اللغة العربية", color: "#2563EB", notes: "خبير النحو والتدريبات" },
      { name: "أ. أحمد فتحي", phone: "01112345678", subjectName: "الرياضيات", color: "#172554", notes: "بنك أسئلة الرياضيات" },
      { name: "م. سارة حسن", phone: "01223456789", subjectName: "العلوم", color: "#0EA5E9" },
      { name: "أ. كريم مصطفى", phone: "01034567890", subjectName: "اللغة الإنجليزية", color: "#7C3AED" },
      { name: "أ. منى إبراهيم", phone: "01145678901", subjectName: "الدراسات الاجتماعية", color: "#F59E0B" },
      { name: "أ. هشام رشاد", phone: "01256789012", subjectName: "الفيزياء", color: "#14B8A6" },
      { name: "أ. نورهان سيد", phone: "01067890123", subjectName: "الكيمياء", color: "#E11D48" },
      { name: "أ. طارق يوسف", phone: "01178901234", subjectName: "الأحياء", color: "#059669" },
    ])
    .returning();

  const coverPalette = [
    { color: "#172554", accent: "#F59E0B", style: "classic" },
    { color: "#2563EB", accent: "#DBEAFE", style: "waves" },
    { color: "#7C3AED", accent: "#FDE68A", style: "grid" },
    { color: "#0F766E", accent: "#FDBA74", style: "arc" },
    { color: "#9F1239", accent: "#FDE68A", style: "classic" },
    { color: "#B45309", accent: "#FEF3C7", style: "waves" },
    { color: "#1E3A8A", accent: "#67E8F9", style: "grid" },
    { color: "#334155", accent: "#F59E0B", style: "arc" },
  ];

  const bookPlan = [
    { title: "مذكرة اللغة العربية الشاملة", grade: "الأول الابتدائي", subject: "اللغة العربية", teacher: 0, pages: 96, price: 45 },
    { title: "بنك أسئلة الرياضيات", grade: "الثاني الابتدائي", subject: "الرياضيات", teacher: 1, pages: 128, price: 55 },
    { title: "المراجعة النهائية في العلوم", grade: "الثالث الابتدائي", subject: "العلوم", teacher: 2, pages: 84, price: 40 },
    { title: "English Grammar Guide", grade: "الرابع الابتدائي", subject: "اللغة الإنجليزية", teacher: 3, pages: 160, price: 70 },
    { title: "مذكرة الدراسات الاجتماعية", grade: "الخامس الابتدائي", subject: "الدراسات الاجتماعية", teacher: 4, pages: 112, price: 50 },
    { title: "تأسيس النحو والتدريبات", grade: "السادس الابتدائي", subject: "اللغة العربية", teacher: 0, pages: 144, price: 60 },
    { title: "مذكرة الرياضيات الشاملة", grade: "الأول الإعدادي", subject: "الرياضيات", teacher: 1, pages: 180, price: 75 },
    { title: "العلوم — بنك الأسئلة", grade: "الثاني الإعدادي", subject: "العلوم", teacher: 2, pages: 132, price: 58 },
    { title: "English Workbook", grade: "الثالث الإعدادي", subject: "اللغة الإنجليزية", teacher: 3, pages: 200, price: 85 },
    { title: "الفيزياء للثانوية العامة", grade: "الثالث الثانوي", subject: "العلوم", teacher: 5, pages: 240, price: 110 },
    { title: "الكيمياء — المراجعة النهائية", grade: "الثالث الثانوي", subject: "العلوم", teacher: 6, pages: 210, price: 100 },
    { title: "الأحياء للصف الثالث الثانوي", grade: "الثالث الثانوي", subject: "العلوم", teacher: 7, pages: 224, price: 105 },
    { title: "اللغة العربية للصف الأول الثانوي", grade: "الأول الثانوي", subject: "اللغة العربية", teacher: 0, pages: 168, price: 72 },
    { title: "تدريبات الرياضيات للثاني الثانوي", grade: "الثاني الثانوي", subject: "الرياضيات", teacher: 1, pages: 196, price: 90 },
    { title: "مذكرة العلوم للصف الثاني الإعدادي", grade: "الثاني الإعدادي", subject: "العلوم", teacher: 2, pages: 120, price: 52 },
    { title: "المراجعة النهائية للغات", grade: "السادس الابتدائي", subject: "اللغة الإنجليزية", teacher: 3, pages: 88, price: 42 },
  ];

  const bookRows: { id: number; title: string; parts: number[]; gradeName: string; subjectName: string }[] = [];

  for (let i = 0; i < bookPlan.length; i += 1) {
    const plan = bookPlan[i];
    const grade = gradeRows.find((g) => g.name === plan.grade) ?? gradeRows[0];
    const subject =
      subjectRows.find((s) => s.gradeId === grade.id && s.name === plan.subject) ??
      subjectRows.find((s) => s.gradeId === grade.id) ??
      subjectRows[0];
    const teacher = teacherRows[plan.teacher] ?? teacherRows[0];
    const palette = coverPalette[i % coverPalette.length];
    const status = i % 7 === 3 ? "printing" : i % 11 === 5 ? "draft" : "available";
    const createdAt = new Date(Date.now() - i * 36 * 60 * 60 * 1000);

    const [book] = await db
      .insert(books)
      .values({
        title: plan.title,
        teacherId: teacher.id,
        subjectId: subject.id,
        gradeId: grade.id,
        description: `مذكرة ${plan.title} — إعداد ${teacher.name}. منسقة وجاهزة للتقسيم والطباعة والتجليد.`,
        pages: plan.pages,
        price: plan.price,
        status,
        printNotes: "ورق أبيض 80 جرام — غلاف كوشيه — تجليد سلك",
        printCount: (i * 7) % 34,
        coverColor: palette.color,
        coverAccent: palette.accent,
        coverStyle: palette.style,
        favorite: i % 5 === 0,
        createdAt,
      })
      .returning();

    const partsCount = plan.pages > 150 ? 3 : plan.pages > 90 ? 2 : 1;
    const size = Math.ceil(plan.pages / partsCount);
    const partIds: number[] = [];
    for (let p = 0; p < partsCount; p += 1) {
      const fromPage = p * size + 1;
      const toPage = Math.min(plan.pages, (p + 1) * size);
      const [part] = await db
        .insert(bookParts)
        .values({
          bookId: book.id,
          partNumber: p + 1,
          title: `الجزء ${p + 1}`,
          fromPage,
          toPage,
          pages: toPage - fromPage + 1,
          price: Math.round((plan.price / partsCount) * 100) / 100,
        })
        .returning();
      partIds.push(part.id);
    }
    bookRows.push({ id: book.id, title: book.title, parts: partIds, gradeName: grade.name, subjectName: subject.name });
  }

  const customerRows = await db
    .insert(customers)
    .values([
      { name: "أحمد محمود السيد", phone: "01000011111", address: "المنصورة — شارع الجيش", notes: "عميل دائم" },
      { name: "مريم خالد عبد الرحمن", phone: "01112223334", address: "طلخا — شارع البحر" },
      { name: "يوسف إبراهيم حسن", phone: "01223334445", address: "ميت غمر" },
      { name: "مكتبة النور التعليمية", phone: "01099998888", address: "المنصورة — الميدان", notes: "موزع تجاري" },
      { name: "سلمى عصام الدين", phone: "01155556666", address: "دكرنس" },
    ])
    .returning();

  const supplierRows = await db
    .insert(suppliers)
    .values([
      { name: "شركة الشرق للورق", phone: "01011112222", address: "القاهرة — العبور", notes: "ورق 80 جرام وكوشيه" },
      { name: "مؤسسة الريادة للتجليد", phone: "01133334444", address: "المنصورة — الصناعية" },
      { name: "مورد أدوات الطباعة الحديثة", phone: "01277778888", address: "طنطا" },
    ])
    .returning();

  const itemRows = await db
    .insert(inventoryItems)
    .values([
      { name: "ورق أبيض A4 80 جرام", category: "paper", unit: "رزمة", quantity: 120, reorderLevel: 40, unitCost: 95, supplierId: supplierRows[0].id },
      { name: "ورق كوشيه للغلاف", category: "cover", unit: "ورقة", quantity: 480, reorderLevel: 150, unitCost: 4.5, supplierId: supplierRows[0].id },
      { name: "سلك تجليد 12 مم", category: "binding", unit: "شريط", quantity: 65, reorderLevel: 80, unitCost: 12, supplierId: supplierRows[1].id },
      { name: "كرتون تغليف", category: "packaging", unit: "قطعة", quantity: 30, reorderLevel: 25, unitCost: 8, supplierId: supplierRows[2].id },
      { name: "دبابيس تدبيس", category: "binding", unit: "علبة", quantity: 12, reorderLevel: 20, unitCost: 15, supplierId: supplierRows[2].id },
      { name: "حبر طابعة أسود", category: "consumable", unit: "خرطوشة", quantity: 7, reorderLevel: 5, unitCost: 320, supplierId: supplierRows[2].id },
    ])
    .returning();

  await db.insert(stockMovements).values([
    { itemId: itemRows[0].id, type: "in", quantity: 50, note: "توريد دفعة أكتوبر" },
    { itemId: itemRows[1].id, type: "out", quantity: 120, note: "صرف لطباعة الأغلفة" },
    { itemId: itemRows[2].id, type: "out", quantity: 35, note: "صرف لتجليد طلبات الأسبوع" },
    { itemId: itemRows[4].id, type: "out", quantity: 8, note: "استهلاك دبابيس" },
    { itemId: itemRows[5].id, type: "in", quantity: 4, note: "شراء أحبار" },
  ]);

  const pricing = {
    paperPrice: 0.9,
    printBwPrice: 0.35,
    printColorPrice: 1.5,
    bindingPrice: 7,
    coverPrice: 4,
    wastagePercent: 3,
    discountPercent: 0,
    rounding: "0.25" as const,
  };

  const orderPlan = [
    { customer: customerRows[0], book: bookRows[0], qty: 1, status: "ready", days: 0 },
    { customer: customerRows[1], book: bookRows[3], qty: 2, status: "printing", days: 1 },
    { customer: customerRows[2], book: bookRows[9], qty: 1, status: "new", days: 2 },
    { customer: customerRows[3], book: bookRows[6], qty: 6, status: "delivered", days: 5 },
  ];

  const createdOrders: { id: number; total: number; name: string; phone: string | null }[] = [];
  for (let i = 0; i < orderPlan.length; i += 1) {
    const plan = orderPlan[i];
    const pages = 60 + i * 24;
    const price = calculatePrice({ pages }, pricing);
    const total = price.total * plan.qty;
    const [order] = await db
      .insert(orders)
      .values({
        orderNumber: `MZ-${String(1041 + i)}`,
        customerName: plan.customer.name,
        customerPhone: plan.customer.phone,
        status: plan.status,
        subtotal: Math.round(total * 1.05 * 100) / 100,
        discount: Math.round(total * 0.05 * 100) / 100,
        total,
        pages: pages * plan.qty,
        notes: "تسليم في المكتبة",
        dueDate: new Date(Date.now() + (i + 1) * 86400000).toISOString().slice(0, 10),
        createdAt: new Date(Date.now() - plan.days * 86400000),
      })
      .returning();
    await db.insert(orderItems).values({
      orderId: order.id,
      bookId: plan.book.id,
      partId: plan.book.parts[0],
      title: `${plan.book.title} — الجزء الأول`,
      pages,
      quantity: plan.qty,
      unitPrice: Math.round((total / plan.qty) * 100) / 100,
      total,
    });
    createdOrders.push({ id: order.id, total, name: plan.customer.name, phone: plan.customer.phone });
  }

  for (let i = 0; i < 3; i += 1) {
    const order = createdOrders[i];
    const paid = i === 1 ? Math.round(order.total * 0.5) : order.total;
    const [invoice] = await db
      .insert(invoices)
      .values({
        invoiceNumber: `INV-20${26}${String(101 + i)}`,
        orderId: order.id,
        customerName: order.name,
        customerPhone: order.phone,
        paymentType: i === 1 ? "credit" : "cash",
        status: i === 1 ? "partial" : "paid",
        subtotal: order.total,
        discount: 0,
        total: order.total,
        paid,
        due: order.total - paid,
        notes: i === 1 ? "متبقي عند الاستلام" : "سداد كامل",
        createdAt: new Date(Date.now() - i * 86400000),
      })
      .returning();
    await db.insert(invoiceItems).values({
      invoiceId: invoice.id,
      description: "طباعة وتجليد مذكرة تعليمية",
      quantity: 1,
      unitPrice: order.total,
      total: order.total,
    });
  }

  await db.insert(printJobs).values([
    { title: "بنك أسئلة الرياضيات — الجزء الأول", bookId: bookRows[1].id, printer: "HP LaserJet M404", copies: 2, sides: "double", colorMode: "bw", pages: 64, status: "completed" },
    { title: "الفيزياء للثانوية العامة — الجزء الثاني", bookId: bookRows[9].id, printer: "Canon iR 2425", copies: 4, sides: "double", colorMode: "bw", pages: 80, status: "printing" },
    { title: "English Workbook — الغلاف", bookId: bookRows[8].id, printer: "Epson L3250", copies: 10, sides: "single", colorMode: "color", pages: 2, status: "prepared" },
  ]);

  const [doc1] = await db
    .insert(pdfDocuments)
    .values({ fileName: "arabic-grade1-full.pdf", pageCount: 100, sizeKb: 4820, bookId: bookRows[0].id, status: "saved" })
    .returning();
  await db.insert(pdfSegments).values([
    { documentId: doc1.id, label: "الجزء الأول", fromPage: 1, toPage: 30, orderIndex: 1 },
    { documentId: doc1.id, label: "الجزء الثاني", fromPage: 31, toPage: 65, orderIndex: 2 },
    { documentId: doc1.id, label: "الجزء الثالث", fromPage: 66, toPage: 100, orderIndex: 3 },
  ]);

  await db.insert(basketItems).values({
    bookId: bookRows[1].id,
    partId: bookRows[1].parts[0],
    title: `${bookRows[1].title} — الجزء الأول`,
    pages: 64,
    quantity: 1,
    unitPrice: 28,
  });

  await db.insert(activities).values([
    { type: "order", message: "تم إنشاء طلب جديد MZ-1041 للعميل أحمد محمود السيد" },
    { type: "print", message: "تم تجهيز ملف الفيزياء للطباعة على Canon iR 2425" },
    { type: "book", message: "أُضيف كتاب الأحياء للصف الثالث الثانوي إلى المكتبة" },
    { type: "invoice", message: "تم إصدار فاتورة INV-20261 بقيمة 165 ج.م" },
    { type: "stock", message: "تنبيه: سلك التجليد أقل من حد إعادة الطلب" },
    { type: "backup", message: "نسخة احتياطية تلقائية لقاعدة البيانات تمت بنجاح" },
  ]);

  await ensureSettings();
  const settingsRow = await db.select().from(settings).limit(1);
  if (settingsRow.length) {
    await db.update(settings).set({ libraryView: "bookshelf" }).where(eq(settings.id, settingsRow[0].id));
  }
}
