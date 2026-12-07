'use strict';
// ข้อมูลเก็บใน localStorage ของเครื่องนี้ และซิงก์ข้ามเครื่องผ่าน ../shared/sync.js เมื่อเข้าสู่ระบบ
const KEY = 'trip-planner-v1';
const CATS = ['เดินทาง', 'ที่พัก', 'ตั๋ว/แพ็กเกจ', 'ของใช้', 'สื่อสาร', 'กิน/ช้อปปิ้ง', 'อื่นๆ'];
const uid = () => Math.random().toString(36).slice(2, 9);

// ---------- seed: ทริปโตเกียว (จาก data/tokyo-trip-budget-v2.md) ----------
function seedTokyo() {
  const it = (cat, name, amount, cur, paid, note = '') => ({ id: uid(), cat, name, amount, cur, paid, note });
  const p = (date, time, title, place, note) => ({ id: uid(), date, time, title, place, note });
  return {
    id: uid(), type: 'intl', name: 'โตเกียว', dest: 'Tokyo, Japan',
    start: '2026-11-06', end: '2026-11-11', ceiling: 50000, rate: 0.213, // ¥1 ≈ ฿0.213 (14 ต.ค. 69)
    items: [
      it('ตั๋ว/แพ็กเกจ', 'แพ็กเกจเที่ยวบิน ZIPAIR + โรงแรม + กระเป๋าโหลด + ประกัน + AirHelp (Trip.com)', 23749, 'THB', true, 'จอง 9 ก.ค. 69 · รวมภาษีสนามบิน ฿3,008.61 · เก็บเลขกรมธรรม์ไว้ในมือถือ'),
      it('สื่อสาร', 'eSIM ACT Japan 10GB / 5 วัน (Shopee)', 203, 'THB', true, 'ราคาเต็ม ฿558 · สั่งแล้ว ยังไม่แลกรับ'),
      it('ของใช้', 'กระเป๋าเดินทาง Kingsun 28"', 735, 'THB', true),
      it('ของใช้', 'หมอนรองคอ Bewell เมมโมรี่โฟม', 412, 'THB', true),
      it('ของใช้', 'เสื้อสเวตเตอร์ฮู้ด HeaSmile สีกรม M', 350, 'THB', true),
      it('ของใช้', 'กระเป๋าเป้ BAGSMART Blast 28L สีเขียว', 1228, 'THB', true),
      it('เดินทาง', 'Grab ไปสนามบิน BKK + น้ำ/ขนม', 700, 'THB', false, 'Grab ฿600 + น้ำ/ขนม ฿100'),
      it('เดินทาง', 'Skyliner ไป+กลับ', 5200, 'JPY', false, 'จ่ายเงินสดเยนที่เคาน์เตอร์ NRT'),
      it('เดินทาง', 'รถไฟในเมือง + บัตร Suica/PASMO', 3000, 'JPY', false, 'ค่ารถไฟ ~¥2,360 + มัดจำ ¥500 (คืนได้)'),
      it('เดินทาง', 'Grab กลับหลักสี่หลังลงเครื่อง (11 พ.ย. ดึก)', 600, 'THB', false),
      it('กิน/ช้อปปิ้ง', 'งบกิน + ช้อปปิ้ง + ของฝาก + จิปาถะ (ยืดหยุ่น)', 20270, 'THB', false, 'เงินสดเยนที่แลก ~¥40,000 · ที่เหลือใช้บัตรเครดิต · เผื่อค่ารูดบัตรต่างประเทศ ~2.5%'),
    ],
    plan: [
      p('2026-11-06', '', 'หลักสี่ → สนามบิน BKK (Grab)', 'BKK', 'ขึ้นเครื่อง ZIPAIR ช่วงค่ำ — เวลาบินจริงดูในใบจอง Trip.com'),
      p('2026-11-07', '', 'ถึง NRT · ซื้อ Suica/PASMO · Skyliner → Akihabara', 'NRT / Akihabara', 'เช็กอิน Anshin Oyado (แคปซูล 4 คืน)'),
      p('2026-11-07', '', 'Day 2 · โยโกฮาม่า', 'Yokohama', 'Akihabara↔Yokohama ~¥1,000'),
      p('2026-11-08', '', 'Day 3 · นากาโนะ', 'Nakano', 'Akihabara↔Nakano ~¥660'),
      p('2026-11-09', '', 'Day 4 · อิเคบุคุโระ / Tokyo Dome City', 'Ikebukuro', 'Akihabara↔Ikebukuro ~¥400'),
      p('2026-11-10', '', 'Day 5 · Tokyo Station (Chiikawa)', 'Tokyo Station', 'Akihabara↔Tokyo Station ~¥300'),
      p('2026-11-11', '', 'Skyliner → NRT · บินกลับ · Grab กลับหลักสี่ (ดึก)', 'NRT', ''),
    ],
    notes: [
      'ก่อนบิน: เช็กแอปกรุงศรีว่าเปิดใช้บัตรต่างประเทศ/วงเงินพอ และรู้ PIN',
      'แลกเยนที่ไทยก่อนบิน (เรทดีกว่า NRT) ตรวจเรทก่อนแลก',
      'Tax-free: ต้องมีพาสปอร์ต ซื้อรวมใบเสร็จร้านเดียว ≥ ¥5,000',
      'สำรอง: ATM 7-Eleven (7-Bank) มีค่าธรรมเนียม ไม่ควรพึ่งเป็นหลัก',
      'แผนรายวัน: ร่างจากไฟล์งบ (Day 2–5) — วัน/เวลาเป็นการประมาณ ยังไม่ได้นำเข้า tokyo-trip-plan-v2.md',
    ].join('\n'),
  };
}

