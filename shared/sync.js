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
// ใช้ชื่อ ไอคอน และสีธีมของแอปที่เปิดอยู่ จึงใช้ร่วมกันได้ทั้งสองแอป
let gate = null;
const G_LOGO = '<svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.6 1.2 9.1 3.6l6.8-6.8C35.9 2.4 30.4 0 24 0 14.6 0 6.5 5.4 2.6 13.2l7.9 6.1C12.4 13.6 17.7 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.6 3-2.3 5.5-4.8 7.2l7.7 6c4.5-4.2 6.9-10.3 6.9-17.7z"/><path fill="#FBBC05" d="M10.5 28.7a14.5 14.5 0 0 1 0-9.4l-7.9-6.1a24 24 0 0 0 0 21.6l7.9-6.1z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.7-6c-2.1 1.4-4.9 2.3-8.2 2.3-6.3 0-11.6-4.1-13.5-9.8l-7.9 6.1C6.5 42.6 14.6 48 24 48z"/></svg>';
function showGate() {
  if (gate && gate.isConnected) return;
  const theme = (document.querySelector('meta[name="theme-color"]') || {}).content || '#0f766e';
  const iconHref = (document.querySelector('link[rel="icon"]') || {}).href;
  const title = document.title || 'แอป';
  gate = document.createElement('div');
  gate.setAttribute('role', 'dialog');
  gate.setAttribute('aria-modal', 'true');
  gate.style.cssText = 'position:fixed;inset:0;z-index:99999;display:flex;align-items:center;justify-content:center;padding:20px;overflow:auto;font-family:system-ui,-apple-system,"Segoe UI","Noto Sans Thai",sans-serif;background:linear-gradient(160deg,' + theme + ',#0b1f2a)';
  const card = document.createElement('div');
  card.style.cssText = 'width:100%;max-width:380px;box-sizing:border-box;padding:32px 24px 24px;border-radius:20px;text-align:center;background:#fff;color:#1f2933;box-shadow:0 20px 60px rgba(0,0,0,.35)';
  const mk = (tag, css, text) => { const e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; };
  if (iconHref) {
    const img = mk('img', 'width:72px;height:72px;border-radius:18px;box-shadow:0 6px 18px rgba(0,0,0,.2)');
    img.src = iconHref; img.alt = '';
    card.append(img);
  }
  card.append(
    mk('h1', 'margin:16px 0 4px;font-size:24px', title),
    mk('p', 'margin:0 0 20px;color:#7b8794;font-size:14px', 'เข้าสู่ระบบเพื่อเริ่มใช้งาน'),
  );
  const list = mk('ul', 'list-style:none;margin:0 0 24px;padding:0;text-align:left;font-size:14px;line-height:1.9');
  for (const t of ['☁️ ข้อมูลสำรองไว้บนคลาวด์อัตโนมัติ', '🔄 ซิงก์ตรงกันทุกเครื่อง มือถือและคอมพิวเตอร์', '🔒 เห็นเฉพาะข้อมูลของบัญชีคุณเท่านั้น']) list.append(mk('li', '', t));
  const b = mk('button', 'display:flex;align-items:center;justify-content:center;gap:10px;width:100%;padding:12px 16px;font-size:16px;font-weight:600;font-family:inherit;color:#1f2933;background:#fff;border:1px solid #cbd2d9;border-radius:12px;cursor:pointer');
  b.type = 'button';
  b.innerHTML = G_LOGO + '<span>เข้าสู่ระบบด้วย Google</span>';
  const msg = mk('p', 'min-height:1.2em;margin:12px 0 0;color:#dc2626;font-size:13px');
  b.onclick = () => {
    msg.textContent = '';
    backend.signIn().catch((e) => {
      if (['auth/popup-closed-by-user', 'auth/cancelled-popup-request'].includes(e.code)) return;
      console.error('sync', e);
      msg.textContent = '⚠️ ' + (ERR[e.code] || 'เข้าสู่ระบบไม่สำเร็จ (' + (e.code || e.message) + ')');
    });
  };
  card.append(list, b, msg);
  const sw = I18N.switcher(false);
  sw.style.marginTop = '16px';
  card.append(sw);
  gate.append(card);
  document.body.append(gate);
}
function hideGate() { if (gate) { gate.remove(); gate = null; } }

