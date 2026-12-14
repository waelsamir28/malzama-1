import Link from "next/link";
import { Icon } from "@/components/icons";
import { Badge, BookCover, Card, EmptyState, PageHeader } from "@/components/ui";
import { clearBasket, removeBasketItem, saveBasketAsOrder, updateBasketBinding, updateBasketQty } from "@/lib/actions";
import { getBasket } from "@/lib/data";
import { BINDING_TYPES, bindingLabel } from "@/lib/pricing";
import { arNum, egp } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function BasketPage() {
  const { lines, totals, config, settings } = await getBasket();
  const currency = settings.currency;

  return (
    <div>
      <PageHeader
        title="سلة الطالب"
        subtitle="اجمع أجزاء من كتب متعددة، اختر نوع التجليد لكل طبعة، احسب الطباعة والتجليد، ثم احفظ الطلب."
        icon="cart"
        actions={
          <>
            <Link href="/library" className="btn btn-ghost"><Icon name="library" size={15} /> إضافة أجزاء</Link>
            {lines.length ? (
              <form action={clearBasket}>
                <button type="submit" className="btn btn-danger"><Icon name="trash" size={15} /> تفريغ السلة</button>
              </form>
            ) : null}
          </>
        }
      />

      <div className="grid gap-4 xl:grid-cols-3">
        <div className="space-y-3 xl:col-span-2">
          {lines.length ? (
            lines.map((line) => (
              <div key={line.id} className="card fade-up flex flex-wrap items-start gap-3 p-3">
                <BookCover title={line.bookTitle} color={line.coverColor} accent={line.coverAccent} size="md" />
                <div className="min-w-[220px] flex-1">
                  <Link href={`/library/${line.bookId}`} className="text-xs font-extrabold hover:text-royal">{line.title}</Link>
                  <div className="mt-1 flex flex-wrap gap-1">
                    <Badge tone="blue">{arNum(line.pages)} صفحة</Badge>
                    <Badge tone="violet">{arNum(line.breakdown.sheets)} ورقة</Badge>
                    <Badge tone="slate">{bindingLabel(line.binding)}</Badge>
                  </div>
                  <div className="muted mt-2 grid grid-cols-2 gap-1 text-[10px] sm:grid-cols-3">
                    <span>الطباعة: {egp(line.breakdown.printCost, currency)}</span>
                    <span>التجليد: {egp(line.breakdown.bindingCost, currency)}</span>
                    <span>قبل الخصم: {egp(line.breakdown.subtotal, currency)}</span>
                    <span>سعر النسخة: {egp(line.unitPrice, currency)}</span>
                  </div>
                  <form action={updateBasketBinding} className="mt-2 flex items-center gap-1.5">
                    <input type="hidden" name="id" value={line.id} />
                    <span className="muted text-[10px] font-bold">التجليد:</span>
                    <select name="binding" defaultValue={line.binding} className="select h-8 max-w-[170px] text-[11px]">
                      {BINDING_TYPES.map((item) => (
                        <option key={item.value} value={item.value}>{item.label}</option>
                      ))}
                    </select>
                    <button type="submit" className="btn btn-ghost btn-xs h-8" title="تطبيق نوع التجليد"><Icon name="check" size={12} /></button>
                  </form>
                </div>
                <div className="flex items-center gap-2">
                  <form action={updateBasketQty} className="flex items-center gap-1">
                    <input type="hidden" name="id" value={line.id} />
                    <input name="quantity" type="number" min={1} defaultValue={line.quantity} className="input h-9 w-16 text-center text-xs" />
                    <button type="submit" className="btn btn-ghost btn-xs h-9" title="تحديث الكمية"><Icon name="refresh" size={13} /></button>
                  </form>
                  <form action={removeBasketItem}>
                    <input type="hidden" name="id" value={line.id} />
                    <button type="submit" className="btn btn-danger btn-xs h-9"><Icon name="trash" size={13} /></button>
                  </form>
                  <div className="text-left">
                    <p className="muted text-[10px]">إجمالي السطر</p>
                    <p className="text-sm font-black text-royal">{egp(line.lineTotal, currency)}</p>
                  </div>
                </div>
              </div>
            ))
          ) : (
            <EmptyState
              icon="cart"
              title="سلة الطالب فارغة"
              description="أضف أجزاء من المكتبة الرقمية لبدء حساب تكلفة الطباعة والتجليد وتحويلها إلى طلب."
              action={<Link href="/library" className="btn btn-primary btn-xs mt-2">تصفح المكتبة</Link>}
            />
          )}

          <Card title="محرك التسعير المستخدم" subtitle="كل الأسعار قابلة للتعديل من الإعدادات" icon="money">
            <div className="grid grid-cols-2 gap-2 text-[11px] sm:grid-cols-3">
              {[
                ["طباعة أسود / صفحة", egp(config.printBwPrice, currency)],
                ["طباعة لون / صفحة", egp(config.printColorPrice, currency)],
                ["غلاف + تدبيس / نسخة", egp(config.coverStaplePrice, currency)],
                ["تكعيب سلك / نسخة", egp(config.spiralPrice, currency)],
                ["الخصم", `${config.discountPercent}%`],
                ["التقريب", config.rounding === "none" ? "بدون" : `أقرب ${config.rounding}`],
              ].map(([label, value]) => (
                <div key={label} className="soft-card flex items-center justify-between px-2 py-1.5">
                  <span className="muted">{label}</span>
                  <span className="font-bold">{value}</span>
                </div>
              ))}
            </div>
            <Link href="/settings" className="btn btn-ghost btn-xs mt-2"><Icon name="settings" size={13} /> تعديل الأسعار</Link>
          </Card>
        </div>

        <div className="space-y-4">
          <Card title="ملخص التكلفة" icon="sales">
            <div className="space-y-1.5 text-[11px]">
              {[
                ["إجمالي الصفحات", `${arNum(totals.pages)} صفحة`],
                ["أوراق الطباعة (وجهين)", `${arNum(totals.sheets)} ورقة`],
                ["الإجمالي قبل الخصم", egp(totals.subtotal, currency)],
                ["الخصم", `- ${egp(totals.discount, currency)}`],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between rounded-lg px-2 py-1.5" style={{ background: "var(--soft)" }}>
                  <span className="muted">{label}</span>
                  <span className="font-bold">{value}</span>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-xl bg-linear-to-l from-[#172554] to-[#2563EB] px-3 py-2.5 text-white">
                <span className="text-[11px] font-bold">الإجمالي المطلوب</span>
                <span className="text-base font-black">{egp(totals.total, currency)}</span>
              </div>
            </div>
          </Card>

          <Card title="حفظ الطلب" subtitle="الدفع نقدى — بدون أسماء عملاء. يُخزَّن السعر التاريخي مع الطلب" icon="orders">
            {lines.length ? (
              <form action={saveBasketAsOrder} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <label className="block">
                    <span className="label">موعد الاستلام</span>
                    <input name="dueDate" type="date" className="input" />
                  </label>
                  <label className="block">
                    <span className="label">خصم إضافي</span>
                    <input name="manualDiscount" type="number" min={0} step={0.25} defaultValue={0} className="input" />
                  </label>
                </div>
                <label className="block">
                  <span className="label">ملاحظات</span>
                  <textarea name="notes" rows={2} className="textarea" placeholder="ملاحظات الطباعة والتسليم" />
                </label>
                <button type="submit" className="btn btn-primary w-full"><Icon name="check" size={15} /> حفظ الطلب</button>
              </form>
            ) : (
              <p className="muted text-[11px]">أضف أجزاء إلى السلة أولاً لتتمكن من حفظ الطلب.</p>
            )}
          </Card>

          <Card title="الطباعة والتجليد" icon="printer">
            <p className="muted text-[11px] leading-6">
              بعد حفظ الطلب يمكنك تجهيز مهام الطباعة من مركز الطباعة. فتح الملف في Foxit يُسجَّل كخطوة منفصلة ولا يُعد دليلًا على اكتمال الطباعة.
            </p>
            <Link href="/printing" className="btn btn-navy btn-xs mt-2 w-full"><Icon name="printer" size={13} /> مركز الطباعة</Link>
          </Card>
        </div>
      </div>
    </div>
  );
}
