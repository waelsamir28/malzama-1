import Link from "next/link";
import { Icon } from "@/components/icons";
import { Badge, BookCover, EmptyState, PageHeader } from "@/components/ui";
import { addToBasket, toggleFavorite } from "@/lib/actions";
import { getLibraryBooks, getSettings } from "@/lib/data";
import { arNum, egp } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function FavoritesPage() {
  const [books, settings] = await Promise.all([getLibraryBooks(), getSettings()]);
  const favorites = books.filter((book) => book.favorite);

  return (
    <div>
      <PageHeader
        title="المفضلة"
        subtitle="الكتب التي تحتاجها كثيرًا في مكان واحد — أضفها للسلة أو افتحها مباشرة."
        icon="heart"
        actions={<Link href="/library" className="btn btn-ghost"><Icon name="library" size={15} /> المكتبة الرقمية</Link>}
      />

      {favorites.length ? (
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-4">
          {favorites.map((book) => (
            <article key={book.id} className="card fade-up flex gap-3 p-3">
              <BookCover title={book.title} subject={book.subjectName} color={book.coverColor} accent={book.coverAccent} style={book.coverStyle} size="md" />
              <div className="flex min-w-0 flex-1 flex-col">
                <Link href={`/library/${book.id}`} className="line-clamp-2 text-xs font-extrabold leading-5 hover:text-royal">{book.title}</Link>
                <p className="muted mt-1 text-[10px]">{book.gradeName ?? "—"}{book.subjectName ? ` · ${book.subjectName}` : ""}</p>
                <div className="mt-1 flex flex-wrap gap-1">
                  <Badge tone="blue">{arNum(book.parts.length)} جزء</Badge>
                  <Badge tone="violet">{arNum(book.pages)} صفحة</Badge>
                </div>
                <p className="mt-1 text-sm font-black text-royal">{egp(book.price, settings.currency)}</p>
                <div className="mt-auto flex items-center gap-1 pt-2">
                  <form action={addToBasket}>
                    <input type="hidden" name="bookId" value={book.id} />
                    <input type="hidden" name="partId" value={book.parts[0]?.id ?? ""} />
                    <button type="submit" className="btn btn-primary btn-xs"><Icon name="cart" size={13} /> سلة</button>
                  </form>
                  <form action={toggleFavorite}>
                    <input type="hidden" name="id" value={book.id} />
                    <button type="submit" className="btn btn-ghost btn-xs"><Icon name="x" size={13} /> إزالة</button>
                  </form>
                </div>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <EmptyState
          icon="heart"
          title="لا توجد كتب في المفضلة"
          description="افتح أي كتاب من المكتبة واضغط على أيقونة القلب لإضافته هنا."
          action={<Link href="/library" className="btn btn-primary btn-xs mt-2">تصفح المكتبة</Link>}
        />
      )}
    </div>
  );
}
