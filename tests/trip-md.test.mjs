import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
const { parseTripMd } = createRequire(import.meta.url)('../trip-planner/md-import.js');
const md = readFileSync(new URL('../trip-planner/data/tokyo-trip-budget-v2.md', import.meta.url), 'utf8');

test('อ่านไฟล์งบโตเกียวเป็นทริป', () => {
  const t = parseTripMd(md, 'x.md');
  assert.equal(t.name, 'โตเกียว');
  assert.equal(t.start, '2026-11-06');
  assert.equal(t.end, '2026-11-11');
  assert.equal(t.ceiling, 50000);
  assert.equal(t.rate, 0.213);
  assert.equal(t.type, 'intl');
});
test('รายการงบไม่นับแถวสรุปซ้ำ', () => {
  const t = parseTripMd(md);
  assert.equal(t.items.length, 11);
  assert.ok(!t.items.some((i) => /^รวม/.test(i.name)));
  assert.equal(t.items.filter((i) => i.paid).length, 6);
  assert.equal(t.items[0].amount, 23749);
  assert.equal(t.items[0].cat, 'ตั๋ว/แพ็กเกจ');
  assert.equal(t.items.find((i) => /Kingsun/.test(i.name)).cat, 'ของใช้');
  assert.equal(t.items.at(-1).amount, 20270);
});
test('ไม่มีตารางงบ = error', () => {
  assert.throws(() => parseTripMd('# สวัสดี\nไม่มีตาราง'), /no-table/);
});
test('ไฟล์เล็กๆ ที่เขียนเอง', () => {
  const t = parseTripMd('# ทริปเชียงใหม่\n\n| รายการ | บาท |\n|---|---|\n| ที่พัก 2 คืน | 2,400 |\n| **รวม** | **2,400** |\n', 'cm.md');
  assert.equal(t.name, 'เชียงใหม่');
  assert.equal(t.type, 'dom');
  assert.equal(t.items.length, 1);
  assert.equal(t.ceiling, 2400);
});

const summary = readFileSync(new URL('../trip-planner/data/tokyo-trip-summary.md', import.meta.url), 'utf8');
test('แบบ A: ไฟล์สรุปทริปละเอียด', () => {
  const t = parseTripMd(summary);
  assert.equal(t.name, 'โตเกียว');
  assert.equal(t.dest, 'Tokyo, Japan');
  assert.equal(t.start, '2026-11-06');
  assert.equal(t.end, '2026-11-11');
  assert.equal(t.ceiling, 75000);
  assert.equal(t.rate, 0.214);
  assert.equal(t.type, 'intl');
  assert.equal(t.items.length, 22);
  assert.ok(t.items.every((i) => i.paid));
  const thb = t.items.filter((i) => i.cur === 'THB').reduce((s, i) => s + i.amount, 0);
  const jpy = t.items.filter((i) => i.cur === 'JPY').reduce((s, i) => s + i.amount, 0);
  assert.equal(thb, 34063);
  assert.equal(jpy, 121180);
  assert.equal(t.plan.length, 14);
  assert.equal(t.plan[0].date, '2026-11-06');
  assert.ok(t.notes.split('\n').length >= 8);
});
test('แบบ A: ไฟล์ TEMPLATE นำเข้าได้ และไม่เอาคำอธิบายมาเป็นบันทึก', () => {
  const t = parseTripMd(readFileSync(new URL('../trip-planner/data/TEMPLATE.md', import.meta.url), 'utf8'));
  assert.equal(t.items.length, 2);
  assert.equal(t.items[0].paid, true);
  assert.equal(t.items[1].paid, false);
  assert.equal(t.items[1].cur, 'JPY');
  assert.equal(t.plan.length, 1);
  assert.ok(!/คำอธิบาย/.test(t.notes));
});

test('แบบ A: ทริป AFA Singapore', () => {
  const t = parseTripMd(readFileSync(new URL('../trip-planner/data/afasg26-singapore.md', import.meta.url), 'utf8'));
  assert.equal(t.name, 'AFA Singapore 2026');
  assert.equal(t.dest, 'Singapore');
  assert.equal(t.start, '2026-11-29');
  assert.equal(t.end, '2026-11-30');
  assert.equal(t.ceiling, 36270);
  assert.equal(t.items.length, 9);
  assert.equal(Math.round(t.items.reduce((s, i) => s + i.amount, 0) * 100) / 100, 36251.82);
  assert.equal(t.items.find((i) => /Bugis/.test(i.name)).cat, 'ที่พัก');
  assert.equal(t.plan.length, 15);
  assert.equal(t.plan.at(-1).date, '2026-11-30');
});

test('ตัดช่วงวันที่ท้ายชื่อทริป', () => {
  const t = parseTripMd('# ทริปโตเกียว 6–11 พ.ย. 2569\n\n## งบประมาณ\n\n| รายการ | จำนวนเงิน |\n|---|---|\n| ค่าตั๋ว | 100 |\n');
  assert.equal(t.name, 'ทริปโตเกียว');
});
