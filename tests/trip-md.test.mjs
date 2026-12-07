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
