'use strict';

// ---------- Categories (editable, stored in IndexedDB) ----------
// since: N = เพิ่มในชุดหมวดเวอร์ชัน N (2 = แยกละเอียดขึ้น, 3 = หมวดเกม) ผู้ใช้เดิมจะได้รับเพิ่มโดยไม่แตะหมวดที่มีอยู่
const SEED_VERSION = 3;
const DEFAULT_CATS = [
  { id: 'food', type: 'expense', name: 'อาหาร', icon: '🍜', color: '#f97316' },
  { id: 'drink', type: 'expense', name: 'เครื่องดื่ม', icon: '☕', color: '#b45309', since: 2 },
  { id: 'snack', type: 'expense', name: 'ขนม/ของหวาน', icon: '🍰', color: '#fb7185', since: 2 },
  { id: 'grocery', type: 'expense', name: 'ของสด/ซูเปอร์', icon: '🛒', color: '#84cc16', since: 2 },
  { id: 'transport', type: 'expense', name: 'เดินทาง', icon: '🚌', color: '#3b82f6' },
  { id: 'fuel', type: 'expense', name: 'น้ำมัน/ทางด่วน', icon: '⛽', color: '#0ea5e9', since: 2 },
  { id: 'shopping', type: 'expense', name: 'ช้อปปิ้ง', icon: '🛍️', color: '#ec4899' },
  { id: 'clothes', type: 'expense', name: 'เสื้อผ้า', icon: '👕', color: '#d946ef', since: 2 },
  { id: 'bills', type: 'expense', name: 'บิล/สาธารณูปโภค', icon: '💡', color: '#eab308' },
  { id: 'telecom', type: 'expense', name: 'โทรศัพท์/เน็ต', icon: '📱', color: '#6366f1', since: 2 },
  { id: 'home', type: 'expense', name: 'ที่พัก', icon: '🏠', color: '#8b5cf6' },
  { id: 'health', type: 'expense', name: 'สุขภาพ', icon: '💊', color: '#10b981' },
  { id: 'fun', type: 'expense', name: 'บันเทิง', icon: '🎮', color: '#06b6d4' },
  { id: 'game-topup', type: 'expense', name: 'เติมเกม', icon: '💎', color: '#a855f7', since: 3 },
  { id: 'goods', type: 'expense', name: 'ซื้อ goods', icon: '🧸', color: '#f59e0b', since: 3 },
  { id: 'learn', type: 'expense', name: 'การเรียน/หนังสือ', icon: '📚', color: '#14b8a6', since: 2 },
  { id: 'gift', type: 'expense', name: 'ของขวัญ/ทำบุญ', icon: '🎀', color: '#f43f5e', since: 2 },
  { id: 'other-e', type: 'expense', name: 'อื่นๆ', icon: '📦', color: '#94a3b8' },
  { id: 'salary', type: 'income', name: 'เงินเดือน', icon: '💼', color: '#15803d' },
  { id: 'bonus', type: 'income', name: 'โบนัส', icon: '🎁', color: '#16a34a' },
  { id: 'side', type: 'income', name: 'งานเสริม/ฟรีแลนซ์', icon: '💻', color: '#059669', since: 2 },
  { id: 'sale', type: 'income', name: 'ขายของ', icon: '🏷️', color: '#22c55e' },
  { id: 'invest', type: 'income', name: 'ดอกเบี้ย/ปันผล', icon: '🏦', color: '#0d9488', since: 2 },
  { id: 'other-i', type: 'income', name: 'อื่นๆ', icon: '💰', color: '#4ade80' },
];
const catRecord = (d, order) => ({ id: d.id, type: d.type, name: d.name, icon: d.icon, color: d.color, hidden: false, fav: false, order });
const freshCats = () => DEFAULT_CATS.map((d, i) => catRecord(d, i));

const COLORS = ['#f97316', '#3b82f6', '#ec4899', '#eab308', '#8b5cf6', '#10b981', '#06b6d4', '#94a3b8', '#ef4444', '#15803d'];
const EMOJIS = ['🍜', '☕', '🍔', '🛒', '🚌', '🚗', '⛽', '🏠', '💡', '📱', '💊', '🎮', '🎬', '🎁', '✈️', '👕', '📚', '🐶', '💼', '💰', '🏷️', '🏦', '🧾', '📦'];
const COLOR_RE = /^#[0-9a-fA-F]{6}$/;

let cats = []; // ทุกหมวด รวมที่ซ่อน
let ALL_CATS = [];
const CATEGORIES = { expense: [], income: [] }; // เฉพาะหมวดที่ไม่ซ่อน
function rebuildCats() {
  cats.sort((a, b) => a.order - b.order);
  ALL_CATS = cats;
  CATEGORIES.expense = cats.filter((c) => c.type === 'expense' && !c.hidden);
  CATEGORIES.income = cats.filter((c) => c.type === 'income' && !c.hidden);
}
const findCat = (id) => ALL_CATS.find((c) => c.id === id) || { id, name: '?', icon: '❓', color: '#94a3b8' };
const isCatOfType = (id, type, list = ALL_CATS) => list.some((c) => c.id === id && c.type === type);
const pickable = (id, type, editing) => ALL_CATS.some((c) => c.id === id && c.type === type && (!c.hidden || editing));
// หมวดเริ่มต้นเมื่อยังไม่เคยเลือก: หมวดที่ใช้บ่อยหมวดแรก ไม่มีก็ใช้หมวดแรกของประเภทนั้น
const defaultCat = (type) => (CATEGORIES[type].find((c) => c.fav) || CATEGORIES[type][0]).id;

// ---------- Storage (IndexedDB) ----------
const DB_NAME = 'expense-tracker';
const TX = 'transactions';
const BG = 'budgets';
const RC = 'recurring';
const CT = 'categories';
const PS = 'presets';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 4);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains(TX)) d.createObjectStore(TX, { keyPath: 'id' });
      if (!d.objectStoreNames.contains(BG)) d.createObjectStore(BG, { keyPath: 'category' });
      if (!d.objectStoreNames.contains(RC)) d.createObjectStore(RC, { keyPath: 'id' });
      if (!d.objectStoreNames.contains(CT)) d.createObjectStore(CT, { keyPath: 'id' });
      if (!d.objectStoreNames.contains(PS)) d.createObjectStore(PS, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function run(store, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const req = fn(t.objectStore(store));
    t.oncomplete = () => {
      resolve(req && req.result);
      if (mode === 'readwrite' && window.AppSync) window.AppSync.changed();
    };
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

// ---------- Helpers ----------
const $ = (id) => document.getElementById(id);
const fmt = new Intl.NumberFormat(I18N.locale, { maximumFractionDigits: 2 });
const money = (n) => '฿' + fmt.format(n);
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SVG_NS = 'http://www.w3.org/2000/svg';
const DAY = 24 * 60 * 60 * 1000;
const ls = {
  get(k) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch { /* ignore */ } },
};

function el(tag, props, ...kids) {
  const e = document.createElement(tag);
  if (props) Object.assign(e, props);
  e.append(...kids);
  return e;
}
function svg(tag, attrs, ...kids) {
  const e = document.createElementNS(SVG_NS, tag);
  for (const k in attrs) e.setAttribute(k, attrs[k]);
  e.append(...kids);
  return e;
}
function toast(msg, action) {
  const t = $('toast');
  t.replaceChildren(document.createTextNode(msg));
  t.classList.toggle('has-action', !!action);
  if (action) {
    const b = el('button', { type: 'button', textContent: action.label });
    b.addEventListener('click', () => { t.classList.remove('show'); action.fn(); });
    t.append(b);
  }
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), action ? 5000 : 2400);
}

// ---------- State ----------
let db;
let all = [];
let budgets = {}; // categoryId -> amount
let recurring = [];
let presets = [];
let viewMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let view = 'list';
let filter = { type: 'all', q: '', from: '', to: '' };
let form = { id: null, type: 'expense', category: null, createdAt: null };
let rform = { id: null, type: 'expense', category: null };
let cform = { id: null, type: 'expense', color: COLORS[0] };