// ---------- state ----------
let state = load();
let route = { trip: null, tab: 'budget' }; // trip = id ของทริปที่เปิดอยู่

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Array.isArray(s.trips)) {
      for (const t of s.trips) if (!t.plan) t.plan = t.name === 'โตเกียว' ? seedTokyo().plan : [];
      return s;
    }
  } catch (_) {}
  return { trips: [seedTokyo()] };
}
const save = () => { localStorage.setItem(KEY, JSON.stringify(state)); if (window.AppSync) window.AppSync.changed(); };
const getTrip = () => state.trips.find((t) => t.id === route.trip);

// ---------- helpers ----------
function h(tag, props = {}, ...kids) {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (k === 'class') el.className = v;
    else if (k.startsWith('on')) el.addEventListener(k.slice(2), v);
    else if (v !== false && v != null) el.setAttribute(k, v === true ? '' : v);
  }
  for (const kid of kids.flat()) if (kid != null && kid !== false) el.append(kid.nodeType ? kid : String(kid));
  return el;
}
const fmt = (n) => Math.round(n).toLocaleString(I18N.locale);
const thb = (item, t) => (item.cur === 'JPY' ? item.amount * t.rate : item.amount);
const fmtDate = (d) => (d ? new Date(d + 'T00:00').toLocaleDateString(I18N.locale, { day: 'numeric', month: 'short', year: '2-digit' }) : '');
function totals(t) {
  let paid = 0, plan = 0;
  for (const i of t.items) (i.paid ? (paid += thb(i, t)) : (plan += thb(i, t)));
  return { paid, plan, all: paid + plan, left: t.ceiling - paid - plan };
}
function bar(t) {
  const { paid, plan } = totals(t);
  const base = Math.max(t.ceiling, paid + plan) || 1;
  // เกินเพดาน = แดง, ใกล้เพดาน (≥90%) และทริปยังไม่จบ = เหลือง
  const use = t.ceiling > 0 ? (paid + plan) / t.ceiling : 0;
  const level = use > 1 ? ' over' : use >= 0.9 && tripStatus(t) !== 'done' ? ' warn' : '';
  return h('div', { class: 'bar' + level }, h('i', { class: 'paid', style: `width:${(paid / base) * 100}%` }), h('i', { class: 'plan', style: `width:${(plan / base) * 100}%` }));
}

// ---------- views ----------
function render() {
  const t = getTrip();
  const view = document.getElementById('view');
  view.replaceChildren();
  document.getElementById('back').hidden = !t;
  document.getElementById('title').textContent = t ? t.name : 'ทริปของฉัน';
  view.append(...(t ? tripView(t) : listView()));
}

