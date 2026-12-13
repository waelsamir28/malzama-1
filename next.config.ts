import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  // إخراج مستقل (server.js + node_modules) يُحزَّم داخل تطبيق سطح المكتب.
  output: "standalone",
  // الوحدة النمطية (better-sqlite3) تُطلب وقت التشغيل من node_modules.
  serverExternalPackages: ["better-sqlite3"],
  outputFileTracingIncludes: {
    "*": ["./node_modules/better-sqlite3/**/*"],
  },
};

export default nextConfig;