const rangeActive = () => !!(filter.from || filter.to);
const monthItems = () => all.filter((t) => t.date.startsWith(monthKey(viewMonth)));
const scopeItems = () =>
  rangeActive()
    ? all.filter((t) => (!filter.from || t.date >= filter.from) && (!filter.to || t.date <= filter.to))
    : monthItems();
const sum = (items, type) => items.filter((t) => t.type === type).reduce((s, t) => s + t.amount, 0);
const byNewest = (a, b) => b.date.localeCompare(a.date) || b.createdAt - a.createdAt;

// ---------- Render: header ----------
function renderHeader(scope) {
  const shortDate = (s) => new Date(s + 'T00:00:00').toLocaleDateString(I18N.locale, { day: 'numeric', month: 'short', year: '2-digit' });
  $('monthLabel').textContent = rangeActive()
    ? `${filter.from ? shortDate(filter.from) : '…'} – ${filter.to ? shortDate(filter.to) : '…'}`
    : viewMonth.toLocaleDateString(I18N.locale, { month: 'long', year: 'numeric' });
  const income = sum(scope, 'income');
  const expense = sum(scope, 'expense');
  $('sumIncome').textContent = money(income);
  $('sumExpense').textContent = money(expense);
  $('balance').textContent = money(income - expense);
}

// ---------- Render: list ----------
function renderList(scope) {
  renderBanner();
  renderQuick();
  const q = filter.q.trim().toLowerCase();
  const items = scope
    .filter((t) => filter.type === 'all' || t.type === filter.type)
    .filter((t) => !q || (t.note || '').toLowerCase().includes(q) || findCat(t.category).name.toLowerCase().includes(q))
    .sort(byNewest);

  const list = $('list');
  list.replaceChildren();
  if (!items.length) {
    const filtered = q || filter.type !== 'all';
    list.append(el('div', { className: 'empty', textContent: filtered ? 'ไม่พบรายการที่ตรงกับตัวกรอง' : 'ยังไม่มีรายการในเดือนนี้\nกดปุ่ม + เพื่อเพิ่มรายการแรก' }));
    return;
  }

  const byDay = new Map();
  for (const t of items) {
    if (!byDay.has(t.date)) byDay.set(t.date, []);
    byDay.get(t.date).push(t);
  }
  for (const [date, rows] of byDay) {
    const net = rows.reduce((s, t) => s + (t.type === 'income' ? t.amount : -t.amount), 0);
    const d = new Date(date + 'T00:00:00');
    const head = el('div', { className: 'day-head' },
      el('span', { textContent: d.toLocaleDateString(I18N.locale, { weekday: 'short', day: 'numeric', month: 'short' }) }),
      el('span', { textContent: (net > 0 ? '+' : net < 0 ? '−' : '') + money(Math.abs(net)) }));
    const box = el('div', { className: 'day-items' });
    for (const t of rows) {
      const c = findCat(t.category);
      const meta = el('div', { className: 'meta' }, el('b', { textContent: c.name }, ...(t.recurringId ? [el('span', { className: 'badge', textContent: '🔁 ประจำ' })] : [])));
      if (t.note) meta.append(el('small', { textContent: t.note }));
      const b = el('button', { className: 'item', type: 'button' },
        el('div', { className: 'ico', textContent: c.icon }),
        meta,
        el('div', { className: 'amt ' + t.type, textContent: (t.type === 'income' ? '+' : '−') + money(t.amount) }));
      b.addEventListener('click', () => openSheet(t));
      box.append(b);
    }
    list.append(el('section', { className: 'day' }, head, box));
  }
}

// ---------- Render: stats ----------
function donut(data, total) {
  const R = 70;
  const C = 2 * Math.PI * R;
  const root = svg('svg', { viewBox: '0 0 200 200', class: 'donut', role: 'img', 'aria-label': 'สัดส่วนรายจ่ายตามหมวดหมู่' });
  root.append(svg('circle', { cx: 100, cy: 100, r: R, fill: 'none', stroke: 'var(--border)', 'stroke-width': 28 }));
  let offset = 0;
  for (const d of data) {
    const len = (d.amount / total) * C;
    root.append(svg('circle', {
      cx: 100, cy: 100, r: R, fill: 'none', stroke: d.cat.color, 'stroke-width': 28,
      'stroke-dasharray': `${len} ${C - len}`, 'stroke-dashoffset': -offset,
      transform: 'rotate(-90 100 100)',
    }));
    offset += len;
  }
  const t1 = svg('text', { x: 100, y: 96, 'text-anchor': 'middle', class: 'donut-sub' });
  t1.textContent = 'รวม';
  const t2 = svg('text', { x: 100, y: 118, 'text-anchor': 'middle', class: 'donut-total' });
  t2.textContent = money(total);
  root.append(t1, t2);
  return root;
}

function dailyBars(items) {
  const y = viewMonth.getFullYear();
  const m = viewMonth.getMonth();
  const n = new Date(y, m + 1, 0).getDate();
  const perDay = new Array(n).fill(0);
  for (const t of items) if (t.type === 'expense') perDay[Number(t.date.slice(8, 10)) - 1] += t.amount;
  const max = Math.max(...perDay);
  const W = 320, H = 110, bw = W / n;
  const root = svg('svg', { viewBox: `0 0 ${W} ${H + 18}`, class: 'bars', role: 'img', 'aria-label': 'รายจ่ายรายวัน' });
  perDay.forEach((v, i) => {
    const h = max ? (v / max) * H : 0;
    const bar = svg('rect', { x: i * bw + 1, y: H - h, width: Math.max(bw - 2, 1), height: Math.max(h, v ? 2 : 0), rx: 2, fill: 'var(--expense)' });
    const title = svg('title', {});
    title.textContent = `${i + 1}: ${money(v)}`;
    bar.append(title);
    root.append(bar);
  });
  for (const day of [1, Math.ceil(n / 2), n]) {
    const t = svg('text', { x: (day - 0.5) * bw, y: H + 14, 'text-anchor': 'middle', class: 'axis' });
    t.textContent = day;
    root.append(t);
  }
  root.append(svg('line', { x1: 0, x2: W, y1: H, y2: H, stroke: 'var(--border)' }));
  return root;
}

function renderStats(scope) {
  const totals = new Map();
  for (const t of scope) if (t.type === 'expense') totals.set(t.category, (totals.get(t.category) || 0) + t.amount);
  const data = [...totals].map(([id, amount]) => ({ cat: findCat(id), amount })).sort((a, b) => b.amount - a.amount);
  const total = data.reduce((s, d) => s + d.amount, 0);
  const donutBox = $('donut');
  const legend = $('legend');
  donutBox.replaceChildren();
  legend.replaceChildren();
  if (!total) {
    donutBox.append(el('div', { className: 'empty', textContent: 'ยังไม่มีรายจ่ายในช่วงนี้' }));
  } else {
    donutBox.append(donut(data, total));
    for (const d of data) {
      const dot = el('span', { className: 'dot' });
      dot.style.background = d.cat.color;
      legend.append(el('li', {},
        dot,
        el('span', { className: 'lname', textContent: `${d.cat.icon} ${d.cat.name}` }),
        el('span', { className: 'lpct', textContent: Math.round((d.amount / total) * 100) + '%' }),
        el('b', { textContent: money(d.amount) })));
    }
  }

  $('dailyPanel').hidden = rangeActive();
  $('bars').replaceChildren(...(rangeActive() ? [] : [dailyBars(scope)]));

  const mi = monthItems();
  const box = $('budgetBars');
  box.replaceChildren();
  const rows = ALL_CATS.filter((c) => c.type === 'expense' && budgets[c.id] > 0);
  if (!rows.length) {
    box.append(el('div', { className: 'empty small', textContent: 'ยังไม่ได้ตั้งงบ — ไปที่แท็บ "ตั้งค่า"' }));
  }
  for (const c of rows) {
    const spent = mi.filter((t) => t.type === 'expense' && t.category === c.id).reduce((s, t) => s + t.amount, 0);
    const pct = (spent / budgets[c.id]) * 100;
    const cls = pct > 100 ? 'over' : pct >= 80 ? 'warn' : 'ok';
    const fill = el('div', { className: 'fill ' + cls });
    fill.style.width = Math.min(pct, 100) + '%';
    box.append(el('div', { className: 'budget-row' },
      el('div', { className: 'brow-head' },
        el('span', { textContent: `${c.icon} ${c.name}` }),
        el('span', { className: cls, textContent: `${money(spent)} / ${money(budgets[c.id])}` })),
      el('div', { className: 'track' }, fill),
      pct > 100 ? el('small', { className: 'over', textContent: `เกินงบ ${money(spent - budgets[c.id])}` }) : ''));
  }
}

