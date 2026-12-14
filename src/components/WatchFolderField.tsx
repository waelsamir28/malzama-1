"use client";

import { useEffect, useState } from "react";
import { Icon } from "@/components/icons";

/**
 * حقل مجلد المراقبة: إدخال يدوي + زر اختيار من ويندوز (Electron IPC).
 * المجلد تُوضع فيه ملفات PDF فتظهر داخل البرنامج جاهزة للاستيراد.
 */
export function WatchFolderField({ defaultValue }: { defaultValue?: string | null }) {
  const [value, setValue] = useState(defaultValue ?? "");
  const [canPick, setCanPick] = useState(false);
  const [note, setNote] = useState<string | null>(null);

  useEffect(() => {
    const frame = requestAnimationFrame(() => {
      setCanPick(Boolean(window.malzama?.isElectron && window.malzama?.pickFolder));
    });
    return () => cancelAnimationFrame(frame);
  }, []);

  async function pickFolder() {
    if (!window.malzama?.pickFolder) return;
    const folder = await window.malzama.pickFolder();
    if (folder) {
      setValue(folder);
      setNote(null);
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-end gap-1.5">
        <label className="block flex-1">
          <span className="label">مجلد المراقبة</span>
          <input
            name="watchFolder"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="input"
            dir="ltr"
            placeholder="C:\Users\...\Documents\MalzamaWatch"
          />
        </label>
        {canPick ? (
          <button type="button" className="btn btn-ghost" onClick={pickFolder}>
            <Icon name="folder" size={14} /> اختيار مجلد
          </button>
        ) : null}
      </div>
      <p className="muted text-[10px] leading-5">
        أي ملف PDF يُوضع داخل هذا المجلد يظهر تلقائيًا في شاشة الاستيراد (المكتبة ← استيراد كتاب PDF ← مجلد المراقبة) جاهزًا للاستيراد بضغطة واحدة.
      </p>
      {note ? <p className="text-[10px] font-bold text-amber-600">{note}</p> : null}
    </div>
  );
}
