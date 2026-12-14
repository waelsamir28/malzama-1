import { Icon } from "@/components/icons";
import { PrinterPicker } from "@/components/PrinterPicker";
import { WatchFolderField } from "@/components/WatchFolderField";
import { Badge, Card, EmptyState, PageHeader } from "@/components/ui";
import { createBackup, deleteBackup, restoreSettingsFromBackup, updateSettings } from "@/lib/actions";
import { getBackups, getDashboard, getSettings } from "@/lib/data";
import { arDateTime, arNum } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function SettingsPage() {
  const [settings, backups, dashboard] = await Promise.all([getSettings(), getBackups(), getDashboard()]);

  return (
    <div>
      <PageHeader
        title="الإعدادات"
        subtitle="بيانات البرنامج، بانر الهوية، المظهر، التسعير، الكتب، الطابعات، Foxit والنسخ الاحتياطي."
        icon="settings"
        actions={
          <a href="#backup" className="btn btn-ghost">
            <Icon name="backup" size={15} /> النسخ الاحتياطي
          </a>
        }
      />

      <form action={updateSettings} className="space-y-4">
        <div className="grid gap-4 xl:grid-cols-2">
          <Card title="هوية البرنامج" subtitle="الاسم التجاري وبيانات الدعم الفني" icon="sparkles">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="block">
                <span className="label">اسم النشاط / البرنامج</span>
                <input name="businessName" defaultValue={settings.businessName} className="input" dir="ltr" />
              </label>
              <label className="block">
                <span className="label">العملة</span>
                <input name="currency" defaultValue={settings.currency} className="input" />
              </label>
              <label className="block">
                <span className="label">المطور والدعم الفني</span>
                <input name="supportName" defaultValue={settings.supportName} className="input" />
              </label>
              <label className="block">
                <span className="label">رقم التواصل</span>
                <input name="supportPhone" defaultValue={settings.supportPhone} className="input" dir="ltr" />
              </label>
              <label className="block sm:col-span-2">
                <span className="label">تذييل الفواتير</span>
                <input name="invoiceFooter" defaultValue={settings.invoiceFooter} className="input" />
              </label>
            </div>
          </Card>

          <Card title="البانر الرئيسي" subtitle="رسالة الترحيب والعنوان ونمط الخلفية" icon="home">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="block">
                <span className="label">رسالة الترحيب</span>
                <input name="heroGreeting" defaultValue={settings.heroGreeting} className="input" />
              </label>
              <label className="block">
                <span className="label">نمط البانر</span>
                <select name="heroStyle" defaultValue={settings.heroStyle} className="select">
                  <option value="gradient">تدرج كحلي / أزرق</option>
                  <option value="waves">أزرق مموج مع لمسة برتقالي</option>
                  <option value="minimal">بسيط داكن</option>
                  <option value="image">صورة خلفية مخصصة</option>
                </select>
              </label>
              <label className="block sm:col-span-2">
                <span className="label">عنوان البانر</span>
                <input name="heroTitle" defaultValue={settings.heroTitle} className="input" />
              </label>
              <label className="block sm:col-span-2">
                <span className="label">وصف البانر</span>
                <input name="heroSubtitle" defaultValue={settings.heroSubtitle} className="input" />
              </label>
              <label className="block sm:col-span-2">
                <span className="label">رابط صورة الخلفية (اختياري)</span>
                <input name="heroImageUrl" defaultValue={settings.heroImageUrl ?? ""} className="input" dir="ltr" placeholder="/images/hero.jpg" />
              </label>
              <label className="flex items-center gap-2 rounded-xl px-2 py-2 text-[11px] font-bold" style={{ background: "var(--soft)" }}>
                <input type="checkbox" name="heroShowStats" defaultChecked={settings.heroShowStats} className="h-4 w-4 accent-[#2563EB]" />
                إظهار الإحصائيات في البانر
              </label>
              <label className="block">
                <span className="label">الوضع الافتراضي</span>
                <select name="theme" defaultValue={settings.theme} className="select">
                  <option value="light">فاتح</option>
                  <option value="dark">داكن</option>
                </select>
              </label>
            </div>
          </Card>

          <Card title="محرك التسعير" subtitle="سعر الصفحة (أبيض/أسود أو لون) + أنواع التجليد + الخصم والتقريب" icon="money">
            <div className="grid gap-2.5 sm:grid-cols-3">
              {[
                { name: "printBwPrice", label: "طباعة أبيض/أسود / صفحة", value: settings.printBwPrice },
                { name: "printColorPrice", label: "طباعة لون / صفحة", value: settings.printColorPrice },
                { name: "coverStaplePrice", label: "غلاف + تدبيس / نسخة", value: settings.coverStaplePrice },
                { name: "spiralPrice", label: "تكعيب سلك / نسخة", value: settings.spiralPrice },
                { name: "discountPercent", label: "خصم عام %", value: settings.discountPercent },
              ].map((field) => (
                <label key={field.name} className="block">
                  <span className="label">{field.label}</span>
                  <input name={field.name} type="number" min={0} step={0.25} defaultValue={field.value} className="input" />
                </label>
              ))}
              <label className="block">
                <span className="label">التقريب</span>
                <select name="rounding" defaultValue={settings.rounding} className="select">
                  <option value="none">بدون تقريب</option>
                  <option value="0.25">أقرب 0.25</option>
                  <option value="0.5">أقرب 0.50</option>
                  <option value="1">أقرب جنيه</option>
                </select>
              </label>
            </div>
            <p className="muted mt-2 text-[10px] leading-5">
              لكل سطر في السلة يختار العميل نوع التجليد: بدون، غلاف + تدبيس، أو تكعيب سلك. تُحفظ الأسعار التاريخية مع كل طلب وفاتورة.
            </p>
          </Card>

          <Card title="الكتب" subtitle="الأغلفة، عدد الأجزاء الافتراضي، شكل العرض، ومجلد المراقبة" icon="library">
            <div className="grid gap-2.5 sm:grid-cols-2">
              <label className="block">
                <span className="label">لون الغلاف الافتراضي</span>
                <input name="bookCoverColor" type="color" defaultValue={settings.bookCoverColor} className="input h-9 p-1" />
              </label>
              <label className="block">
                <span className="label">لون التمييز الافتراضي</span>
                <input name="bookCoverAccent" type="color" defaultValue={settings.bookCoverAccent} className="input h-9 p-1" />
              </label>
              <label className="block">
                <span className="label">نمط الغلاف</span>
                <select name="bookCoverStyle" defaultValue={settings.bookCoverStyle} className="select">
                  <option value="classic">كلاسيك</option>
                  <option value="grid">شبكي</option>
                  <option value="waves">موجي</option>
                  <option value="arc">قوسي</option>
                </select>
              </label>
              <label className="block">
                <span className="label">عدد الأجزاء الافتراضي</span>
                <input name="bookPartsCount" type="number" min={1} max={10} defaultValue={settings.bookPartsCount} className="input" />
              </label>
              <label className="block sm:col-span-2">
                <span className="label">شكل عرض المكتبة</span>
                <select name="libraryView" defaultValue={settings.libraryView} className="select">
                  <option value="bookshelf">رفوف</option>
                  <option value="grid">بطاقات</option>
                  <option value="list">جدول</option>
                  <option value="compact">مختصر</option>
                </select>
              </label>
              <div className="sm:col-span-2">
                <WatchFolderField defaultValue={settings.watchFolder} />
              </div>
            </div>
          </Card>

          <Card title="الطباعة و Foxit" subtitle="الطابعة الافتراضية ومسار Foxit المحفوظ" icon="printer">
            <div className="space-y-2.5">
              <div className="block">
                <span className="label">الطابعة الافتراضية (طابعات Windows)</span>
                <PrinterPicker name="defaultPrinter" defaultValue={settings.defaultPrinter} />
              </div>
              <label className="block">
                <span className="label">مسار Foxit PDF Reader</span>
                <input name="foxitPath" defaultValue={settings.foxitPath} className="input" dir="ltr" />
              </label>
              <div className="rounded-xl bg-amber-500/10 px-2.5 py-2 text-[10px] font-bold leading-5 text-amber-600">
                فتح الملف في Foxit يُسجَّل كخطوة منفصلة ولا يُعد تأكيدًا للطباعة. التأكيد النهائي يدوي بعد خروج الورق، مع إمكانية المراجعة.
              </div>
              <div className="muted rounded-xl px-2.5 py-2 text-[10px] leading-5" style={{ background: "var(--soft)" }}>
                مسار البيانات: Database / Documents / Covers / Thumbnails / Backups / Logs — لا تُخزَّن ملفات PDF داخل قاعدة البيانات.
              </div>
            </div>
          </Card>
        </div>

        <div className="flex justify-end">
          <button type="submit" className="btn btn-primary">
            <Icon name="check" size={15} /> حفظ كل الإعدادات
          </button>
        </div>
      </form>

      <div id="backup" className="mt-5 grid gap-4 xl:grid-cols-3">
        <Card title="النسخ الاحتياطي" subtitle="نسخة يدوية تحتوي الإعدادات وملخص البيانات" icon="backup">
          <form action={createBackup} className="space-y-2.5">
            <input type="hidden" name="kind" value="manual" />
            <div className="soft-card space-y-1 px-2.5 py-2 text-[11px]">
              <p className="font-extrabold">ملخص البيانات الحالية</p>
              <p className="muted">كتب: {arNum(dashboard.booksCount)} · أجزاء: {arNum(dashboard.partsCount)} · طلبات: {arNum(dashboard.ordersTotal)} · فواتير: {arNum(dashboard.invoicesCount)}</p>
            </div>
            <button type="submit" className="btn btn-primary w-full"><Icon name="download" size={15} /> إنشاء نسخة الآن</button>
          </form>
          <form action={createBackup} className="mt-2">
            <input type="hidden" name="kind" value="auto" />
            <button type="submit" className="btn btn-ghost w-full"><Icon name="refresh" size={15} /> محاكاة النسخة التلقائية</button>
          </form>
        </Card>

        <Card title="سجل النسخ" subtitle="تحميل النسخة كملف JSON آمن" icon="folder" className="xl:col-span-2">
          {backups.length ? (
            <div className="space-y-2">
              {backups.map((backup) => (
                <div key={backup.id} className="soft-card flex flex-wrap items-center justify-between gap-2 px-2.5 py-2">
                  <div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <p className="text-[11px] font-extrabold">{backup.label}</p>
                      <Badge tone={backup.kind === "auto" ? "violet" : "blue"}>{backup.kind === "auto" ? "تلقائية" : "يدوية"}</Badge>
                      <Badge tone="slate">{arNum(backup.sizeKb)} KB</Badge>
                    </div>
                    <p className="muted text-[10px]">{arDateTime(backup.createdAt)} · {arNum(backup.tablesCount)} جداول</p>
                  </div>
                  <div className="flex items-center gap-1">
                    <a href={`/api/backups/${backup.id}`} className="btn btn-ghost btn-xs"><Icon name="download" size={12} /> تحميل</a>
                    <form action={restoreSettingsFromBackup}>
                      <input type="hidden" name="id" value={backup.id} />
                      <button type="submit" className="btn btn-ghost btn-xs"><Icon name="refresh" size={12} /> استعادة الإعدادات</button>
                    </form>
                    <form action={deleteBackup}>
                      <input type="hidden" name="id" value={backup.id} />
                      <button type="submit" className="btn btn-danger btn-xs"><Icon name="trash" size={12} /></button>
                    </form>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <EmptyState icon="backup" title="لا توجد نسخ احتياطية" description="أنشئ نسخة يدوية الآن للبدء في سجل النسخ." />
          )}
          <p className="muted mt-2 text-[10px] leading-5">
            الاستعادة هنا تُعيد إعدادات البرنامج من النسخة المحددة. استعادة قاعدة البيانات الكاملة تتم في نسخة Windows المكتبية مع أخذ نسخة قبل الاستبدال.
          </p>
        </Card>
      </div>

      <Card title="معلومات النظام" icon="shield" className="mt-4">
        <div className="grid gap-2 text-[11px] sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["إصدار الواجهة", "MALZAMA Web 1.0.0"],
            ["قاعدة البيانات", "SQLite مدمجة (better-sqlite3)"],
            ["نسخة Windows", "Setup / Portable — x64"],
            ["المطور والدعم", `${settings.supportName} — ${settings.supportPhone}`],
          ].map(([label, value]) => (
            <div key={label} className="soft-card px-2.5 py-2">
              <p className="muted text-[10px]">{label}</p>
              <p className="font-bold">{value}</p>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
