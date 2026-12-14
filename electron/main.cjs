/**
 * MALZAMA — Electron main process.
 * يشغّل خادم Next.js الداخلي (server.js) كعملية منفصلة بـ ELECTRON_RUN_AS_NODE
 * ثم يفتح النافذة على عنوانه المحلي. قاعدة البيانات SQLite مدمجة في مجلد بيانات المستخدم.
 */
const { app, BrowserWindow, dialog, ipcMain, shell } = require("electron");
const { spawn } = require("child_process");
const fs = require("fs");
const http = require("http");
const net = require("net");
const path = require("path");

let serverProcess = null;
let mainWindow = null;
let quitting = false;

const SERVER_START_TIMEOUT_MS = 90_000;

function getFreePort() {
  return new Promise((resolve, reject) => {
    const probe = net.createServer();
    probe.unref();
    probe.on("error", reject);
    probe.listen(0, "127.0.0.1", () => {
      const { port } = probe.address();
      probe.close(() => resolve(port));
    });
  });
}

function waitForHealth(port) {
  const startedAt = Date.now();
  return new Promise((resolve, reject) => {
    const attempt = () => {
      const req = http.get({ host: "127.0.0.1", port, path: "/api/health", timeout: 2000 }, (res) => {
        res.resume();
        if (res.statusCode === 200) resolve();
        else retry();
      });
      req.on("error", retry);
      req.on("timeout", () => {
        req.destroy();
        retry();
      });
    };
    const retry = () => {
      if (quitting) return;
      if (Date.now() - startedAt > SERVER_START_TIMEOUT_MS) {
        reject(new Error("انتهت مهلة انتظار الخادم الداخلي"));
      } else {
        setTimeout(attempt, 400);
      }
    };
    attempt();
  });
}

function startEmbeddedServer() {
  const serverPath = path.join(__dirname, "..", "server.js");
  if (!fs.existsSync(serverPath)) return null; // وضع التطوير: next dev يعمل على المنفذ 3000
  return getFreePort().then(async (port) => {
    const dbPath = path.join(app.getPath("userData"), "malzama.db");
    serverProcess = spawn(process.execPath, [serverPath], {
      env: {
        ...process.env,
        ELECTRON_RUN_AS_NODE: "1",
        NODE_ENV: "production",
        PORT: String(port),
        HOSTNAME: "127.0.0.1",
        MALZAMA_DB_PATH: dbPath,
        NEXT_TELEMETRY_DISABLED: "1",
      },
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    });
    serverProcess.stdout.on("data", (chunk) => console.log(`[MALZAMA server] ${chunk}`));
    serverProcess.stderr.on("data", (chunk) => console.error(`[MALZAMA server] ${chunk}`));
    serverProcess.on("exit", (code) => {
      console.log(`[MALZAMA server] exited with code ${code}`);
      serverProcess = null;
      if (!quitting && mainWindow && !mainWindow.isDestroyed()) {
        dialog.showMessageBoxSync(mainWindow, {
          type: "error",
          title: "MALZAMA",
          message: "توقف الخادم الداخلي بشكل غير متوقع.",
          detail: `رمز الخروج: ${code ?? "غير معروف"}. سيتم إغلاق التطبيق، يمكنك إعادة تشغيله.`,
        });
        app.quit();
      }
    });
    await waitForHealth(port);
    return `http://127.0.0.1:${port}`;
  });
}

function resolveStartUrl() {
  const devUrl = process.env.MALZAMA_DEV_URL;
  if (devUrl) return Promise.resolve(devUrl);
  return startEmbeddedServer().then((url) => url || "http://127.0.0.1:3000");
}

async function createWindow() {
  const startUrl = await resolveStartUrl();
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 920,
    minWidth: 1024,
    minHeight: 700,
    show: false,
    autoHideMenuBar: true,
    backgroundColor: "#0b1220",
    title: "MALZAMA",
    webPreferences: {
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
      preload: path.join(__dirname, "preload.cjs"),
    },
  });

  mainWindow.once("ready-to-show", () => {
    if (mainWindow && !mainWindow.isDestroyed()) mainWindow.show();
  });

  // منع التنقل لمواقع خارجية داخل النافذة، وفتحها في المتصفح الافتراضي بدلاً من ذلك.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: "deny" };
  });
  mainWindow.webContents.on("will-navigate", (event, url) => {
    if (!url.startsWith("http://127.0.0.1:") && !url.startsWith("http://localhost:")) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });

  await mainWindow.loadURL(startUrl);
}

function stopServer() {
  if (serverProcess && !serverProcess.killed) {
    try {
      serverProcess.kill();
    } catch {
      /* تجاهل */
    }
    serverProcess = null;
  }
}

/* ------------------ IPC: طابعات Windows ومجلد المراقبة ------------------ */

ipcMain.handle("printers:list", async () => {
  try {
    if (!mainWindow || mainWindow.isDestroyed()) return [];
    const printers = await mainWindow.webContents.getPrintersAsync();
    return printers.map((printer) => ({
      name: printer.name,
      displayName: printer.displayName || printer.name,
      isDefault: Boolean(printer.isDefault),
      status: printer.status,
    }));
  } catch (error) {
    console.error("[MALZAMA printers]", error);
    return [];
  }
});

ipcMain.handle("dialog:pickFolder", async () => {
  try {
    const result = await dialog.showOpenDialog(mainWindow ?? undefined, {
      title: "اختر مجلد مراقبة ملفات PDF",
      properties: ["openDirectory", "createDirectory"],
    });
    if (result.canceled || !result.filePaths.length) return null;
    return result.filePaths[0];
  } catch (error) {
    console.error("[MALZAMA pickFolder]", error);
    return null;
  }
});

const gotSingleInstanceLock = app.requestSingleInstanceLock();
if (!gotSingleInstanceLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    try {
      await createWindow();
    } catch (error) {
      console.error("MALZAMA failed to start:", error);
      dialog.showErrorBox(
        "MALZAMA — خطأ في التشغيل",
        `تعذر تشغيل التطبيق الداخلي:\n${error && error.message ? error.message : String(error)}`,
      );
      app.quit();
    }
  });

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0 && !quitting) {
      createWindow().catch(() => app.quit());
    }
  });

  app.on("window-all-closed", () => {
    quitting = true;
    stopServer();
    app.quit();
  });

  app.on("before-quit", () => {
    quitting = true;
    stopServer();
  });
}