function render() {
  const scope = scopeItems();
  renderHeader(scope);
  if (view === 'list') renderList(scope);
  if (view === 'stats') renderStats(scope);
}

function setView(v) {
  view = v;
  for (const id of ['list', 'stats', 'settings']) $('view-' + id).hidden = id !== v;
  document.querySelectorAll('#tabs button').forEach((b) => b.classList.toggle('active', b.dataset.view === v));
  $('top').hidden = v === 'settings';
  $('fab').hidden = v !== 'list';
  if (v === 'settings') {
    refreshBudgetInputs();
    renderCategories();
    renderPresets();
    renderRecurring();
    renderBackupInfo();
    updateStorageInfo();
  }
  render();
  window.scrollTo(0, 0);
}

// ---------- Backup reminder & storage protection ----------
const BACKUP_EVERY_DAYS = 14;

function backupAgeInfo() {
  const last = Number(ls.get('lastBackupAt')) || 0;
  const first = Number(ls.get('firstUseAt')) || Date.now();
  const ref = last || first;
  return { last, days: Math.floor((Date.now() - ref) / DAY) };
}
function renderBanner() {
  const { last, days } = backupAgeInfo();
  const snooze = Number(ls.get('backupSnoozeUntil')) || 0;
  const show = all.length > 0 && days >= BACKUP_EVERY_DAYS && Date.now() > snooze;
  $('backupBanner').hidden = !show;
  if (show) $('bannerText').textContent = last ? `⚠️ ยังไม่ได้สำรองข้อมูลมา ${days} วันแล้ว` : `⚠️ ยังไม่เคยสำรองข้อมูล (ใช้งานมา ${days} วัน)`;
}
function renderBackupInfo() {
  const last = Number(ls.get('lastBackupAt')) || 0;
  $('backupInfo').textContent = last
    ? `สำรองล่าสุด: ${new Date(last).toLocaleDateString(I18N.locale, { day: 'numeric', month: 'short', year: 'numeric' })}`
    : 'ยังไม่เคยสำรองข้อมูล';
}
async function updateStorageInfo() {
  let persisted = false;
  try {
    if (navigator.storage && navigator.storage.persisted) {
      persisted = await navigator.storage.persisted();
      if (!persisted && navigator.storage.persist) persisted = await navigator.storage.persist();
    }
  } catch { /* ignore */ }
  $('persistInfo').textContent = persisted
    ? '🔒 เบราว์เซอร์รับประกันว่าจะไม่ลบข้อมูลอัตโนมัติ'
    : '⚠️ เบราว์เซอร์อาจลบข้อมูลเองเมื่อพื้นที่เครื่องเต็ม — ติดตั้งแอปลงหน้าจอหลักและสำรองข้อมูลไว้เสมอ';
}

// ---------- Budgets (settings) ----------
function buildBudgetInputs() {
  const box = $('budgetInputs');
  box.replaceChildren();
  for (const c of CATEGORIES.expense) {
    const input = el('input', { type: 'text', inputMode: 'decimal', placeholder: 'ไม่จำกัด', id: 'budget-' + c.id, autocomplete: 'off' });
    input.addEventListener('change', async () => {
      const v = parseFloat(input.value.replace(/,/g, ''));
      if (v > 0 && isFinite(v)) {
        budgets[c.id] = Math.round(v * 100) / 100;
        await run(BG, 'readwrite', (s) => s.put({ category: c.id, amount: budgets[c.id] }));
        toast(`ตั้งงบ ${c.name} แล้ว`);
      } else {
        delete budgets[c.id];
        await run(BG, 'readwrite', (s) => s.delete(c.id));
      }
      input.value = budgets[c.id] ? String(budgets[c.id]) : '';
    });
    box.append(el('label', {}, el('span', { textContent: `${c.icon} ${c.name}` }), input));
  }
}
function refreshBudgetInputs() {
  for (const c of CATEGORIES.expense) {
    const i = $('budget-' + c.id);
    if (i) i.value = budgets[c.id] ? String(budgets[c.id]) : '';
  }
}

function budgetWarning(rec) {
  if (rec.type !== 'expense' || !(budgets[rec.category] > 0)) return '';
  const key = rec.date.slice(0, 7);
  const spent = all.filter((t) => t.type === 'expense' && t.category === rec.category && t.date.startsWith(key)).reduce((s, t) => s + t.amount, 0);
  const pct = (spent / budgets[rec.category]) * 100;
  const name = findCat(rec.category).name;
  if (pct > 100) return `⚠️ เกินงบ "${name}" แล้ว`;
  if (pct >= 80) return `⚠️ ใช้งบ "${name}" ไปแล้ว ${Math.round(pct)}%`;
  return '';
}

// ---------- Category management ----------
const csheet = $('cSheet');

function renderCategories() {
  for (const type of ['expense', 'income']) {
    const box = $(type === 'expense' ? 'catListExpense' : 'catListIncome');
    box.replaceChildren();
    const list = cats.filter((c) => c.type === type);
    list.forEach((c, i) => {
      const dot = el('span', { className: 'dot' });
      dot.style.background = c.color;
      const edit = el('button', { type: 'button', className: 'item' },
        el('div', { className: 'ico', textContent: c.icon }),
        el('div', { className: 'meta' }, el('b', { textContent: c.name }), ...(c.hidden ? [el('small', { textContent: 'ซ่อนอยู่' })] : [])),
        dot);
      edit.addEventListener('click', () => openCatSheet(type, c));
      const star = el('button', { type: 'button', className: 'mini-btn star' + (c.fav ? ' on' : ''), textContent: c.fav ? '⭐' : '☆', title: c.fav ? 'เอาออกจากหมวดที่ใช้บ่อย' : 'ตั้งเป็นหมวดที่ใช้บ่อย' });
      star.addEventListener('click', () => toggleFav(c));
      const up = el('button', { type: 'button', className: 'mini-btn', textContent: '↑', title: 'เลื่อนขึ้น', disabled: i === 0 });
      const down = el('button', { type: 'button', className: 'mini-btn', textContent: '↓', title: 'เลื่อนลง', disabled: i === list.length - 1 });
      up.addEventListener('click', () => moveCat(list[i], list[i - 1]));
      down.addEventListener('click', () => moveCat(list[i], list[i + 1]));
      box.append(el('div', { className: 'rec-row' + (c.hidden ? ' paused' : '') }, edit, star, up, down));
    });
  }
}

async function toggleFav(c) {
  c.fav = !c.fav;
  await run(CT, 'readwrite', (s) => s.put(c));
  rebuildCats();
  renderCategories();
  toast(c.fav ? `⭐ ตั้ง "${c.name}" เป็นหมวดที่ใช้บ่อยแล้ว` : `เอา "${c.name}" ออกจากหมวดที่ใช้บ่อยแล้ว`);
}

async function moveCat(a, b) {
  if (!a || !b) return;
  [a.order, b.order] = [b.order, a.order];
  await run(CT, 'readwrite', (s) => { s.put(a); s.put(b); });
  rebuildCats();
  renderCategories();
}

