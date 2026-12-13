import { getInvoices, getOrders, getReports, getSettings } from "@/lib/data";

export const dynamic = "force-dynamic";

function csvRow(values: (string | number)[]): string {
  return values
    .map((value) => {
      const text = String(value ?? "").replace(/"/g, '""');
      return `"${text}"`;
    })
    .join(",");
}

export async function GET() {
  const [invoices, orders, reports, settings] = await Promise.all([getInvoices(), getOrders(), getReports(), getSettings()]);

  const lines: string[] = [];
  lines.push(csvRow(["MALZAMA — تقرير المبيعات والطلبات"]));
  lines.push(csvRow(["تاريخ التصدير", new Date().toISOString(), "العملة", settings.currency]));
  lines.push(csvRow(["إجمالي المبيعات", reports.totals.total, "المحصّل", reports.totals.paid, "المستحق", reports.totals.due]));
  lines.push("");
  lines.push(csvRow(["الفواتير"]));
  lines.push(csvRow(["رقم الفاتورة", "العميل", "الهاتف", "النوع", "الحالة", "الإجمالي", "المدفوع", "المتبقي", "التاريخ"]));
  for (const invoice of invoices) {
    lines.push(
      csvRow([
        invoice.invoiceNumber,
        invoice.customerName,
        invoice.customerPhone ?? "",
        invoice.paymentType === "cash" ? "نقدي" : "آجل",
        invoice.status,
        invoice.total,
        invoice.paid,
        invoice.due,
        new Date(invoice.createdAt).toISOString().slice(0, 10),
      ]),
    );
  }
  lines.push("");
  lines.push(csvRow(["الطلبات"]));
  lines.push(csvRow(["رقم الطلب", "العميل", "الحالة", "الصفحات", "الإجمالي", "الخصم", "الاستلام"]));
  for (const order of orders) {
    lines.push(csvRow([order.orderNumber, order.customerName, order.status, order.pages, order.total, order.discount, order.dueDate ?? ""]));
  }
  lines.push("");
  lines.push(csvRow(["المبيعات الشهرية"]));
  lines.push(csvRow(["الشهر", "عدد الفواتير", "الإجمالي", "المحصّل"]));
  for (const row of reports.monthly) {
    lines.push(csvRow([row.month, row.count, row.total, row.paid]));
  }

  const csv = `\uFEFF${lines.join("\r\n")}`;
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="MALZAMA-Report-${new Date().toISOString().slice(0, 10)}.csv"`,
    },
  });
}
