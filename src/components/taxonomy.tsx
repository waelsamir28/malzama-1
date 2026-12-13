import { Icon } from "@/components/icons";
import { Badge, Card, EmptyState } from "@/components/ui";
import { createGrade, createStage, createSubject, deleteGrade, deleteStage, deleteSubject } from "@/lib/actions";
import type { Taxonomy } from "@/lib/data";

export function StagesView({ taxonomy }: { taxonomy: Taxonomy }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title="إضافة مرحلة تعليمية" icon="stage" className="lg:col-span-1">
        <form action={createStage} className="space-y-2.5">
          <label className="block">
            <span className="label">اسم المرحلة</span>
            <input name="name" className="input" required placeholder="مثال: المرحلة الابتدائية" />
          </label>
          <label className="block">
            <span className="label">وصف مختصر</span>
            <input name="description" className="input" placeholder="من الصف الأول إلى السادس" />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block">
              <span className="label">اللون</span>
              <input name="color" type="color" defaultValue="#2563EB" className="input h-9 p-1" />
            </label>
            <label className="block">
              <span className="label">الترتيب</span>
              <input name="orderIndex" type="number" min={1} defaultValue={taxonomy.length + 1} className="input" />
            </label>
          </div>
          <button type="submit" className="btn btn-primary w-full"><Icon name="plus" size={14} /> إضافة المرحلة</button>
        </form>
      </Card>

      <div className="grid gap-3 sm:grid-cols-2 lg:col-span-2">
        {taxonomy.map((stage) => (
          <Card key={stage.id} className="fade-up">
            <div className="flex items-start justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl text-white" style={{ background: stage.color }}>
                  <Icon name="stage" size={18} />
                </span>
                <div>
                  <p className="text-sm font-extrabold">{stage.name}</p>
                  <p className="muted text-[10px]">{stage.description ?? "مرحلة تعليمية"}</p>
                </div>
              </div>
              <form action={deleteStage}>
                <input type="hidden" name="id" value={stage.id} />
                <button className="btn btn-danger btn-xs" type="submit"><Icon name="trash" size={12} /></button>
              </form>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              <Badge tone="blue">{stage.grades.length} صف</Badge>
              <Badge tone="violet">{stage.grades.reduce((sum, g) => sum + g.subjects.length, 0)} مادة</Badge>
            </div>
            <div className="mt-2 flex flex-wrap gap-1">
              {stage.grades.map((grade) => (
                <span key={grade.id} className="chip">{grade.name}</span>
              ))}
            </div>
          </Card>
        ))}
        {!taxonomy.length ? <EmptyState icon="stage" title="لا توجد مراحل" description="أضف أول مرحلة تعليمية من النموذج." /> : null}
      </div>
    </div>
  );
}

export function GradesView({ taxonomy }: { taxonomy: Taxonomy }) {
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title="إضافة صف دراسي" icon="grade" className="lg:col-span-1">
        <form action={createGrade} className="space-y-2.5">
          <label className="block">
            <span className="label">المرحلة</span>
            <select name="stageId" className="select" required>
              {taxonomy.map((stage) => <option key={stage.id} value={stage.id}>{stage.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label">اسم الصف</span>
            <input name="name" className="input" required placeholder="مثال: الرابع الابتدائي" />
          </label>
          <label className="block">
            <span className="label">الترتيب</span>
            <input name="orderIndex" type="number" min={1} defaultValue={1} className="input" />
          </label>
          <button type="submit" className="btn btn-primary w-full"><Icon name="plus" size={14} /> إضافة الصف</button>
        </form>
      </Card>

      <div className="space-y-3 lg:col-span-2">
        {taxonomy.map((stage) => (
          <Card key={stage.id} title={stage.name} subtitle={`${stage.grades.length} صف دراسي`} icon="grade">
            {stage.grades.length ? (
              <div className="flex flex-wrap gap-2">
                {stage.grades.map((grade) => (
                  <div key={grade.id} className="soft-card flex items-center gap-2 px-2.5 py-1.5">
                    <span className="text-[12px] font-extrabold">{grade.name}</span>
                    <span className="chip">{grade.subjects.length} مادة</span>
                    <form action={deleteGrade}>
                      <input type="hidden" name="id" value={grade.id} />
                      <button type="submit" className="text-rose-500" title="حذف"><Icon name="trash" size={12} /></button>
                    </form>
                  </div>
                ))}
              </div>
            ) : (
              <p className="muted text-[11px]">لا توجد صفوف مضافة لهذه المرحلة.</p>
            )}
          </Card>
        ))}
      </div>
    </div>
  );
}

export function SubjectsView({ taxonomy }: { taxonomy: Taxonomy }) {
  const allGrades = taxonomy.flatMap((stage) => stage.grades.map((grade) => ({ ...grade, stageName: stage.name })));
  return (
    <div className="grid gap-4 lg:grid-cols-3">
      <Card title="إضافة مادة دراسية" icon="subject" className="lg:col-span-1">
        <form action={createSubject} className="space-y-2.5">
          <label className="block">
            <span className="label">الصف الدراسي</span>
            <select name="gradeId" className="select" required>
              {allGrades.map((grade) => <option key={grade.id} value={grade.id}>{grade.stageName} — {grade.name}</option>)}
            </select>
          </label>
          <label className="block">
            <span className="label">اسم المادة</span>
            <input name="name" className="input" required placeholder="مثال: الرياضيات" />
          </label>
          <button type="submit" className="btn btn-primary w-full"><Icon name="plus" size={14} /> إضافة المادة</button>
        </form>
      </Card>

      <Card title="المواد الدراسية" subtitle="مرتبطة بالصفوف والمدرسين والكتب" icon="subject" className="lg:col-span-2">
        <div className="overflow-x-auto">
          <table className="table-base">
            <thead>
              <tr><th>المادة</th><th>الصف</th><th>المرحلة</th><th>حذف</th></tr>
            </thead>
            <tbody>
              {taxonomy.flatMap((stage) =>
                stage.grades.flatMap((grade) =>
                  grade.subjects.map((subject) => (
                    <tr key={subject.id}>
                      <td className="font-bold">{subject.name}</td>
                      <td className="muted">{grade.name}</td>
                      <td><Badge tone="blue">{stage.name}</Badge></td>
                      <td>
                        <form action={deleteSubject}>
                          <input type="hidden" name="id" value={subject.id} />
                          <button type="submit" className="btn btn-danger btn-xs"><Icon name="trash" size={12} /></button>
                        </form>
                      </td>
                    </tr>
                  )),
                ),
              )}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
