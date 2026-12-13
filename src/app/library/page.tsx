import { HeroBanner } from "@/components/HeroBanner";
import { LibraryBrowser } from "@/components/LibraryBrowser";
import { getDashboard, getLibraryBooks, getSettings, getTaxonomy, getTeachers } from "@/lib/data";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string; stage?: string; grade?: string; subject?: string; teacher?: string; new?: string }>;

export default async function LibraryPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const [settings, books, taxonomy, teachers, dashboard] = await Promise.all([
    getSettings(),
    getLibraryBooks(),
    getTaxonomy(),
    getTeachers(),
    getDashboard(),
  ]);

  const storedView = ["bookshelf", "grid", "list", "compact"].includes(settings.libraryView) ? settings.libraryView : "bookshelf";

  return (
    <div className="space-y-5">
      <HeroBanner
        settings={settings}
        stats={{ books: dashboard.booksCount, parts: dashboard.partsCount, orders: dashboard.ordersOpen, pages: dashboard.pages }}
      />
      <LibraryBrowser
        key={`${params.q ?? ""}-${params.stage ?? ""}-${params.grade ?? ""}-${params.subject ?? ""}-${params.new ?? ""}`}
        books={books}
        taxonomy={taxonomy}
        teachers={teachers.map((t) => ({ id: t.id, name: t.name }))}
        currency={settings.currency}
        initialView={storedView as "bookshelf" | "grid" | "list" | "compact"}
        initialFilters={{ q: params.q, stage: params.stage, grade: params.grade, subject: params.subject, teacher: params.teacher }}
        openNew={params.new === "1"}
      />
    </div>
  );
}