function drawEmoji() {
  const box = $('emojiPick');
  box.replaceChildren();
  for (const e of EMOJIS) {
    const b = el('button', { type: 'button', textContent: e, className: 'emoji' });
    b.addEventListener('click', () => { $('cIcon').value = e; });
    box.append(b);
  }
}
function drawColors() {
  const box = $('colorPick');
  box.replaceChildren();
  for (const c of COLORS) {
    const b = el('button', { type: 'button', className: 'swatch' + (c === cform.color ? ' active' : ''), title: c });
    b.style.background = c;
    b.setAttribute('role', 'radio');
    b.setAttribute('aria-checked', String(c === cform.color));
    b.addEventListener('click', () => { cform.color = c; drawColors(); });
    box.append(b);
  }
}
function openCatSheet(type, c) {
  cform = { id: c ? c.id : null, type, color: c ? c.color : COLORS[0] };
  $('cTitle').textContent = c ? 'แก้ไขหมวดหมู่' : type === 'expense' ? 'เพิ่มหมวดรายจ่าย' : 'เพิ่มหมวดรายรับ';
  $('cIcon').value = c ? c.icon : '';
  $('cName').value = c ? c.name : '';
  $('cHidden').checked = c ? c.hidden : false;
  $('cFav').checked = c ? !!c.fav : false;
  $('cDelete').hidden = !c;
  drawEmoji();
  drawColors();
  csheet.showModal();
}

// เพิ่มหมวดมาตรฐานใหม่ (since > fromV) ให้ผู้ใช้เดิม โดยแทรกถัดจากหมวดมาตรฐานที่อยู่ก่อนหน้า
// ไม่แก้/ไม่เรียงหมวดเดิมใหม่ และไม่เพิ่มซ้ำถ้ามี id นั้นอยู่แล้ว
async function addNewDefaults(fromV) {
  for (const d of DEFAULT_CATS) {
    if (!(d.since > fromV) || cats.some((c) => c.id === d.id)) continue;
    cats.sort((a, b) => a.order - b.order);
    let prev = null;
    for (let i = DEFAULT_CATS.indexOf(d) - 1; i >= 0 && !prev; i--) prev = cats.find((c) => c.id === DEFAULT_CATS[i].id) || null;
    let order;
    if (prev) {
      const next = cats[cats.indexOf(prev) + 1];
      order = next ? (prev.order + next.order) / 2 : prev.order + 1;
    } else {
      order = (cats[0] ? cats[0].order : 1) - 1;
    }
    const rec = catRecord(d, order);
    await run(CT, 'readwrite', (s) => s.put(rec));
    cats.push(rec);
  }
}

async function ensureVisible() {
  for (const type of ['expense', 'income']) {
    const list = cats.filter((c) => c.type === type);
    if (list.length && !list.some((c) => !c.hidden)) {
      list[0].hidden = false;
      await run(CT, 'readwrite', (s) => s.put(list[0]));
    }
  }
  rebuildCats();
}

async function afterCatChange() {
  rebuildCats();
  buildBudgetInputs();
  refreshBudgetInputs();
  renderCategories();
  render();
}

// ---------- Recurring ----------
const monthKeyOf = (y, m1) => `${y}-${pad(m1)}`;

async function generateRecurring() {
  const today = toISO(new Date());
  const todayKey = today.slice(0, 7);
  let created = 0;
  for (const r of recurring) {
    if (!r.active) continue;
    let [y, m] = r.startDate.slice(0, 7).split('-').map(Number);
    let last = r.lastMonth || '';
    let changed = false;
    for (;;) {
      const key = monthKeyOf(y, m);
      if (key > todayKey) break;
      if (key > last) {
        const dim = new Date(y, m, 0).getDate();
        const date = `${key}-${pad(Math.min(r.day, dim))}`;
        if (date > today) break; // ยังไม่ถึงวันที่กำหนด
        if (date >= r.startDate) {
          const rec = {
            id: `rec-${r.id}-${key}`, type: r.type, amount: r.amount, category: r.category,
            date, note: r.note, createdAt: Date.now(), recurringId: r.id,
          };
          await run(TX, 'readwrite', (s) => s.put(rec));
          const i = all.findIndex((t) => t.id === rec.id);
          if (i >= 0) all[i] = rec; else { all.push(rec); created++; }
        }
        last = key;
        changed = true;
      }
      m++;
      if (m > 12) { m = 1; y++; }
    }
    if (changed) {
      r.lastMonth = last;
      await run(RC, 'readwrite', (s) => s.put(r));
    }
  }
  return created;
}

function renderRecurring() {
  const box = $('recList');
  box.replaceChildren();
  if (!recurring.length) {
    box.append(el('div', { className: 'empty small', textContent: 'ยังไม่มีรายการประจำ' }));
    return;
  }
  for (const r of [...recurring].sort((a, b) => a.day - b.day)) {
    const c = findCat(r.category);
    const meta = el('div', { className: 'meta' },
      el('b', { textContent: r.note || c.name }),
      el('small', { textContent: `ทุกวันที่ ${r.day} · ${r.active ? c.name : 'หยุดชั่วคราว'}` }));
    const row = el('div', { className: 'rec-row' + (r.active ? '' : ' paused') });
    const edit = el('button', { type: 'button', className: 'item' },
      el('div', { className: 'ico', textContent: c.icon }), meta,
      el('div', { className: 'amt ' + r.type, textContent: (r.type === 'income' ? '+' : '−') + money(r.amount) }));
    edit.addEventListener('click', () => openRecSheet(r));
    const toggle = el('button', { type: 'button', className: 'rec-toggle', textContent: r.active ? '⏸' : '▶', title: r.active ? 'หยุดชั่วคราว' : 'เปิดใช้งานต่อ' });
    toggle.addEventListener('click', async () => {
      r.active = !r.active;
      if (r.active) r.lastMonth = toISO(new Date()).slice(0, 7);
      await run(RC, 'readwrite', (s) => s.put(r));
      renderRecurring();
      toast(r.active ? 'เปิดใช้งานแล้ว (เริ่มสร้างตั้งแต่เดือนหน้า)' : 'หยุดชั่วคราวแล้ว');
    });
    row.append(edit, toggle);
    box.append(row);
  }
}

const rsheet = $('rSheet');
function renderRecCats() {
  drawCats($('rCats'), rform.type, rform.category, (id) => { rform.category = id; renderRecCats(); });
}
function setRecType(type) {
  rform.type = type;
  if (!pickable(rform.category, type, !!rform.id)) rform.category = defaultCat(type);
  document.querySelectorAll('#rSeg button').forEach((b) => b.classList.toggle('active', b.dataset.rtype === type));
  renderRecCats();
}
function openRecSheet(r) {
  rform = { id: r ? r.id : null, type: r ? r.type : 'expense', category: r ? r.category : null };
  $('rTitle').textContent = r ? 'แก้ไขรายการประจำ' : 'เพิ่มรายการประจำ';
  $('rAmount').value = r ? String(r.amount) : '';
  $('rNote').value = r ? r.note || '' : '';
  const today = new Date();
  $('rDay').value = r ? r.day : today.getDate();
  $('rStart').value = r ? r.startDate : toISO(today);
  $('rStart').disabled = !!r;
  $('rDelete').hidden = !r;
  setRecType(rform.type);
  rsheet.showModal();
}

// ---------- Quick-add presets ----------
const presetLabel = (p) => p.note || findCat(p.category).name;

function renderQuick() {
  $('quick').hidden = !presets.length;
  const row = $('quickRow');
  row.replaceChildren();
  for (const p of presets) {
    const c = findCat(p.category);
    const b = el('button', { type: 'button', className: 'quick-chip ' + p.type, textContent: `${c.icon} ${presetLabel(p)} ${money(p.amount)}` });
    b.addEventListener('click', () => addFromPreset(p));
    row.append(b);
  }
}

