'use strict';

/* ============================================================
   Pocket Ledger – income & expense tracker
   ============================================================ */

// ---------- Constants ----------
const STORAGE_KEY = 'pocket-ledger:transactions';
const THEME_KEY = 'pocket-ledger:theme';
const USERS_KEY = 'pocket-ledger:users';
const SESSION_KEY = 'pocket-ledger:session';
const BASE_CURRENCY = 'INR';
const API_BASE = 'https://api.frankfurter.dev';

// ---------- State ----------
let transactions = [];
let editingId = null;
let currentUser = null; // { name, email } when signed in

// ---------- DOM references ----------
const $ = (selector) => document.querySelector(selector);

const form = $('#transaction-form');
const fields = {
  description: $('#description'),
  amount: $('#amount'),
  category: $('#category'),
  date: $('#date'),
};
const submitBtn = $('#submit-btn');
const cancelBtn = $('#cancel-edit');
const listEl = $('#transaction-list');
const emptyEl = $('#empty-state');
const emptyAddBtn = $('#empty-add-btn');
const incomeEl = $('#total-income');
const expenseEl = $('#total-expense');
const balanceEl = $('#balance');
const convertedEl = $('#converted-balance');
const chartEl = $('#category-chart');
const searchEl = $('#filter-search');
const filterTypeEl = $('#filter-type');
const filterCategoryEl = $('#filter-category');
const currencySelect = $('#currency-select');
const currencyStatus = $('#currency-status');
const themeToggle = $('#theme-toggle');

// Auth elements
const authView = $('#auth-view');
const appView = $('#main');
const signinForm = $('#signin-form');
const signupForm = $('#signup-form');
const tabSignin = $('#tab-signin');
const tabSignup = $('#tab-signup');
const logoutBtn = $('#logout-btn');
const greetingEl = $('#user-greeting');

// ---------- Helpers ----------
const formatMoney = (value) =>
  new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: BASE_CURRENCY,
    minimumFractionDigits: 2,
  }).format(value);

const formatDate = (iso) =>
  new Date(`${iso}T00:00:00`).toLocaleDateString('en-IN', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

const todayISO = () => {
  const d = new Date();
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 10);
};

const generateId = () =>
  (crypto.randomUUID ? crypto.randomUUID() : `${Date.now()}-${Math.random().toString(16).slice(2)}`);

// ---------- Storage ----------
// Each user has their own list of transactions
const storageKey = () => `${STORAGE_KEY}:${currentUser.email}`;

function loadFromStorage() {
  if (!currentUser) return [];
  try {
    const raw = localStorage.getItem(storageKey());
    return raw ? JSON.parse(raw) : [];
  } catch (err) {
    console.error('Could not read saved data:', err);
    return [];
  }
}

function saveToStorage() {
  try {
    localStorage.setItem(storageKey(), JSON.stringify(transactions));
  } catch (err) {
    console.error('Could not save data:', err);
  }
}

