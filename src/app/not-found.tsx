import Link from "next/link";
import { Icon } from "@/components/icons";

export default function NotFound() {
  return (
    <div className="flex min-h-[60vh] flex-col items-center justify-center gap-3 text-center">
      <span className="inline-flex h-16 w-16 items-center justify-center rounded-3xl bg-linear-to-br from-[#172554] to-[#2563EB] text-white shadow-lg">
        <Icon name="search" size={26} />
      </span>
      <h1 className="text-xl font-black">الصفحة غير موجودة</h1>
      <p className="muted max-w-md text-xs leading-6">
        الرابط الذي تحاول الوصول إليه غير متاح داخل MALZAMA. يمكنك العودة إلى المكتبة الرقمية أو الرئيسية.
      </p>
      <div className="flex items-center gap-2">
        <Link href="/" className="btn btn-primary"><Icon name="home" size={15} /> الرئيسية</Link>
        <Link href="/library" className="btn btn-ghost"><Icon name="library" size={15} /> المكتبة الرقمية</Link>
      </div>
    </div>
  );
}