// สถานะทริปจากวันที่: done = จบแล้ว, now = กำลังเดินทาง, soon = ยังไม่ถึงวันไป, '' = ไม่ระบุวัน
const todayStr = () => ymd(new Date());
function tripStatus(t) {
  const today = todayStr();
  if (t.end && today > t.end) return 'done';
  if (t.start && today < t.start) return 'soon';
  if (t.start && t.end) return 'now';
  return '';
}
function statusBadge(t) {
  const s = tripStatus(t);
  if (s === 'done') return h('span', { class: 'badge st done' }, 'จบแล้ว');
  if (s === 'now') return h('span', { class: 'badge st now' }, 'กำลังเดินทาง');
  if (s === 'soon') {
    const n = Math.round((new Date(t.start + 'T00:00') - new Date(todayStr() + 'T00:00')) / 864e5);
    return h('span', { class: 'badge st' }, n === 1 ? 'พรุ่งนี้' : `อีก ${n} วัน`);
  }
  return null;
}
// ทริปมี รายการสกุลเยนจริงหรือไม่ (ใช้ตัดสินว่าจะแสดงเรทเยน)
const hasYen = (t) => t.items.some((i) => i.cur === 'JPY');

function listView() {
  if (!state.trips.length) return [h('div', { class: 'empty' }, 'ยังไม่มีทริป กด + เพื่อเพิ่ม'), fab(() => editTrip())];
  const card = (t) => {
    const s = totals(t);
    return h('button', { class: 'card trip', onclick: () => { route.trip = t.id; route.tab = 'budget'; render(); } },
      h('h2', {}, t.name, h('span', { class: 'badge ' + (t.type === 'dom' ? 'dom' : '') }, t.type === 'dom' ? 'ในประเทศ' : 'ต่างประเทศ')),
      h('div', { class: 'muted' }, statusBadge(t), [t.dest, t.start && `${fmtDate(t.start)} – ${fmtDate(t.end)}`].filter(Boolean).join(' · ')),
      bar(t),
      h('div', { class: 'muted' }, `฿${fmt(s.paid)} จ่ายแล้ว · ฿${fmt(s.all)} / ฿${fmt(t.ceiling)}`));
  };
  // ทริปที่ยังไม่จบเรียงจากใกล้ถึงสุดก่อน ทริปที่จบแล้วเรียงจากล่าสุดก่อน
  const byStart = (a, b) => (a.start || '').localeCompare(b.start || '');
  const ahead = state.trips.filter((t) => tripStatus(t) !== 'done').sort(byStart);
  const done = state.trips.filter((t) => tripStatus(t) === 'done').sort((a, b) => byStart(b, a));
  const both = ahead.length > 0 && done.length > 0;
  return [
    both && h('h3', { class: 'group' }, 'ทริปที่กำลังจะมาถึง'), ...ahead.map(card),
    both && h('h3', { class: 'group' }, 'ทริปที่จบแล้ว'), ...done.map(card),
    fab(() => editTrip()),
  ].filter(Boolean);
}

function tabs() {
  const b = (id, txt) => h('button', { class: 'tab' + (route.tab === id ? ' on' : ''), onclick: () => { route.tab = id; render(); } }, txt);
  return h('div', { class: 'tabs' }, b('budget', 'งบประมาณ'), b('plan', 'แผนรายวัน'));
}

function tripView(t) {
  return [tabs(), ...(route.tab === 'plan' ? planView(t) : budgetView(t))];
}

function planView(t) {
  const days = new Set((t.plan || []).map((e) => e.date));
  if (t.start && t.end) for (let d = new Date(t.start + 'T00:00'), e = new Date(t.end + 'T00:00'); d <= e; d.setDate(d.getDate() + 1)) days.add(ymd(d));
  const out = [...days].sort().map((date) => {
    const list = (t.plan || []).filter((e) => e.date === date).sort((a, b) => (a.time || '99').localeCompare(b.time || '99'));
    const n = t.start ? Math.round((new Date(date + 'T00:00') - new Date(t.start + 'T00:00')) / 864e5) + 1 : null;
    return [h('h3', {}, (n ? `Day ${n} · ` : '') + (date ? new Date(date + 'T00:00').toLocaleDateString(I18N.locale, { weekday: 'short', day: 'numeric', month: 'short' }) : 'ไม่ระบุวัน')),
      h('div', { class: 'card' }, list.length ? list.map((e) => planRow(t, e)) : h('div', { class: 'muted' }, 'ยังไม่มีแผน — กด + เพื่อเพิ่ม'))];
  });
  return [...out.flat(), fab(() => editPlan(t))];
}
const ymd = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

