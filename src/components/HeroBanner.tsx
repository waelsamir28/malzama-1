import Link from "next/link";
import { Icon } from "@/components/icons";
import type { Settings } from "@/db/schema";
import { arNum } from "@/lib/format";

function HeroArt() {
  return (
    <svg viewBox="0 0 260 180" className="h-[132px] w-[190px] shrink-0 drop-shadow-2xl sm:h-[156px] sm:w-[224px]" role="img" aria-label="رسمة كتب ومذكرات تعليمية">
      <defs>
        <linearGradient id="bkNavy" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#3b82f6" />
          <stop offset="100%" stopColor="#1d4ed8" />
        </linearGradient>
        <linearGradient id="bkAmber" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#fbbf24" />
          <stop offset="100%" stopColor="#d97706" />
        </linearGradient>
        <linearGradient id="bkWhite" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" />
          <stop offset="100%" stopColor="#dbeafe" />
        </linearGradient>
        <radialGradient id="glow" cx="50%" cy="50%" r="50%">
          <stop offset="0%" stopColor="#60a5fa" stopOpacity="0.55" />
          <stop offset="100%" stopColor="#60a5fa" stopOpacity="0" />
        </radialGradient>
      </defs>
      <circle cx="132" cy="88" r="82" fill="url(#glow)" />
      <ellipse cx="130" cy="158" rx="88" ry="12" fill="#0b1220" opacity="0.4" />

      {/* open book top */}
      <g transform="translate(48 18) rotate(-6)">
        <path d="M0 22 Q34 6 66 20 L66 60 Q34 46 0 62 Z" fill="url(#bkWhite)" />
        <path d="M66 20 Q98 6 132 22 L132 62 Q98 46 66 60 Z" fill="#e2e8f0" />
        <path d="M66 20 L66 60" stroke="#94a3b8" strokeWidth="2" />
        <path d="M12 30 Q34 20 54 28 M12 40 Q34 30 54 38 M78 28 Q98 20 120 30 M78 38 Q98 30 120 40" stroke="#94a3b8" strokeWidth="1.6" fill="none" strokeLinecap="round" />
        <path d="M0 62 Q34 46 66 60 L66 68 Q34 54 0 70 Z" fill="#bfdbfe" />
        <path d="M66 60 Q98 46 132 62 L132 70 Q98 54 66 68 Z" fill="#93c5fd" />
      </g>

      {/* stacked books */}
      <g transform="translate(42 84)">
        <rect x="0" y="46" width="148" height="22" rx="5" fill="url(#bkNavy)" />
        <rect x="14" y="48" width="108" height="18" rx="4" fill="#ffffff" opacity="0.92" />
        <rect x="24" y="53" width="52" height="3" rx="1.5" fill="#94a3b8" />
        <rect x="24" y="59" width="34" height="3" rx="1.5" fill="#cbd5e1" />
        <rect x="8" y="26" width="132" height="20" rx="5" fill="url(#bkAmber)" />
        <rect x="20" y="29" width="94" height="14" rx="3" fill="#fffbeb" opacity="0.95" />
        <rect x="28" y="33" width="46" height="3" rx="1.5" fill="#b45309" opacity="0.5" />
        <rect x="16" y="6" width="116" height="20" rx="5" fill="#0f766e" />
        <rect x="28" y="9" width="80" height="14" rx="3" fill="#ecfeff" opacity="0.95" />
        <rect x="36" y="13" width="40" height="3" rx="1.5" fill="#0f766e" opacity="0.5" />
      </g>

      {/* floating notebook */}
      <g transform="translate(178 64) rotate(10)">
        <rect width="52" height="70" rx="6" fill="#f8fafc" />
        <rect width="52" height="70" rx="6" fill="none" stroke="#cbd5e1" />
        <rect x="8" y="14" width="36" height="3" rx="1.5" fill="#94a3b8" />
        <rect x="8" y="24" width="28" height="3" rx="1.5" fill="#cbd5e1" />
        <rect x="8" y="34" width="32" height="3" rx="1.5" fill="#cbd5e1" />
        <circle cx="14" cy="54" r="5" fill="#f59e0b" />
      </g>

      {/* sparkles */}
      <g fill="#fbbf24">
        <path d="M206 34 l3 7 7 3 -7 3 -3 7 -3 -7 -7 -3 7 -3z" />
        <path d="M34 44 l2 5 5 2 -5 2 -2 5 -2 -5 -5 -2 5 -2z" opacity="0.8" />
        <circle cx="228" cy="126" r="3" opacity="0.8" />
      </g>
    </svg>
  );
}

export function HeroBanner({
  settings,
  stats,
}: {
  settings: Settings;
  stats: { books: number; parts: number; orders: number; pages: number };
}) {
  const heroClass =
    settings.heroStyle === "waves" ? "hero-waves" : settings.heroStyle === "minimal" ? "hero-minimal" : "hero";
  const backgroundImage = settings.heroStyle === "image" && settings.heroImageUrl ? { backgroundImage: `url(${settings.heroImageUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined;

  return (
    <section className={`${heroClass} fade-up mb-5 p-4 sm:p-6`} style={backgroundImage}>
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="min-w-[240px] flex-1">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-white/25 bg-white/10 px-2.5 py-1 text-[10px] font-bold text-white/90 backdrop-blur">
            <Icon name="sparkles" size={12} />
            {settings.heroGreeting}
          </span>
          <div className="mt-2 flex items-end gap-2">
            <h1 className="text-3xl font-black leading-none tracking-tight text-white sm:text-4xl">MALZAMA</h1>
            <span className="mb-1 hidden rounded-md bg-sun px-1.5 py-0.5 text-[9px] font-black text-[#172554] sm:inline-block">v1.0</span>
          </div>
          <p className="mt-1.5 text-sm font-extrabold text-white sm:text-base">{settings.heroTitle}</p>
          {settings.heroSubtitle ? <p className="mt-1 max-w-xl text-[11px] leading-6 text-white/70 sm:text-xs">{settings.heroSubtitle}</p> : null}
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <Link href="/library" className="btn btn-sun btn-xs">
              <Icon name="library" size={13} /> تصفح المكتبة
            </Link>
            <Link href="/split" className="rounded-lg border border-white/25 bg-white/10 px-2.5 py-1.5 text-[11px] font-bold text-white backdrop-blur transition hover:bg-white/20">
              <span className="inline-flex items-center gap-1">
                <Icon name="split" size={13} /> تقسيم PDF
              </span>
            </Link>
            <Link href="/settings" className="text-[10px] font-bold text-white/60 underline decoration-dotted underline-offset-4 hover:text-white">
              تخصيص البانر
            </Link>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <HeroArt />
        </div>
      </div>

      {settings.heroShowStats ? (
        <div className="mt-4 grid grid-cols-2 gap-2 border-t border-white/15 pt-3 sm:grid-cols-4">
          {[
            { label: "كتاب ومذكرة", value: stats.books, icon: "library" as const },
            { label: "جزء جاهز", value: stats.parts, icon: "layers" as const },
            { label: "طلب حالي", value: stats.orders, icon: "orders" as const },
            { label: "صفحة تعليمية", value: stats.pages, icon: "file" as const },
          ].map((stat) => (
            <div key={stat.label} className="rounded-xl border border-white/15 bg-white/10 px-2.5 py-1.5 backdrop-blur-sm">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-white/70">
                <Icon name={stat.icon} size={12} />
                {stat.label}
              </div>
              <p className="mt-0.5 text-base font-black text-white">{arNum(stat.value)}</p>
            </div>
          ))}
        </div>
      ) : null}
    </section>
  );
}
