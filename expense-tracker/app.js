'use strict';

// ---------- Categories ----------
const CATEGORIES = {
  expense: [
    { id: 'food', name: 'อาหาร', icon: '🍜', color: '#f97316' },
    { id: 'transport', name: 'เดินทาง', icon: '🚌', color: '#3b82f6' },
    { id: 'shopping', name: 'ช้อปปิ้ง', icon: '🛍️', color: '#ec4899' },
    { id: 'bills', name: 'บิล/สาธารณูปโภค', icon: '💡', color: '#eab308' },
    { id: 'home', name: 'ที่พัก', icon: '🏠', color: '#8b5cf6' },
    { id: 'health', name: 'สุขภาพ', icon: '💊', color: '#10b981' },
    { id: 'fun', name: 'บันเทิง', icon: '🎮', color: '#06b6d4' },
    { id: 'other-e', name: 'อื่นๆ', icon: '📦', color: '#94a3b8' },
  ],
  income: [
    { id: 'salary', name: 'เงินเดือน', icon: '💼', color: '#15803d' },
    { id: 'bonus', name: 'โบนัส', icon: '🎁', color: '#16a34a' },
    { id: 'sale', name: 'ขายของ', icon: '🏷️', color: '#22c55e' },
    { id: 'other-i', name: 'อื่นๆ', icon: '💰', color: '#4ade80' },
  ],
};
const ALL_CATS = [...CATEGORIES.expense, ...CATEGORIES.income];
const findCat = (id) => ALL_CATS.find((c) => c.id === id) || { id, name: '?', icon: '❓', color: '#94a3b8' };
const isCatOfType = (id, type) => CATEGORIES[type].some((c) => c.id === id);

// ---------- Storage (IndexedDB) ----------
const DB_NAME = 'expense-tracker';
const TX = 'transactions';
const BG = 'budgets';
const RC = 'recurring';

function openDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(DB_NAME, 3);
    req.onupgradeneeded = () => {
      const d = req.result;
      if (!d.objectStoreNames.contains(TX)) d.createObjectStore(TX, { keyPath: 'id' });
      if (!d.objectStoreNames.contains(BG)) d.createObjectStore(BG, { keyPath: 'category' });
      if (!d.objectStoreNames.contains(RC)) d.createObjectStore(RC, { keyPath: 'id' });
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error);
  });
}
function run(store, mode, fn) {
  return new Promise((resolve, reject) => {
    const t = db.transaction(store, mode);
    const req = fn(t.objectStore(store));
    t.oncomplete = () => resolve(req && req.result);
    t.onerror = () => reject(t.error);
    t.onabort = () => reject(t.error);
  });
}

