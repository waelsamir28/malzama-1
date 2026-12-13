/**
 * يولّد أصول المثبت الاحترافي داخل build-resources/:
 *   - installerIcon.ico / uninstallerIcon.ico   (أيقونة المثبت والألغاز — مقاسات متعددة)
 *   - installerHeader.bmp                       (بانر الهيدر أعلى كل صفحات المثبت 150×57)
 *   - installerSidebar.bmp                      (لوحة الشعار صفحات الترحيب/الختام 164×314)
 *   - installerSplash.bmp                       (شاشة البداية للنسخة المحمولة 480×100)
 *
 * التشغيل: node scripts/make-installer-assets.mjs
 */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "build-resources");
const ICON_PNG = path.join(ROOT, "electron", "icon.png");

const NAVY = "#172554";
const ROYAL = "#2563eb";
const SUN = "#f59e0b";

fs.mkdirSync(OUT_DIR, { recursive: true });
if (!fs.existsSync(ICON_PNG)) {
  console.error(`missing ${ICON_PNG}`);
  process.exit(1);
}

/* ------------------------------------------------------------------ */
/* ICO متعدد المقاسات (إدخالات PNG — مدعومة من Vista فما فوق)          */
/* ------------------------------------------------------------------ */

const ICO_SIZES = [16, 32, 48, 64, 128, 256];

function buildIco(pngBuffers, sizes) {
  const count = sizes.length;
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type = icon
  header.writeUInt16LE(count, 4);

  const entries = [];
  const datas = [];
  let offset = 6 + count * 16;

  sizes.forEach((size, i) => {
    const png = pngBuffers[i];
    const entry = Buffer.alloc(16);
    entry[0] = size >= 256 ? 0 : size; // width
    entry[1] = size >= 256 ? 0 : size; // height
    entry[2] = 0; // palette colors
    entry[3] = 0; // reserved
    entry.writeUInt16LE(1, 4); // color planes
    entry.writeUInt16LE(32, 6); // bits per pixel
    entry.writeUInt32LE(png.length, 8);
    entry.writeUInt32LE(offset, 12);
    offset += png.length;
    entries.push(entry);
    datas.push(png);
  });

  return Buffer.concat([header, ...entries, ...datas]);
}

/* ------------------------------------------------------------------ */
/* BMP 24-bit (bottom-up) — الصيغة التي يقرأها NSIS                   */
/* ------------------------------------------------------------------ */

function buildBmp(rgb, width, height) {
  const rowSize = Math.ceil((width * 3) / 4) * 4;
  const dataSize = rowSize * height;
  const header = Buffer.alloc(54);
  header.write("BM", 0);
  header.writeUInt32LE(54 + dataSize, 2);
  header.writeUInt32LE(0, 6);
  header.writeUInt32LE(54, 10);
  header.writeUInt32LE(40, 14); // BITMAPINFOHEADER
  header.writeInt32LE(width, 18);
  header.writeInt32LE(height, 22);
  header.writeUInt16LE(1, 26); // planes
  header.writeUInt16LE(24, 28); // bpp
  header.writeUInt32LE(0, 30); // BI_RGB
  header.writeUInt32LE(dataSize, 34);
  header.writeInt32LE(2835, 38); // 72 DPI
  header.writeInt32LE(2835, 42);

  const pixels = Buffer.alloc(dataSize);
  for (let y = 0; y < height; y += 1) {
    const srcStart = (height - 1 - y) * width * 3;
    rgb.copy(pixels, y * rowSize, srcStart, srcStart + width * 3);
  }
  return Buffer.concat([header, pixels]);
}

async function svgToBmp(svg, width, height, flattenColor) {
  const { data, info } = await sharp(Buffer.from(svg))
    .flatten({ background: flattenColor })
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  if (info.width !== width || info.height !== height || info.channels !== 3) {
    throw new Error(`unexpected raster ${info.width}x${info.height}x${info.channels}, want ${width}x${height}x3`);
  }
  return buildBmp(data, width, height);
}

function dataUri(pngBuffer) {
  return `data:image/png;base64,${pngBuffer.toString("base64")}`;
}

/* ------------------------------------------------------------------ */
/* توليد الأصول                                                        */
/* ------------------------------------------------------------------ */

// شعارات بمقاسات الاستخدام
const logo40 = await sharp(ICON_PNG).resize(40, 40, { fit: "fill" }).png().toBuffer();
const logo96 = await sharp(ICON_PNG).resize(96, 96, { fit: "fill" }).png().toBuffer();
const logo80 = await sharp(ICON_PNG).resize(80, 80, { fit: "fill" }).png().toBuffer();

// 1) أيقونات المثبت/الإلغاء
const icoPngs = await Promise.all(
  ICO_SIZES.map((size) => sharp(ICON_PNG).resize(size, size, { fit: "fill" }).png().toBuffer()),
);
const ico = buildIco(icoPngs, ICO_SIZES);
fs.writeFileSync(path.join(OUT_DIR, "installerIcon.ico"), ico);
fs.writeFileSync(path.join(OUT_DIR, "uninstallerIcon.ico"), ico);
console.log(`installerIcon.ico / uninstallerIcon.ico  (${ICO_SIZES.join(", ")})  ${ico.length} bytes`);

