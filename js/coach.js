// โค้ชพาฝึกทีละท่า: จับเวลา นับพัก และจำจุดที่ค้างไว้
(function (root) {
  const MF = root.MF, { fig } = MF;
  const $ = (id) => document.getElementById(id);
  const clock = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;

  function Coach({ openSheet, closeSheet, finish, changed, today }) {
    let st = null, timer = 0, audio = null, lock = null, muted = false;
    try { muted = localStorage.getItem('monfit:mute') === '1'; } catch { /* เปิดเสียงไว้ */ }

    const step = () => st.w.steps[st.i];
    const elapsed = () => st.el + (st.on ? Date.now() - st.t0 : 0); // ms, ติดลบ = นับถอยหลังเตรียมตัว
    const beep = (hz, ms) => {
      if (muted || !audio) return;
      try { const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime; o.frequency.value = hz; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + ms / 1000); o.connect(g).connect(audio.destination); o.start(t); o.stop(t + ms / 1000); } catch { /* ไม่มีเสียงก็ฝึกต่อได้ */ }
    };
    // จำจุดที่ค้างไว้ในเครื่อง เผื่อแอพถูกปิดระหว่างฝึก ใช้ได้ภายในวันเดียวกัน
    const snap = () => (st ? { date: st.date, id: st.w.id, level: st.w.level, i: st.i, log: st.log } : null);
    const keep = () => { try { if (st) localStorage.setItem('monfit:work', JSON.stringify(snap())); else localStorage.removeItem('monfit:work'); } catch { /* จำเฉพาะตอนเปิดอยู่ */ } };
    const load = (o) => {
      if (!o || o.date !== today() || !MF.plans[o.id] || ![1, 2, 3].includes(o.level) || !Array.isArray(o.log)) return;
      const w = MF.workout(o.id, o.level); if (!(Number.isInteger(o.i) && o.i > 0 && o.i < w.steps.length)) return;
      st = { w, date: o.date, i: o.i, log: o.log.slice(0, o.i).map((x) => (x && x.s >= 0 ? { s: +x.s, skip: !!x.skip } : null)), el: 0, on: false, t0: 0, beat: -1 };
    };
    const run = (on) => { if (st.on === on) return; if (on) st.t0 = Date.now(); else st.el += Date.now() - st.t0; st.on = on; };
    const awake = async (on) => { try { if (on && navigator.wakeLock) lock = await navigator.wakeLock.request('screen'); else if (lock) { await lock.release(); lock = null; } } catch { lock = null; } };

    function start(w) {
      try { audio ||= new (root.AudioContext || root.webkitAudioContext)(); audio.resume(); } catch { audio = null; }
      if (w) { st = { w, date: today(), i: 0, log: [], el: 0, on: false, t0: 0, beat: -1 }; enter(0); } else show();
      awake(true);
    }
    function enter(i) {
      st.i = i; st.on = false; st.beat = -1; st.at = Date.now();
      const s = step(); st.el = s.kind === 'move' && s.sec ? -3000 : 0; run(true); show(); keep();
    }
    function next(skip) {
      const s = step(), t = Math.max(0, elapsed()) / 1000; st.log[st.i] = { s: t, skip: !!skip };
      if (skip && s.kind === 'move' && st.w.steps[st.i + 1] && st.w.steps[st.i + 1].kind === 'rest') { st.log[st.i + 1] = { s: 0, skip: true }; st.i++; } // ข้ามท่าแล้วไม่ต้องพัก
      if (st.i + 1 >= st.w.steps.length) return end();
      enter(st.i + 1);
    }
    function back() { let i = st.i - 1; while (i > 0 && st.w.steps[i].kind !== 'move') i--; if (i >= 0) { st.log.length = i; enter(i); } }
    function end() { const { w, log } = st; stop(); st = null; keep(); finish(w, MF.credit(w, log)); }
    function stop() { clearInterval(timer); timer = 0; awake(false); }

    function show() {
      const s = step(), rest = s.kind === 'rest', m = rest ? st.w.steps[st.i + 1] : s, M = MF.moves[m.move], where = m.warm || `รอบ ${m.round}/${st.w.rounds} · ท่า ${m.idx}/${st.w.count}`;
      openSheet((rest ? 'ต่อไป: ' : '') + M.name, `<div class="gym duo"><canvas id="cFig" width="${fig.W}" height="${fig.H}" role="img" aria-label="ภาพสาธิต${M.name}"></canvas><div><div class="num count" id="cNum" role="timer"></div><b id="cUnit"></b><span class="soft" id="cSub"></span></div></div>
        <div class="bar"><i style="width:${(st.i / st.w.steps.length) * 100}%"></i></div>
        <div class="meta"><span class="soft">${st.w.name} · ${where}</span><button data-act="cMute" aria-pressed="${muted}">${muted ? 'เปิดเสียง' : 'ปิดเสียง'}</button></div>
        <ol class="how">${M.how.map((x) => `<li>${x}</li>`).join('')}</ol><p class="soft"><b>ถ้าหนักไป:</b> ${M.easy}</p><p class="soft">เจ็บ เวียนหัว หรือแน่นหน้าอก ให้หยุดทันที</p>
        <div class="stick">${rest ? '<button class="btn go wide" data-act="cNext">เริ่มท่าต่อไปเลย</button>' : s.reps ? '<button class="btn go wide" data-act="cNext">ทำครบแล้ว</button>' : `<button class="btn go wide" data-act="cPause" id="cPause">${st.on ? 'หยุดชั่วคราว' : 'ทำต่อ'}</button>`}
        <div class="two"><button class="btn" data-act="cBack" ${st.i ? '' : 'disabled'}>ท่าก่อนหน้า</button>${rest ? '<button class="btn" data-act="cMore">พักเพิ่ม 15 วิ</button>' : '<button class="btn" data-act="cSkip">ข้ามท่านี้</button>'}</div></div>`, 'play');
      const main = document.querySelector('#sheet .stick .go'); main.setAttribute('aria-describedby', 'sheetTitle cNum cUnit'); main.focus({ preventScroll: true }); // ใช้แป้นพิมพ์ต่อได้ทุกท่า
      clearInterval(timer); timer = setInterval(tick, 80); tick();
    }
    function tick() {
      if (!st || !$('cFig')) return;
      const s = step(), ms = elapsed(), rest = s.kind === 'rest', id = rest ? st.w.steps[st.i + 1].move : s.move, calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
      const sec = Math.max(0, ms) / 1000, M = MF.moves[id];
      fig.drawMove($('cFig').getContext('2d'), id, calm || !st.on || (s.sec && !rest && ms < 0) ? M.key : fig.phase(id, sec));
      const say = (num, unit, note) => { [['cNum', num], ['cUnit', unit], ['cSub', note]].forEach(([k, v]) => { if ($(k).textContent !== v) $(k).textContent = v; }); };
      if (s.reps) { say(String(s.reps), M.both ? 'ครั้ง สลับข้าง' : 'ครั้ง', `ราว ${s.est} วินาที`); return; }
      const left = Math.ceil((s.sec * 1000 - (rest ? ms : Math.max(0, ms))) / 1000), ready = !rest && ms < 0 ? Math.ceil(-ms / 1000) : 0;
      if (rest) say(clock(Math.max(0, left)), 'พัก', `แล้วทำ ${MF.amountText(id, st.w.level)}`);
      else if (ready) say(String(ready), 'เตรียมตัว', `ทำ ${s.sec} วินาที`);
      else say(clock(Math.max(0, left)), st.on ? `จาก ${s.sec} วินาที` : 'หยุดอยู่', M.note ? (left <= s.sec / 2 ? 'สลับข้างได้แล้ว' : M.note) : '');
      const mark = ready ? -ready : left;
      if (mark !== st.beat) { st.beat = mark; if (ready) beep(520, 90); else if (left === s.sec && !rest) beep(880, 260); else if (left <= 3 && left > 0) beep(660, 90); else if (M.note && !rest && left === Math.floor(s.sec / 2)) beep(780, 180); }
      if (left <= 0) { beep(990, 300); next(false); }
    }
    // ปิดกลางคัน: หยุดเวลาแล้วถามก่อน
    function ask() {
      if (!st) return; run(false); clearInterval(timer); timer = 0; awake(false);
      const c = MF.credit(st.w, [...st.log.slice(0, st.i)]);
      openSheet('พักไว้ก่อนไหม', `<p>ทำไปแล้ว ${c.done} จาก ${c.total} ท่า${c.min ? ` ราว ${c.min} นาที` : ''}</p><button class="btn go wide" data-act="cResume">ฝึกต่อ</button>${c.done ? '<button class="btn" data-act="cEnd">จบและบันทึกเท่าที่ทำ</button>' : ''}<button class="btn" data-act="cLater">ปิดไว้ก่อน กลับมาฝึกต่อทีหลัง</button><button class="btn" style="color:var(--pink)" data-act="cQuit">เลิก ไม่บันทึก</button>`, 'ask');
    }
    const tap = (skip) => { if (st && Date.now() - (st.at || 0) >= 350) next(skip); }; // แตะซ้ำสองทีต้องไม่ข้ามช่วงพัก
    const acts = {
      cNext: () => tap(false), cSkip: () => tap(true), cBack: back,
      cMore: () => { st.el -= 15000; st.beat = -1; tick(); },
      cPause: () => { run(!st.on); $('cPause').textContent = st.on ? 'หยุดชั่วคราว' : 'ทำต่อ'; tick(); },
      cMute: (b) => { muted = !muted; try { localStorage.setItem('monfit:mute', muted ? '1' : '0'); } catch { /* จำเฉพาะรอบนี้ */ } b.textContent = muted ? 'เปิดเสียง' : 'ปิดเสียง'; b.setAttribute('aria-pressed', muted); },
      cResume: () => { if (!st) return; run(true); start(); }, cEnd: () => { st.log.length = st.i; end(); }, cLater: () => { closeSheet(); changed(); }, cQuit: () => { st = null; keep(); closeSheet(); changed(); },
    };
    return {
      start, ask, acts,
      closed() { if (st) { run(false); stop(); } }, // แผ่นถูกปิดโดยระบบ: เก็บจุดที่ค้างไว้
      pending: () => (st ? { id: st.w.id, name: st.w.name, i: st.i, n: st.w.steps.length } : null),
      save: snap,
      load(o) { load(o); if (!st) { try { load(JSON.parse(localStorage.getItem('monfit:work'))); } catch { /* ไม่มีของค้าง */ } } },
    };
  }
  MF.Coach = Coach;
})(globalThis);
