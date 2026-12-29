// Processo principal do Finanças+ (Electron).

import { app, BrowserWindow, Menu, session, shell, type MenuItemConstructorOptions } from "electron";
import { existsSync } from "node:fs";
import { join } from "node:path";
import { APP_NAME, AUTH_PARTITION } from "../shared/config";
import { ApiService } from "./api";
import { AuthService } from "./auth";
import { registerIpc } from "./ipc";

let mainWindow: BrowserWindow | null = null;

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on("second-instance", () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });
}

app.setAppUserModelId("com.pedrohenrique.financasplus");

function resolveIconPath(): string | undefined {
  const candidates = [
    join(process.resourcesPath, "icon.png"),
    join(__dirname, "../../build/icon.png"),
    join(app.getAppPath(), "build/icon.png"),
  ];
  return candidates.find((candidate) => existsSync(candidate));
}

function createWindow(): void {
  const icon = resolveIconPath();

  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1120,
    minHeight: 720,
    show: false,
    title: APP_NAME,
    backgroundColor: "#0e1117",
    autoHideMenuBar: true,
    icon: icon ? icon : undefined,
    webPreferences: {
      preload: join(__dirname, "../preload/index.js"),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
      spellcheck: false,
    },
  });

  mainWindow.once("ready-to-show", () => mainWindow?.show());
  mainWindow.on("closed", () => {
    mainWindow = null;
  });

  // Links externos abrem no navegador padrão; a janela do app nunca navega para fora.
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) void shell.openExternal(url);
    return { action: "deny" };
  });

  mainWindow.webContents.on("will-navigate", (event, url) => {
    const devUrl = process.env["ELECTRON_RENDERER_URL"];
    const allowed = devUrl && url.startsWith(devUrl);
    if (!allowed) event.preventDefault();
  });

  // Menu de contexto para campos de texto (colar, copiar, etc.).
  mainWindow.webContents.on("context-menu", (_event, params) => {
    if (!params.isEditable && !params.selectionText) return;
    const template: MenuItemConstructorOptions[] = [];
    if (params.isEditable) {
      template.push(
        { label: "Desfazer", role: "undo", enabled: params.editFlags.canUndo },
        { label: "Refazer", role: "redo", enabled: params.editFlags.canRedo },
        { type: "separator" },
        { label: "Recortar", role: "cut", enabled: params.editFlags.canCut },
        { label: "Copiar", role: "copy", enabled: params.editFlags.canCopy },
        { label: "Colar", role: "paste", enabled: params.editFlags.canPaste },
        { type: "separator" },
        { label: "Selecionar tudo", role: "selectAll", enabled: params.editFlags.canSelectAll },
      );
    } else {
      template.push({ label: "Copiar", role: "copy" });
    }
    Menu.buildFromTemplate(template).popup({ window: mainWindow ?? undefined });
  });

  const devUrl = process.env["ELECTRON_RENDERER_URL"];
  if (devUrl) {
    void mainWindow.loadURL(devUrl);
  } else {
    void mainWindow.loadFile(join(__dirname, "../renderer/index.html"));
  }
}

app.whenReady().then(() => {
  Menu.setApplicationMenu(null);

  const auth = new AuthService();
  const api = new ApiService(auth);
  registerIpc(auth, api);

  createWindow();

  app.on("activate", () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") app.quit();
});

// Garante que o cookie de sessão seja gravado em disco antes de encerrar.
app.on("before-quit", () => {
  void session
    .fromPartition(AUTH_PARTITION)
    .cookies.flushStore()
    .catch(() => undefined);
});
