import { Icon } from "@/components/icons";
import { Badge, Card, EmptyState, PageHeader, StatCard } from "@/components/ui";
import { adjustStock, createInventoryItem, deleteInventoryItem } from "@/lib/actions";
import { getInventory, getParties, getSettings } from "@/lib/data";
import { arDateTime, arNum, egp } from "@/lib/format";

export const dynamic = "force-dynamic";

const categories: Record<string, string> = {
  paper: "ورق",
  cover: "أغلفة",
  binding: "تجليد",
  packaging: "تغليف",
  consumable: "مستهلكات",
  other: "أخرى",
};

export default async function InventoryPage() {
  const [{ items, movements }, { suppliers }, settings] = await Promise.all([getInventory(), getParties(), getSettings()]);
  const low = items.filter((item) => item.reorderLevel > 0 && item.quantity <= item.reorderLevel);
  const value = items.reduce((sum, item) => sum + item.quantity * item.unitCost, 0);

  return (
    <div>
      <PageHeader
        title="المخزون والخامات"
        subtitle="الغلاف وسلك التكعيب والورق — توريد وصرف وجرد وتنبيهات انخفاض، مع إضافة أي صنف جديد."
        icon="inventory"
      />

      <div className="mb-4 grid grid-cols-2 gap-3 xl:grid-cols-4">
        <StatCard label="أصناف المخزون" value={arNum(items.length)} icon="inventory" tone="royal" />
        <StatCard label="أصناف منخفضة" value={arNum(low.length)} hint="وصلت لحد إعادة الطلب" icon="alert" tone="rose" />
        <StatCard label="قيمة المخزون" value={egp(value, settings.currency)} icon="money" tone="emerald" />
        <StatCard label="حركات مسجلة" value={arNum(movements.length)} hint="آخر ١٢ حركة" icon="refresh" tone="navy" />
      </div>

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-4 xl:col-span-2">
          <Card title="أصناف المخزون" subtitle="توريد / صرف فوري مع تسجيل الحركة" icon="inventory">
            {items.length ? (
              <div className="space-y-2">
                {items.map((item) => {
                  const isLow = item.reorderLevel > 0 && item.quantity <= item.reorderLevel;
                  return (
                    <div key={item.id} className="soft-card p-2.5">
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <p className="text-[12px] font-extrabold">{item.name}</p>
                            <Badge tone={isLow ? "rose" : "emerald"}>{isLow ? "منخفض" : "متاح"}</Badge>
                            <Badge tone="slate">{categories[item.category] ?? item.category}</Badge>
                          </div>
                          <p className="muted mt-0.5 text-[10px]">
                            الرصيد: {arNum(item.quantity)} {item.unit} · حد الطلب: {arNum(item.reorderLevel)} · التكلفة: {egp(item.unitCost, settings.currency)} · المورد: {item.supplierName ?? "—"}
                          </p>
                        </div>
                        <form action={deleteInventoryItem}>
                          <input type="hidden" name="id" value={item.id} />
                          <button type="submit" className="btn btn-danger btn-xs"><Icon name="trash" size={12} /></button>
                        </form>
                      </div>
                      <form action={adjustStock} className="mt-2 flex flex-wrap items-end gap-1.5">
                        <input type="hidden" name="itemId" value={item.id} />
                        <select name="type" className="select h-8 w-24 text-[11px]">
                          <option value="in">توريد</option>
                          <option value="out">صرف</option>
                        </select>
                        <input name="quantity" type="number" min={1} step={0.5} defaultValue={1} className="input h-8 w-20 text-[11px]" />
                        <input name="note" className="input h-8 min-w-[120px] flex-1 text-[11px]" placeholder="ملاحظة الحركة" />
                        <button type="submit" className="btn btn-ghost btn-xs h-8"><Icon name="check" size={12} /> تسجيل الحركة</button>
                      </form>
                    </div>
                  );
                })}
              </div>
            ) : (
              <EmptyState icon="inventory" title="لا توجد أصناف" description="أضف أول صنف من النموذج المجاور." />
            )}
          </Card>

          <Card title="سجل الحركات" subtitle="آخر عمليات التوريد والصرف" icon="refresh">
            <div className="overflow-x-auto">
              <table className="table-base">
                <thead>
                  <tr><th>الصنف</th><th>النوع</th><th>الكمية</th><th>ملاحظة</th><th>التاريخ</th></tr>
                </thead>
                <tbody>
                  {movements.map((movement) => (
                    <tr key={movement.id}>
                      <td className="font-bold">{movement.itemName ?? "—"}</td>
                      <td><Badge tone={movement.type === "in" ? "emerald" : "amber"}>{movement.type === "in" ? "توريد" : "صرف"}</Badge></td>
                      <td>{arNum(movement.quantity)} {movement.unit ?? ""}</td>
                      <td className="muted text-[11px]">{movement.note ?? "—"}</td>
                      <td className="muted text-[10px]">{arDateTime(movement.createdAt)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>
        </div>

        <Card title="إضافة صنف مخزون" icon="plus">
          <form action={createInventoryItem} className="space-y-2.5">
            <label className="block">
              <span className="label">اسم الصنف</span>
              <input name="name" className="input" required placeholder="ورق أبيض A4" />
            </label>
            <label className="block">
              <span className="label">التصنيف</span>
              <select name="category" className="select">
                {Object.entries(categories).map(([value, label]) => <option key={value} value={value}>{label}</option>)}
              </select>
            </label>
            <div className="grid grid-cols-2 gap-2">
              <label className="block">
                <span className="label">وحدة القياس</span>
                <input name="unit" className="input" defaultValue="ورقة" />
              </label>
              <label className="block">
                <span className="label">الرصيد الافتتاحي</span>
                <input name="quantity" type="number" min={0} step={0.5} defaultValue={0} className="input" />
              </label>
              <label className="block">
                <span className="label">حد إعادة الطلب</span>
                <input name="reorderLevel" type="number" min={0} step={0.5} defaultValue={10} className="input" />
              </label>
              <label className="block">
                <span className="label">تكلفة الوحدة</span>
                <input name="unitCost" type="number" min={0} step={0.25} defaultValue={0} className="input" />
              </label>
            </div>
            <label className="block">
              <span className="label">المورد</span>
              <select name="supplierId" className="select">
                <option value="">بدون</option>
                {suppliers.map((supplier) => <option key={supplier.id} value={supplier.id}>{supplier.name}</option>)}
              </select>
            </label>
            <button type="submit" className="btn btn-primary w-full"><Icon name="plus" size={15} /> حفظ الصنف</button>
          </form>
        </Card>
      </div>
    </div>
  );
}