// ---------- Validation ----------
function setError(name, message) {
  const input = fields[name];
  const errorEl = $(`#${name}-error`);
  errorEl.textContent = message;
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

function validate({ description, amount, category, date }) {
  const errors = {};

  if (!description.trim()) errors.description = 'Enter a description.';
  else if (description.trim().length < 2) errors.description = 'Description must be at least 2 characters.';

  if (amount === '') errors.amount = 'Enter an amount.';
  else if (Number.isNaN(Number(amount)) || Number(amount) <= 0) errors.amount = 'Amount must be a number greater than 0.';

  if (!category) errors.category = 'Choose a category.';
  if (!date) errors.date = 'Pick a date.';

  Object.keys(fields).forEach((name) => setError(name, errors[name] || ''));
  return errors;
}

// ---------- Calculations ----------
const sumByType = (list, type) =>
  list.filter((t) => t.type === type).reduce((sum, t) => sum + t.amount, 0);

function getTotals() {
  const income = sumByType(transactions, 'income');
  const expense = sumByType(transactions, 'expense');
  return { income, expense, balance: income - expense };
}

function getFiltered() {
  const query = searchEl.value.trim().toLowerCase();
  const type = filterTypeEl.value;
  const category = filterCategoryEl.value;

  return transactions
    .filter((t) => type === 'all' || t.type === type)
    .filter((t) => category === 'all' || t.category === category)
    .filter((t) => t.description.toLowerCase().includes(query))
    .sort((a, b) => b.date.localeCompare(a.date));
}

// ---------- Rendering ----------
function renderSummary() {
  const { income, expense, balance } = getTotals();
  incomeEl.textContent = formatMoney(income);
  expenseEl.textContent = formatMoney(expense);
  balanceEl.textContent = formatMoney(balance);
  updateConvertedBalance();
}

function createTransactionItem({ id, description, amount, type, category, date }) {
  const li = document.createElement('li');
  li.className = `transaction ${type}`;
  li.dataset.id = id;

  const sign = type === 'income' ? '+' : '−';

  // textContent is used for user-provided text to prevent HTML injection
  const info = document.createElement('div');
  const desc = document.createElement('p');
  desc.className = 't-desc';
  desc.textContent = description;
  const meta = document.createElement('p');
  meta.className = 't-meta';
  meta.textContent = `${category} • ${formatDate(date)} • ${type === 'income' ? 'Income' : 'Expense'}`;
  info.append(desc, meta);

  const amt = document.createElement('p');
  amt.className = 't-amount';
  amt.textContent = `${sign}${formatMoney(amount)}`;

  const actions = document.createElement('div');
  actions.className = 't-actions';
  actions.append(
    makeButton('Edit', 'btn btn-ghost btn-small', 'edit', `Edit ${description}`),
    makeButton('Delete', 'btn btn-danger btn-small', 'delete', `Delete ${description}`)
  );

  li.append(info, amt, actions);
  return li;
}

function makeButton(text, className, action, label) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = className;
  btn.dataset.action = action;
  btn.setAttribute('aria-label', label);
  btn.textContent = text;
  return btn;
}

function renderList() {
  const items = getFiltered();
  listEl.replaceChildren(...items.map(createTransactionItem));

  const noData = transactions.length === 0;
  const noMatch = !noData && items.length === 0;

  emptyEl.hidden = !(noData || noMatch);
  emptyAddBtn.hidden = !noData;
  emptyEl.querySelector('.empty-icon').textContent = noData ? '🧾' : '🔍';
  if (noData) {
    emptyEl.querySelector('.empty-title').textContent = 'No transactions yet';
    emptyEl.querySelector('.empty-text').textContent = 'Add your first income or expense using the form to start tracking.';
  } else if (noMatch) {
    emptyEl.querySelector('.empty-title').textContent = 'No matches';
    emptyEl.querySelector('.empty-text').textContent = 'Try changing or clearing your filters.';
  }
}

function renderCategoryChart() {
  const totals = transactions
    .filter((t) => t.type === 'expense')
    .reduce((acc, { category, amount }) => ({ ...acc, [category]: (acc[category] || 0) + amount }), {});

  const entries = Object.entries(totals).sort(([, a], [, b]) => b - a);
  chartEl.replaceChildren();

  if (entries.length === 0) {
    const p = document.createElement('p');
    p.className = 'hint';
    p.textContent = 'Add an expense to see where your money goes.';
    chartEl.append(p);
    return;
  }

  const max = entries[0][1];
  entries.forEach(([category, amount]) => {
    const row = document.createElement('div');
    row.className = 'bar-row';
    row.innerHTML = `
      <div class="bar-label"><span></span><span></span></div>
      <div class="bar-track" role="img"><div class="bar-fill"></div></div>`;
    const [nameEl, valueEl] = row.querySelectorAll('.bar-label span');
    nameEl.textContent = category;
    valueEl.textContent = formatMoney(amount);
    row.querySelector('.bar-track').setAttribute('aria-label', `${category}: ${formatMoney(amount)}`);
    row.querySelector('.bar-fill').style.width = `${(amount / max) * 100}%`;
    chartEl.append(row);
  });
}

