// เชื่อมแกนซิงก์เข้ากับ Firebase (Google login + Firestore) และแสดงสถานะในแอป
// แอปต้องตั้ง window.syncAdapter ไว้ก่อนสคริปต์นี้ทำงาน
import config from './firebase-config.js';
import { createSync } from './sync-core.js';

const SDK = 'https://www.gstatic.com/firebasejs/12.8.0/firebase-';
const adapter = window.syncAdapter;
const mounts = new Set();
let status = config ? 'loading' : 'unconfigured';
let detail = '';
let user = null, sync = null, backend = null;

const TEXT = {
  unconfigured: 'ยังไม่ได้ตั้งค่า Firebase',
  loading: 'กำลังเชื่อมต่อ…',
  offline: 'ออฟไลน์ — จะซิงก์เมื่อต่ออินเทอร์เน็ต',
  out: 'ยังไม่ได้เข้าสู่ระบบ ข้อมูลอยู่ในเครื่องนี้เท่านั้น',
  syncing: '🔄 กำลังซิงก์…',
  ok: '✅ ซิงก์แล้ว',
};
const ERR = {
  'permission-denied': 'ไม่มีสิทธิ์เข้าถึงข้อมูล ตรวจ Firestore Rules',
  'resource-exhausted': 'ใช้โควตาฟรีของวันนี้ครบแล้ว',
  'auth/unauthorized-domain': 'ยังไม่ได้เพิ่มโดเมนนี้ใน Firebase Authentication',
  'auth/popup-blocked': 'เบราว์เซอร์บล็อกหน้าต่างเข้าสู่ระบบ',
  'auth/operation-not-allowed': 'ยังไม่ได้เปิด Google login ใน Firebase',
};
function setStatus(s, err) {
  status = s;
  detail = '';
  if (s === 'error') {
    console.error('sync', err);
    detail = '⚠️ ' + (ERR[err && err.code] || 'ซิงก์ไม่สำเร็จ (' + ((err && (err.code || err.message)) || '?') + ')');
  }
  draw();
}
function draw() {
  for (const box of mounts) {
    if (!box.isConnected) { mounts.delete(box); continue; }
    const p = document.createElement('p');
    p.className = 'status muted';
    const online = navigator.onLine || status === 'unconfigured' || status === 'out';
    p.textContent = status === 'error' ? detail : online ? TEXT[status] : TEXT.offline;
    box.replaceChildren(p);
    if (user) {
      const who = document.createElement('p');
      who.className = 'status muted';
      who.textContent = user.email || '';
      box.append(who);
    }
    if (!backend) continue;
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'btn ghost';
    b.textContent = user ? 'ออกจากระบบ' : 'เข้าสู่ระบบด้วย Google';
    b.onclick = () => (user ? backend.signOut() : backend.signIn()).catch((e) => {
      if (!['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) setStatus('error', e);
    });
    box.append(b);
  }
}

// หน้าบังคับเข้าสู่ระบบ: แสดงเมื่อเชื่อมต่อ Firebase ได้แต่ยังไม่ได้ login
let gate = null;
function showGate() {
  if (gate && gate.isConnected) return;
  gate = document.createElement('div');
  gate.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:16px;padding:24px;text-align:center;background:#111;color:#fff;font-family:inherit';
  const h = document.createElement('h2');
  h.textContent = 'กรุณาเข้าสู่ระบบ';
  const p = document.createElement('p');
  p.textContent = 'เข้าสู่ระบบด้วย Google เพื่อใช้งานและซิงก์ข้อมูลข้ามเครื่อง';
  const msg = document.createElement('p');
  msg.style.color = '#f88';
  const b = document.createElement('button');
  b.type = 'button';
  b.textContent = 'เข้าสู่ระบบด้วย Google';
  b.style.cssText = 'padding:12px 24px;font-size:16px;border-radius:8px;border:0;cursor:pointer';
  b.onclick = () => backend.signIn().catch((e) => {
    if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) return;
    console.error('sync', e);
    msg.textContent = '⚠️ ' + (ERR[e.code] || 'เข้าสู่ระบบไม่สำเร็จ (' + (e.code || e.message) + ')');
  });
  gate.append(h, p, b, msg);
  document.body.append(gate);
}
function hideGate() { if (gate) { gate.remove(); gate = null; } }

// base/cursor ของการซิงก์ เก็บแยกจากข้อมูลแอป
const metaDB = () => new Promise((res, rej) => {
  const r = indexedDB.open('sync-meta', 1);
  r.onupgradeneeded = () => r.result.createObjectStore('kv');
  r.onsuccess = () => res(r.result);
  r.onerror = () => rej(r.error);
});
let mdb;
const metaRun = async (mode, fn) => {
  const d = await (mdb ||= metaDB());
  return new Promise((res, rej) => {
    const t = d.transaction('kv', mode);
    const q = fn(t.objectStore('kv'));
    t.oncomplete = () => res(q.result);
    t.onerror = t.onabort = () => rej(t.error);
  });
};
export const meta = {
  load: (k) => metaRun('readonly', (s) => s.get(k)),
  save: (k, v) => metaRun('readwrite', (s) => s.put(v, k)),
};

async function firebaseBackend() {
  const [A, U, F] = await Promise.all(['app', 'auth', 'firestore'].map((m) => import(`${SDK}${m}.js`)));
  const fb = A.initializeApp(config);
  const auth = U.getAuth(fb);
  const fs = F.getFirestore(fb);
  const col = (app, uid) => F.collection(fs, 'users', uid, app);
  return {
    onUser: (cb) => U.onAuthStateChanged(auth, cb),
    signIn: () => U.signInWithPopup(auth, new U.GoogleAuthProvider()),
    signOut: () => U.signOut(auth),
    subscribe(app, uid, cursor, onDocs, onError) {
      // เผื่อย้อนหลัง 5 นาที กันรายการที่บันทึกเกือบพร้อมกันตกหล่น (รับซ้ำได้ ไม่มีผล)
      const from = F.Timestamp.fromMillis(Math.max(0, cursor - 300000));
      return F.onSnapshot(F.query(col(app, uid), F.where('at', '>', from)), { includeMetadataChanges: true }, (snap) => {
        if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
        onDocs(snap.docs.map((d) => { const v = d.data(); return { key: v.key, data: v.data, at: v.at.toMillis() }; }));
      }, onError);
    },
    async push(app, uid, changes) {
      const list = [...changes];
      for (let i = 0; i < list.length; i += 400) {
        const batch = F.writeBatch(fs);
        for (const [key, data] of list.slice(i, i + 400)) {
          batch.set(F.doc(col(app, uid), encodeURIComponent(key)), { key, data, at: F.serverTimestamp() });
        }
        await batch.commit();
      }
    },
  };
}

async function connect() {
  if (!config || backend) return;
  try {
    await adapter.ready;
    backend = await firebaseBackend();
  } catch (err) {
    setStatus(navigator.onLine ? 'error' : 'offline', err);
    return;
  }
  sync = createSync({ adapter, backend, meta, onStatus: setStatus });
  backend.onUser((u) => {
    if (u) {
      const prev = localStorage.getItem('syncUid');
      if (prev && prev !== u.uid && !confirm('บัญชีนี้ไม่ใช่บัญชีที่เคยซิงก์กับเครื่องนี้ ข้อมูลในเครื่องจะถูกรวมเข้ากับบัญชีใหม่ ดำเนินการต่อ?')) {
        backend.signOut();
        return;
      }
      localStorage.setItem('syncUid', u.uid);
    }
    user = u;
    if (u) { hideGate(); sync.start(u.uid).catch((e) => setStatus('error', e)); }
    else { sync.stop(); setStatus('out'); showGate(); }
  });
}

window.AppSync = {
  mount(box) { mounts.add(box); draw(); },
  changed() { if (sync) sync.changed(); },
};
document.querySelectorAll('[data-sync]').forEach((b) => window.AppSync.mount(b));
addEventListener('online', () => { draw(); connect(); });
addEventListener('offline', draw);
connect();
