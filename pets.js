'use strict';
// Loaded in <head> so the chosen theme is in place before the first paint.
const Pets = (() => {
  const KEY = 'money-tracker:pet';
  const oval = (x, y, rx, ry, fill) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="${fill}"/>`;
  const stroke = (d, color, w = 3) => `<path d="${d}" fill="none" stroke="${color}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;
  const smallNose = color => `<path d="M55 58h10q2 0 0 3l-3.5 3q-1.5 1-3 0l-3.5-3q-2-3 0-3z" fill="${color}"/>`;
  // bg = [light, dark] page colour, also used for the phone's status bar.
  const ALL = {
    pig: { name: 'น้องหมู', bg: ['#ffe9ee', '#231820'], body: '#ffc2d1', limb: '#ee9db3', cheek: '#ff93ad',
      tail: stroke('M105 60q10-3 8-10t-8-3 1 8 10 3', '#e58aa3', 3.5),
      ears: '<path d="M25 36 22 12q-1-6 5-4l21 11zM95 36l3-24q1-6-5-4L72 19z" fill="#ee9db3"/>',
      face: '<rect x="47" y="20" width="26" height="5" rx="2.5" fill="#a8506b"/>',
      nose: oval(60, 61, 15, 11, '#f58ba6') + oval(54.5, 61, 2.6, 4, '#a8506b') + oval(65.5, 61, 2.6, 4, '#a8506b') },
    cat: { name: 'น้องแมว', bg: ['#ffefdf', '#211812'], body: '#ffc48a', limb: '#f0a45f', cheek: '#ff9f8a',
      tail: stroke('M102 72q16 0 14-16t2-18', '#f0a45f', 8),
      ears: '<path d="M20 42 19 8q0-6 5-3l27 17zM100 42l1-34q0-6-5-3L69 22z" fill="#f0a45f"/><path d="M26 30V15l13 9zM94 30V15l-13 9z" fill="#ffb7a8"/>',
      face: stroke('M60 21v12M50 22l2 9M70 22l-2 9', '#e08a42', 4) + oval(60, 68, 19, 13, '#fff1e0') + stroke('M23 57 8 54M23 64 9 67M97 57l15-3M97 64l14 3', '#c97b3c', 2),
      nose: smallNose('#e0637a') },
    rabbit: { name: 'น้องกระต่าย', bg: ['#f0eafe', '#1b1724'], body: '#fff', limb: '#e0d3f7', cheek: '#ffb3cd', line: '#d5c6f0',
      tail: oval(107, 70, 10, 10, '#e0d3f7'),
      ears: '<g stroke="#d5c6f0" stroke-width="2">' + oval(41, 2, 11, 27, '#fff') + oval(79, 2, 11, 27, '#fff') + '</g>' + oval(41, 4, 5, 19, '#ffc6da') + oval(79, 4, 5, 19, '#ffc6da'),
      face: '', nose: smallNose('#f07fa5') },
    bear: { name: 'น้องหมี', bg: ['#fff3c9', '#1f1a10'], body: '#c99462', limb: '#ab7746', cheek: '#ee9a80',
      tail: oval(106, 68, 8, 8, '#ab7746'),
      ears: oval(26, 23, 14, 14, '#ab7746') + oval(94, 23, 14, 14, '#ab7746') + oval(26, 23, 7, 7, '#eec79c') + oval(94, 23, 7, 7, '#eec79c'),
      face: oval(60, 68, 20, 16, '#f6dcb8'), nose: oval(60, 61, 7, 5, '#4a2d1a') },
    frog: { name: 'น้องกบ', bg: ['#e2f6e4', '#121c16'], body: '#93d68c', limb: '#6dbb69', cheek: '#ffa5a0', eyeY: 20, eyeX: 26, mouthY: -12,
      tail: '', ears: oval(34, 21, 16, 16, '#93d68c') + oval(86, 21, 16, 16, '#93d68c') + oval(34, 20, 10.5, 10.5, '#fff') + oval(86, 20, 10.5, 10.5, '#fff'),
      face: oval(60, 80, 27, 14, '#d9f3c4'), nose: oval(56, 50, 1.6, 1.6, '#4b8f49') + oval(64, 50, 1.6, 1.6, '#4b8f49') },
    penguin: { name: 'น้องเพนกวิน', bg: ['#e0f1fc', '#111a23'], body: '#4c79a8', limb: '#f7a53c', cheek: '#ffadb8', line: '#3b648f',
      tail: '<path d="M14 50Q-2 62 6 80q10-4 14-14zM106 50q16 12 8 30-10-4-14-14z" fill="#3b648f"/>',
      ears: stroke('M60 19q-2-9 6-12M58 19q-6-4-7-10', '#3b648f', 4),
      face: oval(43, 54, 20, 20, '#fff') + oval(77, 54, 20, 20, '#fff') + oval(60, 70, 33, 23, '#fff'),
      nose: '<path d="M51 59q9-7 18 0-9 12-18 0z" fill="#f7a53c"/>' },
  };
  function svg(id) {
    const p = ALL[id], ink = '#3d2433', ex = p.eyeX || 22, ey = p.eyeY || 50, l = 60 - ex, r = 60 + ex, my = p.mouthY || 0;
    return `<svg viewBox="-6 -28 134 134" aria-hidden="true">${id === 'penguin' ? `<g class="fit-body">${p.tail}</g>` : `<g class="fit-tail"><g class="tail">${p.tail}</g></g>`}
<g class="fit-head" fill="${p.limb}"><rect class="leg" x="30" y="82" width="17" height="20" rx="7"/><rect class="leg two-step" x="73" y="82" width="17" height="20" rx="7"/></g>
<g class="fit-head">${p.ears}</g><g class="fit-body"><ellipse cx="60" cy="56" rx="47" ry="39" fill="${p.body}"${p.line ? ` stroke="${p.line}" stroke-width="2"` : ''}/>${id === 'penguin' ? p.face : ''}</g>
<g class="fit-head">${id === 'frog' ? p.ears : ''}${id === 'penguin' ? '' : p.face}
<g class="eyes" fill="${ink}"><circle cx="${l}" cy="${ey}" r="4.5"/><circle cx="${r}" cy="${ey}" r="4.5"/><g fill="#fff"><circle cx="${l + 1.6}" cy="${ey - 1.6}" r="1.5"/><circle cx="${r + 1.6}" cy="${ey - 1.6}" r="1.5"/></g></g>
<g class="happy">${stroke(`M${l - 6} ${ey + 2}q6-8 12 0M${r - 6} ${ey + 2}q6-8 12 0`, ink, 3.5)}</g>
${oval(29, 63, 7, 4.5, p.cheek)}${oval(91, 63, 7, 4.5, p.cheek)}${p.nose}
<g class="smile">${stroke(`M52 ${77 + my}q8 7 16 0`, ink)}</g><g class="frown">${stroke(`M53 ${81 + my}q7-6 14 0`, ink)}</g>
<g class="worry">${id === 'frog' ? '' : stroke(`M${l - 7} ${ey - 9}l10-4M${r + 7} ${ey - 9}l-10-4`, ink)}<path d="M102 27q6 8 0 11t-5-4 5-7" fill="#6fc3ea"/></g></g></svg>`;
  }

  const DEFAULT_GOAL = 1000000; // satang
  let state = { id: 'pig', goal: DEFAULT_GOAL, walk: !matchMedia('(prefers-reduced-motion: reduce)').matches };
  try {
    const s = JSON.parse(localStorage.getItem(KEY));
    if (s && Object.hasOwn(ALL, s.id)) state = { ...state, ...s };
  } catch { /* use the defaults */ }
  function set(change) {
    state = { ...state, ...change };
    try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* only the choice is lost */ }
  }
  // Only a goal the user typed is kept; otherwise follow the current default.
  if (!state.goalSet || !Number.isSafeInteger(state.goal) || state.goal <= 0) state.goal = DEFAULT_GOAL;

  // Body size follows total savings: 0 or less is thinnest, `goal` (in satang) is fattest.
  let savings = null;
  const fatness = () => savings === null ? .5 : Math.max(0, Math.min(1, savings / state.goal));
  function shape() {
    const f = fatness(), w = f < .5 ? .76 + f * .48 : 1 + (f - .5) * .56;
    const vars = { '--body-w': w, '--body-h': .95 + f * .13, '--head-w': 1 + (w - 1) * .6, '--tail-x': `${(w - 1) * 47}px` };
    for (const el of document.querySelectorAll('.live')) for (const k in vars) el.style.setProperty(k, vars[k]);
    const look = f <= 0 ? 'ผอมแห้ง หิวเงินแล้ว' : f < .35 ? 'ยังผอมเพรียว' : f < .7 ? 'หุ่นกำลังดี' : f < 1 ? 'เริ่มอ้วนกลม' : 'อ้วนปุ๊กเต็มที่';
    document.getElementById('petSize').textContent = savings === null
      ? 'ยังไม่มีรายการ จดแล้วหุ่นจะเปลี่ยนตามเงินสะสม' : `เงินสะสม ${money(savings)} ${ALL[state.id].name}${look}`;
  }
  // null = nothing recorded yet, which shows the normal shape.
  function feed(total) { savings = total; shape(); }

  function theme() {
    document.documentElement.dataset.pet = state.id;
    document.querySelectorAll('meta[name=theme-color]').forEach((m, i) => { m.content = ALL[state.id].bg[i]; });
  }
  theme();

  function start() {
    const $ = id => document.getElementById(id);
    const pet = $('pet'), body = $('petBody'), say = $('petSay'), SIZE = 76;
    let x = 0, y = 0, goal = null, last = 0, raf = 0, timer = 0, drag = null, sayTimer = 0;

    const clamp = (v, max) => Math.max(0, Math.min(v, Math.max(0, max)));
    function place(nx, ny) {
      x = clamp(nx, innerWidth - SIZE); y = clamp(ny, innerHeight - SIZE);
      pet.style.transform = `translate(${x}px,${y}px)`;
      // Keep the speech bubble on screen near the edges.
      say.classList.toggle('below', y < 50);
      say.style.setProperty('--shift', `${clamp(x + SIZE / 2, innerWidth - 74) < 74 ? 74 - x - SIZE / 2 : Math.min(0, innerWidth - 74 - x - SIZE / 2)}px`);
    }
    function halt() {
      cancelAnimationFrame(raf); clearTimeout(timer);
      goal = null; pet.classList.remove('walking');
    }
    function rest(ms) { halt(); if (state.walk) timer = setTimeout(stroll, ms); }
    function stroll() {
      // Wander anywhere above the add button, so it never parks on it by itself.
      const floor = $('add').parentElement.getBoundingClientRect().top - SIZE;
      goal = { x: Math.random() * Math.max(0, innerWidth - SIZE), y: Math.random() * Math.max(0, floor) };
      pet.classList.toggle('right', goal.x > x);
      pet.classList.add('walking');
      last = 0;
      raf = requestAnimationFrame(step);
    }
    function step(t) {
      const dt = last ? Math.min(t - last, 50) : 0;
      last = t;
      const dx = goal.x - x, dy = goal.y - y, left = Math.hypot(dx, dy), go = dt * .045;
      if (left <= go + .5) return rest(2500 + Math.random() * 4000);
      place(x + dx / left * go, y + dy / left * go);
      raf = requestAnimationFrame(step);
    }
    function speak(words) {
      say.textContent = words;
      clearTimeout(sayTimer);
      sayTimer = setTimeout(() => { say.textContent = ''; }, 2200);
    }
    const LINES = ['จั๊กจี้นะ!', 'วันนี้จดหรือยัง?', 'สู้ๆ นะ', 'รักนะ ♥', 'ออมเงินกัน!', 'พาไปเที่ยวหน่อย'];

    pet.addEventListener('pointerdown', e => {
      if (drag || e.button) return;
      e.preventDefault();
      halt();
      pet.setPointerCapture(e.pointerId);
      drag = { id: e.pointerId, dx: e.clientX - x, dy: e.clientY - y, sx: e.clientX, sy: e.clientY, moved: false };
    });
    pet.addEventListener('pointermove', e => {
      if (!drag || e.pointerId !== drag.id) return;
      if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) < 6) return;
      drag.moved = true;
      pet.classList.add('held');
      place(e.clientX - drag.dx, e.clientY - drag.dy);
    });
    const drop = e => {
      if (!drag || e.pointerId !== drag.id) return;
      const { moved } = drag;
      drag = null;
      pet.classList.remove('held');
      if (moved) savePlace();
      else if (e.type === 'pointerup') {
        const f = fatness(), lines = [...LINES, ...(f >= .7 ? ['อิ่มจังเลย', 'พุงจะแตกแล้ว'] : f < .35 ? ['หิวจังเลย', 'ขอกินเหรียญหน่อย'] : [])];
        speak(lines[Math.floor(Math.random() * lines.length)]);
        body.classList.remove('hop'); void body.offsetWidth; body.classList.add('hop');
      }
      rest(moved ? 10000 : 3000);
    };
    pet.addEventListener('pointerup', drop);
    pet.addEventListener('pointercancel', drop);
    // Stored as fractions so it still fits after the screen turns or resizes.
    const savePlace = () => set({ fx: x / Math.max(1, innerWidth - SIZE), fy: y / Math.max(1, innerHeight - SIZE) });
    addEventListener('resize', () => { if (!drag) { place(x, y); if (goal) rest(500); } });

    function show() {
      theme();
      body.innerHTML = $('petFace').innerHTML = svg(state.id);
      shape();
    }
    $('petGrid').innerHTML = Object.entries(ALL).map(([id, p]) =>
      `<label><input type="radio" name="pet" value="${id}"><span>${svg(id)}${p.name}</span></label>`).join('');
    $('petGrid').querySelector(`[value=${state.id}]`).checked = true;
    $('petGrid').onchange = e => { set({ id: e.target.value }); show(); };
    $('petWalk').checked = state.walk;
    $('petWalk').onchange = e => {
      set({ walk: e.target.checked });
      if (state.walk) rest(600); else { halt(); savePlace(); }
    };
    const goalText = () => { $('petGoal').value = (state.goal / 100).toLocaleString('en-US'); };
    goalText();
    $('petGoal').onchange = e => {
      const goal = parseAmount(e.target.value);
      if (goal) { set({ goal, goalSet: true }); shape(); }
      goalText();
    };
    $('petBtn').onclick = () => $('petDlg').showModal();
    $('petClose').onclick = $('petDone').onclick = () => $('petDlg').close();

    show();
    if (Number.isFinite(state.fx) && Number.isFinite(state.fy)) place(state.fx * (innerWidth - SIZE), state.fy * (innerHeight - SIZE));
    else {
      const card = document.querySelector('.summary').getBoundingClientRect();
      place(card.right - SIZE - 10, card.top + 8);
    }
    rest(2500);
  }
  return { start, feed };
})();
