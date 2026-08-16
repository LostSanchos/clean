const INCOME_CATEGORIES = ['Salary', 'Freelance', 'Investments', 'Gifts', 'Other'];
const EXPENSE_CATEGORIES = [
  'Housing', 'Food', 'Transportation', 'Utilities', 'Entertainment',
  'Healthcare', 'Shopping', 'Education', 'Debt Payments', 'Other',
];

let state = { transactions: [], goals: [], settings: { apiKey: '', model: '' } };
let editingTxId = null;
let editingGoalId = null;

const currency = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
function fmt(n) { return currency.format(Number(n) || 0); }

function computeTotals(transactions) {
  const totalIncome = transactions.filter((t) => t.type === 'income').reduce((s, t) => s + t.amount, 0);
  const totalExpenses = transactions.filter((t) => t.type === 'expense').reduce((s, t) => s + t.amount, 0);
  return { totalIncome, totalExpenses, balance: totalIncome - totalExpenses };
}

async function refresh() {
  state = await window.api.getAll();
  renderDashboard();
  renderTransactions();
  renderGoals();
  renderSettings();
}

// ---------- Navigation ----------

function initNav() {
  document.querySelectorAll('.nav-item').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.nav-item').forEach((b) => b.classList.remove('active'));
      document.querySelectorAll('.section').forEach((s) => s.classList.remove('active'));
      btn.classList.add('active');
      document.getElementById(`section-${btn.dataset.section}`).classList.add('active');
    });
  });
}

// ---------- Dashboard ----------

function renderDashboard() {
  const { totalIncome, totalExpenses, balance } = computeTotals(state.transactions);
  document.getElementById('stat-balance').textContent = fmt(balance);
  document.getElementById('stat-income').textContent = fmt(totalIncome);
  document.getElementById('stat-expenses').textContent = fmt(totalExpenses);

  const recent = [...state.transactions]
    .sort((a, b) => new Date(b.date) - new Date(a.date))
    .slice(0, 6);

  const recentEl = document.getElementById('recent-transactions');
  recentEl.innerHTML = '';
  if (recent.length === 0) {
    recentEl.innerHTML = '<p class="empty">No transactions yet.</p>';
  } else {
    for (const t of recent) {
      const row = document.createElement('div');
      row.className = 'list-row';
      row.innerHTML = `
        <div>
          <div>${escapeHtml(t.category)}</div>
          <div class="desc">${escapeHtml(t.description || '')} &middot; ${t.date}</div>
        </div>
        <div class="amount ${t.type}">${t.type === 'expense' ? '-' : '+'}${fmt(t.amount)}</div>
      `;
      recentEl.appendChild(row);
    }
  }

  const goalsEl = document.getElementById('dashboard-goals');
  goalsEl.innerHTML = '';
  if (state.goals.length === 0) {
    goalsEl.innerHTML = '<p class="empty">No goals yet.</p>';
  } else {
    for (const g of state.goals) {
      const pct = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0;
      const row = document.createElement('div');
      row.className = 'list-row';
      row.style.flexDirection = 'column';
      row.style.alignItems = 'stretch';
      row.innerHTML = `
        <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
          <span>${escapeHtml(g.name)}</span>
          <span class="desc">${pct.toFixed(0)}%</span>
        </div>
        <div class="progress-bar"><div class="progress-bar-fill ${pct >= 100 ? 'complete' : ''}" style="width:${pct}%"></div></div>
      `;
      goalsEl.appendChild(row);
    }
  }
}

// ---------- Transactions ----------

function populateCategoryOptions() {
  const typeSel = document.getElementById('tx-type');
  const catSel = document.getElementById('tx-category');
  const cats = typeSel.value === 'income' ? INCOME_CATEGORIES : EXPENSE_CATEGORIES;
  catSel.innerHTML = cats.map((c) => `<option value="${c}">${c}</option>`).join('');
}

