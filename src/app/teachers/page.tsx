import Link from "next/link";
import { Icon } from "@/components/icons";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { createTeacher, deleteTeacher } from "@/lib/actions";
import { getTeachers } from "@/lib/data";
import { arNum, initials } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function TeachersPage() {
  const teachers = await getTeachers();

  return (
    <div>
      <PageHeader
        title="المدرسون"
        subtitle="بيانات المدرسين والمواد والملاحظات وإحصائيات الكتب والصفحات المرتبطة بكل مدرس."
        icon="teacher"
        actions={
          <Link href="/library?new=1" className="btn btn-primary">
            <Icon name="plus" size={15} /> إضافة كتاب لمدرس
          </Link>
        }
      />

      <div className="grid gap-4 lg:grid-cols-4">
        <Card title="إضافة مدرس" icon="teacher" className="lg:col-span-1">
          <form action={createTeacher} className="space-y-2.5">
            <label className="block">
              <span className="label">اسم المدرس</span>
              <input name="name" className="input" required placeholder="أ. محمد عبد الله" />
            </label>
            <label className="block">
              <span className="label">رقم الهاتف</span>
              <input name="phone" className="input" dir="ltr" placeholder="01000000000" />
            </label>
            <label className="block">
              <span className="label">المادة</span>
              <input name="subjectName" className="input" placeholder="اللغة العربية" />
            </label>
            <label className="block">
              <span className="label">اللون التعريفي</span>
              <input name="color" type="color" defaultValue="#2563EB" className="input h-9 p-1" />
            </label>
            <label className="block">
              <span className="label">ملاحظات</span>
              <textarea name="notes" rows={2} className="textarea" placeholder="ملاحظات داخلية" />
            </label>
            <button type="submit" className="btn btn-primary w-full"><Icon name="plus" size={14} /> حفظ المدرس</button>
          </form>
        </Card>

        <div className="grid gap-3 sm:grid-cols-2 lg:col-span-3">
          {teachers.map((teacher) => (
            <Card key={teacher.id} className="fade-up">
              <div className="flex items-start gap-2.5">
                <span
                  className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl text-sm font-black text-white"
                  style={{ background: `linear-gradient(135deg, ${teacher.color}, ${teacher.color}bb)` }}
                >
                  {initials(teacher.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <div className="flex items-start justify-between gap-1">
                    <p className="truncate text-sm font-extrabold">{teacher.name}</p>
                    <form action={deleteTeacher}>
                      <input type="hidden" name="id" value={teacher.id} />
                      <button type="submit" className="text-rose-500" title="حذف"><Icon name="trash" size={13} /></button>
                    </form>
                  </div>
                  <p className="muted text-[10px]">{teacher.subjectName ?? "بدون مادة"} {teacher.phone ? `· ${teacher.phone}` : ""}</p>
                  <div className="mt-1.5 flex flex-wrap gap-1">
                    <Badge tone="blue">{arNum(teacher.booksCount)} كتاب</Badge>
                    <Badge tone="violet">{arNum(teacher.pagesTotal)} صفحة</Badge>
                  </div>
                  {teacher.notes ? <p className="muted mt-1.5 line-clamp-2 text-[10px] leading-5">{teacher.notes}</p> : null}
                </div>
              </div>
            </Card>
          ))}
          {!teachers.length ? <EmptyState icon="teacher" title="لا يوجد مدرسون" description="أضف أول مدرس من النموذج المجاور." /> : null}
        </div>
      </div>
    </div>
  );
}
