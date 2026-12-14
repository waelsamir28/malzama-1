"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";

type Printer = { name: string; displayName: string; isDefault: boolean; status: number };

/**
 * اختيار طابعة من طابعات Windows الحقيقية.
 * داخل تطبيق سطح المكتب: قائمة منخفضة + بحث + تحديث.
 * في المتصفح (تطوير): حقل نصي حر بنفس الاسم.
 */
export function PrinterPicker({
  name,
  defaultValue,
  placeholder = "اختر الطابعة",
}: {
  name: string;
  defaultValue?: string;
  placeholder?: string;
}) {
  const [printers, setPrinters] = useState<Printer[]>([]);
  const [selected, setSelected] = useState(defaultValue ?? "");
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [electron, setElectron] = useState(false);

  async function loadPrinters() {
    if (!window.malzama?.getPrinters) return;
    setLoading(true);
    try {
      const list = await window.malzama.getPrinters();
      setPrinters(list);
      if (!selected) {
        const def = list.find((p) => p.isDefault);
        if (def) setSelected(def.name);
      }
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setElectron(Boolean(window.malzama?.isElectron && window.malzama?.getPrinters));
      void loadPrinters();
    });
    return () => cancelAnimationFrame(frame);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  if (!electron) {
    // خارج تطبيق سطح المكتب: حقل نصي حر بنفس الاسم ليعمل النموذج.
    return (
      <input
        type="text"
        name={name}
        value={selected}
        onChange={(e) => setSelected(e.target.value)}
        className="input"
        placeholder={placeholder}
        dir="auto"
      />
    );
  }

  const filtered = printers.filter((p) =>
    `${p.displayName} ${p.name}`.toLowerCase().includes(query.trim().toLowerCase()),
  );

  return (
    <div className="relative">
      <input type="hidden" name={name} value={selected} />
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          className="input flex flex-1 items-center justify-between gap-2 text-left"
          onClick={() => setOpen((prev) => !prev)}
        >
          <span className="truncate text-[12px] font-bold" dir="auto">
            {selected || placeholder}
          </span>
          <span className="muted flex items-center gap-1 text-[10px]">
            <Icon name="printer" size={13} /> {printers.length ? `${printers.length}` : "—"}
            <Icon name="chevronDown" size={13} />
          </span>
        </button>
        <button
          type="button"
          className="icon-btn shrink-0"
          title="تحديث قائمة الطابعات"
          onClick={loadPrinters}
          disabled={loading}
        >
          <Icon name="refresh" size={14} className={loading ? "animate-spin" : ""} />
        </button>
      </div>

      {open ? (
        <div className="absolute right-0 left-0 z-40 mt-1 overflow-hidden rounded-xl border shadow-xl" style={{ background: "var(--surface)", borderColor: "var(--line)" }}>
          <div className="border-b p-1.5" style={{ borderColor: "var(--line)" }}>
            <input
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="input h-8 text-[11px]"
              placeholder="بحث عن طابعة..."
            />
          </div>
          <div className="scroll-thin max-h-56 overflow-y-auto p-1">
            {loading && !printers.length ? (
              <p className="muted p-2 text-center text-[10px]">جارٍ جلب الطابعات...</p>
            ) : filtered.length ? (
              filtered.map((printer) => (
                <button
                  key={printer.name}
                  type="button"
                  className="flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1.5 text-right transition hover:bg-black/5"
                  onClick={() => {
                    setSelected(printer.name);
                    setOpen(false);
                  }}
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[11px] font-extrabold">{printer.displayName}</span>
                    <span className="muted block truncate text-[9px]" dir="ltr">{printer.name}</span>
                  </span>
                  {printer.isDefault ? (
                    <span className="chip shrink-0 text-royal!">افتراضية</span>
                  ) : selected === printer.name ? (
                    <Icon name="check" size={13} className="shrink-0 text-royal" />
                  ) : null}
                </button>
              ))
            ) : (
              <p className="muted p-2 text-center text-[10px]">لا توجد طابعات مطابقة.</p>
            )}
          </div>
        </div>
      ) : null}
    </div>
  );
}
