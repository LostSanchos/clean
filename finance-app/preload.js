const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('api', {
  getAll: () => ipcRenderer.invoke('data:getAll'),

  addTransaction: (tx) => ipcRenderer.invoke('transaction:add', tx),
  updateTransaction: (id, updates) => ipcRenderer.invoke('transaction:update', { id, updates }),
  deleteTransaction: (id) => ipcRenderer.invoke('transaction:delete', id),

  addGoal: (goal) => ipcRenderer.invoke('goal:add', goal),
  updateGoal: (id, updates) => ipcRenderer.invoke('goal:update', { id, updates }),
  deleteGoal: (id) => ipcRenderer.invoke('goal:delete', id),

  updateSettings: (updates) => ipcRenderer.invoke('settings:update', updates),

  askAI: (question) => ipcRenderer.invoke('ai:ask', question),
});
