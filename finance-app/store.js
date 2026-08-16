const fs = require('fs');
const path = require('path');

function defaultData() {
  return {
    transactions: [],
    goals: [],
    settings: {
      apiKey: '',
      model: 'claude-opus-5',
    },
  };
}

class Store {
  constructor(userDataPath) {
    this.filePath = path.join(userDataPath, 'finance-data.json');
    this.data = this.load();
  }

  load() {
    try {
      const raw = fs.readFileSync(this.filePath, 'utf-8');
      const parsed = JSON.parse(raw);
      return { ...defaultData(), ...parsed };
    } catch {
      return defaultData();
    }
  }

  save() {
    fs.mkdirSync(path.dirname(this.filePath), { recursive: true });
    fs.writeFileSync(this.filePath, JSON.stringify(this.data, null, 2), 'utf-8');
  }

  getAll() {
    return this.data;
  }

  addTransaction(tx) {
    const record = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      type: tx.type,
      amount: Number(tx.amount),
      category: tx.category,
      description: tx.description || '',
      date: tx.date,
    };
    this.data.transactions.push(record);
    this.save();
    return record;
  }

  updateTransaction(id, updates) {
    const tx = this.data.transactions.find((t) => t.id === id);
    if (!tx) throw new Error('Transaction not found');
    Object.assign(tx, {
      type: updates.type,
      amount: Number(updates.amount),
      category: updates.category,
      description: updates.description || '',
      date: updates.date,
    });
    this.save();
    return tx;
  }

  deleteTransaction(id) {
    this.data.transactions = this.data.transactions.filter((t) => t.id !== id);
    this.save();
  }

  addGoal(goal) {
    const record = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
      name: goal.name,
      targetAmount: Number(goal.targetAmount),
      currentAmount: Number(goal.currentAmount) || 0,
      deadline: goal.deadline || '',
    };
    this.data.goals.push(record);
    this.save();
    return record;
  }

  updateGoal(id, updates) {
    const goal = this.data.goals.find((g) => g.id === id);
    if (!goal) throw new Error('Goal not found');
    Object.assign(goal, {
      name: updates.name,
      targetAmount: Number(updates.targetAmount),
      currentAmount: Number(updates.currentAmount) || 0,
      deadline: updates.deadline || '',
    });
    this.save();
    return goal;
  }

  deleteGoal(id) {
    this.data.goals = this.data.goals.filter((g) => g.id !== id);
    this.save();
  }

  updateSettings(updates) {
    this.data.settings = { ...this.data.settings, ...updates };
    this.save();
    return this.data.settings;
  }
}

module.exports = { Store };
