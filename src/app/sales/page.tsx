import Link from "next/link";
import { Icon } from "@/components/icons";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { deleteInvoice, recordPayment } from "@/lib/actions";
import { getInvoices, getSettings } from "@/lib/data";
import { arDate, arNum, egp, invoiceStatusLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SalesPage() {
  const [invoices, settings] = await Promise.all([getInvoices(), getSettings()]);
  const total = invoices.reduce((sum, invoice) => sum + invoice.total, 0);
  const paid = invoices.reduce((sum, invoice) => sum + invoice.paid, 0);
  const due = invoices.reduce((sum, invoice) => sum + invoice.due, 0);
  const cash = invoices.filter((invoice) => invoice.paymentType === "cash").length;

  return (
    <div>
      <PageHeader
        title="المبيعات والفواتير"
        subtitle="إصدار الفواتير من الطلبات، تسجيل المدفوع والمتبقي، نقدي وآجل، وطباعة أو تصدير الفاتورة."
        icon="sales"
        actions={
          <>
            <Link href="/orders" className="btn btn-ghost"><Icon name="orders" size={15} /> الطلبات</Link>
            <Link href="/reports" className="btn btn-primary"><Icon name="reports" size={15} /> التقارير</Link>
          </>
        }
      />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="إجمالي الفواتير" value={egp(total, settings.currency)} hint={`${arNum(invoices.length)} فاتورة`} icon="sales" tone="royal" />
        <StatCard label="المحصّل" value={egp(paid, settings.currency)} icon="money" tone="emerald" />
        <StatCard label="المتبقي (آجل)" value={egp(due, settings.currency)} icon="calendar" tone="rose" />
        <StatCard label="فواتير نقدية" value={arNum(cash)} hint="من إجمالي الفواتير" icon="check" tone="navy" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="سجل الفواتير" subtitle="اضغط على رقم الفاتورة للعرض والطباعة" icon="sales" className="xl:col-span-2">
          {invoices.length ? (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr>
                    <th>الفاتورة</th>
                    <th>العميل</th>
                    <th>النوع</th>
                    <th>الإجمالي</th>
                    <th>المدفوع</th>
                    <th>المتبقي</th>
                    <th>الحالة</th>
                    <th>التاريخ</th>
                    <th>إجراء</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((invoice) => {
                    const status = invoiceStatusLabel(invoice.status);
                    return (
                      <tr key={invoice.id}>
                        <td>
                          <Link href={`/sales/${invoice.id}`} className="font-black text-royal hover:underline" dir="ltr">{invoice.invoiceNumber}</Link>
                        </td>
                        <td>
                          <p className="font-bold">{invoice.customerName}</p>
                          <p className="muted text-[10px]">{invoice.customerPhone ?? "—"}</p>
                        </td>
                        <td><Badge tone={invoice.paymentType === "cash" ? "emerald" : "amber"}>{invoice.paymentType === "cash" ? "نقدي" : "آجل"}</Badge></td>
                        <td className="font-extrabold">{egp(invoice.total, settings.currency)}</td>
                        <td>{egp(invoice.paid, settings.currency)}</td>
                        <td className={invoice.due > 0 ? "font-bold text-rose-500" : ""}>{egp(invoice.due, settings.currency)}</td>
                        <td><Badge tone={status.tone}>{status.label}</Badge></td>
                        <td className="muted text-[10px]">{arDate(invoice.createdAt)}</td>
                        <td>
                          <div className="flex items-center gap-1">
                            <Link href={`/sales/${invoice.id}`} className="btn btn-ghost btn-xs"><Icon name="eye" size={12} /></Link>
                            <form action={deleteInvoice}>
                              <input type="hidden" name="id" value={invoice.id} />
                              <button type="submit" className="btn btn-danger btn-xs"><Icon name="trash" size={12} /></button>
                            </form>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon="sales" title="لا توجد فواتير" description="حوّل طلبًا إلى فاتورة من صفحة الطلبات." action={<Link href="/orders" className="btn btn-primary btn-xs mt-2">الطلبات</Link>} />
          )}
        </Card>

        <div className="space-y-4">
          <Card title="تسجيل دفعة" subtitle="اختر الفاتورة وحدد المبلغ المحصّل" icon="money">
            <form action={recordPayment} className="space-y-2.5">
              <label className="block">
                <span className="label">الفاتورة</span>
                <select name="id" className="select" required>
                  {invoices.filter((invoice) => invoice.due > 0).map((invoice) => (
                    <option key={invoice.id} value={invoice.id}>{invoice.invoiceNumber} — متبقي {egp(invoice.due, settings.currency)}</option>
                  ))}
                </select>
              </label>
              <label className="block">
                <span className="label">المبلغ</span>
                <input name="amount" type="number" min={1} step={0.25} className="input" required />
              </label>
              <button type="submit" className="btn btn-primary w-full"><Icon name="check" size={15} /> تسجيل الدفعة</button>
              {!invoices.some((invoice) => invoice.due > 0) ? <p className="muted text-[10px]">لا توجد فواتير بمبالغ متبقية.</p> : null}
            </form>
          </Card>

          <Card title="إصدار فاتورة جديدة" icon="plus">
            <p className="muted text-[11px] leading-6">
              الفواتير تُصدر من الطلبات لضمان ربط الأصناف والكميات والسعر التاريخي. انتقل إلى الطلبات واختر «فاتورة نقدية» أو «فاتورة آجلة».
            </p>
            <Link href="/orders" className="btn btn-navy btn-xs mt-2 w-full"><Icon name="orders" size={13} /> الذهاب للطلبات</Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
