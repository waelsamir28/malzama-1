import Link from "next/link";
import { Icon } from "@/components/icons";
import { SplitWorkspace } from "@/components/SplitWorkspace";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { deletePdfDocument } from "@/lib/actions";
import { getLibraryBooks, getPdfDocuments, getSettings } from "@/lib/data";
import { arDate, arNum } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SplitPage({ searchParams }: { searchParams: Promise<{ bookId?: string }> }) {
  const { bookId } = await searchParams;
  const [books, documents, settings] = await Promise.all([getLibraryBooks(), getPdfDocuments(), getSettings()]);
  const target = bookId ? Number(bookId) : undefined;

  return (
    <div>
      <PageHeader
        title="تقسيم PDF"
        subtitle="استيراد، فحص، معاينة، تقسيم الملف إلى أجزاء بدون فقد صفحات، وتنزيل الأجزاء أو ربطها بكتاب."
        icon="split"
        actions={
          <Link href="/printing" className="btn btn-ghost">
            <Icon name="printer" size={15} /> مركز الطباعة
          </Link>
        }
      />

      <SplitWorkspace books={books.map((book) => ({ id: book.id, title: book.title }))} targetBookId={Number.isFinite(target) ? target : undefined} />

      <Card title="سجل ملفات PDF" subtitle={`${arNum(documents.length)} ملف — ${arNum(documents.reduce((sum, doc) => sum + doc.segments.length, 0))} جزء محفوظ`} icon="folder" className="mt-4">
        {documents.length ? (
          <div className="space-y-2">
            {documents.map((doc) => (
              <div key={doc.id} className="soft-card flex flex-wrap items-center justify-between gap-2 p-2.5">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[11px] font-extrabold" dir="ltr">{doc.fileName}</span>
                    <Badge tone="blue">{arNum(doc.pageCount)} صفحة</Badge>
                    {doc.bookTitle ? <Badge tone="violet">{doc.bookTitle}</Badge> : <Badge tone="slate">غير مرتبط بكتاب</Badge>}
                  </div>
                  <div className="mt-1 flex flex-wrap gap-1">
                    {doc.segments.map((segment) => (
                      <span key={segment.id} className="chip">{segment.label}: {segment.fromPage}–{segment.toPage}</span>
                    ))}
                  </div>
                  <p className="muted mt-1 text-[10px]">{arDate(doc.createdAt)}</p>
                </div>
                <form action={deletePdfDocument}>
                  <input type="hidden" name="id" value={doc.id} />
                  <button type="submit" className="btn btn-danger btn-xs"><Icon name="trash" size={12} /> حذف</button>
                </form>
              </div>
            ))}
          </div>
        ) : (
          <EmptyState icon="file" title="لا توجد ملفات مسجلة" description="استورد ملف PDF واحفظ نطاقاته ليظهر في السجل ويرتبط بالكتاب." />
        )}
        <p className="muted mt-3 text-[10px] leading-5">
          ملاحظة: ملفات PDF الأصلية لا تُخزَّن داخل قاعدة البيانات — يتم حفظ بياناتها ومساراتها وأجزائها فقط. سعة النسخ الاحتياطي: {settings.businessName}
        </p>
      </Card>
    </div>
  );
}