async function addFromPreset(p) {
  const rec = {
    id: newId(), type: p.type, amount: p.amount, category: p.category,
    date: toISO(new Date()), note: p.note || '', createdAt: Date.now(),
  };
  await run(TX, 'readwrite', (s) => s.put(rec));
  all.push(rec);
  viewMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  clearRange();
  render();
  toast(budgetWarning(rec) || `เพิ่ม ${presetLabel(p)} ${money(p.amount)} แล้ว`, {
    label: 'เลิกทำ',
    fn: async () => {
      await run(TX, 'readwrite', (s) => s.delete(rec.id));
      all = all.filter((t) => t.id !== rec.id);
      render();
    },
  });
}

function renderPresets() {
  const box = $('presetList');
  box.replaceChildren();
  if (!presets.length) {
    box.append(el('div', { className: 'empty small', textContent: 'ยังไม่มีปุ่มลัด' }));
    return;
  }
  for (const p of presets) {
    const c = findCat(p.category);
    const info = el('div', { className: 'item static' },
      el('div', { className: 'ico', textContent: c.icon }),
      el('div', { className: 'meta' }, el('b', { textContent: presetLabel(p) }), el('small', { textContent: c.name })),
      el('div', { className: 'amt ' + p.type, textContent: (p.type === 'income' ? '+' : '−') + money(p.amount) }));
    const del = el('button', { type: 'button', className: 'rec-toggle', textContent: '✕', title: 'ลบปุ่มลัด' });
    del.addEventListener('click', async () => {
      await run(PS, 'readwrite', (s) => s.delete(p.id));
      presets = presets.filter((x) => x.id !== p.id);
      renderPresets();
      toast('ลบปุ่มลัดแล้ว');
    });
    box.append(el('div', { className: 'rec-row' }, info, del));
  }
}

// ---------- Backup / restore ----------
function triggerDownload(filename, mime, text) {
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: mime })), download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
// บนมือถือใช้เมนูแชร์ (บันทึกลง Drive/Files ได้) ถ้าไม่รองรับใช้ดาวน์โหลดปกติ
// คืน true เมื่อไฟล์ถูกส่งออกจริง (ไม่ใช่ผู้ใช้กดยกเลิก)
async function saveFile(filename, mime, text) {
  try {
    if (matchMedia('(pointer: coarse)').matches && navigator.canShare) {
      const file = new File([text], filename, { type: mime });
      if (navigator.canShare({ files: [file] })) {
        await navigator.share({ files: [file], title: filename });
        return true;
      }
    }
  } catch (err) {
    if (err && err.name === 'AbortError') return false;
  }
  triggerDownload(filename, mime, text);
  return true;
}
const stamp = () => toISO(new Date());

async function exportJson() {
  const data = {
    app: 'expense-tracker', version: 3, exportedAt: new Date().toISOString(),
    transactions: all, budgets, recurring, categories: cats, presets,
  };
  const ok = await saveFile(`expense-backup-${stamp()}.json`, 'application/json', JSON.stringify(data, null, 2));
  if (!ok) return;
  ls.set('lastBackupAt', String(Date.now()));
  renderBackupInfo();
  renderBanner();
  toast('สำรองข้อมูลแล้ว');
}

function csvCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // กัน formula injection ใน Excel
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
async function exportCsv() {
  const rows = [['วันที่', 'ประเภท', 'หมวดหมู่', 'จำนวนเงิน', 'โน้ต'].map(I18N.t)];
  for (const t of [...all].sort(byNewest)) rows.push([t.date, I18N.t(t.type === 'income' ? 'รายรับ' : 'รายจ่าย'), I18N.t(findCat(t.category).name), t.amount, t.note || '']);
  const text = '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  if (await saveFile(`expense-${stamp()}.csv`, 'text/csv;charset=utf-8', text)) toast('ส่งออก CSV แล้ว');
}

const validDate = (s) => typeof s === 'string' && DATE_RE.test(s) && !isNaN(new Date(s + 'T00:00:00'));
const validId = (s) => typeof s === 'string' && s.length > 0 && s.length <= 64;

function normalizeTx(r, list = ALL_CATS) {
  if (!r || typeof r !== 'object') return null;
  const amount = Number(r.amount);
  if (!validId(r.id)) return null;
  if (r.type !== 'income' && r.type !== 'expense') return null;
  if (!(amount > 0) || !isFinite(amount)) return null;
  if (!validDate(r.date)) return null;
  if (!isCatOfType(r.category, r.type, list)) return null;
  return {
    id: r.id,
    type: r.type,
    amount: Math.round(amount * 100) / 100,
    category: r.category,
    date: r.date,
    note: typeof r.note === 'string' ? r.note.slice(0, 100) : '',
    createdAt: Number.isFinite(r.createdAt) ? r.createdAt : Date.now(),
    ...(typeof r.recurringId === 'string' && r.recurringId.length <= 64 ? { recurringId: r.recurringId } : {}),
  };
}

function normalizeRecurring(r, list = ALL_CATS) {
  if (!r || typeof r !== 'object') return null;
  const amount = Number(r.amount);
  const day = Number(r.day);
  if (!validId(r.id)) return null;
  if (r.type !== 'income' && r.type !== 'expense') return null;
  if (!(amount > 0) || !isFinite(amount)) return null;
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;
  if (!validDate(r.startDate)) return null;
  if (!isCatOfType(r.category, r.type, list)) return null;
  return {
    id: r.id, type: r.type, amount: Math.round(amount * 100) / 100, category: r.category, day,
    startDate: r.startDate,
    lastMonth: typeof r.lastMonth === 'string' && /^\d{4}-\d{2}$/.test(r.lastMonth) ? r.lastMonth : '',
    active: r.active !== false,
    note: typeof r.note === 'string' ? r.note.slice(0, 100) : '',
  };
}

function normalizeCategory(r, idx) {
  if (!r || typeof r !== 'object') return null;
  if (!validId(r.id)) return null;
  if (r.type !== 'income' && r.type !== 'expense') return null;
  const name = typeof r.name === 'string' ? r.name.trim().slice(0, 30) : '';
  const icon = typeof r.icon === 'string' ? r.icon.trim().slice(0, 8) : '';
  if (!name || !icon) return null;
  return {
    id: r.id, type: r.type, name, icon,
    color: typeof r.color === 'string' && COLOR_RE.test(r.color) ? r.color : '#94a3b8',
    hidden: r.hidden === true,
    fav: r.fav === true,
    order: Number.isFinite(r.order) ? r.order : 1000 + idx,
  };
}

function normalizePreset(r, list = ALL_CATS) {
  if (!r || typeof r !== 'object') return null;
  const amount = Number(r.amount);
  if (!validId(r.id)) return null;
  if (r.type !== 'income' && r.type !== 'expense') return null;
  if (!(amount > 0) || !isFinite(amount)) return null;
  if (!isCatOfType(r.category, r.type, list)) return null;
  return {
    id: r.id, type: r.type, amount: Math.round(amount * 100) / 100, category: r.category,
    note: typeof r.note === 'string' ? r.note.slice(0, 100) : '',
  };
}

