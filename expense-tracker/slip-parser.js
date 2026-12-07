'use strict';
// แปลงข้อความที่ OCR อ่านจากสลิปธนาคาร/ใบเสร็จ เป็นรายการรายรับรายจ่าย
// อ่านแบบเดา: ยอดเงิน วันที่ ประเภท (รายรับ/รายจ่าย) และชื่อผู้รับ ผู้ใช้ต้องตรวจก่อนบันทึกเสมอ
(function () {
  const MONTHS = [
    ['ม.ค.', 'มกราคม', 'jan', 'january'], ['ก.พ.', 'กุมภาพันธ์', 'feb', 'february'], ['มี.ค.', 'มีนาคม', 'mar', 'march'],
    ['เม.ย.', 'เมษายน', 'apr', 'april'], ['พ.ค.', 'พฤษภาคม', 'may'], ['มิ.ย.', 'มิถุนายน', 'jun', 'june'],
    ['ก.ค.', 'กรกฎาคม', 'jul', 'july'], ['ส.ค.', 'สิงหาคม', 'aug', 'august'], ['ก.ย.', 'กันยายน', 'sep', 'sept', 'september'],
    ['ต.ค.', 'ตุลาคม', 'oct', 'october'], ['พ.ย.', 'พฤศจิกายน', 'nov', 'november'], ['ธ.ค.', 'ธันวาคม', 'dec', 'december'],
  ];
  // OCR มักทำจุดหาย/เพิ่ม จึงเทียบโดยตัดจุดและช่องว่างออก
  const strip = (s) => s.replace(/[.\s]/g, '').toLowerCase();
  const MONTH_MAP = new Map();
  MONTHS.forEach((names, i) => names.forEach((n) => MONTH_MAP.set(strip(n), i + 1)));
  const MONTH_RE = [...MONTH_MAP.keys()].sort((a, b) => b.length - a.length)
    .map((k) => [...k].map((c) => c.replace(/[\\^$*+?()|[\]{}]/g, '\\$&')).join('[\\s.]*')).join('|');

  // Tesseract ภาษาไทยชอบใส่ช่องว่างระหว่างตัวอักษร ("จ ำ น ว น") ต้องรวมกลับก่อน
  function normalize(text) {
    return String(text || '').replace(/\r/g, '').replace(/[ \t]+/g, ' ')
      .replace(/([฀-๿]) +(?=[฀-๿])/g, '$1')
      .replace(/([฀-๿]) +(?=[a-zA-Z0-9])/g, '$1 ')
      .replace(/ *\n */g, '\n');
  }
  const pad = (n) => String(n).padStart(2, '0');
  function year(y) {
    y = +y;
    if (y >= 2400) return y - 543;
    if (y >= 1000) return y;
    return y >= 50 ? 2500 + y - 543 : 2000 + y; // สลิปไทยมักเขียนปี พ.ศ. 2 หลัก เช่น 69
  }
  function iso(d, m, y) {
    d = +d; m = +m; y = year(y);
    if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 2000 && y <= 2100)) return null;
    const dt = new Date(Date.UTC(y, m - 1, d));
    return dt.getUTCMonth() === m - 1 ? `${y}-${pad(m)}-${pad(d)}` : null;
  }
  function findDate(s) {
    let m = s.match(new RegExp(`(\\d{1,2})\\s*(${MONTH_RE})[\\s.]*(\\d{2,4})`, 'i'));
    if (m) { const r = iso(m[1], MONTH_MAP.get(strip(m[2])), m[3]); if (r) return r; }
    m = s.match(/(\d{1,2})\s*[\/\-.]\s*(\d{1,2})\s*[\/\-.]\s*(\d{2,4})/);
    return m ? iso(m[1], m[2], m[3]) : null;
  }
  const money = (s) => { const n = parseFloat(String(s).replace(/,/g, '')); return Number.isFinite(n) ? n : null; };
  function findAmount(s) {
    // ลำดับความสำคัญ: ป้ายที่ระบุยอดโอน/ยอดชำระชัดเจน ก่อนป้ายรวมทั่วไป
    const labels = [/จำนวนเงิน|จำนวน|amount/i, /ยอดชำระ|ยอดเงิน|ยอดสุทธิ|รวมทั้งสิ้น|ยอดรวม|net\s*total|grand\s*total|total/i, /รวม/];
    for (const re of labels) {
      const g = new RegExp(`(?:${re.source})[^\\d\\n]{0,10}\\n?[^\\d\\n]{0,6}(\\d{1,3}(?:,\\d{3})*(?:\\.\\d{1,2})?|\\d+(?:\\.\\d{1,2})?)`, 'gi');
      for (const m of s.matchAll(g)) { const v = money(m[1]); if (v > 0) return v; }
    }
    // ไม่เจอป้าย: เลือกตัวเลขทศนิยม 2 ตำแหน่งตัวแรกที่มากกว่า 0
    for (const m of s.matchAll(/\d{1,3}(?:,\d{3})*\.\d{2}(?!\d)/g)) { const v = money(m[0]); if (v > 0) return v; }
    return null;
  }
  function findRecipient(s) {
    const m = s.match(/(?:ไปยัง|ผู้รับ|โอนไปที่|\bto\b)\s*[:：]?\s*\n?\s*([^\n\d]{3,40})/i);
    if (!m) return '';
    return m[1].replace(/[|_~=*]+/g, ' ').replace(/\s*บาท\s*$/, '').replace(/\s+/g, ' ').trim();
  }

  function parseSlip(text) {
    const s = normalize(text);
    const incomePat = /เงินเข้า|ได้รับเงิน|รับเงินโอน|received|deposit/i;
    const donePat = /โอนเงินสำเร็จ|ทำรายการสำเร็จ|โอนเงินแล้ว|transfer\s*successful/i;
    return {
      amount: findAmount(s),
      date: findDate(s),
      type: incomePat.test(s) && !donePat.test(s) ? 'income' : 'expense',
      // ชื่อมีเว้นวรรคจริง จึงลองอ่านจากข้อความดิบก่อน แล้วค่อยใช้ข้อความที่รวมช่องว่างแล้ว
      recipient: findRecipient(String(text || "").split(String.fromCharCode(13)).join("")) || findRecipient(s),
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { parseSlip, normalize };
  else window.parseSlip = parseSlip;
})();
