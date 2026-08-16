const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');
const { Store } = require('./store');
const { askAI } = require('./claude');

let store;
let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 900,
    minHeight: 600,
    title: 'Personal Finance',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true,
    },
  });

  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));
}

app.whenReady().then(() => {
  store = new Store(app.getPath('userData'));
  createWindow();

  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});

// ---- IPC: data ----

ipcMain.handle('data:getAll', () => store.getAll());

ipcMain.handle('transaction:add', (_e, tx) => {
  store.addTransaction(tx);
  return store.getAll();
});

ipcMain.handle('transaction:update', (_e, { id, updates }) => {
  store.updateTransaction(id, updates);
  return store.getAll();
});

ipcMain.handle('transaction:delete', (_e, id) => {
  store.deleteTransaction(id);
  return store.getAll();
});

ipcMain.handle('goal:add', (_e, goal) => {
  store.addGoal(goal);
  return store.getAll();
});

ipcMain.handle('goal:update', (_e, { id, updates }) => {
  store.updateGoal(id, updates);
  return store.getAll();
});

ipcMain.handle('goal:delete', (_e, id) => {
  store.deleteGoal(id);
  return store.getAll();
});

ipcMain.handle('settings:update', (_e, updates) => {
  store.updateSettings(updates);
  return store.getAll();
});

// ---- IPC: AI assistant ----

ipcMain.handle('ai:ask', async (_e, question) => {
  const data = store.getAll();
  try {
    const answer = await askAI({
      question,
      data,
      apiKey: data.settings.apiKey,
      model: data.settings.model,
    });
    return { ok: true, answer };
  } catch (err) {
    return { ok: false, error: err.message || String(err) };
  }
});