async function importJson(file) {
  if (file.size > 10 * 1024 * 1024) return toast('ไฟล์ใหญ่เกินไป');
  let data;
  try {
    data = JSON.parse(await file.text());
  } catch {
    return toast('ไฟล์ไม่ใช่ JSON ที่ถูกต้อง');
  }
  const obj = data && !Array.isArray(data) ? data : null;
  const rawTx = Array.isArray(data) ? data : data && data.transactions;
  if (!Array.isArray(rawTx)) return toast('ไม่พบข้อมูลรายการในไฟล์');

  // หมวดหมู่จากไฟล์ต้องมาก่อน เพื่อใช้ตรวจรายการอื่น ๆ
  const newCats = (obj && Array.isArray(obj.categories) ? obj.categories : []).map(normalizeCategory).filter(Boolean);
  const catMap = new Map(ALL_CATS.map((c) => [c.id, c]));
  newCats.forEach((c) => catMap.set(c.id, c));
  const merged = [...catMap.values()];

  const recs = rawTx.map((r) => normalizeTx(r, merged)).filter(Boolean);
  const skipped = rawTx.length - recs.length;
  const known = new Set(all.map((t) => t.id));
  const updates = recs.filter((r) => known.has(r.id)).length;
  const newBudgets = {};
  if (obj && obj.budgets && typeof obj.budgets === 'object') {
    for (const c of merged.filter((x) => x.type === 'expense')) {
      const v = Number(obj.budgets[c.id]);
      if (v > 0 && isFinite(v)) newBudgets[c.id] = v;
    }
  }
  const recRecs = (obj && Array.isArray(obj.recurring) ? obj.recurring : []).map((r) => normalizeRecurring(r, merged)).filter(Boolean);
  const presetRecs = (obj && Array.isArray(obj.presets) ? obj.presets : []).map((r) => normalizePreset(r, merged)).filter(Boolean);

  const extra = [
    Object.keys(newBudgets).length && `งบประมาณ ${Object.keys(newBudgets).length} หมวด`,
    recRecs.length && `รายการประจำ ${recRecs.length} รายการ`,
    newCats.length && `หมวดหมู่ ${newCats.length} หมวด`,
    presetRecs.length && `ปุ่มลัด ${presetRecs.length} ปุ่ม`,
  ].filter(Boolean);
  if (!recs.length && !extra.length) return toast('ไม่มีรายการที่นำเข้าได้');
  const msg = `นำเข้า ${recs.length} รายการ (ใหม่ ${recs.length - updates}, ทับของเดิม ${updates})` +
    (skipped ? `, ข้าม ${skipped} รายการที่ข้อมูลไม่ถูกต้อง` : '') +
    (extra.length ? `\nและ ${extra.join(', ')}` : '') + '\n\nยืนยัน?';
  if (!confirm(msg)) return;

  if (newCats.length) {
    await run(CT, 'readwrite', (s) => { newCats.forEach((c) => s.put(c)); });
    cats = await run(CT, 'readonly', (s) => s.getAll());
    rebuildCats();
    await ensureVisible();
  }
  await run(TX, 'readwrite', (s) => { recs.forEach((r) => s.put(r)); });
  if (recRecs.length) {
    await run(RC, 'readwrite', (s) => { recRecs.forEach((r) => s.put(r)); });
    recurring = await run(RC, 'readonly', (s) => s.getAll());
  }
  if (presetRecs.length) {
    await run(PS, 'readwrite', (s) => { presetRecs.forEach((r) => s.put(r)); });
    presets = await run(PS, 'readonly', (s) => s.getAll());
  }
  for (const [category, amount] of Object.entries(newBudgets)) {
    await run(BG, 'readwrite', (s) => s.put({ category, amount }));
    budgets[category] = amount;
  }
  all = await run(TX, 'readonly', (s) => s.getAll());
  buildBudgetInputs();
  refreshBudgetInputs();
  renderCategories();
  renderPresets();
  renderRecurring();
  toast(`นำเข้าแล้ว ${recs.length} รายการ`);
}

// ---------- Add / edit sheet ----------
const sheet = $('sheet');

function drawCats(wrap, type, selected, onPick) {
  wrap.replaceChildren();
  const list = ALL_CATS.filter((x) => x.type === type && (!x.hidden || x.id === selected));
  const favs = list.filter((c) => c.fav);
  const rest = list.filter((c) => !c.fav);
  const addBtn = (c) => {
    const b = el('button', { type: 'button', className: 'cat' + (c.id === selected ? ' active' : '') },
      el('i', { textContent: c.icon }), document.createTextNode(c.name));
    b.addEventListener('click', () => onPick(c.id));
    wrap.append(b);
  };
  // มีทั้งหมวดที่ใช้บ่อยและหมวดอื่น ค่อยแสดงหัวข้อแยกกลุ่ม
  if (favs.length && rest.length) wrap.append(el('div', { className: 'cats-label', textContent: '⭐ ใช้บ่อย' }));
  favs.forEach(addBtn);
  if (favs.length && rest.length) wrap.append(el('div', { className: 'cats-label', textContent: 'หมวดอื่น' }));
  rest.forEach(addBtn);
}
function renderCats() {
  drawCats($('cats'), form.type, form.category, (id) => { form.category = id; renderCats(); });
}
function setType(type) {
  form.type = type;
  if (!pickable(form.category, type, !!form.id)) form.category = defaultCat(type);
  document.querySelectorAll('.seg button[data-type]').forEach((b) => b.classList.toggle('active', b.dataset.type === type));
  renderCats();
}
function lastCat(type) {
  try { return (JSON.parse(ls.get('lastCat') || '{}') || {})[type] || null; } catch { return null; }
}
function openSheet(t) {
  form = { id: t ? t.id : null, type: t ? t.type : 'expense', category: t ? t.category : null, createdAt: t ? t.createdAt : null };
  if (!t) {
    const lc = lastCat(form.type);
    form.category = lc && pickable(lc, form.type, false) ? lc : null;
  }
  $('sheetTitle').textContent = t ? 'แก้ไขรายการ' : 'เพิ่มรายการ';
  $('amount').value = t ? String(t.amount) : '';
  $('note').value = t ? t.note || '' : '';
  const today = new Date();
  $('date').value = t ? t.date : monthKey(today) === monthKey(viewMonth) ? toISO(today) : toISO(viewMonth);
  $('deleteBtn').hidden = !t;
  $('presetRow').hidden = !!t;
  $('scanRow').hidden = !!t;
  $('scanStatus').textContent = '';
  $('savePreset').checked = false;
  setType(form.type);
  sheet.showModal();
  if (!t) setTimeout(() => $('amount').focus(), 50);
}

// ---------- อ่านรายการจากภาพ/สลิป (OCR ทำงานในเบราว์เซอร์ ภาพไม่ถูกส่งออกไปไหน) ----------
// ตัวอ่าน Tesseract.js โหลดเมื่อกดใช้ครั้งแรกเท่านั้น (ล็อกเวอร์ชันและตรวจ SRI) ส่วนข้อมูลภาษาไทยโหลดจาก CDN แล้วแคชไว้ในเครื่อง
const TESS = {
  src: 'https://cdn.jsdelivr.net/npm/tesseract.js@5.1.1/dist/tesseract.min.js',
  integrity: 'sha384-GJqSu7vueQ9qN0E9yLPb3Wtpd7OrgK8KmYzC8T1IysG1bcvxvIO4qtYR/D3A991F',
  langPath: 'https://cdn.jsdelivr.net/npm/@tesseract.js-data/tha/4.0.0_best_int',
};
let tessLoading = null;
function loadTesseract() {
  if (window.Tesseract) return Promise.resolve(window.Tesseract);
  return (tessLoading ||= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = TESS.src; s.integrity = TESS.integrity; s.crossOrigin = 'anonymous';
    s.onload = () => resolve(window.Tesseract);
    s.onerror = () => { tessLoading = null; s.remove(); reject(new Error('load')); };
    document.head.append(s);
  }));
}
// ย่อภาพใหญ่ก่อนอ่าน (เร็วขึ้นมาก และยังพออ่านออก)
async function scaledImage(file, max = 1800) {
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, max / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}
async function scanImage(file) {
  const status = $('scanStatus');
  $('scanFile').disabled = true; $('scanBtn').classList.add('busy');
  try {
    status.textContent = 'กำลังโหลดตัวอ่านภาษาไทย (ครั้งแรกอาจใช้เวลาสักครู่)…';
    const T = await loadTesseract();
    const worker = await T.createWorker('tha', 1, {
      langPath: TESS.langPath,
      logger: (m) => { if (m.status === 'recognizing text') status.textContent = `กำลังอ่านภาพ… ${Math.round(m.progress * 100)}%`; },
    });
    let text;
    try { text = (await worker.recognize(await scaledImage(file))).data.text; } finally { await worker.terminate(); }
    const r = parseSlip(text);
    if (r.amount == null && !r.date) { status.textContent = 'อ่านไม่เจอยอดเงินหรือวันที่ ลองถ่ายให้ชัดขึ้นหรือกรอกเอง'; return; }
    if (r.type !== form.type) setType(r.type);
    if (r.amount != null) $('amount').value = String(r.amount);
    if (r.date) $('date').value = r.date;
    if (r.recipient && !$('note').value.trim()) $('note').value = (I18N.t('โอนให้') + ' ' + r.recipient).slice(0, 100);
    status.textContent = 'อ่านแล้ว ตรวจสอบความถูกต้องก่อนบันทึก';
  } catch (err) {
    console.error(err);
    status.textContent = 'อ่านภาพไม่สำเร็จ ตรวจอินเทอร์เน็ตแล้วลองใหม่ หรือกรอกเอง (' + ((err && (err.message || err.name)) || err) + ')';
  } finally {
    $('scanFile').disabled = false; $('scanBtn').classList.remove('busy');
  }
}
// ปุ่มเป็น <label for=scanFile> เปิดตัวเลือกรูปด้วยกลไกของเบราว์เซอร์เอง (เสถียรกว่าสั่ง click() ผ่านสคริปต์บน iOS)
$('scanFile').addEventListener('change', (e) => {
  const f = e.target.files[0];
  // ล้างค่าหลังอ่านเสร็จ (ไม่ล้างทันที เพราะบน iOS ไฟล์อาจใช้ไม่ได้ถ้าล้างก่อน) เพื่อให้เลือกรูปเดิมซ้ำได้
  if (f) scanImage(f).finally(() => { e.target.value = ''; });
});

