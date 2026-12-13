"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Icon } from "@/components/icons";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("MALZAMA runtime error", error);
  }, [error]);

  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <span className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-rose-500/15 text-rose-500">
        <Icon name="alert" size={26} />
      </span>
      <h1 className="text-xl font-black">حدث خطأ غير متوقع</h1>
      <p className="muted max-w-md text-xs leading-6">
        لم يتم إغلاق البرنامج. يمكنك إعادة المحاولة، وإذا تكررت المشكلة راجع سجل الأخطاء أو تواصل مع الدعم الفني.
        {error.digest ? <span className="mt-1 block font-mono text-[10px]" dir="ltr">Reference: {error.digest}</span> : null}
      </p>
      <div className="flex items-center gap-2">
        <button type="button" onClick={reset} className="btn btn-primary"><Icon name="refresh" size={15} /> إعادة المحاولة</button>
        <Link href="/" className="btn btn-ghost"><Icon name="home" size={15} /> الرئيسية</Link>
      </div>
    </div>
  );
}