function renderTransactions() {
  const tbody = document.getElementById('tx-table-body');
  const empty = document.getElementById('tx-empty');
  const sorted = [...state.transactions].sort((a, b) => new Date(b.date) - new Date(a.date));

  tbody.innerHTML = '';
  empty.classList.toggle('hidden', sorted.length !== 0);

  for (const t of sorted) {
    const tr = document.createElement('tr');
    tr.innerHTML = `
      <td>${t.date}</td>
      <td>${t.type === 'income' ? 'Income' : 'Expense'}</td>
      <td>${escapeHtml(t.category)}</td>
      <td>${escapeHtml(t.description || '')}</td>
      <td class="amount ${t.type}">${t.type === 'expense' ? '-' : '+'}${fmt(t.amount)}</td>
      <td>
        <button class="icon-btn" data-edit="${t.id}">Edit</button>
        <button class="icon-btn" data-delete="${t.id}">Delete</button>
      </td>
    `;
    tbody.appendChild(tr);
  }

  tbody.querySelectorAll('[data-edit]').forEach((btn) => {
    btn.addEventListener('click', () => startEditTransaction(btn.dataset.edit));
  });
  tbody.querySelectorAll('[data-delete]').forEach((btn) => {
    btn.addEventListener('click', () => deleteTransaction(btn.dataset.delete));
  });
}

function startEditTransaction(id) {
  const tx = state.transactions.find((t) => t.id === id);
  if (!tx) return;
  editingTxId = id;
  document.getElementById('tx-type').value = tx.type;
  populateCategoryOptions();
  document.getElementById('tx-category').value = tx.category;
  document.getElementById('tx-amount').value = tx.amount;
  document.getElementById('tx-date').value = tx.date;
  document.getElementById('tx-description').value = tx.description || '';
  document.getElementById('tx-submit-btn').textContent = 'Update Transaction';
  document.getElementById('tx-cancel-btn').classList.remove('hidden');
  document.getElementById('section-transactions').scrollIntoView({ behavior: 'smooth' });
}

function resetTransactionForm() {
  editingTxId = null;
  document.getElementById('transaction-form').reset();
  document.getElementById('tx-date').value = todayStr();
  populateCategoryOptions();
  document.getElementById('tx-submit-btn').textContent = 'Add Transaction';
  document.getElementById('tx-cancel-btn').classList.add('hidden');
}

async function deleteTransaction(id) {
  if (!confirm('Delete this transaction?')) return;
  state = await window.api.deleteTransaction(id);
  renderDashboard();
  renderTransactions();
}

function initTransactionForm() {
  document.getElementById('tx-type').addEventListener('change', populateCategoryOptions);
  populateCategoryOptions();
  document.getElementById('tx-date').value = todayStr();

  document.getElementById('transaction-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      type: document.getElementById('tx-type').value,
      category: document.getElementById('tx-category').value,
      amount: document.getElementById('tx-amount').value,
      date: document.getElementById('tx-date').value,
      description: document.getElementById('tx-description').value,
    };
    if (!payload.amount || Number(payload.amount) <= 0) return;

    if (editingTxId) {
      state = await window.api.updateTransaction(editingTxId, payload);
    } else {
      state = await window.api.addTransaction(payload);
    }
    resetTransactionForm();
    renderDashboard();
    renderTransactions();
  });

  document.getElementById('tx-cancel-btn').addEventListener('click', resetTransactionForm);
}

// ---------- Goals ----------

function renderGoals() {
  const list = document.getElementById('goals-list');
  const empty = document.getElementById('goals-empty');
  list.innerHTML = '';
  empty.classList.toggle('hidden', state.goals.length !== 0);

  for (const g of state.goals) {
    const pct = g.targetAmount > 0 ? Math.min(100, (g.currentAmount / g.targetAmount) * 100) : 0;
    const card = document.createElement('div');
    card.className = 'goal-card';
    card.innerHTML = `
      <h3>${escapeHtml(g.name)}</h3>
      <div class="goal-meta">${g.deadline ? `Deadline: ${g.deadline}` : 'No deadline set'}</div>
      <div class="progress-bar"><div class="progress-bar-fill ${pct >= 100 ? 'complete' : ''}" style="width:${pct}%"></div></div>
      <div class="goal-progress-text">
        <span>${fmt(g.currentAmount)} of ${fmt(g.targetAmount)}</span>
        <span>${pct.toFixed(0)}%</span>
      </div>
      <div class="goal-actions">
        <button class="icon-btn" data-edit-goal="${g.id}">Edit</button>
        <button class="icon-btn" data-delete-goal="${g.id}">Delete</button>
      </div>
    `;
    list.appendChild(card);
  }

  list.querySelectorAll('[data-edit-goal]').forEach((btn) => {
    btn.addEventListener('click', () => startEditGoal(btn.dataset.editGoal));
  });
  list.querySelectorAll('[data-delete-goal]').forEach((btn) => {
    btn.addEventListener('click', () => deleteGoal(btn.dataset.deleteGoal));
  });
}

