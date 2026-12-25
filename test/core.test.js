// รัน: node --test
const test = require('node:test');
const assert = require('node:assert/strict');
require('../js/data.js');
require('../js/core.js');
const MF = require('../js/workout.js');

const P = { sex: 'm', age: 30, h: 175, w: 70, act: 'sit', goal: 'keep' };
const food = (name) => MF.foods.find((f) => f.name === name);
const ex = (name) => MF.exercises.find((e) => e.name === name);
const eat = (day, name, qty = 1, meal = 'lunch') => {
  const f = food(name);
  day.foods.push({ ...f, meal, qty, kcal: f.kcal * qty, p: f.p * qty, c: f.c * qty, f: f.f * qty, gain: MF.foodGain(f, qty, day.foods.length) });
};

test('ตารางอาหาร: แคลอรีสอดคล้องกับสารอาหาร และชื่อไม่ซ้ำ', () => {
  for (const f of MF.foods) {
    if (f.name === 'เบียร์') continue; // พลังงานมาจากแอลกอฮอล์
    const k = f.p * 4 + f.c * 4 + f.f * 9;
    assert.ok(Math.abs(k - f.kcal) <= Math.max(6, f.kcal * 0.05), `${f.name}: ${f.kcal} vs ${k}`);
  }
  assert.equal(new Set(MF.foods.map((f) => f.name)).size, MF.foods.length);
});

test('BMR/TDEE ตามสูตร Mifflin-St Jeor', () => {
  assert.equal(MF.bmr(P), 1648.75);
  assert.equal(MF.goals(P).tdee, 1979);
  assert.equal(MF.goals(P).kcal, 1980);
  assert.equal(MF.goals({ ...P, goal: 'lose' }).kcal, 1500); // 1479 → ชนเพดานล่าง 1500
});

test('ความปลอดภัย: ไม่ตั้งเป้าลดให้เด็ก คนผอม และไม่ต่ำกว่าขั้นต่ำ', () => {
  assert.equal(MF.goals({ ...P, age: 15, goal: 'lose' }).goal, 'keep');
  assert.equal(MF.goals({ ...P, w: 52, goal: 'lose' }).goal, 'keep');
  assert.ok(MF.goals({ sex: 'f', age: 60, h: 150, w: 45, act: 'sit', goal: 'lose' }).kcal >= 1080);
  const small = MF.goals({ sex: 'f', age: 40, h: 155, w: 58, act: 'sit', goal: 'lose' });
  assert.equal(small.kcal, 1200);
});

test('แคลอรีที่เผาหักพลังงานพักออก', () => {
  assert.equal(MF.burn(8.3, 70, 30), 256);
  assert.equal(MF.burn(1, 70, 30), 0);
});

test('ภารกิจ: 5 ข้อ ไม่ซ้ำ คงที่ทั้งวัน และเปลี่ยนตามวัน', () => {
  const a = MF.missionIds('2026-12-25');
  assert.equal(new Set(a).size, 5);
  assert.deepEqual(a, MF.missionIds('2026-12-25'));
  const seen = new Set();
  for (let i = 0; i < 40; i++) MF.missionIds(MF.addDays('2026-12-25', i)).forEach((x) => seen.add(x));
  assert.equal(seen.size, Object.keys(MF.missions).length);
});

test('ภารกิจงดของหวานต้องครบ 3 มื้อ และของหวานทำให้หลุด', () => {
  const d = MF.newDay('2026-12-25');
  eat(d, 'ข้าวต้มหมู', 1, 'breakfast'); eat(d, 'ลาบหมู', 1, 'lunch');
  assert.equal(MF.missions.nosweet.val(MF.totals(d)), 2);
  eat(d, 'ส้มตำไทย', 1, 'dinner');
  assert.equal(MF.missions.nosweet.val(MF.totals(d)), 3);
  eat(d, 'ชาเย็น', 1, 'snack');
  assert.equal(MF.missions.nosweet.val(MF.totals(d)), 0);
});

test('วิวัฒนาการ: สายขึ้นกับธาตุที่สะสม', () => {
  const run = (stats, form = 'puff') => { const m = MF.newMain(P, 'x', '2026-12-01'); m.mon.form = form; m.mon.exp = 5000; m.mon.stats = { pow: 0, spd: 0, spr: 0, swt: 0, ...stats }; return MF.evolve(m, '2026-12-02').to; };
  assert.equal(run({ pow: 9 }), 'pow1');
  assert.equal(run({ spd: 9, pow: 3 }), 'spd1');
  assert.equal(run({ spr: 9 }, 'pow1'), 'spr2'); // เปลี่ยนสายข้ามขั้นได้
  assert.equal(run({ swt: 9 }, 'spd2'), 'swt3');
  assert.equal(run({ pow: 10, spd: 10, spr: 10, swt: 2 }, 'spr2'), 'sun');
  assert.equal(run({ pow: 10, spd: 10, spr: 10, swt: 2 }, 'puff'), 'pow1');
});

