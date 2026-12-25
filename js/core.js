// กติกาทั้งหมดของแอพ: คำนวณแคลอรี ภารกิจ และวิวัฒนาการ (ไม่ยุ่งกับหน้าจอ จึงทดสอบแยกได้)
(function (root) {
  const MF = (root.MF = root.MF || {});
  const EL = ['pow', 'spd', 'spr', 'swt'];
  const zero = () => ({ pow: 0, spd: 0, spr: 0, swt: 0 });
  const r1 = (n) => Math.round(n * 10) / 10;

  /* ---------- วันที่ (ตามเวลาเครื่อง) ---------- */
  const dateKey = (d = new Date()) =>
    `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  const parseKey = (k) => { const [y, m, d] = k.split('-').map(Number); return new Date(y, m - 1, d); };
  const addDays = (k, n) => { const d = parseKey(k); d.setDate(d.getDate() + n); return dateKey(d); };

  /* ---------- เป้าหมายพลังงาน ---------- */
  const ACT = { sit: 1.2, move: 1.35, labor: 1.5 };
  const GOAL = { lose: -500, easy: -300, keep: 0, gain: 300 };
  const bmi = (p) => p.w / (p.h / 100) ** 2;
  // Mifflin-St Jeor
  const bmr = (p) => 10 * p.w + 6.25 * p.h - 5 * p.age + (p.sex === 'm' ? 5 : -161);

  // เป้าหมายที่ใช้จริง: ไม่ให้ลดน้ำหนักถ้าอายุต่ำกว่า 18 หรือน้ำหนักต่ำกว่าเกณฑ์อยู่แล้ว
  function safeGoal(p) {
    const cut = GOAL[p.goal] < 0;
    if (cut && p.age < 18) return { goal: 'keep', why: 'อายุต่ำกว่า 18 ร่างกายยังต้องใช้พลังงานเพื่อเติบโต แอพจึงตั้งเป้าเป็นคงน้ำหนัก' };
    if (cut && bmi(p) < 18.5) return { goal: 'keep', why: 'BMI ต่ำกว่า 18.5 อยู่แล้ว แอพจึงตั้งเป้าเป็นคงน้ำหนัก' };
    return { goal: p.goal, why: '' };
  }

  function goals(p) {
    const base = bmr(p), tdee = base * ACT[p.act], safe = safeGoal(p);
    const floor = p.sex === 'm' ? 1500 : 1200;
    const want = tdee + GOAL[safe.goal];
    const kcal = Math.round(Math.max(want, safe.goal === 'keep' ? 0 : Math.min(floor, tdee)) / 10) * 10;
    const protein = Math.round(p.w * (safe.goal === 'keep' ? 1.2 : 1.6));
    const fat = Math.round((kcal * 0.28) / 9);
    const carb = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
    return { bmr: Math.round(base), tdee: Math.round(tdee), kcal, p: protein, c: carb, f: fat, water: 8, goal: safe.goal, why: safe.why, floored: want < kcal - 10 };
  }

  // พลังงานที่เผาเพิ่มจากการพัก (MET - 1) เพราะส่วนพักรวมอยู่ในเป้าแล้ว
  const burn = (met, kg, min) => Math.round(Math.max(0, met - 1) * kg * (min / 60));

  /* ---------- สิ่งที่มอนได้รับ ---------- */
  function foodGain(item, qty, nth) {
    const g = zero(), has = (t) => item.tags.includes(t);
    if (has('pro')) g.pow += (item.p * qty) / 8;
    if (has('fruit') || has('grain')) g.spd += 3 * qty;
    if (has('veg')) g.spr += 4 * qty;
    if (has('sweet')) g.swt += 4 * qty;
    if (has('fried')) g.swt += 3 * qty;
    EL.forEach((k) => (g[k] = r1(g[k])));
    return { exp: nth < 5 ? 5 : 0, ...g }; // ให้ EXP 5 รายการแรกของวัน กันการกดรัว
  }
  function exGain(ex, min, expToday) {
    const v = min * (0.3 + 0.04 * ex.met), g = zero();
    g[MF.exTypes.find((t) => t[0] === ex.type)[2]] = r1(v);
    return { exp: Math.min(Math.round(v * 1.5), Math.max(0, 90 - expToday)), ...g };
  }

  /* ---------- สถานะ ---------- */
  const newDay = (date) => ({ date, foods: [], ex: [], water: 0, claimed: [], bonus: false, closed: false, workout: null });
  const newMon = (name, gen = 1, date = dateKey()) => ({ name, gen, form: 'egg', exp: 0, stats: zero(), miss: 0, born: date });
  const newMain = (profile, name, date = dateKey()) => ({
    v: 1, profile, mon: newMon(name, 1, date), book: { egg: date }, lastDay: date,
    level: 1, weights: [{ d: date, w: profile.w }], custom: [], recent: [],
  });

  function apply(mon, gain, sign = 1) {
    mon.exp = Math.max(0, mon.exp + sign * (gain.exp || 0));
    EL.forEach((k) => (mon.stats[k] = Math.max(0, r1(mon.stats[k] + sign * (gain[k] || 0)))));
  }

  function totals(day) {
    const t = { kcal: 0, p: 0, c: 0, f: 0, burn: 0, min: 0, cardio: 0, strength: 0, calm: 0, veg: 0, fruit: 0, junk: 0, sweet: 0, meals: 0, water: day.water, n: day.foods.length, exExp: 0 };
    const main = new Set();
    for (const x of day.foods) {
      t.kcal += x.kcal; t.p += x.p; t.c += x.c; t.f += x.f;
      if (x.tags.includes('veg')) t.veg += x.qty;
      if (x.tags.includes('fruit')) t.fruit += x.qty;
      if (x.tags.includes('sweet')) t.sweet++;
      if (x.tags.includes('sweet') || x.tags.includes('fried')) t.junk++;
      if (x.meal !== 'snack') main.add(x.meal);
    }
    for (const x of day.ex) { t.burn += x.kcal; t.min += x.min; t[x.type] += x.min; t.exExp += x.gain.exp; }
    t.meals = main.size;
    return t;
  }

  /* ---------- ภารกิจประจำวัน ---------- */
  const missions = {
    meals: { icon: 'bowl', name: 'บันทึกครบ 3 มื้อหลัก', exp: 15, el: 'spr', unit: 'มื้อ', need: () => 3, val: (t) => t.meals },
    move: { icon: 'shoe', name: 'ขยับร่างกาย 20 นาที', exp: 20, el: 'spd', unit: 'นาที', need: () => 20, val: (t) => t.min },
    water: { icon: 'cup', name: 'ดื่มน้ำ 8 แก้ว', exp: 15, el: 'spr', unit: 'แก้ว', need: () => 8, val: (t) => t.water },
    veg: { icon: 'leaf', name: 'กินผัก 2 จาน', exp: 15, el: 'spr', unit: 'จาน', need: () => 2, val: (t) => t.veg },
    fruit: { icon: 'apple', name: 'กินผลไม้ 1 อย่าง', exp: 10, el: 'spd', unit: 'อย่าง', need: () => 1, val: (t) => t.fruit },
    protein: { icon: 'meat', name: 'โปรตีนถึง 80% ของเป้า', exp: 20, el: 'pow', unit: 'ก.', need: (g) => Math.round(g.p * 0.8), val: (t) => Math.round(t.p) },
    burn: { icon: 'flame', name: 'เผาผลาญ 150 kcal', exp: 20, el: 'pow', unit: 'kcal', need: () => 150, val: (t) => t.burn },
    cardio: { icon: 'shoe', name: 'คาร์ดิโอ 15 นาที', exp: 15, el: 'spd', unit: 'นาที', need: () => 15, val: (t) => t.cardio },
    strength: { icon: 'bell', name: 'เสริมแรง 15 นาที', exp: 15, el: 'pow', unit: 'นาที', need: () => 15, val: (t) => t.strength },
    calm: { icon: 'lotus', name: 'ยืดเหยียดหรือโยคะ 10 นาที', exp: 15, el: 'spr', unit: 'นาที', need: () => 10, val: (t) => t.calm },
    nosweet: { icon: 'cake', name: 'ครบ 3 มื้อโดยไม่มีของหวาน', exp: 20, el: 'spr', unit: 'มื้อ', need: () => 3, val: (t) => (t.sweet ? 0 : t.meals) },
  };
  function missionIds(date) {
    // สุ่มแบบกำหนดจากวันที่ ทุกเครื่องจึงเห็นชุดเดียวกัน
    let s = 7;
    for (const ch of date) s = (s * 31 + ch.charCodeAt(0)) >>> 0;
    const rnd = () => { s = (s + 0x6d2b79f5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
    const pool = Object.keys(missions).filter((k) => k !== 'meals' && k !== 'move'), out = ['meals', 'move'];
    while (out.length < 5) out.push(pool.splice(Math.floor(rnd() * pool.length), 1)[0]);
    return out;
  }
  function missionList(day, g) {
    const t = totals(day);
    return missionIds(day.date).map((id) => {
      const m = missions[id], need = m.need(g), val = m.val(t);
      return { id, ...m, need, val: Math.min(val, need), done: val >= need, claimed: day.claimed.includes(id) };
    });
  }
  const missionGain = (m) => ({ ...zero(), exp: m.exp, [m.el]: 4 });

  /* ---------- วิวัฒนาการ ---------- */
  const stageOf = (mon) => MF.forms[mon.form].stage;
  const needOf = (mon) => MF.need[stageOf(mon)];
  const canEvolve = (mon) => mon.exp >= needOf(mon);
  function shares(stats) {
    const sum = EL.reduce((a, k) => a + stats[k], 0);
    return Object.fromEntries(EL.map((k) => [k, sum ? stats[k] / sum : 0]));
  }
  const leading = (stats) => EL.reduce((a, k) => (stats[k] > stats[a] ? k : a), 'pow');
  const balanced = (mon) => {
    const s = shares(mon.stats);
    return s.pow >= 0.2 && s.spd >= 0.2 && s.spr >= 0.2 && s.swt <= 0.2 && mon.miss <= 2;
  };
  function nextForm(mon) {
    const st = stageOf(mon);
    if (st === 0) return 'puff';
    if (st === 4) return 'egg';
    if (st === 3 && balanced(mon)) return 'sun';
    return leading(mon.stats) + st;
  }
  function evolve(main, date = dateKey()) {
    const mon = main.mon;
    if (!canEvolve(mon)) return null;
    const from = mon.form, to = nextForm(mon), share = shares(mon.stats), el = leading(mon.stats);
    if (to === 'egg') main.mon = newMon(mon.name, mon.gen + 1, date);
    else {
      mon.exp -= MF.need[stageOf(mon)];
      mon.form = to; mon.stats = zero(); mon.miss = 0;
    }
    const isNew = !main.book[to];
    if (isNew) main.book[to] = date;
    return { from, to, share, el, isNew };
  }

  /* ---------- ปิดวัน ---------- */
  // ให้รางวัลเมื่อกินใกล้เป้า ไม่ให้รางวัลเมื่อกินน้อยเกินไป
  function closeDay(day, g) {
    const t = totals(day), budget = g.kcal + t.burn, ratio = t.kcal / budget;
    const out = { date: day.date, kcal: Math.round(t.kcal), budget, min: t.min, gain: { exp: 0, ...zero() }, miss: 0, kind: '' };
    if (!t.n) { out.kind = 'none'; out.miss = 1; }
    else if (ratio < 0.6) { out.kind = 'low'; out.miss = 1; }
    else if (ratio > 1.15) { out.kind = 'over'; out.gain.swt = 8; }
    else if (ratio >= 0.85) { out.kind = 'good'; out.gain.exp = 25; out.gain.spr = 5; }
    else { out.kind = 'ok'; out.gain.exp = 10; }
    return out;
  }
  // เรียกเมื่อเปิดแอพหรือข้ามเที่ยงคืน คืนสรุปของวันล่าสุดที่ปิด
  function rollover(main, days, today = dateKey()) {
    if (main.lastDay >= today) return null;
    const g = goals(main.profile), touched = [];
    let last = null, gap = 0;
    for (let k = main.lastDay; k < today; k = addDays(k, 1)) {
      const day = days[k] || newDay(k);
      if (day.closed) continue;
      const res = closeDay(day, g);
      if (days[k]) { day.closed = true; touched.push(day); }
      if (res.kind === 'none') gap++;
      if (stageOf(main.mon) > 0) { apply(main.mon, res.gain); main.mon.miss = Math.min(9, main.mon.miss + res.miss); }
      last = res;
    }
    main.lastDay = today;
    return last && { ...last, gap, touched };
  }

  function streak(days, today = dateKey()) {
    const ok = (k) => days[k] && days[k].foods.length > 0;
    let k = ok(today) ? today : addDays(today, -1), n = 0;
    while (ok(k)) { n++; k = addDays(k, -1); }
    return n;
  }

  Object.assign(MF, {
    EL, dateKey, parseKey, addDays, bmi, bmr, goals, burn, foodGain, exGain, newDay, newMon, newMain, apply, totals,
    missions, missionIds, missionList, missionGain, stageOf, needOf, canEvolve, shares, leading, balanced, nextForm, evolve,
    closeDay, rollover, streak,
  });
  if (typeof module !== 'undefined') module.exports = MF;
})(typeof globalThis !== 'undefined' ? globalThis : this);