function startEditGoal(id) {
  const g = state.goals.find((x) => x.id === id);
  if (!g) return;
  editingGoalId = id;
  document.getElementById('goal-name').value = g.name;
  document.getElementById('goal-target').value = g.targetAmount;
  document.getElementById('goal-current').value = g.currentAmount;
  document.getElementById('goal-deadline').value = g.deadline || '';
  document.getElementById('goal-submit-btn').textContent = 'Update Goal';
  document.getElementById('goal-cancel-btn').classList.remove('hidden');
  document.getElementById('section-goals').scrollIntoView({ behavior: 'smooth' });
}

function resetGoalForm() {
  editingGoalId = null;
  document.getElementById('goal-form').reset();
  document.getElementById('goal-current').value = 0;
  document.getElementById('goal-submit-btn').textContent = 'Add Goal';
  document.getElementById('goal-cancel-btn').classList.add('hidden');
}

async function deleteGoal(id) {
  if (!confirm('Delete this goal?')) return;
  state = await window.api.deleteGoal(id);
  renderDashboard();
  renderGoals();
}

function initGoalForm() {
  document.getElementById('goal-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const payload = {
      name: document.getElementById('goal-name').value,
      targetAmount: document.getElementById('goal-target').value,
      currentAmount: document.getElementById('goal-current').value,
      deadline: document.getElementById('goal-deadline').value,
    };
    if (!payload.name || !payload.targetAmount || Number(payload.targetAmount) <= 0) return;

    if (editingGoalId) {
      state = await window.api.updateGoal(editingGoalId, payload);
    } else {
      state = await window.api.addGoal(payload);
    }
    resetGoalForm();
    renderDashboard();
    renderGoals();
  });

  document.getElementById('goal-cancel-btn').addEventListener('click', resetGoalForm);
}

// ---------- AI Assistant ----------

function renderSettings() {
  document.getElementById('api-key').value = state.settings.apiKey || '';
  document.getElementById('api-model').value = state.settings.model || 'claude-opus-5';
}

function initAssistant() {
  document.getElementById('save-settings-btn').addEventListener('click', async () => {
    const apiKey = document.getElementById('api-key').value.trim();
    const model = document.getElementById('api-model').value.trim() || 'claude-opus-5';
    state = await window.api.updateSettings({ apiKey, model });
    const msg = document.getElementById('settings-saved-msg');
    msg.classList.remove('hidden');
    setTimeout(() => msg.classList.add('hidden'), 2000);
  });

  document.getElementById('chat-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const input = document.getElementById('chat-input');
    const question = input.value.trim();
    if (!question) return;
    input.value = '';

    appendChatMessage('user', question);
    const pendingEl = appendChatMessage('assistant', 'Thinking...', true);

    const result = await window.api.askAI(question);
    pendingEl.remove();

    if (result.ok) {
      appendChatMessage('assistant', result.answer);
    } else {
      appendChatMessage('error', result.error);
    }
  });
}

function appendChatMessage(role, text, pending = false) {
  const log = document.getElementById('chat-log');
  const el = document.createElement('div');
  el.className = `chat-msg ${role}${pending ? ' pending' : ''}`;
  el.textContent = text;
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

// ---------- Utilities ----------

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

// ---------- Init ----------

(async function init() {
  initNav();
  initTransactionForm();
  initGoalForm();
  initAssistant();
  await refresh();
})();
