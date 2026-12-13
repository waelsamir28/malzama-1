"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { Icon, type IconName } from "@/components/icons";
import { Badge, BookCover, EmptyState } from "@/components/ui";
import { addToBasket, createBook, toggleFavorite } from "@/lib/actions";
import type { LibraryBook, Taxonomy } from "@/lib/data";
import { arNum, bookStatusLabel, egp } from "@/lib/format";

type View = "bookshelf" | "grid" | "list" | "compact";

const views: { value: View; label: string; icon: IconName }[] = [
  { value: "bookshelf", label: "رفوف", icon: "shelf" },
  { value: "grid", label: "بطاقات", icon: "grid" },
  { value: "list", label: "جدول", icon: "list" },
  { value: "compact", label: "مختصر", icon: "compact" },
];

interface Props {
  books: LibraryBook[];
  taxonomy: Taxonomy;
  teachers: { id: number; name: string }[];
  currency: string;
  initialView: View;
  initialFilters: { q?: string; stage?: string; grade?: string; subject?: string; teacher?: string };
  openNew?: boolean;
}

export function LibraryBrowser({ books, taxonomy, teachers, currency, initialView, initialFilters, openNew }: Props) {
  const [view, setView] = useState<View>(initialView);
  const [showForm, setShowForm] = useState(Boolean(openNew));
  const [q, setQ] = useState(initialFilters.q ?? "");
  const [stageId, setStageId] = useState(initialFilters.stage ?? "");
  const [gradeId, setGradeId] = useState(initialFilters.grade ?? "");
  const [subjectId, setSubjectId] = useState(initialFilters.subject ?? "");
  const [teacherId, setTeacherId] = useState(initialFilters.teacher ?? "");
  const [status, setStatus] = useState("all");
  const [sort, setSort] = useState("newest");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      const stored = window.localStorage.getItem("malzama:libraryView") as View | null;
      if (stored && views.some((v) => v.value === stored)) setView(stored);
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function changeView(next: View) {
    setView(next);
    window.localStorage.setItem("malzama:libraryView", next);
  }

  const gradeOptions = useMemo(() => {
    const all = taxonomy.flatMap((stage) => stage.grades.map((grade) => ({ ...grade, stageId: stage.id, stageName: stage.name })));
    return stageId ? all.filter((g) => String(g.stageId) === stageId) : all;
  }, [taxonomy, stageId]);

  const subjectOptions = useMemo(() => {
    const all = taxonomy.flatMap((stage) =>
      stage.grades.flatMap((grade) => grade.subjects.map((subject) => ({ ...subject, gradeId: grade.id, gradeName: grade.name }))),
    );
    return gradeId ? all.filter((s) => String(s.gradeId) === gradeId) : all;
  }, [taxonomy, gradeId]);

  const filtered = useMemo(() => {
    const query = q.trim().toLowerCase();
    const list = books.filter((book) => {
      if (stageId && book.stageName !== taxonomy.find((s) => String(s.id) === stageId)?.name) return false;
      if (gradeId && String(book.gradeId) !== gradeId) return false;
      if (subjectId && String(book.subjectId) !== subjectId) return false;
      if (teacherId && String(book.teacherId) !== teacherId) return false;
      if (status !== "all" && book.status !== status) return false;
      if (!query) return true;
      return [book.title, book.teacherName, book.subjectName, book.gradeName, book.stageName, ...book.parts.map((p) => p.title)]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query));
    });
    const sorted = [...list];
    switch (sort) {
      case "title":
        sorted.sort((a, b) => a.title.localeCompare(b.title, "ar"));
        break;
      case "priceAsc":
        sorted.sort((a, b) => a.price - b.price);
        break;
      case "priceDesc":
        sorted.sort((a, b) => b.price - a.price);
        break;
      case "pages":
        sorted.sort((a, b) => b.pages - a.pages);
        break;
      case "teacher":
        sorted.sort((a, b) => (a.teacherName ?? "").localeCompare(b.teacherName ?? "", "ar"));
        break;
      case "usage":
        sorted.sort((a, b) => b.printCount - a.printCount);
        break;
      default:
        sorted.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    return sorted;
  }, [books, q, stageId, gradeId, subjectId, teacherId, status, sort, taxonomy]);

  const activeStage = taxonomy.find((stage) => String(stage.id) === stageId);
  const activeGrade = activeStage?.grades.find((grade) => String(grade.id) === gradeId);
  const activeSubject = activeGrade?.subjects.find((subject) => String(subject.id) === subjectId);

  const reset = () => {
    setQ("");
    setStageId("");
    setGradeId("");
    setSubjectId("");
    setTeacherId("");
    setStatus("all");
  };

  const shelves = useMemo(() => {
    const grouped = new Map<string, LibraryBook[]>();
    for (const book of filtered) {
      const key = book.subjectName ?? "بدون مادة";
      const arr = grouped.get(key) ?? [];
      arr.push(book);
      grouped.set(key, arr);
    }
    return Array.from(grouped.entries()).map(([name, items]) => ({ name, items }));
  }, [filtered]);

  const actions = (book: LibraryBook) => (
    <div className="flex flex-wrap items-center gap-1">
      <Link href={`/library/${book.id}`} className="btn btn-ghost btn-xs" title="معاينة">
        <Icon name="eye" size={13} />
      </Link>
      <Link href={`/split?bookId=${book.id}`} className="btn btn-ghost btn-xs" title="تقسيم PDF">
        <Icon name="split" size={13} />
      </Link>
      <Link href={`/library/${book.id}?edit=1`} className="btn btn-ghost btn-xs" title="تعديل">
        <Icon name="edit" size={13} />
      </Link>
      <form action={toggleFavorite}>
        <input type="hidden" name="id" value={book.id} />
        <button type="submit" className="btn btn-ghost btn-xs" title="إضافة للمفضلة">
          <Icon name="heart" size={13} className={book.favorite ? "fill-rose-500 text-rose-500" : ""} />
        </button>
      </form>
      <form action={addToBasket}>
        <input type="hidden" name="bookId" value={book.id} />
        <input type="hidden" name="partId" value={book.parts[0]?.id ?? ""} />
        <button type="submit" className="btn btn-primary btn-xs" title="إضافة لسلة الطالب">
          <Icon name="cart" size={13} /> سلة
        </button>
      </form>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* breadcrumb + toolbar */}
      <div className="card flex flex-wrap items-center justify-between gap-2 p-3">
        <div className="flex flex-wrap items-center gap-1 text-[11px] font-bold">
          <button type="button" onClick={() => { setStageId(""); setGradeId(""); setSubjectId(""); }} className="chip">
            <Icon name="library" size={12} /> المكتبة الرقمية
          </button>
          {activeStage ? (
            <>
              <Icon name="chevronLeft" size={12} className="muted" />
              <button type="button" onClick={() => { setGradeId(""); setSubjectId(""); }} className="chip">{activeStage.name}</button>
            </>
          ) : null}
          {activeGrade ? (
            <>
              <Icon name="chevronLeft" size={12} className="muted" />
              <button type="button" onClick={() => setSubjectId("")} className="chip">{activeGrade.name}</button>
            </>
          ) : null}
          {activeSubject ? (
            <>
              <Icon name="chevronLeft" size={12} className="muted" />
              <span className="chip border-royal/30! bg-royal/10! text-royal!">{activeSubject.name}</span>
            </>
          ) : null}
        </div>

        <div className="flex items-center gap-1.5">
          <span className="muted text-[11px] font-bold">{arNum(filtered.length)} كتاب</span>
          <div className="flex items-center gap-0.5 rounded-xl border p-0.5" style={{ borderColor: "var(--line)" }}>
            {views.map((item) => (
              <button
                key={item.value}
                type="button"
                onClick={() => changeView(item.value)}
                title={item.label}
                className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[10px] font-extrabold transition"
                style={view === item.value ? { background: "#2563EB", color: "#fff" } : { color: "var(--muted)" }}
              >
                <Icon name={item.icon} size={13} />
                <span className="hidden sm:inline">{item.label}</span>
              </button>
            ))}
          </div>
          <button type="button" onClick={() => setShowForm((prev) => !prev)} className="btn btn-primary btn-xs">
            <Icon name={showForm ? "x" : "plus"} size={13} /> {showForm ? "إغلاق" : "كتاب جديد"}
          </button>
        </div>
      </div>

      {showForm ? (
        <form action={createBook} className="card fade-up p-4">
          <div className="mb-3 flex items-center gap-2">
            <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-royal/10 text-royal">
              <Icon name="library" size={16} />
            </span>
            <div>
              <p className="text-sm font-extrabold">إضافة كتاب / مذكرة جديدة</p>
              <p className="muted text-[10px]">سيتم إنشاء الأجزاء تلقائيًا حسب عدد الأجزاء المطلوب</p>
            </div>
          </div>
          <div className="grid gap-2.5 sm:grid-cols-2 lg:grid-cols-4">
            <label className="block sm:col-span-2">
              <span className="label">اسم الكتاب</span>
              <input name="title" className="input" required placeholder="مثال: مذكرة اللغة العربية الشاملة" />
            </label>
            <label className="block">
              <span className="label">عدد الصفحات</span>
              <input name="pages" type="number" min={1} defaultValue={100} className="input" required />
            </label>
            <label className="block">
              <span className="label">السعر (ج.م)</span>
              <input name="price" type="number" min={0} step={0.25} defaultValue={50} className="input" />
            </label>
            <label className="block">
              <span className="label">المدرس</span>
              <select name="teacherId" className="select">
                <option value="">بدون</option>
                {teachers.map((t) => (
                  <option key={t.id} value={t.id}>{t.name}</option>
                ))}
              </select>
            </label>
            <label className="block">
              <span className="label">الصف</span>
              <select name="gradeId" className="select">
                <option value="">بدون</option>
                {taxonomy.flatMap((stage) => stage.grades.map((grade) => (
                  <option key={grade.id} value={grade.id}>{stage.name} — {grade.name}</option>
                )))}
              </select>
            </label>
            <label className="block">
              <span className="label">المادة</span>
              <select name="subjectId" className="select">
                <option value="">بدون</option>
                {taxonomy.flatMap((stage) => stage.grades.flatMap((grade) => grade.subjects.map((subject) => (
                  <option key={subject.id} value={subject.id}>{grade.name} — {subject.name}</option>
                ))))}
              </select>
            </label>
            <label className="block">
              <span className="label">عدد الأجزاء</span>
              <input name="partsCount" type="number" min={1} max={6} defaultValue={2} className="input" />
            </label>
            <label className="block">
              <span className="label">الحالة</span>
              <select name="status" className="select">
                <option value="available">متاح</option>
                <option value="printing">قيد الطباعة</option>
                <option value="draft">مسودة</option>
                <option value="archived">مؤرشف</option>
              </select>
            </label>
            <label className="block">
              <span className="label">لون الغلاف</span>
              <input name="coverColor" type="color" defaultValue="#172554" className="input h-9 p-1" />
            </label>
            <label className="block">
              <span className="label">لون التمييز</span>
              <input name="coverAccent" type="color" defaultValue="#F59E0B" className="input h-9 p-1" />
            </label>
            <label className="block sm:col-span-2">
              <span className="label">ملاحظات الطباعة</span>
              <input name="printNotes" className="input" placeholder="ورق 80 جرام — غلاف كوشيه — تجليد سلك" />
            </label>
            <label className="block sm:col-span-2 lg:col-span-4">
              <span className="label">الوصف</span>
              <input name="description" className="input" placeholder="وصف مختصر للمذكرة ومحتواها" />
            </label>
          </div>
          <div className="mt-3 flex justify-end">
            <button type="submit" className="btn btn-primary">
              <Icon name="check" size={15} /> حفظ الكتاب
            </button>
          </div>
        </form>
      ) : null}

      {/* filters */}
      <div className="card p-3">
        <div className="grid gap-2 md:grid-cols-3 xl:grid-cols-6">
          <label className="relative block xl:col-span-2">
            <span className="muted pointer-events-none absolute inset-y-0 right-2.5 flex items-center">
              <Icon name="search" size={14} />
            </span>
            <input value={q} onChange={(e) => setQ(e.target.value)} className="input h-9 pr-8 text-xs" placeholder="بحث فوري: عنوان، مدرس، مادة، جزء..." />
          </label>
          <select value={stageId} onChange={(e) => { setStageId(e.target.value); setGradeId(""); setSubjectId(""); }} className="select h-9 text-xs">
            <option value="">كل المراحل</option>
            {taxonomy.map((stage) => (
              <option key={stage.id} value={stage.id}>{stage.name}</option>
            ))}
          </select>
          <select value={gradeId} onChange={(e) => { setGradeId(e.target.value); setSubjectId(""); }} className="select h-9 text-xs">
            <option value="">كل الصفوف</option>
            {gradeOptions.map((grade) => (
              <option key={grade.id} value={grade.id}>{grade.name}</option>
            ))}
          </select>
          <select value={subjectId} onChange={(e) => setSubjectId(e.target.value)} className="select h-9 text-xs">
            <option value="">كل المواد</option>
            {subjectOptions.map((subject) => (
              <option key={subject.id} value={subject.id}>{subject.name}</option>
            ))}
          </select>
          <select value={teacherId} onChange={(e) => setTeacherId(e.target.value)} className="select h-9 text-xs">
            <option value="">كل المدرسين</option>
            {teachers.map((teacher) => (
              <option key={teacher.id} value={teacher.id}>{teacher.name}</option>
            ))}
          </select>
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="select h-9 text-xs">
            <option value="all">كل الحالات</option>
            <option value="available">متاح</option>
            <option value="printing">قيد الطباعة</option>
            <option value="draft">مسودة</option>
            <option value="archived">مؤرشف</option>
          </select>
          <select value={sort} onChange={(e) => setSort(e.target.value)} className="select h-9 text-xs">
            <option value="newest">الأحدث إضافة</option>
            <option value="title">الاسم</option>
            <option value="priceAsc">السعر تصاعدي</option>
            <option value="priceDesc">السعر تنازلي</option>
            <option value="pages">عدد الصفحات</option>
            <option value="teacher">المدرس</option>
            <option value="usage">الأكثر استخدامًا</option>
          </select>
          <button type="button" onClick={reset} className="btn btn-ghost btn-xs h-9">
            <Icon name="refresh" size={13} /> إعادة ضبط
          </button>
        </div>
      </div>

      {!filtered.length ? (
        <EmptyState
          icon="library"
          title="لا توجد نتائج مطابقة"
          description="جرّب تعديل الفلاتر أو إضافة كتاب جديد إلى المكتبة."
          action={
            <button type="button" onClick={reset} className="btn btn-primary btn-xs mt-2">
              مسح الفلاتر
            </button>
          }
        />
      ) : view === "bookshelf" ? (
        <div className="space-y-5">
          {shelves.map((shelf) => (
            <section key={shelf.name} className="shelf-row fade-up">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-linear-to-br from-navy to-royal text-white">
                    <Icon name="subject" size={14} />
                  </span>
                  <h3 className="text-sm font-extrabold">{shelf.name}</h3>
                  <span className="chip">{arNum(shelf.items.length)} كتاب</span>
                </div>
                <span className="muted text-[10px]">{shelf.items[0]?.gradeName ?? ""}</span>
              </div>
              <div className="scroll-thin flex gap-4 overflow-x-auto pb-3">
                {shelf.items.map((book) => (
                  <article key={book.id} className="group w-[118px] shrink-0">
                    <Link href={`/library/${book.id}`}>
                      <BookCover title={book.title} subject={book.subjectName} color={book.coverColor} accent={book.coverAccent} style={book.coverStyle} size="md" />
                    </Link>
                    <div className="mt-2">
                      <Link href={`/library/${book.id}`} className="line-clamp-2 text-[11px] font-extrabold leading-4 group-hover:text-royal">
                        {book.title}
                      </Link>
                      <p className="muted mt-0.5 truncate text-[10px]">{book.teacherName ?? "—"}</p>
                      <div className="mt-1 flex items-center justify-between">
                        <span className="text-[10px] font-black text-royal">{egp(book.price, currency)}</span>
                        <span className="muted text-[9px]">{arNum(book.parts.length)} جزء</span>
                      </div>
                      <div className="mt-1.5 opacity-0 transition group-hover:opacity-100">{actions(book)}</div>
                    </div>
                  </article>
                ))}
              </div>
            </section>
          ))}
        </div>
      ) : view === "grid" ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {filtered.map((book) => {
            const statusInfo = bookStatusLabel(book.status);
            return (
              <article key={book.id} className="card fade-up flex gap-3 p-3">
                <Link href={`/library/${book.id}`} className="shrink-0">
                  <BookCover title={book.title} subject={book.subjectName} color={book.coverColor} accent={book.coverAccent} style={book.coverStyle} size="md" />
                </Link>
                <div className="flex min-w-0 flex-1 flex-col">
                  <div className="flex items-start justify-between gap-1">
                    <Link href={`/library/${book.id}`} className="line-clamp-2 text-xs font-extrabold leading-5 hover:text-royal">{book.title}</Link>
                    <Badge tone={statusInfo.tone}>{statusInfo.label}</Badge>
                  </div>
                  <p className="muted mt-1 text-[10px]">{book.teacherName ?? "بدون مدرس"} · {book.subjectName ?? "بدون مادة"}</p>
                  <p className="muted text-[10px]">{book.gradeName ?? "—"} · {arNum(book.parts.length)} جزء · {arNum(book.pages)} صفحة</p>
                  <div className="mt-1.5 flex items-center justify-between">
                    <span className="text-sm font-black text-royal">{egp(book.price, currency)}</span>
                    <span className="chip">{arNum(book.printCount)} طباعة</span>
                  </div>
                  <div className="mt-auto pt-2">{actions(book)}</div>
                </div>
              </article>
            );
          })}
        </div>
      ) : view === "list" ? (
        <div className="card overflow-x-auto p-0">
          <table className="table-base">
            <thead>
              <tr>
                <th>الكتاب</th>
                <th>المدرس</th>
                <th>المادة</th>
                <th>الصف</th>
                <th>الأجزاء</th>
                <th>الصفحات</th>
                <th>السعر</th>
                <th>الحالة</th>
                <th>إجراءات</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((book) => {
                const statusInfo = bookStatusLabel(book.status);
                return (
                  <tr key={book.id}>
                    <td>
                      <div className="flex items-center gap-2">
                        <BookCover title={book.title} color={book.coverColor} accent={book.coverAccent} style={book.coverStyle} size="sm" className="h-12! w-[34px]!" />
                        <Link href={`/library/${book.id}`} className="font-bold hover:text-royal">{book.title}</Link>
                      </div>
                    </td>
                    <td className="muted">{book.teacherName ?? "—"}</td>
                    <td>{book.subjectName ?? "—"}</td>
                    <td className="muted text-[11px]">{book.gradeName ?? "—"}</td>
                    <td>{arNum(book.parts.length)}</td>
                    <td>{arNum(book.pages)}</td>
                    <td className="font-extrabold">{egp(book.price, currency)}</td>
                    <td><Badge tone={statusInfo.tone}>{statusInfo.label}</Badge></td>
                    <td>{actions(book)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
          {filtered.map((book) => (
            <div key={book.id} className="card flex items-center gap-2 p-2">
              <BookCover title={book.title} color={book.coverColor} accent={book.coverAccent} style={book.coverStyle} size="sm" className="h-10! w-8! rounded-sm!" />
              <div className="min-w-0 flex-1">
                <Link href={`/library/${book.id}`} className="block truncate text-[11px] font-extrabold hover:text-royal">{book.title}</Link>
                <p className="muted truncate text-[9px]">{book.subjectName} · {book.gradeName} · {arNum(book.pages)} صفحة</p>
              </div>
              <span className="text-[11px] font-black text-royal">{egp(book.price, currency)}</span>
              <form action={addToBasket}>
                <input type="hidden" name="bookId" value={book.id} />
                <input type="hidden" name="partId" value={book.parts[0]?.id ?? ""} />
                <button type="submit" className="icon-btn h-7! w-7! rounded-lg!" title="إضافة للسلة">
                  <Icon name="cart" size={13} />
                </button>
              </form>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
