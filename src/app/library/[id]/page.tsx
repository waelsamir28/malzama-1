import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { Badge, BookCover, Card, EmptyState, PageHeader } from "@/components/ui";
import { addBookPart, addToBasket, deleteBook, deleteBookPart, toggleFavorite, updateBook } from "@/lib/actions";
import { getBook, getPdfDocuments, getSettings, getTaxonomy } from "@/lib/data";
import { arDate, arNum, bookStatusLabel, egp } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function BookDetailsPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ edit?: string }>;
}) {
  const { id } = await params;
  const { edit } = await searchParams;
  const bookId = Number(id);
  if (!Number.isFinite(bookId)) notFound();

  const [book, settings, taxonomy, documents] = await Promise.all([
    getBook(bookId),
    getSettings(),
    getTaxonomy(),
    getPdfDocuments(),
  ]);
  if (!book) notFound();

  const statusInfo = bookStatusLabel(book.status);
  const relatedDocs = documents.filter((doc) => doc.bookId === book.id);
  const totalPartPages = book.parts.reduce((sum, part) => sum + part.pages, 0);

  return (
    <div className="space-y-5">
      <PageHeader
        title={book.title}
        subtitle={`${book.subjectName ?? "بدون مادة"} · ${book.gradeName ?? "بدون صف"}`}
        icon="library"
        actions={
          <>
            <Link href={`/split?bookId=${book.id}`} className="btn btn-ghost">
              <Icon name="split" size={15} /> تقسيم PDF
            </Link>
            <form action={toggleFavorite}>
              <input type="hidden" name="id" value={book.id} />
              <button type="submit" className="btn btn-ghost">
                <Icon name="heart" size={15} className={book.favorite ? "fill-rose-500 text-rose-500" : ""} />
                {book.favorite ? "إزالة من المفضلة" : "إضافة للمفضلة"}
              </button>
            </form>
            <form action={addToBasket}>
              <input type="hidden" name="bookId" value={book.id} />
              <input type="hidden" name="partId" value={book.parts[0]?.id ?? ""} />
              <button type="submit" className="btn btn-primary">
                <Icon name="cart" size={15} /> إضافة للسلة
              </button>
            </form>
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-1 text-[11px] font-bold">
        <Link href="/library" className="chip"><Icon name="library" size={12} /> المكتبة</Link>
        <Icon name="chevronLeft" size={12} className="muted" />
        <Link href={`/library?stage=${taxonomy.find((s) => s.name === book.stageName)?.id ?? ""}`} className="chip">{book.stageName ?? "—"}</Link>
        <Icon name="chevronLeft" size={12} className="muted" />
        <span className="chip">{book.gradeName ?? "—"}</span>
        <Icon name="chevronLeft" size={12} className="muted" />
        <span className="chip border-royal/30! bg-royal/10! text-royal!">{book.subjectName ?? "—"}</span>
      </div>

      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <div className="flex flex-col items-center gap-3">
            <BookCover title={book.title} subject={book.subjectName} color={book.coverColor} accent={book.coverAccent} style={book.coverStyle} size="xl" />
            <div className="flex items-center gap-2">
              <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
              <Badge tone="blue">{arNum(book.printCount)} طباعة</Badge>
              {book.favorite ? <Badge tone="rose">مفضلة</Badge> : null}
            </div>
            <div className="w-full space-y-1.5 text-[11px]">
              {[
                { label: "السعر", value: egp(book.price, settings.currency) },
                { label: "عدد الصفحات", value: `${arNum(book.pages)} صفحة` },
                { label: "عدد الأجزاء", value: `${arNum(book.parts.length)} جزء` },
                { label: "تاريخ الإضافة", value: arDate(book.createdAt) },
                { label: "ملاحظات الطباعة", value: book.printNotes ?? "—" },
              ].map((row) => (
                <div key={row.label} className="flex items-center justify-between gap-2 rounded-lg px-2 py-1.5" style={{ background: "var(--soft)" }}>
                  <span className="muted">{row.label}</span>
                  <span className="font-bold">{row.value}</span>
                </div>
              ))}
            </div>
            {book.description ? <p className="muted w-full text-[11px] leading-6">{book.description}</p> : null}
            {book.sourceFile || book.coverFile ? (
              <div className="flex w-full flex-wrap gap-1.5">
                {book.sourceFile ? (
                  <a href={`/api/files/${book.id}?kind=source`} className="btn btn-ghost btn-xs flex-1" download>
                    <Icon name="download" size={12} /> الملف الأصلي
                  </a>
                ) : null}
                {book.coverFile ? (
                  <a href={`/api/files/${book.id}?kind=cover`} className="btn btn-ghost btn-xs flex-1" download>
                    <Icon name="download" size={12} /> الغلاف
                  </a>
                ) : null}
              </div>
            ) : null}
            <form action={deleteBook} className="w-full">
              <input type="hidden" name="id" value={book.id} />
              <button type="submit" className="btn btn-danger w-full">
                <Icon name="trash" size={14} /> حذف الكتاب
              </button>
            </form>
          </div>
        </Card>

        <div className="space-y-4 lg:col-span-2">
          <Card title="تعديل بيانات الكتاب" subtitle="كل البيانات قابلة للتعديل من داخل البرنامج" icon="edit">
            <form action={updateBook} className="grid gap-2.5 sm:grid-cols-2">
              <input type="hidden" name="id" value={book.id} />
              <label className="block sm:col-span-2">
                <span className="label">اسم الكتاب</span>
                <input name="title" defaultValue={book.title} className="input" required />
              </label>
              <label className="block">
                <span className="label">الصف</span>
                <select name="gradeId" defaultValue={book.gradeId ?? ""} className="select">
                  <option value="">بدون</option>
                  {taxonomy.flatMap((stage) => stage.grades.map((grade) => (
                    <option key={grade.id} value={grade.id}>{stage.name} — {grade.name}</option>
                  )))}
                </select>
              </label>
              <label className="block">
                <span className="label">المادة</span>
                <select name="subjectId" defaultValue={book.subjectId ?? ""} className="select">
                  <option value="">بدون</option>
                  {taxonomy.flatMap((stage) => stage.grades.flatMap((grade) => grade.subjects.map((subject) => (
                    <option key={subject.id} value={subject.id}>{grade.name} — {subject.name}</option>
                  ))))}
                </select>
              </label>
              <label className="block">
                <span className="label">الحالة</span>
                <select name="status" defaultValue={book.status} className="select">
                  <option value="available">متاح</option>
                  <option value="printing">قيد الطباعة</option>
                  <option value="draft">مسودة</option>
                  <option value="archived">مؤرشف</option>
                </select>
              </label>
              <label className="block">
                <span className="label">عدد الصفحات</span>
                <input name="pages" type="number" min={1} defaultValue={book.pages} className="input" />
              </label>
              <label className="block">
                <span className="label">السعر</span>
                <input name="price" type="number" min={0} step={0.25} defaultValue={book.price} className="input" />
              </label>
              <label className="block">
                <span className="label">لون الغلاف</span>
                <input name="coverColor" type="color" defaultValue={book.coverColor} className="input h-9 p-1" />
              </label>
              <label className="block">
                <span className="label">لون التمييز</span>
                <input name="coverAccent" type="color" defaultValue={book.coverAccent} className="input h-9 p-1" />
              </label>
              <label className="block sm:col-span-2">
                <span className="label">ملاحظات الطباعة</span>
                <input name="printNotes" defaultValue={book.printNotes ?? ""} className="input" />
              </label>
              <label className="block sm:col-span-2">
                <span className="label">الوصف</span>
                <textarea name="description" defaultValue={book.description ?? ""} className="textarea" rows={2} />
              </label>
              <div className="sm:col-span-2 flex justify-end">
                <button type="submit" className="btn btn-primary"><Icon name="check" size={15} /> حفظ التعديلات</button>
              </div>
            </form>
          </Card>

          <Card
            title="أجزاء الكتاب"
            subtitle={`${arNum(book.parts.length)} جزء — ${arNum(totalPartPages)} صفحة مجزأة`}
            icon="layers"
            action={<Link href={`/split?bookId=${book.id}`} className="btn btn-ghost btn-xs"><Icon name="split" size={13} /> تقسيم جديد</Link>}
          >
            {book.parts.length ? (
              <div className="overflow-x-auto">
                <table className="table-base">
                  <thead>
                    <tr><th>الجزء</th><th>من صفحة</th><th>إلى صفحة</th><th>الصفحات</th><th>السعر</th><th>إجراء</th></tr>
                  </thead>
                  <tbody>
                    {book.parts.map((part) => (
                      <tr key={part.id}>
                        <td className="font-bold">{part.title}</td>
                        <td>{arNum(part.fromPage)}</td>
                        <td>{arNum(part.toPage)}</td>
                        <td>{arNum(part.pages)}</td>
                        <td className="font-extrabold">{egp(part.price, settings.currency)}</td>
                        <td>
                          <div className="flex items-center gap-1">
                            <form action={addToBasket}>
                              <input type="hidden" name="bookId" value={book.id} />
                              <input type="hidden" name="partId" value={part.id} />
                              <button className="btn btn-primary btn-xs" type="submit"><Icon name="cart" size={12} /> سلة</button>
                            </form>
                            <form action={deleteBookPart}>
                              <input type="hidden" name="id" value={part.id} />
                              <button className="btn btn-danger btn-xs" type="submit"><Icon name="trash" size={12} /></button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon="layers" title="لا توجد أجزاء محفوظة" description="استخدم صفحة تقسيم PDF لإنشاء أجزاء من الملف الأصلي." />
            )}

            <form action={addBookPart} className="mt-3 grid gap-2 rounded-xl border border-dashed p-2.5 hairline sm:grid-cols-5">
              <input type="hidden" name="bookId" value={book.id} />
              <label className="block sm:col-span-2">
                <span className="label">اسم الجزء</span>
                <input name="title" className="input h-9" placeholder="الجزء الرابع" />
              </label>
              <label className="block">
                <span className="label">من</span>
                <input name="fromPage" type="number" min={1} defaultValue={1} className="input h-9" />
              </label>
              <label className="block">
                <span className="label">إلى</span>
                <input name="toPage" type="number" min={1} defaultValue={book.pages} className="input h-9" />
              </label>
              <div className="flex items-end gap-1">
                <label className="block flex-1">
                  <span className="label">السعر</span>
                  <input name="price" type="number" min={0} step={0.25} defaultValue={0} className="input h-9" />
                </label>
                <button type="submit" className="btn btn-primary btn-xs h-9"><Icon name="plus" size={13} /></button>
              </div>
            </form>
          </Card>

          <Card title="إصدارات الملفات" subtitle="سجل ملفات PDF والأجزاء المرتبطة بالكتاب" icon="file">
            {relatedDocs.length ? (
              <ul className="space-y-2">
                {relatedDocs.map((doc) => (
                  <li key={doc.id} className="soft-card p-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-[11px] font-extrabold" dir="ltr">{doc.fileName}</span>
                      <Badge tone="blue">{doc.pageCount} صفحة</Badge>
                    </div>
                    <div className="mt-1 flex flex-wrap gap-1">
                      {doc.segments.map((segment) => (
                        <span key={segment.id} className="chip">{segment.label}: {segment.fromPage}–{segment.toPage}</span>
                      ))}
                    </div>
                    <p className="muted mt-1 text-[10px]">أُضيف {arDate(doc.createdAt)}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon="file" title="لا توجد ملفات PDF مسجلة" description="استورد ملفًا من صفحة تقسيم PDF ثم احفظه كأجزاء لهذا الكتاب." />
            )}
          </Card>
        </div>
      </div>
      {edit === "1" ? <p className="muted text-[10px]">يمكنك تعديل أي بيان أعلاه مباشرة — التغييرات تُحفظ في قاعدة البيانات فورًا.</p> : null}
    </div>
  );
}