// ---------- Helpers ----------
const $ = (id) => document.getElementById(id);
const fmt = new Intl.NumberFormat('th-TH', { maximumFractionDigits: 2 });
const money = (n) => '฿' + fmt.format(n);
const pad = (n) => String(n).padStart(2, '0');
const toISO = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const monthKey = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}`;
const newId = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random());
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const SVG_NS = 'http://www.w3.org/2000/svg';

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
function toast(msg) {
  const t = $('toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toast.t);
  toast.t = setTimeout(() => t.classList.remove('show'), 2400);
}

// ---------- State ----------
let db;
let all = [];
let budgets = {}; // categoryId -> amount
let recurring = [];
let rform = { id: null, type: 'expense', category: null };
let viewMonth = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
let view = 'list';
let filter = { type: 'all', q: '', from: '', to: '' };
let form = { id: null, type: 'expense', category: null, createdAt: null };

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
  const shortDate = (s) => new Date(s + 'T00:00:00').toLocaleDateString('th-TH', { day: 'numeric', month: 'short', year: '2-digit' });
  $('monthLabel').textContent = rangeActive()
    ? `${filter.from ? shortDate(filter.from) : '…'} – ${filter.to ? shortDate(filter.to) : '…'}`
    : viewMonth.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
  const income = sum(scope, 'income');
  const expense = sum(scope, 'expense');
  $('sumIncome').textContent = money(income);
  $('sumExpense').textContent = money(expense);
  $('balance').textContent = money(income - expense);
}

// ---------- Render: list ----------
function renderList(scope) {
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
      el('span', { textContent: d.toLocaleDateString('th-TH', { weekday: 'short', day: 'numeric', month: 'short' }) }),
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
  // Donut + legend (expenses in current scope)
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
      legend.append(el('li', {},
        el('span', { className: 'dot' }),
        el('span', { className: 'lname', textContent: `${d.cat.icon} ${d.cat.name}` }),
        el('span', { className: 'lpct', textContent: Math.round((d.amount / total) * 100) + '%' }),
        el('b', { textContent: money(d.amount) })));
      legend.lastChild.firstChild.style.background = d.cat.color;
    }
  }

  // Daily bars (month mode only)
  $('dailyPanel').hidden = rangeActive();
  $('bars').replaceChildren(...(rangeActive() ? [] : [dailyBars(scope)]));

  // Budgets (always the viewed month)
  const mi = monthItems();
  const box = $('budgetBars');
  box.replaceChildren();
  const rows = CATEGORIES.expense.filter((c) => budgets[c.id] > 0);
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
  if (v === 'settings') { refreshBudgetInputs(); renderRecurring(); }
  render();
  window.scrollTo(0, 0);
}

// ---------- Budgets (settings) ----------
function buildBudgetInputs() {
  const box = $('budgetInputs');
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
  for (const c of CATEGORIES.expense) $('budget-' + c.id).value = budgets[c.id] ? String(budgets[c.id]) : '';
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
      // เปิดใหม่: เริ่มสร้างตั้งแต่เดือนหน้า ไม่ย้อนสร้างเดือนที่ข้ามไป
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
  if (!isCatOfType(rform.category, type)) rform.category = CATEGORIES[type][0].id;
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
  $('rStart').disabled = !!r; // วันเริ่มแก้ไม่ได้ เพื่อไม่ให้สร้างรายการซ้ำ/ย้อนหลังโดยไม่ตั้งใจ
  $('rDelete').hidden = !r;
  setRecType(rform.type);
  rsheet.showModal();
}

// ---------- Backup / restore ----------
function download(filename, mime, text) {
  const a = el('a', { href: URL.createObjectURL(new Blob([text], { type: mime })), download: filename });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
const stamp = () => toISO(new Date());

function exportJson() {
  const data = { app: 'expense-tracker', version: 2, exportedAt: new Date().toISOString(), transactions: all, budgets, recurring };
  download(`expense-backup-${stamp()}.json`, 'application/json', JSON.stringify(data, null, 2));
  toast('สำรองข้อมูลแล้ว');
}

function csvCell(v) {
  let s = String(v ?? '');
  if (/^[=+\-@\t\r]/.test(s)) s = "'" + s; // กัน formula injection ใน Excel
  return /[",\n\r]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
}
function exportCsv() {
  const rows = [['วันที่', 'ประเภท', 'หมวดหมู่', 'จำนวนเงิน', 'โน้ต']];
  for (const t of [...all].sort(byNewest)) rows.push([t.date, t.type === 'income' ? 'รายรับ' : 'รายจ่าย', findCat(t.category).name, t.amount, t.note || '']);
  const text = '﻿' + rows.map((r) => r.map(csvCell).join(',')).join('\r\n');
  download(`expense-${stamp()}.csv`, 'text/csv;charset=utf-8', text);
  toast('ส่งออก CSV แล้ว');
}

function normalizeTx(r) {
  if (!r || typeof r !== 'object') return null;
  const amount = Number(r.amount);
  if (typeof r.id !== 'string' || !r.id || r.id.length > 64) return null;
  if (r.type !== 'income' && r.type !== 'expense') return null;
  if (!(amount > 0) || !isFinite(amount)) return null;
  if (typeof r.date !== 'string' || !DATE_RE.test(r.date) || isNaN(new Date(r.date + 'T00:00:00'))) return null;
  if (!isCatOfType(r.category, r.type)) return null;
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

function normalizeRecurring(r) {
  if (!r || typeof r !== 'object') return null;
  const amount = Number(r.amount);
  const day = Number(r.day);
  if (typeof r.id !== 'string' || !r.id || r.id.length > 64) return null;
  if (r.type !== 'income' && r.type !== 'expense') return null;
  if (!(amount > 0) || !isFinite(amount)) return null;
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;
  if (typeof r.startDate !== 'string' || !DATE_RE.test(r.startDate) || isNaN(new Date(r.startDate + 'T00:00:00'))) return null;
  if (!isCatOfType(r.category, r.type)) return null;
  return {
    id: r.id, type: r.type, amount: Math.round(amount * 100) / 100, category: r.category, day,
    startDate: r.startDate,
    lastMonth: typeof r.lastMonth === 'string' && /^\d{4}-\d{2}$/.test(r.lastMonth) ? r.lastMonth : '',
    active: r.active !== false,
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
  const rawTx = Array.isArray(data) ? data : data && data.transactions;
  if (!Array.isArray(rawTx)) return toast('ไม่พบข้อมูลรายการในไฟล์');
  const recs = rawTx.map(normalizeTx).filter(Boolean);
  const skipped = rawTx.length - recs.length;
  const known = new Set(all.map((t) => t.id));
  const updates = recs.filter((r) => known.has(r.id)).length;
  const newBudgets = {};
  if (data && !Array.isArray(data) && data.budgets && typeof data.budgets === 'object') {
    for (const c of CATEGORIES.expense) {
      const v = Number(data.budgets[c.id]);
      if (v > 0 && isFinite(v)) newBudgets[c.id] = v;
    }
  }
  const recRaw = data && !Array.isArray(data) && Array.isArray(data.recurring) ? data.recurring : [];
  const recRecs = recRaw.map(normalizeRecurring).filter(Boolean);
  const msg = `นำเข้า ${recs.length} รายการ (ใหม่ ${recs.length - updates}, ทับของเดิม ${updates})` +
    (skipped ? `, ข้าม ${skipped} รายการที่ข้อมูลไม่ถูกต้อง` : '') +
    (Object.keys(newBudgets).length ? `\nและงบประมาณ ${Object.keys(newBudgets).length} หมวด` : '') +
    (recRecs.length ? `\nและรายการประจำ ${recRecs.length} รายการ` : '') + '\n\nยืนยัน?';
  if (!recs.length && !recRecs.length && !Object.keys(newBudgets).length) return toast('ไม่มีรายการที่นำเข้าได้');
  if (!confirm(msg)) return;

  await run(TX, 'readwrite', (s) => { recs.forEach((r) => s.put(r)); });
  if (recRecs.length) {
    await run(RC, 'readwrite', (s) => { recRecs.forEach((r) => s.put(r)); });
    recurring = await run(RC, 'readonly', (s) => s.getAll());
    renderRecurring();
  }
  for (const [category, amount] of Object.entries(newBudgets)) {
    await run(BG, 'readwrite', (s) => s.put({ category, amount }));
    budgets[category] = amount;
  }
  all = await run(TX, 'readonly', (s) => s.getAll());
  refreshBudgetInputs();
  toast(`นำเข้าแล้ว ${recs.length} รายการ`);
}

// ---------- Add / edit sheet ----------
const sheet = $('sheet');

function drawCats(wrap, type, selected, onPick) {
  wrap.replaceChildren();
  for (const c of CATEGORIES[type]) {
    const b = el('button', { type: 'button', className: 'cat' + (c.id === selected ? ' active' : '') },
      el('i', { textContent: c.icon }), document.createTextNode(c.name));
    b.addEventListener('click', () => onPick(c.id));
    wrap.append(b);
  }
}
function renderCats() {
  drawCats($('cats'), form.type, form.category, (id) => { form.category = id; renderCats(); });
}
function setType(type) {
  form.type = type;
  if (!isCatOfType(form.category, type)) form.category = CATEGORIES[type][0].id;
  document.querySelectorAll('.seg button').forEach((b) => b.classList.toggle('active', b.dataset.type === type));
  renderCats();
}
function openSheet(t) {
  form = { id: t ? t.id : null, type: t ? t.type : 'expense', category: t ? t.category : null, createdAt: t ? t.createdAt : null };
  $('sheetTitle').textContent = t ? 'แก้ไขรายการ' : 'เพิ่มรายการ';
  $('amount').value = t ? String(t.amount) : '';
  $('note').value = t ? t.note || '' : '';
  const today = new Date();
  $('date').value = t ? t.date : monthKey(today) === monthKey(viewMonth) ? toISO(today) : toISO(viewMonth);
  $('deleteBtn').hidden = !t;
  setType(form.type);
  sheet.showModal();
  if (!t) setTimeout(() => $('amount').focus(), 50);
}

// ---------- Events ----------
$('fab').addEventListener('click', () => openSheet(null));
$('closeBtn').addEventListener('click', () => sheet.close());
sheet.addEventListener('click', (e) => { if (e.target === sheet) sheet.close(); });
document.querySelectorAll('.seg button').forEach((b) => b.addEventListener('click', () => setType(b.dataset.type)));
document.querySelectorAll('#tabs button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

function shiftMonth(delta) {
  clearRange();
  viewMonth = new Date(viewMonth.getFullYear(), viewMonth.getMonth() + delta, 1);
  render();
}
$('prev').addEventListener('click', () => shiftMonth(-1));
$('next').addEventListener('click', () => shiftMonth(1));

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

// save / delete
$('form').addEventListener('submit', async (e) => {
  e.preventDefault();
  const amount = parseFloat($('amount').value.replace(/,/g, ''));
  if (!(amount > 0) || !isFinite(amount)) {
    toast('กรุณาใส่จำนวนเงินให้ถูกต้อง');
    $('amount').focus();
    return;
  }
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
  const [y, m] = rec.date.split('-').map(Number);
  viewMonth = new Date(y, m - 1, 1);
  clearRange();
  sheet.close();
  render();
  toast(budgetWarning(rec) || 'บันทึกแล้ว');
});

$('deleteBtn').addEventListener('click', async () => {
  if (!form.id || !confirm('ลบรายการนี้?')) return;
  await run(TX, 'readwrite', (s) => s.delete(form.id));
  all = all.filter((t) => t.id !== form.id);
  sheet.close();
  render();
  toast('ลบแล้ว');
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

// ---------- Init ----------
(async function init() {
  buildBudgetInputs();
  try {
    db = await openDB();
    all = await run(TX, 'readonly', (s) => s.getAll());
    for (const b of await run(BG, 'readonly', (s) => s.getAll())) budgets[b.category] = b.amount;
    recurring = await run(RC, 'readonly', (s) => s.getAll());
    const n = await generateRecurring();
    if (n) toast(`เพิ่มรายการประจำ ${n} รายการ`);
  } catch (err) {
    console.error(err);
    toast('เปิดฐานข้อมูลไม่ได้');
  }
  render();
  // เปิดแอปค้างข้ามวัน: ตรวจรายการประจำอีกครั้งเมื่อกลับมาที่หน้าจอ
  document.addEventListener('visibilitychange', async () => {
    if (document.visibilityState !== 'visible' || !db) return;
    const n = await generateRecurring();
    if (n) { render(); toast(`เพิ่มรายการประจำ ${n} รายการ`); }
  });
  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