// แถบบัญชีบนสุดของทุกหน้า: แสดงอีเมลที่ login อยู่ และปุ่มออกจากระบบ
let bar = null;
// แถบบัญชี: ปุ่มบนจอสัมผัส (pointer: coarse) สูงอย่างน้อย 44px
let barStyled = false;
function addBarStyle() {
  if (barStyled) return;
  barStyled = true;
  const st = document.createElement("style");
  st.textContent = ".acct-bar{display:flex;align-items:center;justify-content:space-between;gap:12px;padding:4px 12px;background:#0b1f2a;color:#cbd2d9;font-size:12px;font-family:system-ui,-apple-system,\"Segoe UI\",\"Noto Sans Thai\",sans-serif}" +
    ".acct-pill{flex:none;display:inline-flex;align-items:center;justify-content:center;padding:3px 10px;font:inherit;color:#fff;text-decoration:none;background:rgba(255,255,255,.15);border:0;border-radius:999px;cursor:pointer;touch-action:manipulation;-webkit-user-select:none;user-select:none}" +
    ".acct-pill:active{background:rgba(255,255,255,.3)}" +
    "@media (pointer:coarse){.acct-bar{padding:4px 12px;font-size:13px}.acct-pill{min-height:44px;padding:0 16px;font-size:14px}}";
  document.head.append(st);
}

function drawBar() {
  if (!user) { if (bar) { bar.remove(); bar = null; } return; }
  if (!bar || !bar.isConnected) {
    bar = document.createElement('div');
    bar.className = "acct-bar";
    addBarStyle();
    const who = document.createElement('span');
    who.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
    const out = document.createElement('button');
    out.type = 'button';
    out.textContent = 'ออกจากระบบ';
    out.className = "acct-pill";
    out.onclick = () => backend.signOut().catch((e) => setStatus('error', e));
    const right = document.createElement('span');
    right.style.cssText = 'flex:none;display:flex;align-items:center;gap:8px';
    right.append(I18N.switcher(true), out);
    // ลิงก์กลับหน้าหลัก (เมนูเลือกแอป) แสดงในทุกหน้ายกเว้นหน้าหลักเอง
    const left = document.createElement('span');
    left.style.cssText = 'min-width:0;display:flex;align-items:center;gap:10px';
    const homeUrl = new URL('../', import.meta.url);
    const onHome = location.pathname === homeUrl.pathname || location.pathname === homeUrl.pathname + 'index.html';
    if (!onHome) {
      const home = document.createElement('a');
      home.href = homeUrl.href;
      home.textContent = '🏠 หน้าหลัก';
      home.className = "acct-pill";
      left.append(home);
    }
    left.append(who);
    bar.who = who;
    bar.append(left, right);
    document.body.prepend(bar);
  }
  bar.who.textContent = '👤 ' + (user.email || user.displayName || 'เข้าสู่ระบบแล้ว');
}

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
    if (adapter) await adapter.ready;
    backend = await firebaseBackend();
  } catch (err) {
    setStatus(navigator.onLine ? 'error' : 'offline', err);
    return;
  }
  // หน้าที่ไม่มี adapter (เช่นหน้าแรก) ใช้เฉพาะการเข้าสู่ระบบ ไม่ซิงก์ข้อมูล
  sync = adapter ? createSync({ adapter, backend, meta, onStatus: setStatus }) : null;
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
    drawBar();
    if (u) { hideGate(); if (sync) sync.start(u.uid).catch((e) => setStatus('error', e)); else setStatus('ok'); }
    else { if (sync) sync.stop(); setStatus('out'); showGate(); }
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
