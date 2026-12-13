import Link from "next/link";
import { notFound } from "next/navigation";
import { Icon } from "@/components/icons";
import { PrintButton } from "@/components/PrintButton";
import { Badge } from "@/components/ui";
import { recordPayment } from "@/lib/actions";
import { getInvoice, getSettings } from "@/lib/data";
import { arDate, arNum, egp, invoiceStatusLabel } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function InvoicePage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const invoiceId = Number(id);
  if (!Number.isFinite(invoiceId)) notFound();
  const [invoice, settings] = await Promise.all([getInvoice(invoiceId), getSettings()]);
  if (!invoice) notFound();
  const status = invoiceStatusLabel(invoice.status);

  return (
    <div className="mx-auto max-w-4xl space-y-4">
      <div className="no-print flex flex-wrap items-center justify-between gap-2">
        <Link href="/sales" className="btn btn-ghost"><Icon name="arrowLeft" size={15} /> سجل الفواتير</Link>
        <div className="flex items-center gap-2">
          <PrintButton />
        </div>
      </div>

      <div className="card print-sheet overflow-hidden p-0">
        <div className="relative overflow-hidden bg-linear-to-l from-[#172554] to-[#2563EB] px-5 py-4 text-white">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <p className="text-2xl font-black tracking-tight">MALZAMA</p>
              <p className="text-[11px] text-white/75">مكتبتك التعليمية في مكان واحد</p>
              <p className="mt-1 text-[10px] text-white/60">{settings.businessName} · {settings.supportPhone}</p>
            </div>
            <div className="text-left">
              <p className="text-[10px] text-white/70">فاتورة مبيعات</p>
              <p className="text-lg font-black" dir="ltr">{invoice.invoiceNumber}</p>
              <p className="text-[10px] text-white/70">{arDate(invoice.createdAt)}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-3 border-b p-4 sm:grid-cols-3" style={{ borderColor: "var(--line)" }}>
          <div>
            <p className="muted text-[10px]">العميل</p>
            <p className="text-sm font-extrabold">{invoice.customerName}</p>
            <p className="muted text-[10px]" dir="ltr">{invoice.customerPhone ?? "—"}</p>
          </div>
          <div>
            <p className="muted text-[10px]">نوع السداد</p>
            <Badge tone={invoice.paymentType === "cash" ? "emerald" : "amber"}>{invoice.paymentType === "cash" ? "نقدي" : "آجل"}</Badge>
          </div>
          <div>
            <p className="muted text-[10px]">حالة الفاتورة</p>
            <Badge tone={status.tone}>{status.label}</Badge>
          </div>
        </div>

        <div className="p-4">
          <table className="table-base">
            <thead>
              <tr><th>البيان</th><th>الكمية</th><th>سعر الوحدة</th><th>الإجمالي</th></tr>
            </thead>
            <tbody>
              {invoice.items.map((item) => (
                <tr key={item.id}>
                  <td className="font-bold">{item.description}</td>
                  <td>{arNum(item.quantity)}</td>
                  <td>{egp(item.unitPrice, settings.currency)}</td>
                  <td className="font-extrabold">{egp(item.total, settings.currency)}</td>
                </tr>
              ))}
              {!invoice.items.length ? (
                <tr><td colSpan={4} className="muted text-center text-[11px]">لا توجد أصناف مسجلة على هذه الفاتورة</td></tr>
              ) : null}
            </tbody>
          </table>

          <div className="mt-4 flex justify-start">
            <div className="w-full max-w-xs space-y-1.5 text-[11px]">
              {[
                ["الإجمالي قبل الخصم", egp(invoice.subtotal, settings.currency)],
                ["الخصم", `- ${egp(invoice.discount, settings.currency)}`],
              ].map(([label, value]) => (
                <div key={label} className="flex items-center justify-between rounded-lg px-2 py-1.5" style={{ background: "var(--soft)" }}>
                  <span className="muted">{label}</span>
                  <span className="font-bold">{value}</span>
                </div>
              ))}
              <div className="flex items-center justify-between rounded-xl bg-linear-to-l from-[#172554] to-[#2563EB] px-3 py-2 text-white">
                <span className="text-[11px] font-bold">الإجمالي</span>
                <span className="text-sm font-black">{egp(invoice.total, settings.currency)}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg px-2 py-1.5" style={{ background: "var(--soft)" }}>
                <span className="muted">المدفوع</span>
                <span className="font-bold text-emerald-600">{egp(invoice.paid, settings.currency)}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg px-2 py-1.5" style={{ background: "var(--soft)" }}>
                <span className="muted">المتبقي</span>
                <span className={`font-bold ${invoice.due > 0 ? "text-rose-500" : ""}`}>{egp(invoice.due, settings.currency)}</span>
              </div>
            </div>
          </div>

          {invoice.notes ? <p className="muted mt-3 text-[11px]">ملاحظات: {invoice.notes}</p> : null}
          <p className="muted mt-4 border-t pt-3 text-center text-[10px]" style={{ borderColor: "var(--line)" }}>{settings.invoiceFooter}</p>
        </div>
      </div>

      {invoice.due > 0 ? (
        <form action={recordPayment} className="no-print card flex flex-wrap items-end gap-2 p-3">
          <input type="hidden" name="id" value={invoice.id} />
          <label className="block flex-1">
            <span className="label">تسجيل دفعة على هذه الفاتورة</span>
            <input name="amount" type="number" min={1} step={0.25} defaultValue={invoice.due} className="input h-9" />
          </label>
          <button type="submit" className="btn btn-primary h-9"><Icon name="money" size={15} /> تسجيل الدفعة</button>
        </form>
      ) : null}
    </div>
  );
}
