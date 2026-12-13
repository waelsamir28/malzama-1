import Link from "next/link";
import { Icon } from "@/components/icons";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { createCustomer, deleteCustomer } from "@/lib/actions";
import { getParties, getSettings } from "@/lib/data";
import { arNum, egp, initials } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const [{ customers }, settings] = await Promise.all([getParties(), getSettings()]);
  const balances = customers.reduce((sum, customer) => sum + customer.balance, 0);
  const spent = customers.reduce((sum, customer) => sum + customer.totalSpent, 0);

  return (
    <div>
      <PageHeader
        title="العملاء"
        subtitle="بيانات العملاء، مشترياتهم، مدفوعاتهم وأرصدتهم — مرتبطة بالفواتير تلقائيًا."
        icon="customers"
      />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="عدد العملاء" value={arNum(customers.length)} icon="customers" tone="royal" />
        <StatCard label="إجمالي المشتريات" value={egp(spent, settings.currency)} icon="sales" tone="emerald" />
        <StatCard label="أرصدة مستحقة" value={egp(balances, settings.currency)} icon="money" tone="rose" />
        <StatCard label="عملاء لديهم فواتير" value={arNum(customers.filter((customer) => customer.invoicesCount > 0).length)} icon="sales" tone="navy" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="إضافة عميل" icon="plus">
          <form action={createCustomer} className="space-y-2.5">
            <label className="block">
              <span className="label">اسم العميل</span>
              <input name="name" className="input" required placeholder="اسم العميل أو المكتبة" />
            </label>
            <label className="block">
              <span className="label">الهاتف</span>
              <input name="phone" className="input" dir="ltr" placeholder="01000000000" />
            </label>
            <label className="block">
              <span className="label">العنوان</span>
              <input name="address" className="input" placeholder="المدينة — الشارع" />
            </label>
            <label className="block">
              <span className="label">ملاحظات</span>
              <textarea name="notes" rows={2} className="textarea" />
            </label>
            <button type="submit" className="btn btn-primary w-full"><Icon name="plus" size={15} /> حفظ العميل</button>
          </form>
        </Card>

        <Card title="قائمة العملاء" subtitle="الرصيد يتحدث تلقائيًا من الفواتير الآجلة" icon="customers" className="xl:col-span-2">
          {customers.length ? (
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr><th>العميل</th><th>الهاتف</th><th>العنوان</th><th>فواتير</th><th>المشتريات</th><th>الرصيد</th><th>حذف</th></tr>
                </thead>
                <tbody>
                  {customers.map((customer) => (
                    <tr key={customer.id}>
                      <td>
                        <div className="flex items-center gap-2">
                          <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-linear-to-br from-[#172554] to-[#2563EB] text-[10px] font-black text-white">{initials(customer.name)}</span>
                          <div>
                            <p className="font-bold">{customer.name}</p>
                            {customer.notes ? <p className="muted text-[10px]">{customer.notes}</p> : null}
                          </div>
                        </div>
                      </td>
                      <td className="muted text-[11px]" dir="ltr">{customer.phone ?? "—"}</td>
                      <td className="muted text-[11px]">{customer.address ?? "—"}</td>
                      <td>{arNum(customer.invoicesCount)}</td>
                      <td className="font-bold">{egp(customer.totalSpent, settings.currency)}</td>
                      <td>{customer.balance > 0 ? <Badge tone="rose">{egp(customer.balance, settings.currency)}</Badge> : <Badge tone="emerald">مسدد</Badge>}</td>
                      <td>
                        <form action={deleteCustomer}>
                          <input type="hidden" name="id" value={customer.id} />
                          <button type="submit" className="btn btn-danger btn-xs"><Icon name="trash" size={12} /></button>
                        </form>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon="customers" title="لا يوجد عملاء" description="أضف أول عميل من النموذج المجاور." />
          )}
          <Link href="/sales" className="btn btn-ghost btn-xs mt-3"><Icon name="sales" size={13} /> إدارة الفواتير</Link>
        </Card>
      </div>
    </div>
  );
}
