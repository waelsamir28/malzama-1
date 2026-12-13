import Link from "next/link";
import { HeroBanner } from "@/components/HeroBanner";
import { Icon } from "@/components/icons";
import { Badge, BookCover, Card, EmptyState, Meter, StatCard } from "@/components/ui";
import { getDashboard, getLibraryBooks, getSettings } from "@/lib/data";
import { arDateTime, arNum, egp, orderStatusLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

const quickActions = [
  { href: "/library?new=1", label: "إضافة كتاب", icon: "plus" as const, tone: "from-[#2563EB] to-[#1D4ED8]" },
  { href: "/split", label: "تقسيم PDF", icon: "split" as const, tone: "from-[#7C3AED] to-[#6D28D9]" },
  { href: "/basket", label: "سلة الطالب", icon: "cart" as const, tone: "from-[#F59E0B] to-[#D97706]" },
  { href: "/sales", label: "فاتورة جديدة", icon: "sales" as const, tone: "from-[#0F766E] to-[#047857]" },
];

export default async function DashboardPage() {
  const [settings, dashboard, books] = await Promise.all([getSettings(), getDashboard(), getLibraryBooks()]);
  const shelfBooks = books.slice(0, 6);

  return (
    <div className="space-y-5">
      <HeroBanner
        settings={settings}
        stats={{ books: dashboard.booksCount, parts: dashboard.partsCount, orders: dashboard.ordersOpen, pages: dashboard.pages }}
      />

      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="إجمالي الكتب والمذكرات" value={arNum(dashboard.booksCount)} hint={`${arNum(dashboard.partsCount)} جزء جاهز`} icon="library" tone="royal" />
        <StatCard label="إجمالي المبيعات" value={egp(dashboard.revenue, settings.currency)} hint={`${arNum(dashboard.invoicesCount)} فاتورة`} icon="money" tone="emerald" />
        <StatCard label="طلبات قيد التنفيذ" value={arNum(dashboard.ordersOpen)} hint={`${arNum(dashboard.ordersToday)} طلب اليوم`} icon="orders" tone="amber" />
        <StatCard label="مهام طباعة نشطة" value={arNum(dashboard.activePrintJobs)} hint={`${arNum(dashboard.completedPrintJobs)} مكتملة`} icon="printer" tone="violet" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card
          title="آخر الطلبات"
          subtitle="دورة الطلب منفصلة عن دورة الطباعة ودورة البيع"
          icon="orders"
          className="xl:col-span-2"
          action={
            <Link href="/orders" className="btn btn-ghost btn-xs">
              كل الطلبات
            </Link>
          }
        >
          {dashboard.recentOrders.length ? (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>رقم الطلب</th>
                    <th>العميل</th>
                    <th>الصفحات</th>
                    <th>الإجمالي</th>
                    <th>الحالة</th>
                    <th>التاريخ</th>
                  </tr>
                </thead>
                <tbody>
                  {dashboard.recentOrders.map((order) => {
                    const status = orderStatusLabel(order.status);
                    return (
                      <tr key={order.id}>
                        <td className="font-bold" dir="ltr">
                          {order.orderNumber}
                        </td>
                        <td>{order.customerName}</td>
                        <td>{arNum(order.pages)}</td>
                        <td className="font-extrabold">{egp(order.total, settings.currency)}</td>
                        <td>
                          <Badge tone={status.tone}>{status.label}</Badge>
                        </td>
                        <td className="muted text-[11px]">{arDateTime(order.createdAt)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon="orders" title="لا توجد طلبات بعد" description="ابدأ بإضافة أجزاء إلى سلة الطالب ثم احفظ الطلب." />
          )}

          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {quickActions.map((action) => (
              <Link key={action.href} href={action.href} className="soft-card group flex items-center gap-2 p-2.5 transition hover:-translate-y-0.5">
                <span className={`inline-flex h-8 w-8 items-center justify-center rounded-xl bg-linear-to-br ${action.tone} text-white`}>
                  <Icon name={action.icon} size={15} />
                </span>
                <span className="text-[11px] font-extrabold">{action.label}</span>
              </Link>
            ))}
          </div>
        </Card>

        <div className="space-y-4">
          <Card title="تنبيهات المخزون" subtitle="أصناف وصلت لحد إعادة الطلب" icon="inventory">
            {dashboard.lowStock.length ? (
              <ul className="space-y-2">
                {dashboard.lowStock.map((item) => (
                  <li key={item.id} className="soft-card p-2.5">
                    <div className="flex items-center justify-between gap-2 text-[11px]">
                      <span className="font-bold">{item.name}</span>
                      <span className="text-rose-500 font-black">
                        {arNum(item.quantity)} {item.unit}
                      </span>
                    </div>
                    <div className="mt-1.5">
                      <Meter value={item.quantity} max={Math.max(item.reorderLevel * 2, item.quantity)} tone="rose" />
                    </div>
                  </li>
                ))}
              </ul>
            ) : (
              <EmptyState icon="check" title="المخزون في وضع آمن" description="كل الأصناف أعلى من حد إعادة الطلب." />
            )}
            <Link href="/inventory" className="btn btn-ghost btn-xs mt-3 w-full">
              إدارة المخزون
            </Link>
          </Card>

          <Card title="آخر النشاطات" icon="bell">
            <ul className="space-y-1.5">
              {dashboard.recentActivities.map((activity) => (
                <li key={activity.id} className="flex items-start gap-2 text-[11px]">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-royal" />
                  <div>
                    <p className="leading-5">{activity.message}</p>
                    <p className="muted text-[10px]">{arDateTime(activity.createdAt)}</p>
                  </div>
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>

      <Card
        title="الأكثر طباعة"
        subtitle="الكتب الأكثر طلبًا في المركز"
        icon="reports"
        action={
          <Link href="/library" className="btn btn-ghost btn-xs">
            كل الكتب
          </Link>
        }
      >
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
          {shelfBooks.map((book) => (
            <Link key={book.id} href={`/library/${book.id}`} className="group flex flex-col items-center gap-2 text-center">
              <BookCover title={book.title} subject={book.subjectName} color={book.coverColor} accent={book.coverAccent} style={book.coverStyle} size="md" />
              <div className="min-w-0">
                <p className="truncate text-[11px] font-extrabold group-hover:text-royal">{book.title}</p>
                <p className="muted truncate text-[10px]">{book.teacherName ?? "بدون مدرس"}</p>
                <p className="muted text-[10px]">{arNum(book.parts.length)} جزء · {egp(book.price, settings.currency)}</p>
              </div>
            </Link>
          ))}
        </div>
      </Card>
    </div>
  );
}