function renderCategoryFilter() {
  const current = filterCategoryEl.value;
  const categories = [...new Set(transactions.map((t) => t.category))].sort();
  filterCategoryEl.replaceChildren(new Option('All', 'all'));
  categories.forEach((c) => filterCategoryEl.append(new Option(c, c)));
  filterCategoryEl.value = categories.includes(current) ? current : 'all';
}

function render() {
  renderSummary();
  renderCategoryFilter();
  renderList();
  renderCategoryChart();
}

// ---------- Actions ----------
function addOrUpdateTransaction(data) {
  const entry = {
    description: data.description.trim(),
    amount: Math.round(Number(data.amount) * 100) / 100,
    type: data.type,
    category: data.category,
    date: data.date,
  };

  if (editingId) {
    transactions = transactions.map((t) => (t.id === editingId ? { ...t, ...entry } : t));
  } else {
    transactions = [{ id: generateId(), ...entry }, ...transactions];
  }
  saveToStorage();
  render();
}

function deleteTransaction(id) {
  const target = transactions.find((t) => t.id === id);
  if (!target) return;
  if (!window.confirm(`Delete "${target.description}"?`)) return;
  transactions = transactions.filter((t) => t.id !== id);
  if (editingId === id) resetForm();
  saveToStorage();
  render();
}

function startEdit(id) {
  const t = transactions.find((item) => item.id === id);
  if (!t) return;
  editingId = id;
  const { description, amount, type, category, date } = t;
  fields.description.value = description;
  fields.amount.value = amount;
  fields.category.value = category;
  fields.date.value = date;
  form.elements.type.value = type;
  submitBtn.textContent = 'Update transaction';
  cancelBtn.hidden = false;
  $('#form-heading').textContent = 'Edit transaction';
  fields.description.focus();
  form.scrollIntoView({ behavior: 'smooth', block: 'center' });
}

function resetForm() {
  form.reset();
  editingId = null;
  fields.date.value = todayISO();
  Object.keys(fields).forEach((name) => setError(name, ''));
  submitBtn.textContent = 'Add transaction';
  cancelBtn.hidden = true;
  $('#form-heading').textContent = 'Add a transaction';
}

// ---------- CSV export ----------
function exportCSV() {
  if (transactions.length === 0) {
    window.alert('There are no transactions to export yet.');
    return;
  }
  const escape = (value) => `"${String(value).replace(/"/g, '""')}"`;
  const header = ['Date', 'Description', 'Type', 'Category', 'Amount'];
  const rows = [...transactions]
    .sort((a, b) => a.date.localeCompare(b.date))
    .map(({ date, description, type, category, amount }) =>
      [date, description, type, category, amount].map(escape).join(','));

  const csv = [header.join(','), ...rows].join('\n');
  const url = URL.createObjectURL(new Blob([csv], { type: 'text/csv;charset=utf-8;' }));
  const link = Object.assign(document.createElement('a'), { href: url, download: 'transactions.csv' });
  document.body.append(link);
  link.click();
  link.remove();
  URL.revokeObjectURL(url);
}

// ---------- Currency conversion (fetch + async/await) ----------
async function fetchRate(target) {
  // Try the current v2 endpoint first, then fall back to the older v1 endpoint
  try {
    const res = await fetch(`${API_BASE}/v2/rate/${BASE_CURRENCY}/${target}`);
    if (!res.ok) throw new Error(`v2 failed (${res.status})`);
    const { rate } = await res.json();
    if (typeof rate !== 'number') throw new Error('Unexpected v2 response');
    return rate;
  } catch (err) {
    console.warn('Falling back to v1 API:', err);
    const res = await fetch(`${API_BASE}/v1/latest?base=${BASE_CURRENCY}&symbols=${target}`);
    if (!res.ok) throw new Error(`v1 failed (${res.status})`);
    const data = await res.json();
    return data.rates[target];
  }
}

