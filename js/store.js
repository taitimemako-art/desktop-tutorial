// ที่เก็บข้อมูล: เปิดผ่าน claude.ai จะเก็บในพื้นที่ส่วนตัวของผู้ใช้ (ใช้ได้ทุกเครื่อง)
// เปิดไฟล์เอง หรือเปิดลิงก์ที่แชร์โดยไม่มีสิทธิ์เขียน จะเก็บใน localStorage ของเบราว์เซอร์นั้น
(function (root) {
  const MF = root.MF, KEY = 'monfit:v1', USED = 'monfit:db';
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
      level: num(m.level, 1, 3, 1),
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
      workout: d.workout && MF.plans[d.workout.id] ? { id: d.workout.id, level: num(d.workout.level, 1, 3, 1) } : null,
      claimed: (d.claimed || []).filter((k) => MF.missions[k]),
      foods: (d.foods || []).map((f) => ({ id: String(f.id), at: String(f.at || ''), meal: ['breakfast', 'lunch', 'dinner', 'snack'].includes(f.meal) ? f.meal : 'snack', name: String(f.name).slice(0, 60), unit: String(f.unit || '').slice(0, 30), qty: num(f.qty, 0.1, 50, 1), kcal: num(f.kcal, 0, 20000, 0), p: num(f.p, 0, 2000, 0), c: num(f.c, 0, 4000, 0), f: num(f.f, 0, 2000, 0), cat: String(f.cat || 'custom'), tags: tagsOf(f.tags), gain: gainOf(f.gain) })),
      ex: (d.ex || []).map((x) => ({ id: String(x.id), at: String(x.at || ''), name: String(x.name).slice(0, 60), type: ['cardio', 'strength', 'calm'].includes(x.type) ? x.type : 'cardio', min: num(x.min, 1, 600, 1), kcal: num(x.kcal, 0, 20000, 0), gain: gainOf(x.gain) })),
    };
  }

  const cleanSkin = (s) => (!s || !MF.forms[s.form] ? null : {
    form: s.form, name: String(s.name || '').slice(0, 24),
    img: typeof s.img === 'string' && s.img.length < 220000 && /^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s.img) ? s.img : '',
  });
  // รหัสเอกสาร: main, d-<วันที่>, skin-<ร่าง>
  const kindOf = (id) => (id === 'main' ? 'main' : id.startsWith('skin-') ? 'skin' : 'day');
  const CLEAN = { main: (v) => cleanMain(v), day: (v) => cleanDay(v), skin: cleanSkin };

  function Store({ onStatus, onRemote }) {
    let mode = 'local', col = null, mem = { main: null, days: {}, skins: {} };
    const dirty = new Map(), busy = new Set(); let timer = 0, proven = false, skip = () => {};
    const flag = (k, v) => { try { if (v) localStorage.setItem(k, v); return localStorage.getItem(k); } catch { return null; } };
    // ย้ายมาเก็บในเบราว์เซอร์ เมื่อบัญชีนี้ไม่มีสิทธิ์เขียนฐานข้อมูล (เช่น เพื่อนที่ได้ลิงก์)
    function toLocal() { mode = 'local'; dirty.clear(); onStatus('device'); saveLocal(); listen(); }
    function listen() { addEventListener('storage', (ev) => { if (ev.key === KEY && ev.newValue) { mem = readLocal(); onRemote('all', clone(mem)); } }); }

    const readLocal = () => { const o = JSON.parse(localStorage.getItem(KEY) || 'null') || {}; return packAll(o); };
    const pack = (main, days, skins) => ({ main: cleanMain(main), days: Object.fromEntries(days.map(cleanDay).filter(Boolean).map((d) => [d.date, d])), skins: Object.fromEntries(skins.map(cleanSkin).filter(Boolean).map((s) => [s.form, s])) });
    const packAll = (o) => pack(o.main, Object.values(o.days || {}), Object.values(o.skins || {}));
    const slot = (kind, v) => (kind === 'main' ? mem.main : kind === 'skin' ? mem.skins[v.form] : mem.days[v.date]);
    const keep = (kind, v) => { if (kind === 'main') mem.main = v; else if (kind === 'skin') mem.skins[v.form] = v; else mem.days[v.date] = v; };

    async function flush(id) {
      if (busy.has(id)) return; busy.add(id);
      let tries = 0;
      while (dirty.has(id)) {
        const data = dirty.get(id); dirty.delete(id);
        try { await col.doc(id).set(data); if (mode !== 'db') break; tries = 0; proven = true; flag(USED, '1'); onStatus('ok'); }
        catch (err) {
          if (mode !== 'db') break;
          if (err && err.code === 'invalid_argument' && !proven) { toLocal(); break; }
          if (!dirty.has(id)) dirty.set(id, data);
          if (err && ['unavailable', 'resource_exhausted'].includes(err.code) && tries++ < 3) { await new Promise((r) => setTimeout(r, 800 * tries + Math.random() * 600)); continue; }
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
      keep(kindOf(id), data);
      if (mode === 'local') return saveLocal();
      dirty.set(id, data); clearTimeout(timer); timer = setTimeout(() => [...dirty.keys()].forEach(flush), 250);
    }

    async function open() {
      const cl = root.claude;
      if (cl && cl.use) {
        let slow = setTimeout(() => onStatus(flag(USED) ? 'slow' : 'choose'), 10000);
        try {
          const [db, user] = await Promise.race([Promise.all([cl.use('db'), cl.use('user')]), new Promise((r) => { skip = () => r([]); })]);
          const id = db && user && (await user.id()), may = id && user.can ? await user.can('data.write') : null;
          clearTimeout(slow);
          if (id && may !== false) {
            onStatus('ok'); slow = setTimeout(() => onStatus('slow'), 10000);
            mode = 'db'; col = db.collection('data/users/' + id);
            const got = await new Promise((ok, bad) => {
              let first = true;
              col.onSnapshot((snap) => {
                if (mode !== 'db') return;
                if (first) {
                  if (snap.metadata.fromCache) return; // รอข้อมูลจริง ไม่สร้างของใหม่ทับ
                  first = false;
                  const all = snap.docs.map((d) => [d.id, clone(d.data())]);
                  const by = (k) => all.filter((a) => kindOf(a[0]) === k).map((a) => a[1]);
                  return ok(pack(by('main')[0], by('day'), by('skin')));
                }
                snap.docChanges().forEach((c) => {
                  if (c.type === 'removed' || c.doc.metadata.hasPendingWrites || dirty.has(c.doc.id) || busy.has(c.doc.id)) return;
                  const kind = kindOf(c.doc.id), v = CLEAN[kind](clone(c.doc.data())), cur = v && slot(kind, v);
                  if (!v || JSON.stringify(v) === JSON.stringify(cur && CLEAN[kind](cur))) return;
                  keep(kind, clone(v)); onRemote(kind, v);
                });
              }, (err) => (first ? bad(err) : mode === 'db' && onStatus('lost')));
            });
            clearTimeout(slow); onStatus('ok');
            if (got.main) { proven = true; flag(USED, '1'); mem = clone(got); return got; }
            // ฐานข้อมูลว่างจริง แต่เคยเล่นในเบราว์เซอร์นี้: ใช้ของเดิมต่อ แล้วลองย้ายขึ้นบัญชี
            let here = null; try { here = readLocal(); } catch { /* ไม่มีของเดิม */ }
            if (!here || !here.main) { mem = clone(got); return got; }
            mem = clone(here); put('main', here.main);
            Object.values(here.days).forEach((d) => put('d-' + d.date, d)); Object.values(here.skins).forEach((s) => put('skin-' + s.form, s));
            return here;
          }
        } catch (err) { clearTimeout(slow); onStatus('failed'); throw err; }
        clearTimeout(slow); onStatus('device');
      }
      let got = { main: null, days: {}, skins: {} };
      try { got = readLocal(); } catch { onStatus('memory'); }
      mem = clone(got); listen();
      return got;
    }
    return {
      open, main: (m) => put('main', m), day: (d) => put('d-' + d.date, d), skin: (s) => put('skin-' + s.form, s), skinOf: (form) => mem.skins[form] || { form, name: '', img: '' }, skins: () => Object.values(mem.skins),
      useLocal: () => skip(), retry: () => [...dirty.keys()].forEach(flush), mode: () => mode,
      dump: () => JSON.stringify({ app: 'monfit', ...mem }),
      parse: (txt) => { const o = JSON.parse(txt); const r = packAll(o); if (!r.main) throw new Error('bad'); return r; },
    };
  }
  Object.assign(MF, { Store, cleanMain, cleanDay });
})(globalThis);
