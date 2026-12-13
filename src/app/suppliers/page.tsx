import { Icon } from "@/components/icons";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { createSupplier, deleteSupplier } from "@/lib/actions";
import { getInventory, getParties } from "@/lib/data";
import { arNum, initials } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SuppliersPage() {
  const [{ suppliers }, { items }] = await Promise.all([getParties(), getInventory()]);

  return (
    <div>
      <PageHeader
        title="الموردون"
        subtitle="بيانات الموردين والأصناف المرتبطة بهم، لتغطية دورة الشراء والتوريد."
        icon="suppliers"
      />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="عدد الموردين" value={arNum(suppliers.length)} icon="suppliers" tone="royal" />
        <StatCard label="أصناف مرتبطة" value={arNum(items.filter((item) => item.supplierId).length)} icon="inventory" tone="emerald" />
        <StatCard label="موردون بأصناف" value={arNum(new Set(items.map((item) => item.supplierId).filter(Boolean)).size)} icon="check" tone="navy" />
        <StatCard label="أصناف بدون مورد" value={arNum(items.filter((item) => !item.supplierId).length)} icon="alert" tone="amber" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <Card title="إضافة مورد" icon="plus">
          <form action={createSupplier} className="space-y-2.5">
            <label className="block">
              <span className="label">اسم المورد</span>
              <input name="name" className="input" required placeholder="شركة الشرق للورق" />
            </label>
            <label className="block">
              <span className="label">الهاتف</span>
              <input name="phone" className="input" dir="ltr" placeholder="01000000000" />
            </label>
            <label className="block">
              <span className="label">العنوان</span>
              <input name="address" className="input" />
            </label>
            <label className="block">
              <span className="label">ملاحظات</span>
              <textarea name="notes" rows={2} className="textarea" placeholder="الأصناف التي يوفرها" />
            </label>
            <button type="submit" className="btn btn-primary w-full"><Icon name="plus" size={15} /> حفظ المورد</button>
          </form>
        </Card>

        <div className="grid gap-3 sm:grid-cols-2 xl:col-span-2">
          {suppliers.map((supplier) => {
            const related = items.filter((item) => item.supplierId === supplier.id);
            return (
              <Card key={supplier.id} className="fade-up">
                <div className="flex items-start gap-2.5">
                  <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-[#0F766E] to-[#047857] text-sm font-black text-white">
                    {initials(supplier.name)}
                  </span>
                  <div className="min-w-0 flex-1">
                    <div className="flex items-start justify-between gap-1">
                      <p className="truncate text-sm font-extrabold">{supplier.name}</p>
                      <form action={deleteSupplier}>
                        <input type="hidden" name="id" value={supplier.id} />
                        <button type="submit" className="text-rose-500"><Icon name="trash" size={13} /></button>
                      </form>
                    </div>
                    <p className="muted text-[10px]" dir="ltr">{supplier.phone ?? "—"}</p>
                    <p className="muted text-[10px]">{supplier.address ?? "—"}</p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      <Badge tone="blue">{arNum(related.length)} صنف</Badge>
                    </div>
                    {supplier.notes ? <p className="muted mt-1 line-clamp-2 text-[10px] leading-5">{supplier.notes}</p> : null}
                  </div>
                </div>
              </Card>
            );
          })}
          {!suppliers.length ? <EmptyState icon="suppliers" title="لا يوجد موردون" description="أضف أول مورد من النموذج المجاور." /> : null}
        </div>
      </div>
    </div>
  );
}