test('วิวัฒนาการ: EXP ไม่พอไปต่อไม่ได้ ส่วนเกินยกยอด และร่างสุดท้ายออกไข่ใหม่', () => {
  const m = MF.newMain(P, 'x', '2026-12-01');
  m.mon.exp = 4; assert.equal(MF.evolve(m), null);
  m.mon.exp = 25; assert.equal(MF.evolve(m).to, 'puff'); assert.equal(m.mon.exp, 20);
  m.mon.form = 'pow3'; m.mon.exp = 800;
  assert.equal(MF.evolve(m).to, 'egg'); assert.equal(m.mon.gen, 2); assert.ok(m.book.puff);
});

test('ปิดวัน: กินน้อยเกินไปไม่ได้รางวัล', () => {
  const g = MF.goals(P), d = MF.newDay('2026-12-24');
  assert.equal(MF.closeDay(d, g).kind, 'none');
  eat(d, 'ข้าวต้มหมู');
  const low = MF.closeDay(d, g); assert.equal(low.kind, 'low'); assert.equal(low.gain.exp, 0);
  eat(d, 'ข้าวมันไก่', 1); eat(d, 'ข้าวมันไก่', 1); eat(d, 'ข้าวผัดหมู', 1);
  assert.equal(MF.closeDay(d, g).kind, 'good');
  eat(d, 'หมูกระทะ'); assert.equal(MF.closeDay(d, g).kind, 'over');
});

test('ข้ามวัน: ปิดทุกวันที่ค้างครั้งเดียว', () => {
  const m = MF.newMain(P, 'x', '2026-12-20'); m.mon.form = 'puff';
  const d = MF.newDay('2026-12-20'); eat(d, 'ข้าวมันไก่', 3);
  const days = { '2026-12-20': d };
  const r = MF.rollover(m, days, '2026-12-23');
  assert.equal(r.gap, 2); assert.equal(m.mon.miss, 2); assert.equal(m.mon.exp, 25); assert.ok(d.closed);
  assert.equal(MF.rollover(m, days, '2026-12-23'), null);
});

test('ลบรายการแล้วคืนค่าที่มอนได้รับ', () => {
  const m = MF.newMain(P, 'x').mon, g = MF.exGain(ex('วิ่งเหยาะ'), 30, 0);
  MF.apply(m, g); assert.ok(m.stats.spd > 0 && m.exp > 0);
  MF.apply(m, g, -1); assert.equal(m.stats.spd, 0); assert.equal(m.exp, 0);
});

test('วันนับต่อเนื่อง', () => {
  const days = {}; for (const k of ['2026-12-22', '2026-12-23', '2026-12-24']) { days[k] = MF.newDay(k); eat(days[k], 'ไข่ต้ม'); }
  assert.equal(MF.streak(days, '2026-12-25'), 3);
  assert.equal(MF.streak(days, '2026-12-26'), 0);
});

test('ภารกิจฝึก: ทุกโปรแกรมใช้ท่าที่มีอยู่จริง มีวิธีทำ และเวลาสมเหตุสมผล', () => {
  for (const id of Object.keys(MF.plans)) for (const lv of [1, 2, 3]) {
    const w = MF.workout(id, lv);
    assert.ok(w.min >= 4 && w.min <= 30, `${id} ระดับ ${lv}: ${w.min} นาที`);
    for (const s of w.steps) if (s.kind === 'move') { const m = MF.moves[s.move]; assert.ok(m.how.length >= 2 && m.easy && (s.reps || s.sec)); }
    assert.equal(w.steps.filter((s) => s.round).length, w.rounds * w.count);
    assert.equal(w.steps.at(-1).move, 'breath');
  }
  for (const [id, m] of Object.entries(MF.moves)) {
    const a = m.reps || m.sec; assert.ok(a[0] <= a[1] && a[1] <= a[2], id);
    for (const p of m.pose) assert.equal(p.length, 18, id);
  }
});

test('ภารกิจฝึก: หมุนครบทุกโปรแกรมใน 6 วัน และคงที่ในวันเดียวกัน', () => {
  const seen = new Set(); for (let i = 0; i < 6; i++) seen.add(MF.planOf(MF.addDays('2026-12-29', i)));
  assert.equal(seen.size, 6); assert.equal(MF.planOf('2026-12-25'), MF.planOf('2026-12-25'));
});

test('ภารกิจฝึก: คิดเวลาตามที่ทำจริง กดผ่านรัวๆ หรือเปิดทิ้งไว้ไม่ได้เวลาเกิน', () => {
  const w = MF.workout('lower', 1), all = w.steps.map((s) => ({ s: s.est }));
  assert.deepEqual(MF.credit(w, all), { min: w.min, done: 10, total: 10, full: true });
  assert.equal(MF.credit(w, w.steps.map(() => ({ s: 0.5 }))).min, 1);
  assert.ok(MF.credit(w, w.steps.map(() => ({ s: 9999 }))).min <= Math.ceil(w.min * 1.5));
  assert.equal(MF.credit(w, w.steps.map(() => ({ s: 30, skip: true }))).min, 0);
  const half = w.steps.map((s, i) => ({ s: s.est, skip: i > w.steps.length / 2 }));
  assert.equal(MF.credit(w, half).full, false);
});
