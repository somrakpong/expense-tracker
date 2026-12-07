import test from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const { parseSlip, normalize } = createRequire(import.meta.url)('../expense-tracker/slip-parser.js');

test('สลิปโอนเงินทั่วไป', () => {
  const r = parseSlip('โอนเงินสำเร็จ\n7 ธ.ค. 69 14:32 น.\nจาก นาย สมรัก พ.\nไปยัง นาง สมหญิง ใ.\nจำนวนเงิน 1,250.00 บาท\nค่าธรรมเนียม 0.00 บาท');
  assert.equal(r.amount, 1250);
  assert.equal(r.date, '2026-12-07');
  assert.equal(r.type, 'expense');
  assert.equal(r.recipient, 'นาง สมหญิง ใ.');
});
test('OCR ใส่ช่องว่างระหว่างตัวอักษรไทย', () => {
  const r = parseSlip('โ อ น เ ง ิ น ส ำ เ ร ็ จ\n07 ธ . ค . 2569\nจ ำ น ว น เ ง ิ น 350.50 บ า ท');
  assert.equal(r.amount, 350.5);
  assert.equal(r.date, '2026-12-07');
});
test('ยอดอยู่คนละบรรทัดกับป้าย และไม่เอาค่าธรรมเนียม 0.00', () => {
  const r = parseSlip('จำนวนเงิน\n99.00 บาท\nค่าธรรมเนียม 0.00');
  assert.equal(r.amount, 99);
});
test('วันที่แบบตัวเลขและภาษาอังกฤษ', () => {
  assert.equal(parseSlip('07/12/2569 Amount 10.00').date, '2026-12-07');
  assert.equal(parseSlip('07 Dec 2026 Amount 10.00').date, '2026-12-07');
  assert.equal(parseSlip('29 พฤศจิกายน 2569 จำนวนเงิน 1.00').date, '2026-11-29');
  assert.equal(parseSlip('วันที่ 31/02/2569 จำนวนเงิน 1.00').date, null);
});
test('ไม่มีป้าย ใช้ตัวเลขทศนิยมแรกที่ไม่ใช่ศูนย์', () => {
  assert.equal(parseSlip('ร้านกาแฟ\n0.00\n85.00\n').amount, 85);
});
test('รายรับ', () => {
  assert.equal(parseSlip('ได้รับเงินโอน จำนวนเงิน 500.00 บาท').type, 'income');
});
test('ใบเสร็จร้านค้า ใช้ยอดรวม', () => {
  assert.equal(parseSlip('7-Eleven\nรายการ A 20.00\nรวมทั้งสิ้น 45.00\nเงินสด 100.00').amount, 45);
});
test('อ่านไม่ได้เลย', () => {
  const r = parseSlip('xyz');
  assert.equal(r.amount, null);
  assert.equal(r.date, null);
  assert.equal(normalize('ก ข ค'), 'กขค');
});
