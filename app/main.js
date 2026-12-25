// Forja Mod Maker — app de escritorio (Electron)
'use strict';
const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path'), fs = require('fs'), os = require('os');

function minecraftDir() {
  if (process.platform === 'win32') return path.join(process.env.APPDATA || path.join(os.homedir(), 'AppData', 'Roaming'), '.minecraft');
  if (process.platform === 'darwin') return path.join(os.homedir(), 'Library', 'Application Support', 'minecraft');
  return path.join(os.homedir(), '.minecraft');
}
function createWindow() {
  const win = new BrowserWindow({ width: 1280, height: 820, minWidth: 720, minHeight: 520, backgroundColor: '#65cbef', icon: path.join(__dirname, 'logo.png'), title: 'Forja Mod Maker',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, nodeIntegration: false } });
  Menu.setApplicationMenu(null);
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.setWindowOpenHandler(({ url }) => { if (/^https?:/.test(url)) shell.openExternal(url); return { action: 'deny' }; });
}
ipcMain.handle('guardar-jar', async (e, name, bytes) => {
  const r = await dialog.showSaveDialog({ title: 'Guardar el mod', defaultPath: name, filters: [{ name: 'Mod de Forge', extensions: ['jar'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath, Buffer.from(bytes)); return r.filePath;
});
ipcMain.handle('instalar-jar', async (e, name, bytes) => {
  let dir = path.join(minecraftDir(), 'mods');
  if (!fs.existsSync(path.dirname(dir))) {
    const r = await dialog.showOpenDialog({ title: 'No encontré .minecraft: elige la carpeta mods', properties: ['openDirectory', 'createDirectory'] });
    if (r.canceled || !r.filePaths[0]) return null; dir = r.filePaths[0];
  }
  fs.mkdirSync(dir, { recursive: true });
  const f = path.join(dir, name); fs.writeFileSync(f, Buffer.from(bytes)); return f;
});
ipcMain.handle('abrir-mods', async () => { const dir = path.join(minecraftDir(), 'mods'); fs.mkdirSync(dir, { recursive: true }); shell.openPath(dir); return dir; });
app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
