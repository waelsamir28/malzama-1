import { Icon } from "@/components/icons";
import { PrintButton } from "@/components/PrintButton";
import { Badge, Card, EmptyState, Meter, PageHeader, StatCard } from "@/components/ui";
import { getReports, getSettings } from "@/lib/data";
import { arDate, arNum, egp, orderStatusLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function ReportsPage() {
  const [reports, settings] = await Promise.all([getReports(), getSettings()]);
  const maxPages = Math.max(1, ...reports.pagesBySubject.map((row) => row.pages));
  const maxTeacherPages = Math.max(1, ...reports.topTeachers.map((row) => row.pagesTotal));
  const maxMonth = Math.max(1, ...reports.monthly.map((row) => row.total));

  return (
    <div>
      <PageHeader
        title="التقارير والإحصائيات"
        subtitle="المبيعات والأرباح واستهلاك الورق وأكثر الكتب والمدرسين طلبًا والطلبات المتأخرة."
        icon="reports"
        actions={
          <>
            <a href="/api/reports/export" className="btn btn-ghost"><Icon name="download" size={15} /> تصدير CSV (Excel)</a>
            <PrintButton label="تصدير PDF / طباعة" />
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="إجمالي المبيعات" value={egp(reports.totals.total, settings.currency)} hint={`${arNum(reports.invoicesCount)} فاتورة`} icon="sales" tone="royal" />
        <StatCard label="المحصّل" value={egp(reports.totals.paid, settings.currency)} icon="money" tone="emerald" />
        <StatCard label="المستحق" value={egp(reports.totals.due, settings.currency)} icon="calendar" tone="rose" />
        <StatCard label="أوراق مستهلكة" value={`${arNum(reports.paperSheets)} ورقة`} hint="تقديري حسب الطلبات" icon="file" tone="navy" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="المبيعات الشهرية" subtitle="حسب تاريخ إصدار الفواتير" icon="reports" className="xl:col-span-2">
          {reports.monthly.length ? (
            <div className="space-y-2.5">
              {reports.monthly.map((row) => (
                <div key={row.month}>
                  <div className="mb-1 flex items-center justify-between text-[11px]">
                    <span className="font-bold">{row.month} · {arNum(row.count)} فاتورة</span>
                    <span className="font-black text-royal">{egp(row.total, settings.currency)}</span>
                  </div>
                  <Meter value={row.total} max={maxMonth} />
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon="reports" title="لا توجد بيانات مبيعات" description="أصدر فواتير من الطلبات لتظهر التقارير." />
          )}
        </Card>

        <Card title="حالات الطلبات" icon="orders">
          <div className="space-y-2">
            {Object.entries(reports.statusBreakdown).map(([status, count]) => {
              const info = orderStatusLabel(status);
              return (
                <div key={status} className="soft-card flex items-center justify-between px-2.5 py-2">
                  <Badge tone={info.tone}>{info.label}</Badge>
                  <span className="text-sm font-black">{arNum(count)}</span>
                </div>
              );
            })}
            {!Object.keys(reports.statusBreakdown).length ? <p className="muted text-[11px]">لا توجد طلبات بعد.</p> : null}
          </div>
          <div className="muted mt-3 rounded-lg px-2 py-1.5 text-[10px] leading-5" style={{ background: "var(--soft)" }}>
            إجمالي الطلبات: {arNum(reports.ordersCount)} — الطلبات المتأخرة: {arNum(reports.lateOrders.length)}
          </div>
        </Card>

        <Card title="الصفحات حسب المادة" subtitle="أحجام المحتوى التعليمي" icon="subject">
          <div className="space-y-2.5">
            {reports.pagesBySubject.map((row) => (
              <div key={row.subject ?? "none"}>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="font-bold">{row.subject ?? "بدون مادة"}</span>
                  <span className="muted">{arNum(row.pages)} صفحة</span>
                </div>
                <Meter value={row.pages} max={maxPages} tone="amber" />
              </div>
            ))}
          </div>
        </Card>

        <Card title="أكثر المدرسين طلبًا" subtitle="حسب إجمالي الصفحات" icon="teacher">
          <div className="space-y-2.5">
            {reports.topTeachers.map((row) => (
              <div key={row.name}>
                <div className="mb-1 flex items-center justify-between text-[11px]">
                  <span className="font-bold">{row.name}</span>
                  <span className="muted">{arNum(row.booksCount)} كتاب</span>
                </div>
                <Meter value={row.pagesTotal} max={maxTeacherPages} tone="emerald" />
              </div>
            ))}
          </div>
        </Card>

        <Card title="الطلبات المتأخرة" subtitle="تجاوزت موعد الاستلام" icon="alert">
          {reports.lateOrders.length ? (
            <div className="space-y-2">
              {reports.lateOrders.map((order) => (
                <div key={order.id} className="soft-card flex items-center justify-between gap-2 px-2.5 py-2">
                  <div>
                    <p className="text-[11px] font-extrabold" dir="ltr">{order.orderNumber}</p>
                    <p className="muted text-[10px]">{order.customerName} · {order.dueDate ? arDate(order.dueDate) : "—"}</p>
                  </div>
                  <Badge tone="rose">{egp(order.total, settings.currency)}</Badge>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon="check" title="لا توجد طلبات متأخرة" description="كل الطلبات ضمن المواعيد المحددة." />
          )}
        </Card>
      </div>

      <Card title="ملخص تنفيذي" icon="sparkles" className="mt-4">
        <p className="text-[11px] leading-7">
          إجمالي الكتب في المكتبة مُسجل مع أجزائها، وإجمالي المبيعات {egp(reports.totals.total, settings.currency)} منها {egp(reports.totals.paid, settings.currency)} محصّلة،
          والمتبقي {egp(reports.totals.due, settings.currency)}. الاستهلاك التقديري للورق {arNum(reports.paperSheets)} ورقة. تُحفظ الأسعار التاريخية مع كل طلب وفاتورة
          ولا تتأثر بتغيير إعدادات التسعير لاحقًا. تصدير CSV متوافق مع Excel العربي (UTF-8 BOM).
        </p>
      </Card>
    </div>
  );
}
