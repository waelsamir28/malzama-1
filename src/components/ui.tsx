import type { ReactNode } from "react";
import { Icon, type IconName } from "@/components/icons";

export function PageHeader({
  title,
  subtitle,
  icon,
  actions,
  children,
}: {
  title: string;
  subtitle?: string;
  icon?: IconName;
  actions?: ReactNode;
  children?: ReactNode;
}) {
  return (
    <div className="mb-5 flex flex-wrap items-start justify-between gap-3">
      <div className="flex items-start gap-3">
        {icon ? (
          <span className="mt-0.5 inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br from-navy to-royal text-white shadow-lg shadow-royal/20">
            <Icon name={icon} size={22} />
          </span>
        ) : null}
        <div>
          <h1 className="text-xl font-extrabold tracking-tight sm:text-2xl">{title}</h1>
          {subtitle ? <p className="muted mt-1 max-w-2xl text-xs leading-6 sm:text-sm">{subtitle}</p> : null}
          {children}
        </div>
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </div>
  );
}

export function Card({
  children,
  className = "",
  title,
  subtitle,
  icon,
  action,
}: {
  children?: ReactNode;
  className?: string;
  title?: string;
  subtitle?: string;
  icon?: IconName;
  action?: ReactNode;
}) {
  return (
    <section className={`card p-4 sm:p-5 ${className}`}>
      {title ? (
        <div className="mb-3 flex items-start justify-between gap-2">
          <div className="flex items-center gap-2">
            {icon ? (
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-xl bg-royal/10 text-royal">
                <Icon name={icon} size={17} />
              </span>
            ) : null}
            <div>
              <h2 className="text-sm font-extrabold">{title}</h2>
              {subtitle ? <p className="muted mt-0.5 text-[11px]">{subtitle}</p> : null}
            </div>
          </div>
          {action}
        </div>
      ) : null}
      {children}
    </section>
  );
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = "royal",
}: {
  label: string;
  value: string | number;
  hint?: string;
  icon: IconName;
  tone?: "royal" | "navy" | "amber" | "emerald" | "violet" | "rose";
}) {
  const tones: Record<string, string> = {
    royal: "from-[#2563EB] to-[#1D4ED8]",
    navy: "from-[#172554] to-[#1E3A8A]",
    amber: "from-[#F59E0B] to-[#D97706]",
    emerald: "from-[#059669] to-[#047857]",
    violet: "from-[#7C3AED] to-[#6D28D9]",
    rose: "from-[#E11D48] to-[#BE123C]",
  };
  return (
    <div className="card fade-up flex items-center justify-between gap-3 p-4">
      <div>
        <p className="muted text-[11px] font-bold">{label}</p>
        <p className="mt-1 text-xl font-extrabold tracking-tight">{value}</p>
        {hint ? <p className="muted mt-0.5 text-[10px]">{hint}</p> : null}
      </div>
      <span className={`inline-flex h-11 w-11 items-center justify-center rounded-2xl bg-linear-to-br ${tones[tone]} text-white shadow-lg`}>
        <Icon name={icon} size={20} />
      </span>
    </div>
  );
}

export function Badge({ children, tone = "slate" }: { children: ReactNode; tone?: string }) {
  return <span className={`badge badge-${tone}`}>{children}</span>;
}

export function EmptyState({
  icon = "library",
  title,
  description,
  action,
}: {
  icon?: IconName;
  title: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed px-6 py-10 text-center hairline">
      <span className="inline-flex h-12 w-12 items-center justify-center rounded-2xl bg-soft text-royal">
        <Icon name={icon} size={22} />
      </span>
      <p className="text-sm font-extrabold">{title}</p>
      {description ? <p className="muted max-w-md text-xs leading-6">{description}</p> : null}
      {action}
    </div>
  );
}

export function Field({
  label,
  name,
  type = "text",
  defaultValue,
  placeholder,
  required,
  min,
  step,
  className = "",
}: {
  label: string;
  name: string;
  type?: string;
  defaultValue?: string | number;
  placeholder?: string;
  required?: boolean;
  min?: number;
  step?: number;
  className?: string;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      <input
        className="input"
        name={name}
        type={type}
        defaultValue={defaultValue}
        placeholder={placeholder}
        required={required}
        min={min}
        step={step}
      />
    </label>
  );
}

export function SelectField({
  label,
  name,
  defaultValue,
  options,
  className = "",
  required,
}: {
  label: string;
  name: string;
  defaultValue?: string | number;
  options: { value: string | number; label: string }[];
  className?: string;
  required?: boolean;
}) {
  return (
    <label className={`block ${className}`}>
      <span className="label">{label}</span>
      <select className="select" name={name} defaultValue={defaultValue} required={required}>
        {options.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </select>
    </label>
  );
}

export function Meter({ value, max = 100, tone = "royal" }: { value: number; max?: number; tone?: string }) {
  const percent = Math.min(100, Math.round((value / Math.max(1, max)) * 100));
  const colors: Record<string, string> = {
    royal: "bg-royal",
    amber: "bg-sun",
    emerald: "bg-emerald-500",
    rose: "bg-rose-500",
  };
  return (
    <div className="h-1.5 w-full overflow-hidden rounded-full" style={{ background: "var(--line)" }}>
      <div className={`h-full rounded-full ${colors[tone] ?? "bg-royal"}`} style={{ width: `${percent}%` }} />
    </div>
  );
}

const coverSizes = {
  sm: "h-24 w-[68px] p-1.5 text-[8px]",
  md: "h-40 w-[112px] p-2.5 text-[10px]",
  lg: "h-56 w-[158px] p-3.5 text-xs",
  xl: "h-72 w-[202px] p-4 text-sm",
};

export function BookCover({
  title,
  subject,
  color,
  accent,
  style = "classic",
  size = "md",
  className = "",
}: {
  title: string;
  subject?: string | null;
  color: string;
  accent: string;
  style?: string;
  size?: keyof typeof coverSizes;
  className?: string;
}) {
  return (
    <div
      className={`book-cover ${style === "grid" ? "cover-grid" : ""} ${coverSizes[size]} ${className}`}
      style={{ background: `linear-gradient(150deg, ${color} 0%, ${color}dd 55%, ${color}99 100%)` }}
    >
      <div className="relative z-10 flex h-full flex-col justify-between">
        <div className="flex items-center justify-between">
          <span className="rounded px-1 py-0.5 text-[7px] font-black tracking-widest opacity-80" style={{ background: `${accent}33`, color: accent }}>
            MALZAMA
          </span>
          <span className="h-1.5 w-1.5 rounded-full" style={{ background: accent }} />
        </div>
        <div>
          <div className="mb-1.5 h-[3px] w-7 rounded-full" style={{ background: accent }} />
          <p className="font-extrabold leading-tight" style={{ color: "#fff" }}>
            {title}
          </p>
          {subject ? (
            <p className="mt-1 truncate text-[8px] font-semibold opacity-80" style={{ color: accent }}>
              {subject}
            </p>
          ) : null}
        </div>
        <div className="flex items-center gap-1 opacity-70">
          <span className="h-px flex-1" style={{ background: accent }} />
          <span className="text-[6px] font-bold tracking-wider" style={{ color: accent }}>
            EDU SERIES
          </span>
        </div>
      </div>
      <div
        className="pointer-events-none absolute -bottom-6 -left-6 h-20 w-20 rounded-full opacity-30 blur-md"
        style={{ background: accent }}
      />
      <div
        className="pointer-events-none absolute -top-8 left-1/3 h-14 w-14 rotate-12 rounded-lg opacity-20"
        style={{ background: accent }}
      />
    </div>
  );
}