async function updateConvertedBalance() {
  const target = currencySelect.value;
  if (!target) {
    convertedEl.textContent = '';
    return;
  }
  currencyStatus.textContent = 'Fetching latest rate…';
  try {
    const rate = await fetchRate(target);
    const converted = getTotals().balance * rate;
    convertedEl.textContent = `≈ ${new Intl.NumberFormat('en-US', { style: 'currency', currency: target }).format(converted)}`;
    currencyStatus.textContent = `1 ${BASE_CURRENCY} = ${rate} ${target}`;
  } catch (err) {
    console.error(err);
    convertedEl.textContent = '';
    currencyStatus.textContent = 'Could not load the exchange rate. Check your connection and try again.';
  }
}

// ---------- Theme ----------
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const dark = theme === 'dark';
  themeToggle.setAttribute('aria-pressed', String(dark));
  $('#theme-icon').textContent = dark ? '☀️' : '🌙';
  $('#theme-label').textContent = dark ? 'Light mode' : 'Dark mode';
}

function initTheme() {
  let saved = null;
  try { saved = localStorage.getItem(THEME_KEY); } catch (err) { /* ignore */ }
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  applyTheme(saved || (prefersDark ? 'dark' : 'light'));
}


// ---------- Authentication (browser-only demo; data stays in localStorage) ----------
const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

const getUsers = () => {
  try { return JSON.parse(localStorage.getItem(USERS_KEY)) || {}; } catch (err) { return {}; }
};
const saveUsers = (users) => localStorage.setItem(USERS_KEY, JSON.stringify(users));

async function hashPassword(password, salt) {
  const text = `${salt}:${password}`;
  if (window.crypto && crypto.subtle) {
    const buffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
    return [...new Uint8Array(buffer)].map((b) => b.toString(16).padStart(2, '0')).join('');
  }
  // Fallback for browsers without Web Crypto (weaker, demo only)
  return String([...text].reduce((h, ch) => ((h * 33) ^ ch.charCodeAt(0)) >>> 0, 5381));
}

function showFieldError(inputId, message) {
  const input = $(`#${inputId}`);
  $(`#${inputId}-error`).textContent = message;
  if (message) input.setAttribute('aria-invalid', 'true');
  else input.removeAttribute('aria-invalid');
}

function clearAuthErrors() {
  ['signin-email', 'signin-password', 'signup-name', 'signup-email', 'signup-password', 'signup-confirm']
    .forEach((id) => showFieldError(id, ''));
  $('#signin-form-error').textContent = '';
  $('#signup-form-error').textContent = '';
}

function showAuthTab(tab) {
  const signingIn = tab === 'signin';
  signinForm.hidden = !signingIn;
  signupForm.hidden = signingIn;
  tabSignin.setAttribute('aria-pressed', String(signingIn));
  tabSignup.setAttribute('aria-pressed', String(!signingIn));
  clearAuthErrors();
}

function showApp(signedIn) {
  authView.hidden = signedIn;
  appView.hidden = !signedIn;
  logoutBtn.hidden = !signedIn;
  greetingEl.hidden = !signedIn;
  greetingEl.textContent = signedIn ? `Hi, ${currentUser.name.split(' ')[0]}` : '';
}

function login({ name, email }) {
  currentUser = { name, email };
  localStorage.setItem(SESSION_KEY, email);
  transactions = loadFromStorage();
  searchEl.value = '';
  filterTypeEl.value = 'all';
  currencySelect.value = '';
  convertedEl.textContent = '';
  resetForm();
  showApp(true);
  render();
}

function logout() {
  localStorage.removeItem(SESSION_KEY);
  currentUser = null;
  transactions = [];
  editingId = null;
  signinForm.reset();
  signupForm.reset();
  showAuthTab('signin');
  showApp(false);
  $('#signin-email').focus();
}

