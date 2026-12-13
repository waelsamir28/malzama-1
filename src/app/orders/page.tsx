import Link from "next/link";
import { Icon } from "@/components/icons";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { createInvoiceFromOrder, deleteOrder, updateOrderStatus } from "@/lib/actions";
import { getOrders, getSettings } from "@/lib/data";
import { arDate, arDateTime, arNum, egp, orderStatuses, orderStatusLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function OrdersPage({ searchParams }: { searchParams: Promise<{ created?: string }> }) {
  const { created } = await searchParams;
  const [orders, settings] = await Promise.all([getOrders(), getSettings()]);
  const open = orders.filter((order) => ["new", "review", "printing"].includes(order.status));
  const ready = orders.filter((order) => order.status === "ready");
  const revenue = orders.reduce((sum, order) => sum + order.total, 0);
  const depositOrders = orders.filter((order) => !order.items.length);

  return (
    <div>
      <PageHeader
        title="الطلبات"
        subtitle="دورة الطلب مستقلة عن دورة الطباعة ودورة البيع — تابع كل مرحلة بدون خلط."
        icon="orders"
        actions={
          <>
            <Link href="/basket" className="btn btn-primary"><Icon name="cart" size={15} /> طلب جديد من السلة</Link>
            <Link href="/sales" className="btn btn-ghost"><Icon name="sales" size={15} /> الفواتير</Link>
          </>
        }
      />

      {created ? (
        <div className="mb-4 rounded-xl bg-emerald-500/10 px-3 py-2 text-[11px] font-bold text-emerald-600">
          تم حفظ الطلب بنجاح وأصبح جاهزًا للتجهيز والطباعة وإصدار الفاتورة.
        </div>
      ) : null}

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="إجمالي الطلبات" value={arNum(orders.length)} icon="orders" tone="royal" />
        <StatCard label="قيد التنفيذ" value={arNum(open.length)} icon="refresh" tone="amber" />
        <StatCard label="جاهز للاستلام" value={arNum(ready.length)} icon="check" tone="emerald" />
        <StatCard label="قيمة الطلبات" value={egp(revenue, settings.currency)} icon="money" tone="navy" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="كل الطلبات" subtitle="حدّث الحالة أو أصدر فاتورة" icon="orders" className="xl:col-span-2">
          {orders.length ? (
            <div className="space-y-2">
              {orders.map((order) => {
                const status = orderStatusLabel(order.status);
                return (
                  <article key={order.id} className="soft-card p-2.5">
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <span className="text-[12px] font-black" dir="ltr">{order.orderNumber}</span>
                          <Badge tone={status.tone}>{status.label}</Badge>
                          <span className="muted text-[10px]">{arDateTime(order.createdAt)}</span>
                        </div>
                        <p className="mt-1 text-[11px] font-bold">{order.customerName} {order.customerPhone ? <span className="muted font-normal">· {order.customerPhone}</span> : null}</p>
                        <p className="muted mt-0.5 text-[10px]">
                          {order.items.map((item) => `${item.title} ×${item.quantity}`).join(" · ") || "بدون أصناف مسجلة"}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-1.5 text-[10px]">
                          <span className="chip">{arNum(order.pages)} صفحة</span>
                          <span className="chip">الاستلام: {order.dueDate ? arDate(order.dueDate) : "غير محدد"}</span>
                          <span className="chip text-royal!">{egp(order.total, settings.currency)}</span>
                        </div>
                      </div>
                      <div className="text-left">
                        <p className="text-sm font-black text-royal">{egp(order.total, settings.currency)}</p>
                        <p className="muted text-[10px]">خصم {egp(order.discount, settings.currency)}</p>
                      </div>
                    </div>
                    <div className="mt-2 flex flex-wrap items-center gap-1.5">
                      <form action={updateOrderStatus} className="flex items-center gap-1">
                        <input type="hidden" name="id" value={order.id} />
                        <select name="status" defaultValue={order.status} className="select h-8 max-w-[170px] text-[11px]">
                          {orderStatuses.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
                        </select>
                        <button type="submit" className="btn btn-ghost btn-xs h-8"><Icon name="check" size={12} /> تحديث</button>
                      </form>
                      <form action={createInvoiceFromOrder} className="flex items-center gap-1">
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="paymentType" value="cash" />
                        <input type="hidden" name="paid" value={order.total} />
                        <button type="submit" className="btn btn-navy btn-xs h-8"><Icon name="sales" size={12} /> فاتورة نقدية</button>
                      </form>
                      <form action={createInvoiceFromOrder} className="flex items-center gap-1">
                        <input type="hidden" name="orderId" value={order.id} />
                        <input type="hidden" name="paymentType" value="credit" />
                        <input type="hidden" name="paid" value={0} />
                        <button type="submit" className="btn btn-ghost btn-xs h-8"><Icon name="calendar" size={12} /> فاتورة آجلة</button>
                      </form>
                      <form action={deleteOrder}>
                        <input type="hidden" name="id" value={order.id} />
                        <button type="submit" className="btn btn-danger btn-xs h-8"><Icon name="trash" size={12} /></button>
                      </form>
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <EmptyState icon="orders" title="لا توجد طلبات" description="ابدأ بإضافة أجزاء للسلة ثم احفظ الطلب." action={<Link href="/basket" className="btn btn-primary btn-xs mt-2">سلة الطالب</Link>} />
          )}
        </Card>

        <div className="space-y-4">
          <Card title="دورة العمل" subtitle="افصل بين الطلب والطباعة والبيع" icon="refresh">
            <ol className="space-y-2 text-[11px]">
              {[
                { title: "الطلب", desc: "اختيار الطالب والأجزاء والكميات والموعد." },
                { title: "الطباعة", desc: "تجهيز الملفات وتسجيل حالة الطباعة في المركز." },
                { title: "الفاتورة", desc: "تحويل الطلب إلى فاتورة نقدية أو آجلة." },
                { title: "التسليم", desc: "تأكيد الاستلام وتحديث حالة الطلب." },
              ].map((step, index) => (
                <li key={step.title} className="flex items-start gap-2">
                  <span className="inline-flex h-6 w-6 shrink-0 items-center justify-center rounded-lg bg-royal/10 text-[10px] font-black text-royal">{index + 1}</span>
                  <div>
                    <p className="font-extrabold">{step.title}</p>
                    <p className="muted leading-5">{step.desc}</p>
                  </div>
                </li>
              ))}
            </ol>
          </Card>

          <Card title="ملاحظات" icon="alert">
            <p className="muted text-[11px] leading-6">
              الطلبات بدون أصناف: {arNum(depositOrders.length)}. يُحفظ السعر التاريخي لكل طلب ولا يتأثر بتغيير أسعار الورق لاحقًا.
            </p>
            <p className="mt-2 rounded-lg bg-amber-500/10 px-2 py-1.5 text-[10px] font-bold text-amber-600">
              إصدار فاتورة لطلب لا يعني تسليمه. التسليم يُسجَّل من حالة الطلب.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
