/**
 * MALZAMA — Preload (contextBridge).
 * يوفّر جسرًا آمنًا بين واجهة التطبيق (React) و Electron:
 * - قائمة طابعات Windows الحقيقية للاختيار من البرنامج.
 * - اختيار مجلد المراقبة (مجلد تُوضع فيه ملفات PDF لتظهر جاهزة للاستيراد).
 */
const { contextBridge, ipcRenderer } = require("electron");

contextBridge.exposeInMainWorld("malzama", {
  isElectron: true,
  getPrinters: () => ipcRenderer.invoke("printers:list"),
  pickFolder: () => ipcRenderer.invoke("dialog:pickFolder"),
});
