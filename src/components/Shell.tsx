"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState, type ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";
import { arDateTime } from "@/lib/format";

type NavItem = { href: string; label: string; icon: IconName };
type NavGroup = { title: string; items: NavItem[] };

const groups: NavGroup[] = [
  {
    title: "الرئيسية",
    items: [
      { href: "/", label: "الرئيسية", icon: "home" },
      { href: "/library", label: "المكتبة الرقمية", icon: "library" },
      { href: "/favorites", label: "المفضلة", icon: "heart" },
    ],
  },
  {
    title: "الهيكل التعليمي",
    items: [
      { href: "/stages", label: "المراحل التعليمية", icon: "stage" },
      { href: "/grades", label: "الصفوف الدراسية", icon: "grade" },
      { href: "/subjects", label: "المواد الدراسية", icon: "subject" },
      { href: "/teachers", label: "المدرسون", icon: "teacher" },
    ],
  },
  {
    title: "PDF والطباعة",
    items: [
      { href: "/split", label: "تقسيم PDF", icon: "split" },
      { href: "/basket", label: "سلة الطالب", icon: "cart" },
      { href: "/printing", label: "مركز الطباعة", icon: "printer" },
    ],
  },
  {
    title: "التجارة",
    items: [
      { href: "/orders", label: "الطلبات", icon: "orders" },
      { href: "/sales", label: "المبيعات والفواتير", icon: "sales" },
      { href: "/inventory", label: "المخزون", icon: "inventory" },
    ],
  },
  {
    title: "الأطراف",
    items: [
      { href: "/customers", label: "العملاء", icon: "customers" },
      { href: "/suppliers", label: "الموردون", icon: "suppliers" },
      { href: "/reports", label: "التقارير", icon: "reports" },
    ],
  },
  {
    title: "النظام",
    items: [{ href: "/settings", label: "الإعدادات", icon: "settings" }],
  },
];

interface ShellProps {
  businessName: string;
  supportName: string;
  supportPhone: string;
  defaultPrinter: string;
  counts: { basket: number; orders: number; books: number };
  notifications: { id: number; message: string; createdAt: string | Date }[];
  children: ReactNode;
}