// ---------- Events ----------
$('fab').addEventListener('click', () => openSheet(null));
$('closeBtn').addEventListener('click', () => sheet.close());
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
document.querySelectorAll('.seg button[data-type]').forEach((b) => b.addEventListener('click', () => {
  // สลับประเภทแล้วใช้หมวดที่ใช้ล่าสุดของประเภทนั้น
  const lc = lastCat(b.dataset.type);
  if (!form.id) form.category = lc && pickable(lc, b.dataset.type, false) ? lc : null;
  setType(b.dataset.type);
}));
document.querySelectorAll('#tabs button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

function shiftMonth(delta) {
  clearRange();
  viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + delta, 1);
  render();
}
$('prev').addEventListener('click', () => shiftMonth(-1));
$('next').addEventListener('click', () => shiftMonth(1));

// ทางลัดคีย์บอร์ด (เวอร์ชันเดสก์ท็อป): N = เพิ่มรายการ, / = ค้นหา, ← → = เปลี่ยนเดือน
document.addEventListener('keydown', (e) => {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return;
  const t = e.target;
  if (t && (['INPUT', 'TEXTAREA', 'SELECT'].includes(t.tagName) || t.isContentEditable)) return;
  if (document.querySelector('dialog[open]') || view === 'settings') return;
  if (e.key === 'n' && view === 'list') { e.preventDefault(); openSheet(null); }
  else if (e.key === '/' && view === 'list') { e.preventDefault(); $('search').focus(); }
  else if (e.key === 'ArrowLeft') shiftMonth(-1);
  else if (e.key === 'ArrowRight') shiftMonth(1);
});

// banner
$('bannerNow').addEventListener('click', exportJson);
$('bannerLater').addEventListener('click', () => {
  ls.set('backupSnoozeUntil', String(Date.now() + 3 * DAY));
  renderBanner();
});

// filters
$('search').addEventListener('input', (e) => { filter.q = e.target.value; render(); });
$('typeChips').addEventListener('click', (e) => {
  const b = e.target.closest('[data-f]');
  if (!b) return;
  filter.type = b.dataset.f;
  document.querySelectorAll('#typeChips [data-f]').forEach((x) => x.classList.toggle('active', x === b));
  render();
});
$('rangeToggle').addEventListener('click', () => {
  $('rangeBox').hidden = !$('rangeBox').hidden;
  $('rangeToggle').classList.toggle('active', !$('rangeBox').hidden);
});
function clearRange() {
  filter.from = filter.to = '';
  $('from').value = $('to').value = '';
}
$('from').addEventListener('change', (e) => { filter.from = e.target.value; render(); });
$('to').addEventListener('change', (e) => { filter.to = e.target.value; render(); });
$('rangeClear').addEventListener('click', () => { clearRange(); render(); });

// save / delete transaction
$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const amount = parseFloat($('amount').value.replace(/,/g, ''));
  if (!(amount > 0) || !isFinite(amount)) {
    toast('กรุณาใส่จำนวนเงินให้ถูกต้อง');
    $('amount').focus();
    return;
  }
  const wasNew = !form.id;
  const rec = {
    id: form.id || newId(),
    type: form.type,
    amount: Math.round(amount * 100) / 100,
    category: form.category,
    date: $('date').value,
    note: $('note').value.trim(),
    createdAt: form.createdAt || Date.now(),
  };
  await run(TX, 'readwrite', (s) => s.put(rec));
  const i = all.findIndex((t) => t.id === rec.id);
  if (i >= 0) all[i] = rec; else all.push(rec);

  // จำหมวดที่ใช้ล่าสุด
  let lc = {};
  try { lc = JSON.parse(ls.get('lastCat') || '{}') || {}; } catch { /* ignore */ }
  lc[rec.type] = rec.category;
  ls.set('lastCat', JSON.stringify(lc));

  let presetMsg = '';
  if (wasNew && $('savePreset').checked) {
    const dup = presets.some((p) => p.type === rec.type && p.amount === rec.amount && p.category === rec.category && (p.note || '') === rec.note);
    if (dup) presetMsg = ' (มีปุ่มลัดนี้แล้ว)';
    else if (presets.length >= 20) presetMsg = ' (ปุ่มลัดเต็ม 20 ปุ่ม)';
    else {
      const p = { id: newId(), type: rec.type, amount: rec.amount, category: rec.category, note: rec.note };
      await run(PS, 'readwrite', (s) => s.put(p));
      presets.push(p);
      presetMsg = ' และเพิ่มปุ่มลัดแล้ว';
    }
  }

  const [y, m] = rec.date.split('-').map(Number);
  viewMonth = new Date(y, m - 1, 1);
  clearRange();
  sheet.close();
  render();
  toast(budgetWarning(rec) || 'บันทึกแล้ว' + presetMsg);
});

$('deleteBtn').addEventListener('click', async () => {
  if (!form.id || !confirm('ลบรายการนี้?')) return;
  await run(TX, 'readwrite', (s) => s.delete(form.id));
  all = all.filter((t) => t.id !== form.id);
  sheet.close();
  render();
  toast('ลบแล้ว');
});

// categories
document.querySelectorAll('[data-addcat]').forEach((b) => b.addEventListener('click', () => openCatSheet(b.dataset.addcat, null)));
$('cClose').addEventListener('click', () => csheet.close());
csheet.addEventListener('click', (e) => { if (e.target === csheet) csheet.close(); });

$('cForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const name = $('cName').value.trim();
  const icon = $('cIcon').value.trim();
  if (!name || !icon) { toast('กรุณาใส่ไอคอนและชื่อหมวด'); return; }
  const existing = cats.find((c) => c.id === cform.id);
  const hidden = $('cHidden').checked;
  const othersVisible = cats.filter((c) => c.type === cform.type && !c.hidden && c.id !== cform.id).length;
  if (hidden && !othersVisible) { toast('ต้องมีหมวดที่แสดงอยู่อย่างน้อย 1 หมวด'); return; }
  if (cats.some((c) => c.type === cform.type && c.id !== cform.id && c.name === name) &&
      !confirm('มีหมวดชื่อนี้อยู่แล้ว ต้องการใช้ชื่อซ้ำหรือไม่?')) return;
  const rec = {
    id: existing ? existing.id : 'c-' + newId().replace(/-/g, '').slice(0, 12),
    type: cform.type, name: name.slice(0, 30), icon: icon.slice(0, 8), color: cform.color, hidden,
    fav: $('cFav').checked && !hidden,
    order: existing ? existing.order : Math.max(-1, ...cats.map((c) => c.order)) + 1,
  };
  await run(CT, 'readwrite', (s) => s.put(rec));
  const i = cats.findIndex((c) => c.id === rec.id);
  if (i >= 0) cats[i] = rec; else cats.push(rec);
  csheet.close();
  await afterCatChange();
  toast('บันทึกหมวดหมู่แล้ว');
});

