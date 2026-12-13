import type { Metadata } from "next";
import type { ReactNode } from "react";
import "./globals.css";
import { Shell } from "@/components/Shell";
import { getDashboard, getSettings } from "@/lib/data";

// كل الصفحات تُبنى عند الطلب — قاعدة البيانات تُفتح لحظياً بدون بذر أثناء التجميع.
export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "MALZAMA — مكتبتك التعليمية في مكان واحد",
  description:
    "MALZAMA نظام احترافي لإدارة المذكرات والكتب التعليمية، تقسيم PDF، الطباعة والتجليد، المبيعات والمخزون. تطوير ودعم: م/ وائل الجمال.",
};

export default async function RootLayout({ children }: { children: ReactNode }) {
  let settings = null;
  let dashboard = null;
  try {
    settings = await getSettings();
    dashboard = await getDashboard();
  } catch (error) {
    console.error("MALZAMA bootstrap failed", error);
  }

  const businessName = settings?.businessName ?? "MALZAMA";
  const supportName = settings?.supportName ?? "م/ وائل الجمال";
  const supportPhone = settings?.supportPhone ?? "01222355769";
  const theme = settings?.theme === "dark" ? "dark" : "light";

  return (
    <html lang="ar" dir="rtl" data-theme={theme} suppressHydrationWarning>
      <body className="antialiased">
        <Shell
          businessName={businessName}
          supportName={supportName}
          supportPhone={supportPhone}
          defaultPrinter={settings?.defaultPrinter ?? "HP LaserJet M404"}
          counts={{
            basket: dashboard?.basketCount ?? 0,
            orders: dashboard?.ordersOpen ?? 0,
            books: dashboard?.booksCount ?? 0,
          }}
          notifications={(dashboard?.recentActivities ?? []).slice(0, 4).map((activity) => ({
            id: activity.id,
            message: activity.message,
            createdAt: activity.createdAt,
          }))}
        >
          {children}
        </Shell>
      </body>
    </html>
  );
}
