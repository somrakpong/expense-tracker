// node --test tests/
import test from 'node:test';
import assert from 'node:assert/strict';
import { createSync } from '../shared/sync-core.js';

const wait = (ms = 25) => new Promise((r) => setTimeout(r, ms));
function cloud() {
  const docs = new Map(), subs = new Set();
  let at = 0;
  const c = {
    docs, fail: false,
    subscribe(app, uid, cursor, cb) {
      const s = { cb, cursor };
      subs.add(s);
      setTimeout(() => cb([...docs.values()].filter((d) => d.at > cursor)));
      return () => subs.delete(s);
    },
    async push(app, uid, ch) {
      if (c.fail) throw new Error('down');
      for (const [key, data] of ch) docs.set(key, { key, data, at: ++at });
      for (const s of subs) setTimeout(() => s.cb([...docs.values()].filter((d) => d.at > s.cursor)));
    },
  };
  return c;
}
function device(backend, init = {}) {
  const d = { data: new Map(Object.entries(init)), kv: new Map(), busy: false, status: '', fresh: false };
  d.meta = { load: async (k) => structuredClone(d.kv.get(k)), save: async (k, v) => { d.kv.set(k, structuredClone(v)); } };
  d.boot = async () => {
    d.sync = createSync({
      adapter: {
        app: 'x', get fresh() { return d.fresh; }, busy: () => d.busy, read: async () => new Map(d.data),
        apply: async (ch) => { if (d.failApply) throw new Error('apply'); for (const [k, v] of ch) v === null ? d.data.delete(k) : d.data.set(k, v); },
      },
      backend, meta: d.meta, delay: 1, busyDelay: 5, onStatus: (s) => { d.status = s; },
    });
    await d.sync.start('u'); await wait();
  };
  d.set = (k, v) => { d.data.set(k, v); d.sync?.changed(); };
  d.del = (k) => { d.data.delete(k); d.sync?.changed(); };
  return d;
}
const pair = async (a = {}, b = {}) => {
  const c = cloud(), A = device(c, a), B = device(c, b);
  await A.boot(); await B.boot(); await wait();
  return { c, A, B };
};
const same = (A, B) => assert.deepEqual([...A.data].sort(), [...B.data].sort());

test('first sync merges both devices; cloud wins on same id', async () => {
  const { A, B } = await pair({ a: { n: 1 }, s: { n: 'A' } }, { b: { n: 2 }, s: { n: 'B' } });
  same(A, B); assert.equal(A.data.size, 3); assert.equal(B.data.get('s').n, 'A');
});
test('add, edit and delete propagate live both ways', async () => {
  const { A, B } = await pair({ a: { n: 1 } });
  B.set('a', { n: 2 }); A.set('z', { n: 9 }); await wait(); same(A, B); assert.equal(A.data.get('a').n, 2);
  A.del('a'); await wait(); same(A, B); assert.equal(B.data.has('a'), false);
});
test('offline edits sync after restart, deletes included', async () => {
  const { A, B } = await pair({ a: { n: 1 }, b: { n: 1 } });
  B.sync.stop(); B.sync = null; B.set('a', { n: 5 }); B.del('b'); A.set('c', { n: 3 }); await wait();
  await B.boot(); await wait(); same(A, B);
  assert.equal(A.data.get('a').n, 5); assert.equal(A.data.has('b'), false); assert.ok(B.data.has('c'));
});
test('edit beats delete on conflict', async () => {
  const { A, B } = await pair({ a: { n: 1 } });
  B.sync.stop(); B.sync = null; B.del('a'); A.set('a', { n: 7 }); await wait();
  await B.boot(); await wait(); same(A, B); assert.equal(B.data.get('a').n, 7);
});
test('conflicting edits converge', async () => {
  const { A, B } = await pair({ a: { n: 1 } });
  B.sync.stop(); B.sync = null; B.set('a', { n: 'B' }); A.set('a', { n: 'A' }); await wait();
  await B.boot(); await wait(); same(A, B);
});
test('wiped device restores from cloud instead of deleting everything', async () => {
  const { A, B } = await pair({ a: { n: 1 }, b: { n: 2 } });
  B.sync.stop(); B.data.clear(); B.fresh = true; await B.boot(); await wait();
  assert.equal(A.data.size, 2); same(A, B);
});
test('restoring a deleted record stays restored', async () => {
  const { A, B } = await pair({ a: { n: 1 } });
  A.del('a'); await wait(); B.set('a', { n: 1 }); await wait(); same(A, B); assert.ok(A.data.has('a'));
});
test('remote changes wait while a form is open', async () => {
  const { A, B } = await pair({ a: { n: 1 } });
  B.busy = true; A.set('a', { n: 2 }); await wait(); assert.equal(B.data.get('a').n, 1);
  B.busy = false; await wait(); assert.equal(B.data.get('a').n, 2);
});
test('failed push and failed apply lose nothing', async () => {
  const { c, A, B } = await pair({ a: { n: 1 } });
  c.fail = true; A.set('b', { n: 2 }); await wait(); assert.equal(A.status, 'error');
  c.fail = false; A.sync.changed(); await wait(); same(A, B);
  B.failApply = true; A.set('a', { n: 8 }); await wait(); B.failApply = false; B.sync.changed(); await wait();
  same(A, B); assert.equal(A.data.get('a').n, 8);
});
