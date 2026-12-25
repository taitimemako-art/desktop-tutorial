// ที่เก็บข้อมูล: เปิดผ่าน claude.ai จะเก็บในพื้นที่ส่วนตัวของผู้ใช้ (ใช้ได้ทุกเครื่อง)
// เปิดไฟล์เองจะเก็บใน localStorage ของเบราว์เซอร์นั้น
(function (root) {
  const MF = root.MF, KEY = 'monfit:v1';
  const clone = (o) => JSON.parse(JSON.stringify(o));
  const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, +v)) : d);
  const isKey = (k) => /^\d{4}-\d\d-\d\d$/.test(k);
  const gainOf = (g = {}) => Object.fromEntries(['exp', ...MF.EL].map((k) => [k, num(g[k], 0, 1e4, 0)]));

  // ข้อมูลที่อ่านเข้ามา (รวมถึงไฟล์สำรอง) ต้องผ่านการตรวจก่อนใช้เสมอ
  function cleanMain(m) {
    if (!m || !m.profile || !m.mon) return null;
    const p = m.profile, x = m.mon, pick = (v, set, d) => (set.includes(v) ? v : d);
    const food = (f) => ({ name: String(f.name).slice(0, 60), unit: String(f.unit || '1 ที่').slice(0, 30), kcal: num(f.kcal, 0, 5000, 0), p: num(f.p, 0, 500, 0), c: num(f.c, 0, 900, 0), f: num(f.f, 0, 500, 0), cat: String(f.cat || 'custom'), tags: tagsOf(f.tags) });
    const today = MF.dateKey();
    return {
      v: 1,
      profile: { sex: pick(p.sex, ['m', 'f'], 'f'), age: num(p.age, 10, 100, 30), h: num(p.h, 100, 230, 165), w: num(p.w, 25, 300, 60), act: pick(p.act, ['sit', 'move', 'labor'], 'sit'), goal: pick(p.goal, ['lose', 'easy', 'keep', 'gain'], 'keep') },
      mon: { name: String(x.name || 'มอน').slice(0, 20), gen: num(x.gen, 1, 999, 1), form: MF.forms[x.form] ? x.form : 'egg', exp: num(x.exp, 0, 1e6, 0), stats: (({ exp, ...s }) => s)(gainOf(x.stats)), miss: num(x.miss, 0, 9, 0), born: isKey(x.born) ? x.born : today },
      book: Object.fromEntries(Object.entries(m.book || {}).filter(([k, v]) => MF.forms[k] && isKey(v))),
      lastDay: isKey(m.lastDay) ? m.lastDay : today,
      weights: (m.weights || []).filter((w) => isKey(w.d)).map((w) => ({ d: w.d, w: num(w.w, 25, 300, 60) })),
      custom: (m.custom || []).slice(0, 100).map(food), recent: (m.recent || []).slice(0, 12).map(String),
    };
  }
  const TAGS = ['pro', 'fruit', 'grain', 'veg', 'sweet', 'fried'];
  const tagsOf = (t) => (Array.isArray(t) ? t.filter((x) => TAGS.includes(x)) : []);
  function cleanDay(d) {
    if (!d || !isKey(d.date)) return null;
    return {
      date: d.date, water: num(d.water, 0, 30, 0), bonus: !!d.bonus, closed: !!d.closed,
      claimed: (d.claimed || []).filter((k) => MF.missions[k]),
      foods: (d.foods || []).map((f) => ({ id: String(f.id), at: String(f.at || ''), meal: ['breakfast', 'lunch', 'dinner', 'snack'].includes(f.meal) ? f.meal : 'snack', name: String(f.name).slice(0, 60), unit: String(f.unit || '').slice(0, 30), qty: num(f.qty, 0.1, 50, 1), kcal: num(f.kcal, 0, 20000, 0), p: num(f.p, 0, 2000, 0), c: num(f.c, 0, 4000, 0), f: num(f.f, 0, 2000, 0), cat: String(f.cat || 'custom'), tags: tagsOf(f.tags), gain: gainOf(f.gain) })),
      ex: (d.ex || []).map((x) => ({ id: String(x.id), at: String(x.at || ''), name: String(x.name).slice(0, 60), type: ['cardio', 'strength', 'calm'].includes(x.type) ? x.type : 'cardio', min: num(x.min, 1, 600, 1), kcal: num(x.kcal, 0, 20000, 0), gain: gainOf(x.gain) })),
    };
  }

  function Store({ onStatus, onRemote }) {
    let mode = 'local', col = null, mem = { main: null, days: {} };
    const dirty = new Map(), busy = new Set(); let timer = 0;

    const readLocal = () => { const o = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; return pack(o.main, Object.values(o.days || {})); };
    const pack = (main, days) => ({ main: cleanMain(main), days: Object.fromEntries(days.map(cleanDay).filter(Boolean).map((d) => [d.date, d])) });

    async function flush(id) {
      if (busy.has(id)) return; busy.add(id);
      let tries = 0;
      while (dirty.has(id)) {
        const data = dirty.get(id); dirty.delete(id);
        try { await col.doc(id).set(data); tries = 0; onStatus('ok'); }
        catch (err) {
          if (!dirty.has(id)) dirty.set(id, data);
          if (err && err.code === 'unavailable' && tries++ < 3) { await new Promise((r) => setTimeout(r, 800 * tries + Math.random() * 600)); continue; }
          onStatus(err && err.code === 'quota_exceeded' ? 'full' : 'unsaved'); break;
        }
      }
      busy.delete(id);
    }
    function saveLocal() {
      try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { onStatus('memory'); }
    }
    function put(id, obj) {
      const data = clone(obj);
      if (id === 'main') mem.main = data; else mem.days[data.date] = data;
      if (mode === 'local') return saveLocal();
      dirty.set(id, data); clearTimeout(timer); timer = setTimeout(() => [...dirty.keys()].forEach(flush), 250);
    }

    async function open() {
      const cl = root.claude;
      if (cl && cl.use) {
        const slow = setTimeout(() => onStatus('slow'), 10000);
        try {
          const [db, user] = await Promise.all([cl.use('db'), cl.use('user')]);
          const id = db && user && (await user.id());
          if (id) {
            mode = 'db'; col = db.collection('data/users/' + id);
            const got = await new Promise((ok, bad) => {
              let first = true;
              col.onSnapshot((snap) => {
                if (first) {
                  if (snap.metadata.fromCache) return; // รอข้อมูลจริง ไม่สร้างของใหม่ทับ
                  first = false;
                  const all = snap.docs.map((d) => [d.id, clone(d.data())]);
                  return ok(pack((all.find((a) => a[0] === 'main') || [])[1], all.filter((a) => a[0] !== 'main').map((a) => a[1])));
                }
                snap.docChanges().forEach((c) => {
                  if (c.type === 'removed' || c.doc.metadata.hasPendingWrites || dirty.has(c.doc.id) || busy.has(c.doc.id)) return;
                  const main = c.doc.id === 'main', v = (main ? cleanMain : cleanDay)(clone(c.doc.data()));
                  const cur = main ? mem.main : v && mem.days[v.date];
                  if (!v || JSON.stringify(v) === JSON.stringify(cur && (main ? cleanMain : cleanDay)(cur))) return;
                  if (main) mem.main = clone(v); else mem.days[v.date] = clone(v);
                  onRemote(main ? 'main' : 'day', v);
                });
              }, (err) => (first ? bad(err) : onStatus('lost')));
            });
            clearTimeout(slow); mem = clone(got); onStatus('ok'); return got;
          }
        } catch (err) { clearTimeout(slow); onStatus('failed'); throw err; }
        clearTimeout(slow); onStatus('device');
      }
      let got = { main: null, days: {} };
      try { got = readLocal(); } catch { onStatus('memory'); }
      mem = clone(got);
      addEventListener('storage', (ev) => { if (ev.key === KEY && ev.newValue) { mem = readLocal(); onRemote('all', clone(mem)); } });
      return got;
    }
    return {
      open, main: (m) => put('main', m), day: (d) => put('d-' + d.date, d),
      retry: () => [...dirty.keys()].forEach(flush), mode: () => mode,
      dump: () => JSON.stringify({ app: 'monfit', ...mem }),
      parse: (txt) => { const o = JSON.parse(txt); const r = pack(o.main, Object.values(o.days || {})); if (!r.main) throw new Error('bad'); return r; },
    };
  }
  Object.assign(MF, { Store, cleanMain, cleanDay });
})(globalThis);