function planRow(t, e) {
  return h('button', { class: 'item', onclick: () => editPlan(t, e) },
    h('span', { class: 'time' }, e.time || '—'),
    h('span', { class: 'grow' }, h('span', { class: 'name' }, e.title), h('span', { class: 'muted' }, [e.place, e.note].filter(Boolean).join(' · '))));
}

function editPlan(t, e) {
  const f = {
    date: field('วันที่', inp(e?.date || t.start, { type: 'date', required: true })),
    time: field('เวลา', inp(e?.time, { type: 'time' })),
    title: field('กิจกรรม', inp(e?.title, { required: true })),
    place: field('สถานที่', inp(e?.place)),
    note: field('หมายเหตุ', inp(e?.note)),
  };
  openForm(e ? 'แก้ไขแผน' : 'เพิ่มแผน', Object.values(f), () => {
    const v = { date: f.date.input.value, time: f.time.input.value, title: f.title.input.value.trim(), place: f.place.input.value.trim(), note: f.note.input.value.trim() };
    if (e) Object.assign(e, v); else t.plan.push({ id: uid(), ...v });
    save(); render();
  }, e && (() => { t.plan = t.plan.filter((x) => x !== e); save(); render(); }));
}

function budgetView(t) {
  const s = totals(t);
  const summary = h('div', { class: 'card summary' },
    h('div', { class: 'muted' }, [t.dest, t.start && `${fmtDate(t.start)} – ${fmtDate(t.end)}`].filter(Boolean).join(' · ')),
    bar(t),
    h('div', { class: 'stats' },
      h('div', {}, h('span', {}, 'จ่ายแล้ว'), h('strong', {}, '฿' + fmt(s.paid))),
      h('div', {}, h('span', {}, 'ประมาณการรวม'), h('strong', {}, '฿' + fmt(s.all))),
      h('div', {}, h('span', {}, s.left >= 0 ? 'เหลือในเพดาน' : 'เกินเพดาน'), h('strong', { class: s.left < 0 ? 'over' : '' }, '฿' + fmt(Math.abs(s.left))))),
    h('div', { class: 'muted', style: 'margin-top:10px' }, `เพดาน ฿${fmt(t.ceiling)}` + (t.type === 'intl' && hasYen(t) ? ` · ¥1 ≈ ฿${t.rate}` : '')));

  const group = (title, list) => list.length && [h('h3', {}, `${title} (${list.length})`), h('div', { class: 'card' }, list.map((i) => itemRow(t, i)))];
  const notes = h('div', {},
    h('h3', {}, 'บันทึก / เช็กลิสต์'),
    h('textarea', { onchange: (e) => { t.notes = e.target.value; save(); } }, t.notes || ''));
  const actions = h('div', { class: 'actions' },
    h('button', { class: 'btn ghost', onclick: () => editTrip(t) }, 'แก้ไขทริป'),
    h('button', { class: 'btn danger', onclick: () => { if (confirm(`ลบทริป "${t.name}" ?`)) { state.trips = state.trips.filter((x) => x !== t); route.trip = null; save(); render(); } } }, 'ลบทริป'));
  return [summary,
    group('ยังไม่จ่าย / ประมาณการ', t.items.filter((i) => !i.paid)),
    group('จ่ายแล้ว', t.items.filter((i) => i.paid)),
    notes, actions, fab(() => editItem(t))].flat().filter(Boolean);
}

function itemRow(t, i) {
  const sub = i.cur === 'JPY' ? `¥${fmt(i.amount)}` : '';
  return h('div', { class: 'item' },
    h('button', { class: 'chk' + (i.paid ? ' on' : ''), 'aria-label': 'สลับสถานะจ่ายแล้ว', onclick: () => { i.paid = !i.paid; save(); render(); } }),
    h('button', { class: 'grow item', style: 'border:0;padding:0', onclick: () => editItem(t, i) },
      h('span', { class: 'grow' }, h('span', { class: 'name' }, i.name), h('span', { class: 'muted' }, [i.cat, i.note].filter(Boolean).join(' · ')))),
    h('div', { class: 'amt' }, '฿' + fmt(thb(i, t)), sub && h('small', {}, sub)));
}