$('cDelete').addEventListener('click', async () => {
  const id = cform.id;
  if (!id) return;
  const used = all.some((t) => t.category === id) || recurring.some((r) => r.category === id) || presets.some((p) => p.category === id);
  if (used) { toast('ลบไม่ได้ เพราะมีรายการใช้หมวดนี้อยู่ — ใช้ซ่อนแทนได้'); return; }
  if (!cats.some((c) => c.type === cform.type && !c.hidden && c.id !== id)) { toast('ต้องมีหมวดที่แสดงอยู่อย่างน้อย 1 หมวด'); return; }
  if (!confirm('ลบหมวดหมู่นี้?')) return;
  await run(CT, 'readwrite', (s) => s.delete(id));
  if (budgets[id]) { delete budgets[id]; await run(BG, 'readwrite', (s) => s.delete(id)); }
  cats = cats.filter((c) => c.id !== id);
  csheet.close();
  await afterCatChange();
  toast('ลบหมวดหมู่แล้ว');
});

// recurring
$('recAdd').addEventListener('click', () => openRecSheet(null));
$('rClose').addEventListener('click', () => rsheet.close());
rsheet.addEventListener('click', (e) => { if (e.target === rsheet) rsheet.close(); });
document.querySelectorAll('#rSeg button').forEach((b) => b.addEventListener('click', () => setRecType(b.dataset.rtype)));

$('rForm').addEventListener('submit', async (e) => {
  e.preventDefault();
  const amount = parseFloat($('rAmount').value.replace(/,/g, ''));
  const day = parseInt($('rDay').value, 10);
  if (!(amount > 0) || !isFinite(amount)) { toast('กรุณาใส่จำนวนเงินให้ถูกต้อง'); $('rAmount').focus(); return; }
  if (!(day >= 1 && day <= 31)) { toast('วันที่ต้องอยู่ระหว่าง 1–31'); $('rDay').focus(); return; }
  const existing = recurring.find((x) => x.id === rform.id);
  const startDate = existing ? existing.startDate : $('rStart').value;
  if (!existing && startDate < toISO(new Date()) &&
      !confirm('วันที่เริ่มเป็นวันที่ผ่านมาแล้ว ระบบจะสร้างรายการย้อนหลังให้ตั้งแต่วันที่เริ่ม ต้องการดำเนินการต่อ?')) return;
  const rec = {
    id: rform.id || newId(), type: rform.type, amount: Math.round(amount * 100) / 100,
    category: rform.category, day, startDate,
    lastMonth: existing ? existing.lastMonth : '', active: existing ? existing.active : true,
    note: $('rNote').value.trim(),
  };
  await run(RC, 'readwrite', (s) => s.put(rec));
  const i = recurring.findIndex((x) => x.id === rec.id);
  if (i >= 0) recurring[i] = rec; else recurring.push(rec);
  rsheet.close();
  const n = await generateRecurring();
  renderRecurring();
  render();
  toast(n ? `บันทึกแล้ว และเพิ่มรายการ ${n} รายการ` : 'บันทึกรายการประจำแล้ว');
});

$('rDelete').addEventListener('click', async () => {
  if (!rform.id || !confirm('ลบรายการประจำนี้?\n(รายการที่สร้างไปแล้วจะไม่ถูกลบ)')) return;
  await run(RC, 'readwrite', (s) => s.delete(rform.id));
  recurring = recurring.filter((x) => x.id !== rform.id);
  rsheet.close();
  renderRecurring();
  toast('ลบรายการประจำแล้ว');
});

// backup
$('exportJson').addEventListener('click', exportJson);
$('exportCsv').addEventListener('click', exportCsv);
$('importBtn').addEventListener('click', () => $('importFile').click());
$('importFile').addEventListener('change', async (e) => {
  const f = e.target.files[0];
  e.target.value = '';
  if (f) {
    try { await importJson(f); } catch (err) { console.error(err); toast('นำเข้าไม่สำเร็จ'); }
  }
});

// ---------- Sync adapter (ใช้โดย ../shared/sync.js) ----------
const SYNC_KEYS = { [TX]: 'id', [BG]: 'category', [RC]: 'id', [CT]: 'id', [PS]: 'id' };
let syncReady, syncFailed;
window.syncAdapter = {
  app: 'expense',
  fresh: false, // true = ข้อมูลในเครื่องเพิ่งถูกสร้างใหม่
  ready: new Promise((res, rej) => { syncReady = res; syncFailed = rej; }),
  busy: () => !!document.querySelector('dialog[open]') || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || ''),
  async read() {
    const m = new Map();
    for (const [store, key] of Object.entries(SYNC_KEYS)) {
      for (const r of await run(store, 'readonly', (s) => s.getAll())) m.set(store + ':' + r[key], r);
    }
    return m;
  },
  async apply(changes) {
    for (const store of Object.keys(SYNC_KEYS)) {
      const list = [...changes].filter(([k]) => k.startsWith(store + ':'));
      if (!list.length) continue;
      await run(store, 'readwrite', (s) => {
        for (const [k, v] of list) { if (v === null) s.delete(k.slice(store.length + 1)); else s.put(v); }
      });
    }
    await loadAll();
    await ensureVisible();
    await afterCatChange();
    renderPresets();
    renderRecurring();
  },
};
window.syncAdapter.ready.catch(() => {});

async function loadAll() {
  cats = await run(CT, 'readonly', (s) => s.getAll());
  rebuildCats();
  all = await run(TX, 'readonly', (s) => s.getAll());
  budgets = {};
  for (const b of await run(BG, 'readonly', (s) => s.getAll())) budgets[b.category] = b.amount;
  recurring = await run(RC, 'readonly', (s) => s.getAll());
  presets = await run(PS, 'readonly', (s) => s.getAll());
}

// ---------- Init ----------
(async function init() {
  try {
    db = await openDB();
    cats = await run(CT, 'readonly', (s) => s.getAll());
    if (!cats.length) {
      cats = freshCats();
      window.syncAdapter.fresh = true;
      await run(CT, 'readwrite', (s) => { cats.forEach((c) => s.put(c)); });
    } else {
      const seeded = Number(ls.get('catsSeedV')) || 1;
      if (seeded < SEED_VERSION) await addNewDefaults(seeded);
    }
    ls.set('catsSeedV', String(SEED_VERSION));
    await loadAll();
    await ensureVisible();
    if (!ls.get('firstUseAt')) ls.set('firstUseAt', String(all.length ? Math.min(...all.map((t) => t.createdAt || Date.now())) : Date.now()));
    const n = await generateRecurring();
    if (n) toast(`เพิ่มรายการประจำ ${n} รายการ`);
  } catch (err) {
    console.error(err);
    syncFailed(err);
    if (!cats.length) { cats = freshCats(); rebuildCats(); }
    toast('เปิดฐานข้อมูลไม่ได้');
  }
  buildBudgetInputs();
  render();
  syncReady();
  updateStorageInfo();
  // เปิดแอปค้างข้ามวัน: ตรวจรายการประจำอีกครั้งเมื่อกลับมาที่หน้าจอ
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !db) return;
    const n = await generateRecurring();
    if (n) { render(); toast(`เพิ่มรายการประจำ ${n} รายการ`); }
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