async function handleSignup(event) {
  event.preventDefault();
  const name = $('#signup-name').value.trim();
  const email = $('#signup-email').value.trim().toLowerCase();
  const password = $('#signup-password').value;
  const confirm = $('#signup-confirm').value;
  const users = getUsers();

  const errors = {
    'signup-name': name.length < 2 ? 'Enter your name (at least 2 characters).' : '',
    'signup-email': !EMAIL_PATTERN.test(email) ? 'Enter a valid email address.'
      : users[email] ? 'An account with this email already exists. Sign in instead.' : '',
    'signup-password': password.length < 6 ? 'Password must be at least 6 characters.' : '',
    'signup-confirm': confirm !== password ? 'Passwords do not match.' : '',
  };
  Object.entries(errors).forEach(([id, message]) => showFieldError(id, message));
  const firstInvalid = Object.keys(errors).find((id) => errors[id]);
  if (firstInvalid) {
    $(`#${firstInvalid}`).focus();
    return;
  }

  const salt = generateId();
  users[email] = { name, email, salt, hash: await hashPassword(password, salt) };
  saveUsers(users);
  signupForm.reset();
  login({ name, email });
}

async function handleSignin(event) {
  event.preventDefault();
  const email = $('#signin-email').value.trim().toLowerCase();
  const password = $('#signin-password').value;

  const errors = {
    'signin-email': !email ? 'Enter your email.' : !EMAIL_PATTERN.test(email) ? 'Enter a valid email address.' : '',
    'signin-password': !password ? 'Enter your password.' : '',
  };
  Object.entries(errors).forEach(([id, message]) => showFieldError(id, message));
  $('#signin-form-error').textContent = '';
  const firstInvalid = Object.keys(errors).find((id) => errors[id]);
  if (firstInvalid) {
    $(`#${firstInvalid}`).focus();
    return;
  }

  const user = getUsers()[email];
  const valid = user && (await hashPassword(password, user.salt)) === user.hash;
  if (!valid) {
    $('#signin-form-error').textContent = 'Incorrect email or password.';
    return;
  }
  signinForm.reset();
  login(user);
}

function restoreSession() {
  const email = localStorage.getItem(SESSION_KEY);
  const user = email && getUsers()[email];
  if (user) login(user);
  else showApp(false);
}

// ---------- Event listeners ----------
form.addEventListener('submit', (event) => {
  event.preventDefault();
  const data = {
    description: fields.description.value,
    amount: fields.amount.value,
    type: form.elements.type.value,
    category: fields.category.value,
    date: fields.date.value,
  };

  const errors = validate(data);
  const firstInvalid = Object.keys(errors)[0];
  if (firstInvalid) {
    fields[firstInvalid].focus();
    return;
  }

  addOrUpdateTransaction(data);
  resetForm();
});

cancelBtn.addEventListener('click', resetForm);
emptyAddBtn.addEventListener('click', () => fields.description.focus());

// Event delegation for edit / delete buttons
listEl.addEventListener('click', (event) => {
  const button = event.target.closest('button[data-action]');
  if (!button) return;
  const { id } = button.closest('.transaction').dataset;
  if (button.dataset.action === 'delete') deleteTransaction(id);
  else if (button.dataset.action === 'edit') startEdit(id);
});

[searchEl, filterTypeEl, filterCategoryEl].forEach((el) =>
  el.addEventListener('input', renderList));

$('#export-btn').addEventListener('click', exportCSV);
currencySelect.addEventListener('change', updateConvertedBalance);

themeToggle.addEventListener('click', () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { localStorage.setItem(THEME_KEY, next); } catch (err) { /* ignore */ }
});

signinForm.addEventListener('submit', handleSignin);
signupForm.addEventListener('submit', handleSignup);
tabSignin.addEventListener('click', () => showAuthTab('signin'));
tabSignup.addEventListener('click', () => showAuthTab('signup'));
logoutBtn.addEventListener('click', logout);

// ---------- Init ----------
initTheme();
fields.date.value = todayISO();
restoreSession();