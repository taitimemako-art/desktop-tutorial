// จอของเครื่องเลี้ยงมอน: ฉาก เวลา และท่าทาง
(function (root) {
  const MF = root.MF, { mon, ico, C } = MF.spr;
  const W = 128, H = 112, GY = 101, Z = 4;
  const still = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

  const SKY = {
    dawn: ['#8fb8ec', '#f7b7c4', '#ffd9a8', '#fff0c4'], day: ['#3fa4f0', '#74c4f8', '#a8e0fb', '#dcf5fb'],
    dusk: ['#5a4cb4', '#c0609c', '#f88c6c', '#ffc878'], night: ['#10154a', '#1c2670', '#2c3c94', '#4c62b8'],
  };
  const LAND = {
    dawn: ['#a4b8dc', '#7cb890', '#6cc060', '#489c4c'], day: ['#8cc8e8', '#6cc890', '#74d058', '#4cac48'],
    dusk: ['#9c5c98', '#7c6890', '#7c9858', '#5c7c48'], night: ['#24307c', '#24487c', '#2c6c68', '#1f5458'],
  };
  const phase = (h) => (h >= 5 && h < 8 ? 'dawn' : h >= 8 && h < 17 ? 'day' : h >= 17 && h < 19 ? 'dusk' : 'night');
  const BAY = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5].map((v) => v / 16);

  function backdrop(ph) {
    const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
    const dot = (col, x, y, w = 1, h = 1) => { g.fillStyle = col; g.fillRect(x, y, w, h); };
    const sky = SKY[ph], land = LAND[ph];
    for (let y = 0; y < 84; y++) for (let x = 0; x < W; x++) {
      const v = (y / 84) * 3, i = Math.floor(v);
      dot(sky[Math.min(3, i + (v - i > BAY[(y & 3) * 4 + (x & 3)] ? 1 : 0))], x, y);
    }
    const disc = (cx, cy, r, col) => { for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r + r * 0.6) dot(col, cx + x, cy + y); };
    if (ph === 'night') {
      [[12, 10], [30, 22], [48, 8], [66, 18], [84, 6], [20, 38], [58, 34], [118, 40], [92, 30], [6, 56]].forEach(([x, y], i) => dot(i % 3 ? '#c8d4ff' : '#ffffff', x, y));
      disc(104, 18, 8, '#fff6c8'); disc(100, 16, 7, sky[0]);
    } else { disc(104, ph === 'day' ? 18 : 40, 9, ph === 'dusk' ? '#ffe08a' : '#fff6c0'); disc(104, ph === 'day' ? 18 : 40, 7, ph === 'dusk' ? '#ffb054' : '#ffe45c'); }
    for (let x = 0; x < W; x++) {
      const a = Math.round(62 + 7 * Math.sin(x / 13) + 4 * Math.sin(x / 5 + 2)), b = Math.round(75 + 5 * Math.sin(x / 17 + 4));
      dot(land[0], x, a, 1, H - a); dot(land[1], x, b, 1, H - b); dot(land[2], x, 87, 1, H - 87);
      if ((x * 7) % 5 < 2) dot(land[1], x, 87); if ((x * 13) % 11 < 3) dot(land[3], x, 90 + ((x * 5) % 19), 2, 1);
    }
    // ต้นไม้ไกล
    [[12, 74], [24, 78], [112, 76]].forEach(([x, y]) => { dot(C.wood[1], x, y + 6, 2, 8); disc(x + 1, y, 6, land[3]); disc(x - 1, y - 2, 3, land[2]); });
    [[8, 105, '#ff7aa8'], [40, 108, '#ffffff'], [90, 107, '#ffe032'], [118, 103, '#ff7aa8']].forEach(([x, y, col]) => { dot(col, x - 1, y); dot(col, x + 1, y); dot(col, x, y - 1); dot('#ffe45c', x, y); dot(land[3], x, y + 1, 1, 2); });
    return c;
  }
  const bg = {};
  const HEART = ['01010', '11111', '11111', '01110', '00100'], ZED = ['1111', '0010', '0100', '1111'], NOTE = ['0011', '0010', '0010', '1110', '1110'];
  const glyph = (g, m, x, y, col) => { g.fillStyle = col; m.forEach((row, j) => [...row].forEach((v, i) => v === '1' && g.fillRect(x + i, y + j, 1, 1))); };

  function Scene(canvas, get) {
    canvas.width = W * Z; canvas.height = H * Z;
    const g = canvas.getContext('2d'); g.setTransform(Z, 0, 0, Z, 0, 0); g.imageSmoothingEnabled = false;
    let t = 0, act = null, x = 0, goal = 0, wait = 20, blink = 30;

    function drawMon(cv, cx, foot, squash) {
      const X = Math.round(cx - 24), Y = Math.round(foot - 52);
      const k = cv.width / 48; // รูปของผู้ใช้ละเอียดกว่า 4 เท่า
      if (squash) { g.drawImage(cv, 0, 0, 48 * k, 38 * k, X, Y + 1, 48, 38); g.drawImage(cv, 0, 39 * k, 48 * k, 14 * k, X, Y + 39, 48, 14); }
      else g.drawImage(cv, X, Y, 48, 53);
    }
    function paint() {
      const { form, mood, ready } = get(), hr = new Date().getHours(), ph = phase(hr), calm = still();
      g.drawImage((bg[ph] ||= backdrop(ph)), 0, 0);
      g.fillStyle = ph === 'night' ? '#3c4ca4' : '#ffffff';
      [[0, 26, 18], [70, 44, 13]].forEach(([o, y, w]) => { const cx = ((o + (calm ? 20 : t / 12)) % (W + 30)) - 25 | 0; g.fillRect(cx, y, w, 3); g.fillRect(cx + 3, y - 2, w - 7, 2); g.fillRect(cx + 5, y - 4, w - 13, 2); });

      const egg = form === 'egg', k = act ? t - act.t0 : 0, sleeping = !act && !egg && (hr >= 22 || hr < 5);
      let eye = 'open', mouth = 'smile', hop = 0, sq = !calm && (t >> 2) & 1;
      if (mood === 'hungry') { eye = 'sad'; mouth = 'sad'; }
      if (mood === 'full') mouth = 'flat';
      if (blink < 2) eye = 'blink';
      if (sleeping) { eye = 'sleep'; mouth = 'flat'; sq = !calm && (t >> 4) & 1; }
      if (act) {
        if (act.kind === 'eat' && k < 24) mouth = (k >> 1) & 1 ? 'open' : 'smile';
        else if (act.kind === 'train' && k < 30) { eye = 'open'; mouth = 'open'; hop = calm ? 0 : Math.abs(Math.sin(k * 0.52)) * 9; }
        else { eye = 'happy'; mouth = 'open'; hop = calm ? 0 : Math.max(0, Math.sin((k % 10) * 0.63)) * 5; }
        if (act.kind === 'eat' && k < 24) sq = (k >> 1) & 1;
        if (hop > 1) sq = 0;
      }
      const cx = 64 + Math.round(x), wob = egg && !calm && (ready || t % 40 < 8) ? [0, 1, 0, -1][(t >> 1) & 3] : 0;
      const small = egg || form === 'puff' ? 11 : 17;
      g.fillStyle = 'rgba(16,20,60,.28)'; const sw = small - Math.round(hop / 2); g.fillRect(cx - sw, GY - 1, sw * 2, 3); g.fillRect(cx - sw + 3, GY - 2, sw * 2 - 6, 5);
      drawMon(mon(form, egg ? 'open' : eye, egg ? 'smile' : mouth), cx + wob, GY - hop, sq && !egg);

      if (act && act.icon) {
        const im = ico(act.icon);
        if (act.kind === 'eat' && k < 24) { const cut = Math.min(12, (k >> 3) * 6); g.drawImage(im, 0, 0, 16 - cut, 16, cx - 38, GY - 20, 16 - cut, 16); if (!calm && k % 8 < 3) { g.fillStyle = '#fff2b0'; g.fillRect(cx - 26, GY - 8 + (k % 8), 1, 1); g.fillRect(cx - 23, GY - 11 + (k % 8), 1, 1); } }
        if (act.kind === 'train' && k < 30) { g.drawImage(im, cx + 24, Math.round(GY - 22 - hop)); g.fillStyle = '#bfe8f8'; if (k % 6 < 4) { g.fillRect(cx - 22, GY - 40 - (k % 6), 1, 2); g.fillRect(cx + 21, GY - 42 - (k % 6), 1, 2); } }
      }
      const cheer = act && (act.kind === 'happy' || k >= (act.kind === 'train' ? 30 : 24));
      if (cheer) for (let i = 0; i < 3; i++) { const u = (k * 1.3 + i * 9) % 27; glyph(g, HEART, cx - 24 + i * 21, Math.round(GY - 46 - u), i === 1 ? '#ff3f78' : '#ff9ec4'); }
      if (mood === 'hungry' && !act && !egg && !sleeping) { // ฟองความคิดตอนหิว
        const bx = Math.min(W - 24, cx + 18), by = GY - 74; g.fillStyle = '#ffffff'; g.fillRect(bx + 1, by, 20, 22); g.fillRect(bx, by + 1, 22, 20); g.fillRect(bx + 1, by + 24, 4, 3); g.fillRect(bx - 2, by + 29, 2, 2); g.drawImage(ico('bowl'), bx + 3, by + 3);
      }
      if (sleeping) { const u = calm ? 8 : (t >> 2) % 14; glyph(g, ZED, cx + 14 + (u >> 2), GY - 48 - u, '#ffffff'); }
      if (!act && !sleeping && mood === 'happy' && !calm && t % 60 < 24) glyph(g, NOTE, cx + 22, GY - 44 - (t % 60 >> 2), ph === 'night' ? '#ffffff' : '#2f4be0');
      if (ready && !act) { g.fillStyle = '#ffffff'; for (let i = 0; i < 6; i++) { const a = (calm ? 0 : t / 9) + i * 1.05; g.fillRect(Math.round(cx + Math.cos(a) * 30), Math.round(GY - 24 + Math.sin(a) * 20), i & 1 ? 1 : 2, i & 1 ? 1 : 2); } }
      if (act && k > (act.kind === 'happy' ? 18 : 44)) act = null;
    }
    function step() {
      if (document.hidden) return;
      t++; blink = blink ? blink - 1 : 25 + ((Math.random() * 30) | 0);
      const hr = new Date().getHours(), walk = !act && get().form !== 'egg' && !(hr >= 22 || hr < 5) && !still();
      if (walk) { if (wait > 0) wait--; else if (Math.abs(goal - x) < 1) { goal = Math.round(Math.random() * 44 - 22); wait = 20 + ((Math.random() * 40) | 0); } else x += Math.sign(goal - x) * 0.5; }
      paint();
    }
    paint(); setInterval(step, 100);
    return { play(kind, icon) { act = { kind, icon, t0: t }; paint(); }, paint };
  }

  // ฉากวิวัฒนาการ: เงาขาวสลับร่างเร็วขึ้นเรื่อยๆ แล้วเผยร่างใหม่
  function morph(canvas, from, to, done) {
    const S = 80; canvas.width = canvas.height = S * Z; const g = canvas.getContext('2d'); g.setTransform(Z, 0, 0, Z, 0, 0); g.imageSmoothingEnabled = false;
    const put = (cv) => g.drawImage(cv, 16, 17, 48, 53);
    const end = () => { g.clearRect(0, 0, S, S); put(mon(to, 'happy', 'open')); };
    if (still()) { end(); done(); return () => {}; }
    let k = 0;
    const id = setInterval(() => {
      k++; g.clearRect(0, 0, S, S);
      if (k < 14) put(mon(from, 'open', 'open'));
      else if (k < 62) { const sp = k < 30 ? 6 : k < 46 ? 3 : 1; put(mon(((k / sp) | 0) & 1 ? to : from, 'open', 'smile', '#ffffff')); }
      else if (k < 67) { g.fillStyle = '#ffffff'; g.fillRect(0, 0, S, S); }
      else { put(mon(to, 'happy', 'open')); if (k === 67) done(); if (k > 160) { clearInterval(id); end(); } }
    }, 50);
    return () => clearInterval(id);
  }
  Object.assign(MF, { Scene, morph });
})(globalThis);
