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

  // ---------- แบบ A: รูปแบบที่กำหนด (ดู data/TEMPLATE.md) ----------
  const CATS = ['เดินทาง', 'ที่พัก', 'ตั๋ว/แพ็กเกจ', 'ของใช้', 'สื่อสาร', 'กิน/ช้อปปิ้ง', 'อื่นๆ'];
  const col = (header, re) => header.findIndex((c) => re.test(c));
  const num = (s) => { const m = String(s || '').replace(/,/g, '').match(/\d+(?:\.\d+)?/); return m ? +m[0] : NaN; };
  const isoDate = (s) => { const m = String(s || '').match(/(\d{4})-(\d{1,2})-(\d{1,2})/); return m ? iso(+m[1], +m[2], +m[3]) : ''; };

  function parseStructured(lines, fileName) {
    // แบ่งเป็นส่วนตามหัวข้อ ## (ส่วนแรกคือหัวเรื่อง + ข้อมูลทริป)
    const sections = [{ title: '', lines: [] }];
    for (const l of lines) {
      const m = l.match(/^##\s+(.+)/);
      if (m) sections.push({ title: m[1].trim(), lines: [] });
      else sections.at(-1).lines.push(l);
    }
    const sec = (re) => sections.find((s) => s.title && re.test(s.title));
    const budget = sec(/งบประมาณ|budget/i), plan = sec(/แผน|plan|itinerary/i), notesSec = sec(/บันทึก|หมายเหตุ|notes/i);

    const meta = {};
    for (const l of sections[0].lines) {
      const m = l.match(/^\s*[-*]\s*\**([^:：*]+?)\**\s*[:：]\s*\**(.+?)\**\s*$/);
      if (m) meta[m[1].trim().toLowerCase()] = m[2].trim();
    }
    const get = (...keys) => { for (const k of keys) if (meta[k] !== undefined) return meta[k]; return ''; };

    const bt = findTables(budget.lines)[0];
    if (!bt) throw new Error('no-table');
    const h = bt.header;
    const iName = Math.max(0, col(h, /รายการ|ชื่อ|item|name/i)), iAmt = col(h, /จำนวนเงิน|amount|ราคา|price/i);
    const iCur = col(h, /สกุล|currency/i), iCat = col(h, /หมวด|category/i), iSt = col(h, /สถานะ|status/i), iNote = col(h, /หมายเหตุ|note/i);
    if (iAmt < 0) throw new Error('no-table');
    const items = [];
    for (const r of bt.rows) {
      const name = clean(r[iName] || ''), amount = num(r[iAmt]);
      if (!name || !(amount >= 0) || Number.isNaN(amount) || /^(รวม|total|sum)/i.test(name)) continue;
      const cur = /jpy|เยน|¥|円/i.test(r[iCur] || '') ? 'JPY' : 'THB';
      const cat = clean(r[iCat] || '');
      items.push({
        id: uid(), cat: CATS.includes(cat) ? cat : category(name + ' ' + cat), name: name.slice(0, 120), amount, cur,
        paid: /✅|^\s*(จ่ายแล้ว|ซื้อแล้ว|paid|yes|true|1)\s*$/i.test(r[iSt] || ''), note: clean(r[iNote] || '').slice(0, 200),
      });
    }
    if (!items.length) throw new Error('no-items');

    const planRows = [];
    const pt = plan && findTables(plan.lines)[0];
    if (pt) {
      const c = { d: col(pt.header, /วันที่|date/i), t: col(pt.header, /เวลา|time/i), a: col(pt.header, /กิจกรรม|activity|title/i), p: col(pt.header, /สถานที่|place/i), n: col(pt.header, /หมายเหตุ|note/i) };
      for (const r of pt.rows) {
        const title = clean(r[c.a] || '');
        if (title) planRows.push({ id: uid(), date: isoDate(r[c.d]), time: (r[c.t] || '').trim(), title, place: clean(r[c.p] || ''), note: clean(r[c.n] || '') });
      }
    }

    const range = get('วันที่', 'dates', 'date').match(/\d{4}-\d{1,2}-\d{1,2}/g) || [];
    const sumTHB = items.reduce((s, i) => s + i.amount * (i.cur === 'JPY' ? +get('เรท', 'rate') || 0.213 : 1), 0);
    const kind = get('ประเภท', 'type');
    const rate = num(get('เรท', 'rate'));
    const notes = (notesSec ? notesSec.lines : []).map((l) => l.replace(/\s+$/, '')).filter((l) => l.trim() && !/^---/.test(l.trim()))
      .map((l) => (/^\s*[-*]\s/.test(l) ? '- ' + clean(l.replace(/^\s*[-*]\s+/, '')) : clean(l))).join('\n');
    // ตัดช่วงวันที่ท้ายชื่อ (เช่น "ทริปโตเกียว 6–11 พ.ย. 2569") เพราะแอปแสดงวันที่แยกอยู่แล้ว
    const h1 = clean((lines.find((l) => /^#\s+/.test(l)) || '').replace(/^#\s+/, ''))
      .replace(new RegExp(`\\s*\\d{1,2}\\s*[-–]\\s*\\d{1,2}\\s*(?:${MONTH_RE})\\s*\\d{4}\\s*$`), '').trim();
    return {
      id: uid(),
      type: /ในประเทศ|dom/i.test(kind) ? 'dom' : /ต่างประเทศ|intl/i.test(kind) || items.some((i) => i.cur === 'JPY') ? 'intl' : 'dom',
      name: (h1 || fileName.replace(/\.[^.]+$/, '') || 'ทริปใหม่').slice(0, 60), dest: get('จุดหมาย', 'destination', 'dest'),
      start: isoDate(range[0]), end: isoDate(range[1] || range[0]),
      ceiling: num(get('เพดานงบ', 'เพดาน', 'ceiling')) || Math.round(sumTHB), rate: rate > 0 ? rate : 0.213,
      items, plan: planRows, notes,
    };
  }

  function parseTripMd(text, fileName = '') {
    const lines = text.replace(/\r\n?/g, '\n').replace(/<!--[\s\S]*?-->/g, '').split('\n');
    if (lines.some((l) => /^##\s+(งบประมาณ|budget)/i.test(l))) return parseStructured(lines, fileName);
    return parseFreeform(lines, fileName);
  }

  // ---------- แบบ B: ไฟล์อิสระ เดาจากตารางแรกที่มีคอลัมน์ "บาท" ----------
  function parseFreeform(lines, fileName) {
    const text = lines.join('\n');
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
