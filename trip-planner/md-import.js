'use strict';
// แปลงไฟล์ Markdown (ตารางงบทริปแบบอิสระ) เป็นทริปของแอป
// ใช้ตารางแรกที่มีคอลัมน์ "บาท" เป็นรายการงบ ข้ามแถวสรุป ("รวม…") เพื่อไม่ให้นับซ้ำ
// ชื่อทริป/วันที่/เพดานงบ/เรทเยน อ่านจากหัวข้อและข้อความในไฟล์ ถ้าไม่พบใช้ค่าเริ่มต้น
(function () {
  const MONTHS = {
    'ม.ค.': 1, 'มกราคม': 1, 'ก.พ.': 2, 'กุมภาพันธ์': 2, 'มี.ค.': 3, 'มีนาคม': 3, 'เม.ย.': 4, 'เมษายน': 4,
    'พ.ค.': 5, 'พฤษภาคม': 5, 'มิ.ย.': 6, 'มิถุนายน': 6, 'ก.ค.': 7, 'กรกฎาคม': 7, 'ส.ค.': 8, 'สิงหาคม': 8,
    'ก.ย.': 9, 'กันยายน': 9, 'ต.ค.': 10, 'ตุลาคม': 10, 'พ.ย.': 11, 'พฤศจิกายน': 11, 'ธ.ค.': 12, 'ธันวาคม': 12,
  };
  const MONTH_RE = Object.keys(MONTHS).sort((a, b) => b.length - a.length).map((m) => m.replace(/\./g, '\\.')).join('|');
  const uid = () => Math.random().toString(36).slice(2, 9);
  // ตัด markdown และอิโมจิหน้าข้อความ
  const clean = (s) => s.replace(/\*\*|__|`/g, '').replace(/^[^\p{L}\p{N}"'(]+/u, '').trim();
  const iso = (y, m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const year = (y) => { y = +y; return y > 2400 ? y - 543 : y; };

  function cellsOf(line) {
    return line.trim().replace(/^\|/, '').replace(/\|$/, '').split('|').map((c) => c.trim());
  }
  function findTables(lines) {
    const tables = [];
    for (let i = 0; i < lines.length; i++) {
      if (!/^\s*\|/.test(lines[i]) || !/^\s*\|[\s:|-]+\|?\s*$/.test(lines[i + 1] || '')) continue;
      const t = { header: cellsOf(lines[i]), rows: [], end: i + 1 };
      let j = i + 2;
      while (j < lines.length && /^\s*\|/.test(lines[j])) { t.rows.push(cellsOf(lines[j])); j++; }
      t.end = j;
      tables.push(t);
      i = j;
    }
    return tables;
  }
  function category(name) {
    if (/ตั๋ว|เที่ยวบิน|แพ็กเกจ|flight/i.test(name)) return 'ตั๋ว/แพ็กเกจ';
    if (/esim|ซิม|sim\b|อินเทอร์เน็ต|wifi/i.test(name)) return 'สื่อสาร';
    if (/กิน|อาหาร|ช้อป|ของฝาก|ร้านอาหาร/.test(name)) return 'กิน/ช้อปปิ้ง';
    if (/กระเป๋า|หมอน|เสื้อ|ของใช้|รองเท้า/.test(name)) return 'ของใช้';
    if (/ที่พัก|โรงแรม|hotel|hostel/i.test(name)) return 'ที่พัก';
    if (/grab|แท็กซี่|taxi|skyliner|รถไฟ|suica|pasmo|เดินทาง|รถ/i.test(name)) return 'เดินทาง';
    return 'อื่นๆ';
  }
  function dates(text) {
    const head = text.split('\n').slice(0, 12).join('\n');
    let m = head.match(new RegExp(`(\\d{1,2})\\s*[-–]\\s*(\\d{1,2})\\s*(${MONTH_RE})\\s*(\\d{4})`));
    if (m) { const y = year(m[4]), mo = MONTHS[m[3]]; return [iso(y, mo, m[1]), iso(y, mo, m[2])]; }
    m = head.match(new RegExp(`(\\d{1,2})\\s*(${MONTH_RE})\\s*[-–]\\s*(\\d{1,2})\\s*(${MONTH_RE})\\s*(\\d{4})`));
    if (m) { const y = year(m[5]); return [iso(y, MONTHS[m[2]], m[1]), iso(y, MONTHS[m[4]], m[3])]; }
    return ['', ''];
  }

  function parseTripMd(text, fileName = '') {
    const lines = text.replace(/\r\n?/g, '\n').split('\n');
    const bahtCol = (t) => t.header.findIndex((c) => /บาท|฿|thb|baht/i.test(c));
    const table = findTables(lines).find((t) => bahtCol(t) >= 0 && t.rows.some((r) => /\d/.test(r[bahtCol(t)] || '')));
    if (!table) throw new Error('no-table');
    const ci = bahtCol(table);

    const items = [];
    for (const r of table.rows) {
      const name = clean(r[0] || '');
      const num = (r[ci] || '').replace(/,/g, '').match(/\d+(?:\.\d+)?/);
      if (!name || !num || /^(รวม|total|sum)/i.test(name)) continue;
      const rest = r.filter((_, k) => k !== 0 && k !== ci).join(' ');
      items.push({
        id: uid(), cat: category(name), name: name.slice(0, 120), amount: +num[0], cur: 'THB',
        paid: /✅|ซื้อแล้ว|จ่ายแล้ว|\bpaid\b/i.test(rest), note: clean(rest.replace(/✅/g, '')).slice(0, 200),
      });
    }
    if (!items.length) throw new Error('no-items');

    const h1 = (lines.find((l) => /^#\s+/.test(l)) || '').replace(/^#\s+/, '');
    const left = clean(h1).split(/\s[—–-]\s/)[0];
    const name = (left.replace(/^.*?ทริป/, '').trim() || left || fileName.replace(/\.[^.]+$/, '') || 'ทริปใหม่').slice(0, 60);
    const [start, end] = dates(text);
    const ceil = text.match(/เพดาน[^\d฿]*฿?\s*([\d,]+)/);
    const rate = text.match(/¥\s*1\s*[≈=~]+\s*฿\s*([\d.]+)/);
    const sum = items.reduce((s, i) => s + i.amount, 0);

    const notes = [];
    for (let k = table.end; k < lines.length && !/^(---|#)/.test(lines[k]); k++) {
      if (/^\s*[-*]\s+/.test(lines[k])) notes.push('- ' + clean(lines[k].replace(/^\s*[-*]\s+/, '')));
    }
    return {
      id: uid(), type: rate || /¥|เยน/.test(text) ? 'intl' : 'dom', name, dest: '', start, end,
      ceiling: ceil ? +ceil[1].replace(/,/g, '') : Math.round(sum), rate: rate ? +rate[1] : 0.213,
      items, plan: [], notes: notes.join('\n'),
    };
  }

  if (typeof module !== 'undefined' && module.exports) module.exports = { parseTripMd };
  else window.parseTripMd = parseTripMd;
})();