const fab = (fn) => h('button', { class: 'btn fab', 'aria-label': 'เพิ่ม', onclick: fn }, '+');

// ---------- dialogs ----------
const dlg = document.getElementById('dlg');
const form = document.getElementById('form');
function openForm(title, fields, onSave, onDelete) {
  form.replaceChildren(h('h2', { style: 'margin:0 0 4px;font-size:1.1rem' }, title), ...fields.map((f) => f.node),
    h('div', { class: 'actions' },
      onDelete && h('button', { type: 'button', class: 'btn danger', onclick: () => { dlg.close(); onDelete(); } }, 'ลบ'),
      h('button', { type: 'button', class: 'btn ghost', onclick: () => dlg.close() }, 'ยกเลิก'),
      h('button', { type: 'submit', class: 'btn' }, 'บันทึก')));
  form.onsubmit = (e) => { e.preventDefault(); onSave(); dlg.close(); };
  dlg.showModal();
}
function field(label, input) { return { node: h('div', {}, h('label', {}, label), input), input }; }
const inp = (v, o = {}) => h('input', { value: v ?? '', ...o });
const sel = (opts, v) => { const s = h('select', {}, opts.map(([val, txt]) => h('option', { value: val, selected: val === v }, txt))); return s; };

function editItem(t, i) {
  const f = {
    name: field('รายการ', inp(i?.name, { required: true })),
    amount: field('จำนวนเงิน', inp(i?.amount, { type: 'number', step: 'any', min: '0', required: true, inputmode: 'decimal' })),
    cur: field('สกุลเงิน', sel([['THB', 'บาท (฿)'], ['JPY', 'เยน (¥)']], i?.cur || 'THB')),
    cat: field('หมวด', sel(CATS.map((c) => [c, c]), i?.cat || CATS[0])),
    status: field('สถานะ', sel([['0', 'ยังไม่จ่าย / ประมาณการ'], ['1', 'จ่ายแล้ว']], i?.paid ? '1' : '0')),
    note: field('หมายเหตุ', inp(i?.note)),
  };
  openForm(i ? 'แก้ไขรายการ' : 'เพิ่มรายการ', Object.values(f), () => {
    const v = { name: f.name.input.value.trim(), amount: +f.amount.input.value, cur: f.cur.input.value, cat: f.cat.input.value, paid: f.status.input.value === '1', note: f.note.input.value.trim() };
    if (i) Object.assign(i, v); else t.items.push({ id: uid(), ...v });
    save(); render();
  }, i && (() => { t.items = t.items.filter((x) => x !== i); save(); render(); }));
}

function editTrip(t) {
  const f = {
    name: field('ชื่อทริป', inp(t?.name, { required: true })),
    dest: field('จุดหมาย', inp(t?.dest)),
    type: field('ประเภท', sel([['intl', 'ต่างประเทศ'], ['dom', 'ในประเทศ']], t?.type || 'intl')),
    start: field('วันไป', inp(t?.start, { type: 'date' })),
    end: field('วันกลับ', inp(t?.end, { type: 'date' })),
    ceiling: field('เพดานงบ (บาท)', inp(t?.ceiling ?? '', { type: 'number', min: '0', required: true, inputmode: 'numeric' })),
    rate: field('เรท ¥1 = ฿ (ต่างประเทศ)', inp(t?.rate ?? 0.213, { type: 'number', step: 'any', min: '0' })),
  };
  openForm(t ? 'แก้ไขทริป' : 'เพิ่มทริป', Object.values(f), () => {
    const v = { name: f.name.input.value.trim(), dest: f.dest.input.value.trim(), type: f.type.input.value, start: f.start.input.value, end: f.end.input.value, ceiling: +f.ceiling.input.value, rate: +f.rate.input.value || 0.213 };
    if (t) Object.assign(t, v); else { const n = { id: uid(), items: [], plan: [], notes: '', ...v }; state.trips.push(n); route.trip = n.id; }
    save(); render();
  });
}

