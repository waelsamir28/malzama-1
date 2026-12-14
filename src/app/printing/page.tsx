import Link from "next/link";
import { Icon } from "@/components/icons";
import { PrinterPicker } from "@/components/PrinterPicker";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { createPrintJob, updatePrintStatus } from "@/lib/actions";
import { getLibraryBooks, getPrintJobs, getSettings } from "@/lib/data";
import { arDateTime, arNum, printStatuses, printStatusLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function PrintingPage() {
  const [jobs, books, settings] = await Promise.all([getPrintJobs(), getLibraryBooks(), getSettings()]);
  const active = jobs.filter((job) => ["prepared", "opened", "printing", "confirmed"].includes(job.status));
  const completed = jobs.filter((job) => job.status === "completed");
  const sheets = jobs.reduce((sum, job) => sum + Math.ceil((job.pages * job.copies) / (job.sides === "double" ? 2 : 1)), 0);

  return (
    <div>
      <PageHeader
        title="مركز الطباعة"
        subtitle="تجهيز مهام الطباعة، متابعة الحالات خطوة بخطوة، وتسجيل التأكيد اليدوي لخروج الورق."
        icon="printer"
        actions={
          <>
            <Link href="/split" className="btn btn-ghost"><Icon name="split" size={15} /> تقسيم PDF</Link>
            <Link href="/basket" className="btn btn-primary"><Icon name="cart" size={15} /> سلة الطالب</Link>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="مهام نشطة" value={arNum(active.length)} icon="printer" tone="amber" />
        <StatCard label="مهام مكتملة" value={arNum(completed.length)} icon="check" tone="emerald" />
        <StatCard label="أوراق مطبوعة" value={arNum(sheets)} icon="file" tone="royal" />
        <StatCard label="الطابعة الافتراضية" value={settings.defaultPrinter.slice(0, 14)} hint="من الإعدادات" icon="settings" tone="navy" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="مهام الطباعة" subtitle="كل حالة تُسجَّل مع طابع زمني" icon="printer" className="xl:col-span-2">
          {jobs.length ? (
            <div className="space-y-2">
              {jobs.map((job) => {
                const status = printStatusLabel(job.status);
                return (
                  <div key={job.id} className="soft-card p-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-[12px] font-extrabold">{job.title}</p>
                        <p className="muted mt-0.5 text-[10px]">
                          {job.bookTitle ?? "بدون كتاب"} · {job.printer} · {arNum(job.copies)} نسخة · {job.sides === "double" ? "وجهين" : "وجه واحد"} · {job.colorMode === "color" ? "ملون" : "أسود"} · {arNum(job.pages)} صفحة
                        </p>
                        <p className="muted mt-0.5 text-[10px]">{arDateTime(job.createdAt)}</p>
                      </div>
                      <Badge tone={status.tone}>{status.label}</Badge>
                    </div>
                    <form action={updatePrintStatus} className="mt-2 flex flex-wrap items-center gap-1.5">
                      <input type="hidden" name="id" value={job.id} />
                      <select name="status" defaultValue={job.status} className="select h-8 max-w-[190px] text-[11px]">
                        {printStatuses.map((item) => (
                          <option key={item.value} value={item.value}>{item.label}</option>
                        ))}
                      </select>
                      <button type="submit" className="btn btn-ghost btn-xs h-8"><Icon name="refresh" size={12} /> تحديث الحالة</button>
                    </form>
                  </div>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="printer" title="لا توجد مهام طباعة" description="جهّز مهمة جديدة من النموذج المجاور." />
          )}
        </Card>

        <div className="space-y-4">
          <Card title="تجهيز مهمة طباعة" icon="plus">
            <form action={createPrintJob} className="space-y-2.5">
              <label className="block">
                <span className="label">الكتاب</span>
                <select name="bookId" className="select">
                  <option value="">بدون كتاب</option>
                  {books.map((book) => <option key={book.id} value={book.id}>{book.title}</option>)}
                </select>
              </label>
              <label className="block">
                <span className="label">وصف المهمة</span>
                <input name="title" className="input" required placeholder="مثال: مذكرة الرياضيات — الجزء الأول" />
              </label>
              <div className="grid grid-cols-2 gap-2">
                <label className="block">
                  <span className="label">الطابعة</span>
                  <PrinterPicker name="printer" defaultValue={settings.defaultPrinter} placeholder="اختر طابعة Windows" />
                </label>
                <label className="block">
                  <span className="label">عدد النسخ</span>
                  <input name="copies" type="number" min={1} defaultValue={1} className="input" />
                </label>
                <label className="block">
                  <span className="label">الطباعة</span>
                  <select name="sides" className="select">
                    <option value="double">وجهان</option>
                    <option value="single">وجه واحد</option>
                  </select>
                </label>
                <label className="block">
                  <span className="label">الألوان</span>
                  <select name="colorMode" className="select">
                    <option value="bw">أسود</option>
                    <option value="color">ملون</option>
                  </select>
                </label>
              </div>
              <label className="block">
                <span className="label">عدد الصفحات</span>
                <input name="pages" type="number" min={1} defaultValue={60} className="input" />
              </label>
              <label className="block">
                <span className="label">ملاحظات</span>
                <input name="notes" className="input" placeholder="ملاحظات الطباعة" />
              </label>
              <button type="submit" className="btn btn-primary w-full"><Icon name="printer" size={15} /> تجهيز المهمة</button>
            </form>
          </Card>

          <Card title="تكامل Foxit" icon="file">
            <div className="space-y-2 text-[11px]">
              <div className="soft-card px-2 py-1.5">
                <p className="muted text-[10px]">المسار المحفوظ</p>
                <p className="break-all font-mono text-[10px]" dir="ltr">{settings.foxitPath}</p>
              </div>
              <p className="muted leading-6">
                يتم اكتشاف Foxit وفتح الملفات في نسخة Windows المكتبية. في هذه الواجهة السحابية يمكنك تجهيز المهمة وتسجيل حالة «مفتوح في Foxit» يدويًا بعد الفتح الفعلي.
              </p>
              <p className="rounded-lg bg-amber-500/10 px-2 py-1.5 font-bold text-amber-600">
                فتح Foxit لا يعني أن الطباعة تمت. التأكيد النهائي يتم بعد خروج الورق.
              </p>
              <Link href="/settings" className="btn btn-ghost btn-xs w-full"><Icon name="settings" size={13} /> تعديل مسار Foxit والطابعات</Link>
            </div>
          </Card>
        </div>
      </div>
    </div>
  );
}