export function Shell({ businessName, supportName, supportPhone, defaultPrinter, counts, notifications, children }: ShellProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      if (window.localStorage.getItem("malzama:collapsed") === "1") setCollapsed(true);
      const storedTheme = window.localStorage.getItem("malzama:theme");
      const current = document.documentElement.dataset.theme;
      const initial: "light" | "dark" = storedTheme === "dark" || storedTheme === "light" ? storedTheme : current === "dark" ? "dark" : "light";
      setTheme(initial);
      document.documentElement.dataset.theme = initial;
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  function toggleCollapse() {
    setCollapsed((prev) => {
      window.localStorage.setItem("malzama:collapsed", prev ? "0" : "1");
      return !prev;
    });
  }

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    setTheme(next);
    document.documentElement.dataset.theme = next;
    window.localStorage.setItem("malzama:theme", next);
  }

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  const nav = (
    <nav className="scroll-thin flex-1 space-y-4 overflow-y-auto px-2 pb-4">
      {groups.map((group) => (
        <div key={group.title}>
          {!collapsed ? <p className="muted mb-1 px-3 text-[10px] font-black tracking-wide">{group.title}</p> : <div className="mx-auto mb-2 h-px w-6" style={{ background: "var(--line)" }} />}
          <div className="space-y-0.5">
            {group.items.map((item) => {
              const active = isActive(item.href);
              const badge =
                item.href === "/basket" && counts.basket > 0 ? counts.basket : item.href === "/orders" && counts.orders > 0 ? counts.orders : null;
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  title={collapsed ? item.label : undefined}
                  data-active={active}
                  className={`sidebar-link ${collapsed ? "justify-center!" : ""}`}
                >
                  <span className="nav-icon">
                    <Icon name={item.icon} size={17} />
                  </span>
                  {!collapsed ? (
                    <>
                      <span className="flex-1 truncate">{item.label}</span>
                      {badge ? (
                        <span className="rounded-full bg-royal px-1.5 py-0.5 text-[10px] font-black text-white">{badge}</span>
                      ) : null}
                    </>
                  ) : null}
                </Link>
              );
            })}
          </div>
        </div>
      ))}
    </nav>
  );

  const brand = (
    <div className={`flex items-center gap-2 px-3 py-4 ${collapsed ? "justify-center" : ""}`}>
      <span className="relative inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-linear-to-br from-[#172554] to-[#2563EB] text-white shadow-lg shadow-navy/30">
        <Icon name="library" size={20} />
        <span className="absolute -bottom-1 -left-1 h-3 w-3 rounded-full bg-sun ring-2 ring-white dark:ring-[#111a2c]" />
      </span>
      {!collapsed ? (
        <div className="min-w-0">
          <p className="text-base font-black leading-none tracking-tight">{businessName}</p>
          <p className="muted mt-1 text-[10px] font-semibold">مكتبتك التعليمية</p>
        </div>
      ) : null}
    </div>
  );

  return (
    <div className="min-h-screen">
      <aside
        className={`fixed inset-y-0 right-0 z-40 hidden flex-col border-l lg:flex ${collapsed ? "w-[76px]" : "w-[248px]"}`}
        style={{ background: "var(--surface)", borderColor: "var(--line)", transition: "width .22s ease" }}
      >
        {brand}
        <div className="mx-3 mb-2 h-px" style={{ background: "var(--line)" }} />
        {nav}
        <div className="border-t p-3" style={{ borderColor: "var(--line)" }}>
          <button type="button" onClick={toggleCollapse} className={`btn btn-ghost w-full ${collapsed ? "px-0!" : ""}`} title="طي القائمة">
            <Icon name="collapse" size={16} />
            {!collapsed ? <span className="text-[11px]">طي القائمة</span> : null}
          </button>
          {!collapsed ? (
            <div className="muted mt-3 rounded-xl px-2 py-2 text-[10px] leading-5" style={{ background: "var(--soft)" }}>
              <p className="font-bold text-[#2563EB]">{supportName}</p>
              <p dir="ltr" className="text-right">{supportPhone}</p>
            </div>
          ) : null}
        </div>
      </aside>

      {mobileOpen ? (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/50" onClick={() => setMobileOpen(false)} />
          <div className="absolute inset-y-0 right-0 flex w-[270px] flex-col" style={{ background: "var(--surface)" }}>
            <div className="flex items-center justify-between px-3">
              {brand}
              <button type="button" className="icon-btn" onClick={() => setMobileOpen(false)} aria-label="إغلاق">
                <Icon name="x" size={16} />
              </button>
            </div>
            <div onClick={(event) => {
              if ((event.target as HTMLElement).closest("a")) setMobileOpen(false);
            }}>
              {nav}
            </div>
          </div>
        </div>
      ) : null}

      <div className={`min-w-0 transition-[margin] duration-200 ${collapsed ? "lg:mr-[76px]" : "lg:mr-[248px]"}`}>
        <header className="sticky top-0 z-30 border-b px-3 py-2.5 backdrop-blur-md sm:px-5" style={{ borderColor: "var(--line)", background: "color-mix(in srgb, var(--surface) 86%, transparent)" }}>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" className="icon-btn lg:hidden" onClick={() => setMobileOpen(true)} aria-label="القائمة">
              <Icon name="menu" size={18} />
            </button>

            <form action="/library" className="relative order-3 min-w-0 flex-1 sm:order-none sm:max-w-md">
              <span className="muted pointer-events-none absolute inset-y-0 right-3 flex items-center">
                <Icon name="search" size={16} />
              </span>
              <input
                name="q"
                className="input h-9 pr-9 text-xs"
                placeholder="ابحث في الكتب، المدرسين، المواد، الصفوف..."
                aria-label="البحث العام"
              />
            </form>

            <div className="mr-auto flex items-center gap-1.5">
              <Link href="/library?new=1" className="btn btn-primary btn-xs h-9">
                <Icon name="plus" size={14} /> كتاب
              </Link>
              <Link href="/split" className="btn btn-ghost btn-xs hidden h-9 sm:inline-flex">
                <Icon name="split" size={14} /> تقسيم PDF
              </Link>
              <Link href="/basket" className="btn btn-ghost btn-xs hidden h-9 md:inline-flex">
                <Icon name="cart" size={14} /> طلب جديد
              </Link>
              <Link href="/sales" className="btn btn-sun btn-xs hidden h-9 xl:inline-flex">
                <Icon name="sales" size={14} /> فاتورة
              </Link>

              <details className="relative">
                <summary className="icon-btn list-none" aria-label="الإشعارات">
                  <span className="relative">
                    <Icon name="bell" size={17} />
                    {notifications.length ? (
                      <span className="absolute -left-1 -top-1 h-2 w-2 rounded-full bg-sun ring-2 ring-white dark:ring-[#111a2c]" />
                    ) : null}
                  </span>
                </summary>
                <div className="card absolute left-0 mt-2 w-72 p-2 sm:w-80" style={{ zIndex: 60 }}>
                  <p className="px-2 py-1 text-xs font-extrabold">آخر النشاطات</p>
                  <div className="max-h-72 space-y-1 overflow-y-auto">
                    {notifications.map((n) => (
                      <div key={n.id} className="rounded-xl px-2 py-1.5 text-[11px] hover:bg-black/5" style={{ background: "var(--soft)" }}>
                        <p className="leading-5">{n.message}</p>
                        <p className="muted mt-0.5 text-[10px]" suppressHydrationWarning>{arDateTime(n.createdAt)}</p>
                      </div>
                    ))}
                    {!notifications.length ? <p className="muted p-2 text-[11px]">لا توجد إشعارات جديدة</p> : null}
                  </div>
                  <p className="muted mt-1 px-2 py-1 text-[10px]">قطة الطباعة الافتراضية: {defaultPrinter}</p>
                </div>
              </details>

              <button type="button" onClick={toggleTheme} className="icon-btn" aria-label="تبديل الوضع">
                <Icon name={theme === "dark" ? "sun" : "moon"} size={16} />
              </button>

              <Link href="/settings" className="hidden items-center gap-2 rounded-xl border px-2 py-1 sm:flex" style={{ borderColor: "var(--line)" }}>
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-linear-to-br from-[#172554] to-[#2563EB] text-[10px] font-black text-white">
                  و ج
                </span>
                <span className="leading-tight">
                  <span className="block text-[11px] font-extrabold">المدير</span>
                  <span className="muted block text-[9px]">{supportName}</span>
                </span>
              </Link>
            </div>
          </div>
        </header>

        <main className="px-3 py-4 sm:px-5 sm:py-5">{children}</main>

        <footer className="muted flex flex-wrap items-center justify-between gap-2 px-5 pb-6 pt-2 text-[10px]">
          <span>
            {businessName} — نظام إدارة المكتبات التعليمية · {counts.books} كتاب في المكتبة
          </span>
          <span dir="ltr">
            {supportName} · {supportPhone}
          </span>
        </footer>
      </div>
    </div>
  );
}