// ---------- menu: backup / restore ----------
document.getElementById('back').onclick = () => { route.trip = null; render(); };
document.getElementById('menu').onclick = () => {
  const syncBox = h('div', {});
  openForm('ตั้งค่า', [
    { node: h('h3', {}, 'ซิงก์ข้ามเครื่อง') },
    { node: syncBox },
    { node: h('h3', {}, 'สำรองข้อมูล') },
    { node: h('div', { class: 'row' },
      h('button', { type: 'button', class: 'btn ghost', onclick: exportJson }, 'สำรองข้อมูล'),
      h('button', { type: 'button', class: 'btn ghost', onclick: () => document.getElementById('file').click() }, 'นำเข้า')) },
    { node: h('button', { type: 'button', class: 'btn ghost', onclick: () => document.getElementById('mdFile').click() }, 'นำเข้าทริปจาก Markdown (.md)') },
  ], () => {});
  if (window.AppSync) window.AppSync.mount(syncBox);
};
const fileInput = h('input', { type: 'file', id: 'file', accept: 'application/json', hidden: true, onchange: importJson });
document.body.append(fileInput);
const mdInput = h('input', { type: 'file', id: 'mdFile', accept: '.md,.markdown,.txt,text/markdown,text/plain', hidden: true, onchange: importMd });
document.body.append(mdInput);

function exportJson() {
  const a = h('a', { href: URL.createObjectURL(new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' })), download: `trip-backup-${new Date().toISOString().slice(0, 10)}.json` });
  a.click(); URL.revokeObjectURL(a.href);
}
function importJson(e) {
  const file = e.target.files[0]; if (!file) return;
  file.text().then((txt) => {
    const s = JSON.parse(txt);
    if (!Array.isArray(s.trips)) throw new Error('bad');
    if (!confirm('นำเข้าจะแทนที่ข้อมูลปัจจุบันทั้งหมด ดำเนินการต่อ?')) return;
    state = s; route.trip = null; save(); render(); dlg.close();
  }).catch(() => alert('ไฟล์ไม่ถูกต้อง')).finally(() => { e.target.value = ''; });
}

// เพิ่มทริปใหม่จากไฟล์ Markdown (ข้อมูลเดิมไม่ถูกแตะ) ดู md-import.js
function importMd(e) {
  const file = e.target.files[0]; if (!file) return;
  file.text().then((txt) => {
    const trip = parseTripMd(txt, file.name);
    if (!confirm(`เพิ่มทริป "${trip.name}" (${trip.items.length} รายการ) จากไฟล์ Markdown?`)) return;
    state.trips.push(trip); route.trip = trip.id; save(); render(); dlg.close();
  }).catch(() => alert('ไม่พบตารางงบประมาณในไฟล์ Markdown (ดูรูปแบบใน data/TEMPLATE.md)')).finally(() => { e.target.value = ''; });
}

// ---------- sync adapter ----------
function useState(s) {
  state = s;
  if (!getTrip()) route.trip = null;
  render();
}
window.syncAdapter = {
  app: 'trips',
  // ยังไม่เคยบันทึก = ทริปตัวอย่างยังไม่ใช่ข้อมูลของผู้ใช้ จึงไม่ส่งขึ้นคลาวด์
  fresh: localStorage.getItem(KEY) === null,
  busy: () => dlg.open || /^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName || ''),
  async read() {
    const raw = localStorage.getItem(KEY);
    if (raw === null) return this.fresh ? new Map() : null;
    return new Map(JSON.parse(raw).trips.map((t) => ['trip:' + t.id, t]));
  },
  async apply(changes) {
    const raw = localStorage.getItem(KEY);
    const trips = new Map((raw ? JSON.parse(raw).trips : []).map((t) => ['trip:' + t.id, t]));
    for (const [k, v] of changes) { if (v === null) trips.delete(k); else trips.set(k, v); }
    localStorage.setItem(KEY, JSON.stringify({ trips: [...trips.values()] }));
    useState(load());
  },
};
// อีกแท็บแก้ข้อมูล: โหลดใหม่ ไม่ให้แท็บนี้เขียนทับด้วยข้อมูลเก่า
addEventListener('storage', (e) => { if (e.key === KEY && e.newValue) useState(load()); });

render();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
