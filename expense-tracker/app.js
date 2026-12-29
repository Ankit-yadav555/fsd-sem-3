const storageKey = 'pocket-ledger.transactions.v1';
const currency = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 2,
});

const elements = {
  form: document.querySelector('#transaction-form'),
  list: document.querySelector('#transaction-list'),
  empty: document.querySelector('#empty-state'),
  search: document.querySelector('#search-input'),
  typeFilter: document.querySelector('#type-filter'),
  count: document.querySelector('#record-count'),
  balance: document.querySelector('#balance-total'),
  income: document.querySelector('#income-total'),
  expense: document.querySelector('#expense-total'),
  status: document.querySelector('#status-message'),
};

let transactions = [];
let statusTimer;

function isTransaction(value) {
  const [year, month, day] = typeof value?.date === 'string'
    ? value.date.split('-').map(Number)
    : [];
  const parsedDate = new Date(Date.UTC(year, month - 1, day));
  return value && typeof value.id === 'string'
    && typeof value.description === 'string'
    && Number.isFinite(value.amount) && value.amount > 0
    && (value.type === 'income' || value.type === 'expense')
    && typeof value.category === 'string'
    && /^\d{4}-\d{2}-\d{2}$/.test(value.date)
    && parsedDate.getUTCFullYear() === year
    && parsedDate.getUTCMonth() === month - 1
    && parsedDate.getUTCDate() === day;
}

function readTransactions() {
  const saved = localStorage.getItem(storageKey);
  if (!saved) return [];
  const parsed = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isTransaction)) {
    throw new Error('Saved transactions are not in the expected format.');
  }
  return parsed;
}

function saveTransactions(nextTransactions) {
  try {
    localStorage.setItem(storageKey, JSON.stringify(nextTransactions));
    return true;
  } catch (error) {
    showStatus(`Could not save your transaction: ${error.message}`, true);
    return false;
  }
}

function showStatus(message, isError = false) {
  elements.status.textContent = message;
  elements.status.classList.toggle('error', isError);
  elements.status.classList.add('visible');
  clearTimeout(statusTimer);
  if (!isError) {
    statusTimer = setTimeout(() => elements.status.classList.remove('visible'), 2400);
  }
}

function formatCurrency(amount) {
  return currency.format(amount);
}

function formatDate(date) {
  return new Intl.DateTimeFormat('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })
    .format(new Date(`${date}T12:00:00`));
}

function getVisibleTransactions() {
  const query = elements.search.value.trim().toLocaleLowerCase();
  const type = elements.typeFilter.value;
  return [...transactions]
    .filter((item) => type === 'all' || item.type === type)
    .filter((item) => `${item.description} ${item.category}`.toLocaleLowerCase().includes(query))
    .sort((first, second) => second.date.localeCompare(first.date));
}

function createTransactionRow(transaction) {
  const item = document.createElement('li');
  item.className = 'transaction-row';

  const icon = document.createElement('span');
  icon.className = `transaction-icon ${transaction.type}`;
  icon.setAttribute('aria-hidden', 'true');
  icon.textContent = transaction.type === 'income' ? '+' : '-';

  const info = document.createElement('span');
  info.className = 'transaction-info';
  const description = document.createElement('strong');
  description.textContent = transaction.description;
  const details = document.createElement('span');
  details.textContent = `${transaction.category} · ${formatDate(transaction.date)}`;
  info.append(description, details);

  const amount = document.createElement('span');
  amount.className = `transaction-amount ${transaction.type}`;
  amount.textContent = `${transaction.type === 'income' ? '+' : '−'}${formatCurrency(transaction.amount)}`;

  const remove = document.createElement('button');
  remove.className = 'delete-button';
  remove.type = 'button';
  remove.dataset.deleteId = transaction.id;
  remove.setAttribute('aria-label', `Delete ${transaction.description}`);
  remove.textContent = '×';
  item.append(icon, info, amount, remove);
  return item;
}

function renderSummary() {
  const totals = transactions.reduce((result, transaction) => {
    result[transaction.type] += transaction.amount;
    return result;
  }, { income: 0, expense: 0 });
  elements.income.textContent = formatCurrency(totals.income);
  elements.expense.textContent = formatCurrency(totals.expense);
  elements.balance.textContent = formatCurrency(totals.income - totals.expense);
}

function render() {
  const visible = getVisibleTransactions();
  elements.list.replaceChildren(...visible.map(createTransactionRow));
  elements.count.textContent = `${visible.length} ${visible.length === 1 ? 'record' : 'records'}`;
  elements.empty.hidden = visible.length > 0;
  elements.empty.querySelector('strong').textContent = transactions.length
    ? 'No matching transactions'
    : 'No transactions yet';
  elements.empty.querySelector('p').textContent = transactions.length
    ? 'Try another search or choose a different activity filter.'
    : 'Add your first record to start seeing your money clearly.';
  renderSummary();
}

function localDateString(date = new Date()) {
  const offset = date.getTimezoneOffset() * 60000;
  return new Date(date.getTime() - offset).toISOString().slice(0, 10);
}

elements.form.elements.date.value = localDateString();
try {
  transactions = readTransactions();
} catch (error) {
  elements.form.querySelector('button[type="submit"]').disabled = true;
  showStatus(`Saved data could not be loaded. ${error.message}`, true);
}

elements.form.addEventListener('submit', (event) => {
  event.preventDefault();
  if (!elements.form.reportValidity()) return;

  const formData = new FormData(elements.form);
  const transaction = {
    id: globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    description: String(formData.get('description')).trim(),
    amount: Number(formData.get('amount')),
    type: String(formData.get('type')),
    category: String(formData.get('category')),
    date: String(formData.get('date')),
  };
  if (!transaction.description || !isTransaction(transaction)) {
    showStatus('Enter a description and a valid amount, type, category, and date.', true);
    return;
  }

  const nextTransactions = [...transactions, transaction];
  if (!saveTransactions(nextTransactions)) return;
  transactions = nextTransactions;
  elements.form.reset();
  elements.form.elements.date.value = localDateString();
  render();
  showStatus('Transaction added.');
});

elements.list.addEventListener('click', (event) => {
  const button = event.target.closest('[data-delete-id]');
  if (!button) return;
  const nextTransactions = transactions.filter((item) => item.id !== button.dataset.deleteId);
  if (nextTransactions.length === transactions.length) return;
  if (!saveTransactions(nextTransactions)) return;
  transactions = nextTransactions;
  render();
  showStatus('Transaction deleted.');
});

elements.search.addEventListener('input', render);
elements.typeFilter.addEventListener('change', render);
render();