// 2) بانر الهيدر — أعلى كل صفحات المثبت (150×57)
const headerSvg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="150" height="57">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="${NAVY}"/>
      <stop offset="1" stop-color="#1e3a8a"/>
    </linearGradient>
  </defs>
  <rect width="150" height="57" fill="url(#bg)"/>
  <circle cx="16" cy="6" r="24" fill="${ROYAL}" opacity="0.35"/>
  <circle cx="74" cy="57" r="20" fill="${ROYAL}" opacity="0.22"/>
  <rect x="97" y="4" width="48" height="48" rx="10" fill="#ffffff" opacity="0.14"/>
  <image x="101" y="8" width="40" height="40" xlink:href="${dataUri(logo40)}"/>
  <rect x="0" y="52" width="150" height="5" fill="${ROYAL}"/>
  <rect x="0" y="52" width="48" height="5" fill="${SUN}"/>
</svg>`;
const headerBmp = await svgToBmp(headerSvg, 150, 57, NAVY);
fs.writeFileSync(path.join(OUT_DIR, "installerHeader.bmp"), headerBmp);
console.log(`installerHeader.bmp  150x57  ${headerBmp.length} bytes`);

// 3) لوحة الشعار — صفحات الترحيب والختام (164×314)
const sidebarSvg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="164" height="314">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1e3a8a"/>
      <stop offset="0.55" stop-color="${NAVY}"/>
      <stop offset="1" stop-color="#0f172a"/>
    </linearGradient>
  </defs>
  <rect width="164" height="314" fill="url(#bg)"/>
  <circle cx="150" cy="34" r="42" fill="${ROYAL}" opacity="0.30"/>
  <circle cx="12" cy="150" r="34" fill="${ROYAL}" opacity="0.18"/>
  <circle cx="156" cy="220" r="30" fill="${SUN}" opacity="0.14"/>
  <rect x="27" y="48" width="110" height="110" rx="22" fill="#ffffff" opacity="0.10"/>
  <rect x="31" y="52" width="102" height="102" rx="18" fill="none" stroke="${SUN}" stroke-width="2" opacity="0.9"/>
  <image x="34" y="55" width="96" height="96" xlink:href="${dataUri(logo96)}"/>
  <rect x="42" y="196" width="80" height="10" rx="5" fill="${ROYAL}"/>
  <rect x="52" y="214" width="60" height="10" rx="5" fill="${SUN}" opacity="0.9"/>
  <rect x="36" y="232" width="92" height="10" rx="5" fill="${ROYAL}" opacity="0.55"/>
  <circle cx="46" cy="264" r="4" fill="#ffffff" opacity="0.5"/>
  <circle cx="64" cy="264" r="4" fill="#ffffff" opacity="0.35"/>
  <circle cx="82" cy="264" r="4" fill="#ffffff" opacity="0.22"/>
  <circle cx="100" cy="264" r="4" fill="#ffffff" opacity="0.12"/>
  <rect x="0" y="286" width="164" height="28" fill="${ROYAL}"/>
  <rect x="0" y="286" width="64" height="28" fill="${SUN}"/>
</svg>`;
const sidebarBmp = await svgToBmp(sidebarSvg, 164, 314, NAVY);
fs.writeFileSync(path.join(OUT_DIR, "installerSidebar.bmp"), sidebarBmp);
console.log(`installerSidebar.bmp  164x314  ${sidebarBmp.length} bytes`);

// 4) شاشة استخراج النسخة المحمولة (480×100)
const splashSvg = `<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="480" height="100">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="0">
      <stop offset="0" stop-color="${NAVY}"/>
      <stop offset="1" stop-color="#1e3a8a"/>
    </linearGradient>
  </defs>
  <rect width="480" height="100" fill="url(#bg)"/>
  <circle cx="430" cy="12" r="52" fill="${ROYAL}" opacity="0.30"/>
  <circle cx="60" cy="100" r="46" fill="${ROYAL}" opacity="0.20"/>
  <rect x="28" y="14" width="72" height="72" rx="16" fill="#ffffff" opacity="0.12"/>
  <rect x="32" y="18" width="64" height="64" rx="13" fill="none" stroke="${SUN}" stroke-width="2" opacity="0.9"/>
  <image x="34" y="20" width="60" height="60" preserveAspectRatio="none" xlink:href="${dataUri(logo80)}"/>
  <rect x="128" y="44" width="180" height="8" rx="4" fill="${ROYAL}" opacity="0.8"/>
  <rect x="128" y="60" width="120" height="8" rx="4" fill="${SUN}" opacity="0.85"/>
  <rect x="0" y="94" width="480" height="6" fill="${ROYAL}"/>
  <rect x="0" y="94" width="150" height="6" fill="${SUN}"/>
</svg>`;
const splashBmp = await svgToBmp(splashSvg, 480, 100, NAVY);
fs.writeFileSync(path.join(OUT_DIR, "installerSplash.bmp"), splashBmp);
console.log(`installerSplash.bmp  480x100  ${splashBmp.length} bytes`);

/* ------------------------------------------------------------------ */
/* تحقق سريع من صحة الصيغ                                              */
/* ------------------------------------------------------------------ */

for (const file of ["installerHeader.bmp", "installerSidebar.bmp", "installerSplash.bmp"]) {
  const buf = fs.readFileSync(path.join(OUT_DIR, file));
  if (buf.toString("ascii", 0, 2) !== "BM") throw new Error(`${file}: not a BMP`);
}
const icoBuf = fs.readFileSync(path.join(OUT_DIR, "installerIcon.ico"));
if (icoBuf.readUInt16LE(2) !== 1 || icoBuf.readUInt16LE(4) !== ICO_SIZES.length) {
  throw new Error("installerIcon.ico: invalid ICO header");
}
console.log("all installer assets OK →", OUT_DIR);
