import { HeroBanner } from "@/components/HeroBanner";
import { LibraryBrowser } from "@/components/LibraryBrowser";
import { getDashboard, getLibraryBooks, getSettings, getTaxonomy } from "@/lib/data";

export const dynamic = "force-dynamic";

type SearchParams = Promise<{ q?: string; stage?: string; grade?: string; subject?: string; new?: string }>;

export default async function LibraryPage({ searchParams }: { searchParams: SearchParams }) {
  const params = await searchParams;
  const [settings, books, taxonomy, dashboard] = await Promise.all([
    getSettings(),
    getLibraryBooks(),
    getTaxonomy(),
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
        currency={settings.currency}
        defaults={{
          coverColor: settings.bookCoverColor,
          coverAccent: settings.bookCoverAccent,
          coverStyle: settings.bookCoverStyle,
          partsCount: settings.bookPartsCount,
        }}
        initialView={storedView as "bookshelf" | "grid" | "list" | "compact"}
        initialFilters={{ q: params.q, stage: params.stage, grade: params.grade, subject: params.subject }}
        openNew={params.new === "1"}
      />
    </div>
  );
}
