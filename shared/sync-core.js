// แกนซิงก์แบบ local-first: แอปอ่านเขียนข้อมูลในเครื่องเหมือนเดิม
// แล้วเทียบสามทาง (ในเครื่อง / ค่าที่ซิงก์ล่าสุด = base / บนคลาวด์) เพื่อหาว่าฝั่งไหนเปลี่ยน
// ค่าใน Map เป็น JSON string, null = ถูกลบ

export function canon(v) {
  if (Array.isArray(v)) return '[' + v.map((x) => canon(x === undefined ? null : x)).join(',') + ']';
  if (v && typeof v === 'object') {
    return '{' + Object.keys(v).filter((k) => v[k] !== undefined).sort().map((k) => JSON.stringify(k) + ':' + canon(v[k])).join(',') + '}';
  }
  return JSON.stringify(v);
}

// คืนสิ่งที่ต้องเขียนลงเครื่อง และ base ใหม่ (ไม่แก้ base เดิม)
export function mergeRemote(local, base, docs) {
  const apply = new Map();
  const next = new Map(base);
  for (const { key, data: r } of docs) {
    const l = local.get(key) ?? null;
    const b = base.get(key); // undefined = เครื่องนี้ยังไม่เคยซิงก์รายการนี้
    if (r === b) continue; // คลาวด์ไม่ได้เปลี่ยน
    next.set(key, r);
    if (r === l) continue;
    // แก้ชนกัน: ค่าในเครื่องชนะ ยกเว้นเครื่องนี้ลบแต่อีกเครื่องแก้ไข (เก็บไว้ดีกว่าหาย)
    const keepLocal = b !== undefined && l !== b && l !== null;
    if (!keepLocal) apply.set(key, r);
  }
  return { apply, base: next };
}

export function localChanges(local, base) {
  const out = new Map();
  for (const [k, v] of local) if (base.get(k) !== v) out.set(k, v);
  for (const [k, b] of base) if (b !== null && !local.has(k)) out.set(k, null);
  return out;
}

// adapter: { app, fresh, read(): Map<key, object> | null, apply(Map<key, object|null>), busy() }
// backend: { subscribe(app, uid, cursor, onDocs, onError): unsubscribe, push(app, uid, Map) }
// meta:    { load(id), save(id, value) }
export function createSync({ adapter, backend, meta, onStatus = () => {}, delay = 1500, busyDelay = 1000 }) {
  let gen = 0, uid = null, unsub = null, base = new Map(), cursor = 0;
  let ready = false, running = false, again = false, timer = null;
  const queue = new Map();

  const readLocal = async () => {
    const m = await adapter.read();
    return m && new Map([...m].map(([k, v]) => [k, canon(v)]));
  };
  const persist = () => meta.save(`${adapter.app}:${uid}`, { base: [...base], cursor });
  const schedule = (ms) => { clearTimeout(timer); timer = setTimeout(cycle, ms); };

  async function cycle() {
    if (!uid || !ready) return;
    if (running) { again = true; return; }
    running = true;
    const g = gen;
    let taken = [];
    try {
      do {
        again = false;
        if (queue.size) {
          if (adapter.busy()) { schedule(busyDelay); return; } // กำลังกรอกฟอร์มอยู่ รอก่อน
          taken = [...queue.values()];
          queue.clear();
          const local = await readLocal();
          if (g !== gen) return;
          if (!local) throw new Error('local data unavailable');
          const m = mergeRemote(local, base, taken);
          if (m.apply.size) await adapter.apply(new Map([...m.apply].map(([k, v]) => [k, v === null ? null : JSON.parse(v)])));
          if (g !== gen) return;
          base = m.base;
          cursor = Math.max(cursor, ...taken.map((d) => d.at));
          taken = [];
          await persist();
        }
        const local = await readLocal();
        if (g !== gen) return;
        if (!local) throw new Error('local data unavailable');
        const ch = localChanges(local, base);
        if (ch.size) {
          onStatus('syncing');
          await backend.push(adapter.app, uid, ch);
          if (g !== gen) return;
          for (const [k, v] of ch) base.set(k, v);
          await persist();
        }
      } while (again || queue.size);
      onStatus('ok');
    } catch (err) {
      if (g !== gen) return;
      for (const d of taken) if (!queue.has(d.key)) queue.set(d.key, d);
      onStatus('error', err);
    } finally {
      if (g === gen) running = false;
    }
  }

  function stop() {
    gen++;
    if (unsub) unsub();
    unsub = null; uid = null; ready = false; running = false; again = false;
    queue.clear();
    clearTimeout(timer);
  }

  async function start(id) {
    stop();
    const g = gen;
    onStatus('syncing');
    const saved = await meta.load(`${adapter.app}:${id}`);
    if (g !== gen) return;
    // ข้อมูลในเครื่องเพิ่งถูกล้าง: ห้ามตีความว่าผู้ใช้ลบทุกอย่าง ให้ดึงจากคลาวด์ใหม่ทั้งหมด
    const use = saved && !adapter.fresh ? saved : { base: [], cursor: 0 };
    base = new Map(use.base);
    cursor = use.cursor;
    uid = id;
    unsub = backend.subscribe(adapter.app, id, cursor, (docs) => {
      if (g !== gen) return;
      for (const d of docs) queue.set(d.key, d);
      ready = true; // ต้องได้ข้อมูลจากคลาวด์ก่อน จึงเริ่มส่งของเครื่องนี้
      cycle();
    }, (err) => { if (g === gen) onStatus('error', err); });
  }

  return { start, stop, changed: () => { if (uid) schedule(delay); } };
}
