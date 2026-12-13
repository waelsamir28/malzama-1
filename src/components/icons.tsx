import type { SVGProps } from "react";

export type IconName =
  | "home"
  | "library"
  | "layers"
  | "stage"
  | "grade"
  | "subject"
  | "teacher"
  | "split"
  | "cart"
  | "printer"
  | "orders"
  | "sales"
  | "inventory"
  | "customers"
  | "suppliers"
  | "reports"
  | "heart"
  | "settings"
  | "search"
  | "plus"
  | "bell"
  | "user"
  | "menu"
  | "x"
  | "chevronLeft"
  | "chevronDown"
  | "download"
  | "upload"
  | "trash"
  | "edit"
  | "eye"
  | "check"
  | "alert"
  | "calendar"
  | "phone"
  | "money"
  | "star"
  | "grid"
  | "list"
  | "compact"
  | "shelf"
  | "sun"
  | "moon"
  | "collapse"
  | "refresh"
  | "file"
  | "folder"
  | "shield"
  | "sparkles"
  | "arrowLeft"
  | "backup";

const paths: Record<IconName, React.ReactNode> = {
  home: <><path d="M3 10.5 12 3l9 7.5" /><path d="M5 9.5V21h14V9.5" /><path d="M10 21v-6h4v6" /></>,
  library: <><path d="M4 4h5v16H4z" /><path d="M11 4h4v16h-4z" /><path d="m17.5 5 3 14.5-3.5.7L14 5.8z" /></>,
  layers: <><path d="m12 3 9 5-9 5-9-5z" /><path d="m3 13 9 5 9-5" /><path d="m3 17.5 9 5 9-5" /></>,
  stage: <><path d="M3 20h18" /><path d="M5 20V9l7-5 7 5v11" /><path d="M9 20v-6h6v6" /></>,
  grade: <><path d="M4 6h16v13H4z" /><path d="M8 6V4h8v2" /><path d="M4 11h16" /></>,
  subject: <><path d="M5 4h9l5 5v11H5z" /><path d="M14 4v5h5" /><path d="M8 13h8M8 17h5" /></>,
  teacher: <><circle cx="12" cy="8" r="3.5" /><path d="M5 21c0-3.5 3.1-6 7-6s7 2.5 7 6" /></>,
  split: <><path d="M6 3v6a4 4 0 0 0 4 4h4" /><path d="M6 21v-6" /><path d="m14 9 4 4-4 4" /><path d="M3 6h6M15 6h6" /></>,
  cart: <><circle cx="9" cy="20" r="1.6" /><circle cx="18" cy="20" r="1.6" /><path d="M3 4h2l2.6 11h11L21 7H6" /></>,
  printer: <><path d="M7 9V3h10v6" /><path d="M5 9h14a2 2 0 0 1 2 2v6h-4v4H7v-4H3v-6a2 2 0 0 1 2-2Z" /><path d="M7 13h10v8H7z" /></>,
  orders: <><path d="M8 4h11v17H5V7z" /><path d="M9 3h6v4H9z" /><path d="M8 12h8M8 16h5" /></>,
  sales: <><path d="M4 5h16v14H4z" /><path d="M4 10h16" /><path d="M8 15h4" /></>,
  inventory: <><path d="m12 3 8 4v10l-8 4-8-4V7z" /><path d="m4 7 8 4 8-4" /><path d="M12 11v10" /></>,
  customers: <><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3 2.7-5 6-5s6 2 6 5" /><path d="M16 5.5a3 3 0 0 1 0 5.5" /><path d="M18 20c0-2-.7-3.6-2-4.5" /></>,
  suppliers: <><path d="M3 7h11v10H3z" /><path d="M14 10h4l3 3v4h-7" /><circle cx="7" cy="18.5" r="1.6" /><circle cx="17" cy="18.5" r="1.6" /></>,
  reports: <><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></>,
  heart: <path d="M12 20s-7-4.6-7-9.3A4 4 0 0 1 12 7a4 4 0 0 1 7 3.7c0 4.7-7 9.3-7 9.3Z" />,
  settings: <><circle cx="12" cy="12" r="3" /><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.9l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-2.9 1.2 2 2 0 1 1-4 0 1.7 1.7 0 0 0-2.9-1.2l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1A1.7 1.7 0 0 0 3 15a2 2 0 1 1 0-4 1.7 1.7 0 0 0 1.5-2.6l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1A1.7 1.7 0 0 0 10 4.4a2 2 0 1 1 4 0 1.7 1.7 0 0 0 2.6 1.5l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1A1.7 1.7 0 0 0 21 11a2 2 0 1 1 0 4Z" /></>,
  search: <><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  bell: <><path d="M18 9a6 6 0 1 0-12 0c0 5-2 6-2 6h16s-2-1-2-6" /><path d="M10.5 20a2 2 0 0 0 3 0" /></>,
  user: <><circle cx="12" cy="8" r="3.5" /><path d="M5 21c0-3.5 3.1-6 7-6s7 2.5 7 6" /></>,
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
  x: <path d="m6 6 12 12M18 6 6 18" />,
  chevronLeft: <path d="m14 6-6 6 6 6" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  download: <><path d="M12 3v12" /><path d="m7 11 5 5 5-5" /><path d="M4 20h16" /></>,
  upload: <><path d="M12 17V5" /><path d="m7 9 5-5 5 5" /><path d="M4 20h16" /></>,
  trash: <><path d="M4 7h16" /><path d="M9 7V4h6v3" /><path d="M6 7l1 14h10l1-14" /><path d="M10 11v6M14 11v6" /></>,
  edit: <><path d="M4 20h4L20 8l-4-4L4 16z" /><path d="m14 6 4 4" /></>,
  eye: <><path d="M2 12s3.6-6 10-6 10 6 10 6-3.6 6-10 6S2 12 2 12Z" /><circle cx="12" cy="12" r="2.6" /></>,
  check: <path d="m4 12 5 5L20 6" />,
  alert: <><path d="M12 3 2.5 20h19z" /><path d="M12 9v5M12 17h.01" /></>,
  calendar: <><path d="M4 6h16v15H4z" /><path d="M8 3v5M16 3v5M4 11h16" /></>,
  phone: <path d="M6 3h3l2 5-2.5 1.5a12 12 0 0 0 6 6L16 13l5 2v3a2 2 0 0 1-2.2 2A17 17 0 0 1 4 5.2 2 2 0 0 1 6 3Z" />,
  money: <><rect x="2.5" y="6" width="19" height="12" rx="2" /><circle cx="12" cy="12" r="2.6" /><path d="M6 9v6M18 9v6" /></>,
  star: <path d="m12 3 2.8 5.7 6.2.9-4.5 4.4 1 6.2L12 17.3 6.5 20.2l1-6.2L3 9.6l6.2-.9z" />,
  grid: <><rect x="3" y="3" width="7" height="7" rx="1.5" /><rect x="14" y="3" width="7" height="7" rx="1.5" /><rect x="3" y="14" width="7" height="7" rx="1.5" /><rect x="14" y="14" width="7" height="7" rx="1.5" /></>,
  list: <><path d="M8 6h13M8 12h13M8 18h13" /><path d="M3.5 6h.01M3.5 12h.01M3.5 18h.01" /></>,
  compact: <><path d="M4 5h16M4 9h16M4 13h16M4 17h16" /></>,
  shelf: <><path d="M3 10h18" /><path d="M3 20h18" /><path d="M6 10V4h4v6M13 10V5h4v5" /></>,
  sun: <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.5 1.5M17.5 17.5 19 19M19 5l-1.5 1.5M6.5 17.5 5 19" /></>,
  moon: <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4 8.5 8.5 0 1 0 20 14.5Z" />,
  collapse: <><rect x="3" y="4" width="18" height="16" rx="2" /><path d="M9 4v16" /><path d="m15 10-2 2 2 2" /></>,
  refresh: <><path d="M20 11a8 8 0 1 0-2.3 6" /><path d="M20 4v7h-7" /></>,
  file: <><path d="M6 3h8l4 4v14H6z" /><path d="M14 3v5h4" /><path d="M9 13h6M9 17h4" /></>,
  folder: <path d="M3 7h6l2 2h10v11H3z" />,
  shield: <><path d="M12 3 5 6v6c0 4.5 3 7.7 7 9 4-1.3 7-4.5 7-9V6z" /><path d="m9 12 2 2 4-4" /></>,
  sparkles: <><path d="m12 3 1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z" /><path d="M18 15.5l.9 2.1 2.1.9-2.1.9-.9 2.1-.9-2.1-2.1-.9 2.1-.9z" /></>,
  arrowLeft: <path d="M20 12H4m0 0 6-6m-6 6 6 6" />,
  backup: <><path d="M12 3v11" /><path d="m8 10 4 4 4-4" /><path d="M4 15v5h16v-5" /><path d="M3 3h18" /></>,
};

interface IconProps extends SVGProps<SVGSVGElement> {
  name: IconName;
  size?: number;
}

export function Icon({ name, size = 18, ...props }: IconProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.7}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths[name]}
    </svg>
  );
}
