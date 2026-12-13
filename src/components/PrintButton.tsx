"use client";

import { Icon } from "@/components/icons";

export function PrintButton({ label = "طباعة الفاتورة" }: { label?: string }) {
  return (
    <button type="button" onClick={() => window.print()} className="btn btn-navy no-print">
      <Icon name="printer" size={15} /> {label}
    </button>
  );
}
