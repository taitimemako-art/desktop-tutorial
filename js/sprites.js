// วาดมอนและไอคอนเป็นพิกเซลอาร์ตจากรูปทรงพื้นฐาน (เส้นขอบและแสงเงาคำนวณให้อัตโนมัติ)
(function (root) {
  const MF = (root.MF = root.MF || {});

  // [เส้นขอบ, เงา, สีหลัก, แสง]
  const C = {
    red: ['#5c1020', '#b8283a', '#ee4d45', '#ff8f6b'], fire: ['#8a1f10', '#f0641e', '#ffa62b', '#ffe57a'],
    brown: ['#3a1c14', '#7a4028', '#a8623c', '#d18f5c'], bone: ['#5a4638', '#c9b08a', '#f2e4c0', '#fffaf0'],
    rock: ['#2a2430', '#5c5468', '#857c92', '#b7b0c0'], lava: ['#7a1a10', '#ff6a1f', '#ffb12e', '#fff0a0'],
    blue: ['#10245c', '#2a5cd0', '#4a92f5', '#9ad0ff'], ice: ['#1c3a6e', '#9cc4ec', '#e4f3ff', '#ffffff'],
    navy: ['#0c1440', '#1c2c80', '#3048b8', '#5c7ce8'], volt: ['#7a5400', '#f0b400', '#ffe032', '#fffac0'],
    green: ['#143c1e', '#2f8a3c', '#5cc04c', '#aee66a'], moss: ['#20341a', '#4a7030', '#74a03e', '#b4d068'],
    wood: ['#33200f', '#6e4a28', '#98703e', '#c8a066'], cream: ['#5a4a38', '#e0c8a0', '#fff0d2', '#ffffff'],
    pink: ['#7a1f4c', '#e8689c', '#ff9ec4', '#ffd6e6'], mochi: ['#7a4a5c', '#e8c4d0', '#fff2f5', '#ffffff'],
    custard: ['#7a4a10', '#f0b040', '#ffd86a', '#fff2b0'], caramel: ['#4a1c0a', '#8a3c14', '#b85a1e', '#e89048'],
    choco: ['#2e140c', '#5a2c1a', '#7e4428', '#ac6c42'], cherry: ['#6a0c1c', '#c81c34', '#f04058', '#ffa0a8'],
    gold: ['#6e4000', '#e09a10', '#ffcc2e', '#fff3a6'], sky: ['#1c4a6e', '#7cc4e4', '#bfe8f8', '#ffffff'],
    puff: ['#4a3a6e', '#b8a4e4', '#e6dcff', '#ffffff'], steel: ['#20283c', '#5c6a88', '#98a8c4', '#e0e8f4'],
  };
  const K = '#1a1224', WH = '#ffffff';

  function Pen(W, H, oy = 0) { // oy = ที่ว่างด้านบนสำหรับเขาและแผงคอ
    H += oy;
    const buf = new Array(W * H).fill(null);
    const inPoly = (p, x, y) => {
      let c = false;
      for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2)
        if (p[i + 1] > y !== p[j + 1] > y && x < ((p[j] - p[i]) * (y - p[i + 1])) / (p[j + 1] - p[i + 1]) + p[i]) c = !c;
      return c;
    };
    const hit = (s, x, y) => s[0] === 'e' ? ((x - s[1]) / s[3]) ** 2 + ((y - s[2]) / s[4]) ** 2 <= 1
      : s[0] === 'r' ? x >= s[1] && x < s[1] + s[3] && y >= s[2] && y < s[2] + s[4] : inPoly(s[1], x, y);
    const flip = (s) => s[0] === 'e' ? ['e', W - s[1], s[2], s[3], s[4]] : s[0] === 'r' ? ['r', W - s[1] - s[3], s[2], s[3], s[4]]
      : ['p', s[1].map((v, i) => (i % 2 ? v : W - v))];
    function one(ramp, shapes, o) {
      const m = new Uint8Array(W * H); let x0 = W, x1 = 0, y0 = H, y1 = 0;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const px = x + 0.5, py = y + 0.5 - oy;
        if (!shapes.some((s) => hit(s, px, py)) || (o.cut && o.cut.some((s) => hit(s, px, py)))) continue;
        if (o.on && !buf[y * W + x]) continue;
        m[y * W + x] = 1; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      }
      if (o.line !== false) for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
        const i = y * W + x; if (m[i]) continue;
        if ((x && m[i - 1]) || (x < W - 1 && m[i + 1]) || (y && m[i - W]) || (y < H - 1 && m[i + W])) buf[i] = ramp[0];
      }
      const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, hw = Math.max(2, (x1 - x0) / 2), hh = Math.max(2, (y1 - y0) / 2);
      for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
        const i = y * W + x; if (!m[i]) continue;
        const v = -0.45 * ((x - cx) / hw) - 0.8 * ((y - cy) / hh), d = (x + y) & 1 ? 0.09 : -0.09;
        buf[i] = o.flat ? ramp[o.flat] : v + d > 0.5 ? ramp[3] : v + d < -0.42 ? ramp[1] : ramp[2];
      }
    }
    const api = {
      W, H, buf,
      part(ramp, shapes, o = {}) { if (o.m) one(ramp, shapes.map(flip), o); one(ramp, shapes, o); return api; },
      px(col, ...pts) { for (const [x, y0] of pts) { const y = y0 + oy; if (x >= 0 && x < W && y >= 0 && y < H) buf[y * W + x] = col; } return api; },
      rect(col, x, y, w, h) { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) api.px(col, [i, j]); return api; },
      canvas(sil) {
        const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d');
        buf.forEach((v, i) => { if (v) { g.fillStyle = sil || v; g.fillRect(i % W, (i / W) | 0, 1, 1); } });
        return c;
      },
    };
    return api;
  }
  const e = (...a) => ['e', ...a], p = (...a) => ['p', a], r = (...a) => ['r', ...a], m = { m: true };

  // ตาและปาก: dx = ระยะจากกลางตัว, big = ตากลมโต
  function face(g, f, dx, y, { big, cheek, mouth = 5, iris } = {}) {
    const w = big ? 4 : 3, h = big ? 5 : 4, L = Math.round(24 - dx - w / 2), R = 48 - L - w;
    for (const x of [L, R]) {
      if (f.eye === 'blink' || f.eye === 'sleep') g.rect(K, x, y + h - 2, w, 1);
      else if (f.eye === 'happy') { g.rect(K, x + 1, y + 1, w - 2, 1); g.px(K, [x, y + 2], [x + w - 1, y + 2]); }
      else {
        g.rect(K, x, y, w, h);
        if (iris) g.rect(iris, x + 1, y + h - 2, w - 2, 1);
        g.rect(WH, x, y, big ? 2 : 1, big ? 2 : 2);
      }
      if (f.eye === 'sad') { g.rect(K, x, y - 2, w, 1); g.px(K, x === L ? [x - 1, y - 1] : [x + w, y - 1]); }
    }
    if (cheek) { g.rect(cheek, L - 2, y + h, 3, 1); g.rect(cheek, R + w - 1, y + h, 3, 1); }
    const my = y + mouth;
    if (f.mouth === 'open') { g.rect(K, 22, my - 1, 4, 3); g.rect('#f0586a', 23, my + 1, 2, 1); }
    else if (f.mouth === 'sad') { g.rect(K, 23, my, 2, 1); g.px(K, [22, my + 1], [25, my + 1]); }
    else if (f.mouth === 'flat') g.rect(K, 23, my, 2, 1);
    else if (f.mouth === 'none') return;
    else { g.px(K, [22, my], [25, my]); g.rect(K, 23, my + 1, 2, 1); }
  }

  const draw = {
    egg(g) {
      g.part(C.cream, [e(24, 32, 11.5, 13.5), e(24, 26, 9, 11)]);
      g.part(C.blue, [e(17, 27, 3, 3.4), e(30, 21.5, 2.6, 2.6), e(29, 36, 4, 3.6), e(18.5, 40, 2.4, 2)], { line: false, on: true });
      g.part(C.pink, [e(24, 30, 1.8, 1.8), e(34, 29, 1.6, 2), e(22, 18.5, 1.6, 1.4)], { line: false, on: true });
    },
    puff(g, f) {
      g.part(C.puff, [e(19, 45, 3.5, 2)], m);
      g.part(C.puff, [e(24, 35, 12, 10), p(18, 28, 17, 21, 22, 26, 24, 18, 27, 26, 32, 21, 30, 28), e(13, 36, 3, 3), e(35, 36, 3, 3)]);
      face(g, f, 5, 32, { big: true, cheek: '#ff9ec4', mouth: 6 });
    },
    pow1(g, f) {
      g.part(C.brown, [e(18, 44.5, 4.5, 2.5)], m);
      g.part(C.red, [e(24, 37, 9, 8)]);
      g.part(C.bone, [e(24, 39, 5.5, 5)], { line: false });
      g.part(C.bone, [p(12, 19, 8, 11, 11.5, 10, 17, 16)], m);
      g.part(C.red, [e(10, 22.5, 4, 2.6)], m);
      g.part(C.red, [e(24, 23, 13, 10.5)]);
      g.part(C.fire, [p(20, 14, 22, 7, 24, 11, 27, 6, 28, 14)]);
      g.part(C.bone, [e(24, 28, 6.5, 4)], { line: false });
      g.part(C.brown, [e(12, 37, 4, 4)], m);
      face(g, f, 6.5, 20, { big: true, cheek: '#ffb09a', mouth: 8 });
      g.px(K, [21, 26], [26, 26]);
    },
    pow2(g, f) {
      g.part(C.brown, [r(13, 40, 7, 6)], m);
      g.part(C.red, [p(13, 30, 35, 30, 33, 43, 15, 43)]);
      g.part(C.red, [e(24, 28, 15, 9.5)]);
      g.part(C.red, [e(8.5, 31, 4.6, 7)], m);
      g.part(C.brown, [e(8, 38.5, 4.6, 4.2)], m);
      g.part(C.bone, [e(24, 36, 7, 5.5)], { line: false });
      g.part(C.fire, [p(17, 14, 14, 6, 19, 9, 20, 2, 24, 7, 28, 1, 29, 9, 34, 5, 31, 14)]);
      g.part(C.bone, [p(14, 20, 5, 17, 2, 8, 7, 11, 11, 13, 17, 14)], m);
      g.part(C.red, [e(24, 20, 10, 8.5)]);
      g.part(C.bone, [e(24, 25.5, 6.5, 4)]);
      g.px(K, [21, 24], [26, 24], [21, 25], [26, 25]);
      face(g, f, 5, 17, { mouth: 10, iris: '#ffb12e' });
      if (f.eye === 'open') g.px(K, [15, 15], [16, 15], [17, 16], [18, 16], [32, 15], [31, 15], [30, 16], [29, 16]);
    },
    pow3(g, f) {
      g.part(C.rock, [p(10, 46, 11, 36, 21, 36, 21, 46)], m);
      g.part(C.rock, [p(11, 20, 37, 20, 33, 40, 15, 40)]);
      g.part(C.lava, [p(24, 25, 28, 30, 24, 36, 20, 30)]);
      g.part(C.lava, [r(17, 30, 2, 1), r(18, 31, 2, 1), r(29, 30, 2, 1), r(28, 31, 2, 1), r(23, 37, 2, 3)], { line: false });
      g.part(C.rock, [p(1, 30, 9, 28, 11, 42, 2, 43)], m);
      g.part(C.lava, [r(3, 36, 5, 1), r(5, 37, 1, 3)], { line: false, m: true });
      g.part(C.moss, [p(1, 22, 5, 12, 13, 11, 17, 18, 15, 27, 2, 29)], m);
      g.part(C.rock, [p(3, 23, 13, 18, 15, 26, 3, 28)], { m: true, line: false });
      g.part(C.lava, [p(14, 9, 15, 0, 19, 8)], m);
      g.part(C.lava, [p(21, 5, 24, -3, 27, 5)]);
      g.part(C.rock, [p(14, 8, 19, 4, 29, 4, 34, 8, 33, 18, 28, 21, 20, 21, 15, 18)]);
      if (f.eye === 'open' || f.eye === 'sad') { g.rect(K, 16, 9, 6, 4); g.rect(K, 26, 9, 6, 4); g.rect('#ffd84a', 18, 10, 3, 2); g.rect('#ffd84a', 27, 10, 3, 2); }
      else { g.rect(K, 17, 11, 4, 1); g.rect(K, 27, 11, 4, 1); }
      if (f.mouth === 'open') g.rect(K, 20, 15, 8, 4).rect('#ff6a1f', 21, 17, 6, 2);
      else g.rect(K, 20, 16, 8, 1).px(K, [19, 15], [28, 15]);
    },
    spd1(g, f) {
      g.part(C.ice, [e(36, 38, 4, 4)]);
      g.part(C.blue, [e(18, 45, 5, 2)], m);
      g.part(C.blue, [e(24, 38, 8, 7)]);
      g.part(C.ice, [e(24, 40, 4.6, 4.6)], { line: false });
      g.part(C.blue, [p(17, 20, 8, 12, 5, 2, 12, 5, 21, 17)], m);
      g.part(C.ice, [p(16, 17, 10, 11, 8, 5, 13, 8, 18, 15)], { m: true, line: false });
      g.part(C.blue, [e(24, 25, 11.5, 9.5)]);
      g.part(C.volt, [p(24, 13, 28, 13, 25, 18, 28, 18, 22, 25, 23.5, 20, 21, 20)]);
      g.part(C.blue, [e(14.5, 36, 2.6, 3.6)], m);
      face(g, f, 6, 24, { big: true, cheek: '#ff9ec4', mouth: 6 });
    },
    spd2(g, f) {
      g.part(C.blue, [p(30, 38, 38, 32, 40, 20, 46, 28, 44, 40, 34, 44)]);
      g.part(C.ice, [p(40, 20, 46, 28, 45, 32, 39, 27)], { line: false });
      g.part(C.blue, [p(18, 38, 10, 32, 8, 20, 2, 28, 4, 40, 14, 44)]);
      g.part(C.ice, [p(8, 20, 2, 28, 3, 32, 9, 27)], { line: false });
      g.part(C.blue, [r(15, 38, 6, 8)], m);
      g.part(C.ice, [r(15, 43, 6, 3)], m);
      g.part(C.blue, [e(24, 36, 9, 8)]);
      g.part(C.ice, [p(18, 30, 30, 30, 27, 42, 24, 44, 21, 42)], { line: false });
      g.part(C.volt, [p(14, 28, 34, 28, 35, 32, 24, 34, 13, 32)]);
      g.part(C.volt, [p(31, 31, 39, 34, 37, 39, 34, 36, 30, 34)]);
      g.part(C.blue, [p(12, 20, 9, 2, 22, 12)], m);
      g.part(C.navy, [p(14, 16, 11.5, 7, 19, 12)], { m: true, line: false });
      g.part(C.blue, [p(9, 18, 16, 11, 32, 11, 39, 18, 33, 26, 24, 31, 15, 26)]);
      g.part(C.ice, [p(10, 19, 19, 23, 24, 25, 29, 23, 38, 19, 33, 26, 24, 31, 15, 26)], { line: false });
      g.rect(K, 23, 25, 2, 2);
      face(g, f, 6, 17, { mouth: 10, iris: '#ffe032' });
    },
    spd3(g, f) {
      g.part(C.navy, [p(19, 24, 8, 26, 1, 38, 0, 18, 3, 6, 10, 2, 11, 12, 18, 16)], m);
      g.part(C.blue, [p(18, 22, 9, 21, 4, 28, 4, 14, 8, 8, 11, 15, 18, 17)], { m: true, line: false });
      g.part(C.volt, [p(3, 6, 5, 8, 2, 16, 1, 26, 0, 18)], { m: true, line: false });
      g.part(C.volt, [p(20, 38, 16, 47, 22, 44, 24, 47, 26, 44, 32, 47, 28, 38)]);
      g.part(C.volt, [r(18, 41, 3, 5)], m);
      g.part(C.blue, [e(24, 30, 9, 12)]);
      g.part(C.ice, [p(18, 25, 30, 25, 28, 36, 24, 41, 20, 36)], { line: false });
      g.part(C.volt, [p(25, 27, 28, 27, 25.5, 31, 28, 31, 22, 38, 23, 33, 20.5, 33)]);
      g.part(C.volt, [p(17, 10, 11, 5, 14, 4, 13, 0, 21, 7)], m);
      g.part(C.volt, [p(21, 8, 24, -4, 27, 8)]);
      g.part(C.blue, [e(24, 15, 9, 8.5)]);
      g.part(C.ice, [p(16, 15, 24, 11, 32, 15, 30, 21, 24, 23, 18, 21)], { line: false });
      face(g, { ...f, mouth: 'none' }, 5.5, 12, { iris: '#ffe032' });
      if (f.mouth === 'open') { g.part(C.volt, [p(20.5, 17, 27.5, 17, 24, 21)]); g.rect(K, 22, 21, 4, 2); }
      else g.part(C.volt, [p(20.5, 17, 27.5, 17, 24, 23)]);
    },
    spr1(g, f) {
      g.part(C.wood, [e(19, 45, 3.6, 2)], m);
      g.part(C.wood, [r(23, 13, 2, 9)]);
      g.part(C.green, [p(23, 15, 17, 14, 9, 8, 8, 3, 16, 3, 22, 8)], m);
      g.part(C.green, [e(24, 33, 11.5, 12)]);
      g.part(C.cream, [e(24, 34, 8.5, 8)], { line: false });
      g.part(C.green, [e(12, 36, 2.6, 4)], m);
      face(g, f, 4.5, 30, { big: true, cheek: '#ffb09a', mouth: 6 });
    },
    spr2(g, f) {
      g.part(C.wood, [p(18, 14, 13, 12, 8, 6, 9, 1, 11, 6, 13, 8, 13, 2, 15, 2, 16, 9, 20, 12)], m);
      g.part(C.moss, [e(8, 4, 3, 2.6), e(14, 2.5, 2.6, 2.2), e(11, 10, 2.4, 2)], m);
      g.part(C.brown, [r(15, 36, 5, 10)], m);
      g.part(C.wood, [r(15, 43, 5, 3)], m);
      g.part(C.brown, [e(24, 35, 10.5, 8)]);
      g.part(C.moss, [p(13, 29, 35, 29, 36, 36, 32, 34, 30, 40, 27, 36, 24, 42, 21, 36, 18, 40, 16, 34, 12, 36)]);
      g.part(C.cherry, [e(18, 33, 1.4, 1.4), e(30, 32, 1.4, 1.4), e(24, 36, 1.4, 1.4)], { line: false });
      g.part(C.brown, [p(15, 18, 5, 15, 7, 21, 15, 23)], m);
      g.part(C.brown, [p(15, 14, 33, 14, 33, 23, 28, 31, 20, 31, 15, 23)]);
      g.part(C.cream, [e(24, 27.5, 4.6, 3.6)], { line: false });
      g.rect(K, 22, 25, 4, 2);
      g.part(C.moss, [p(18, 14, 20, 10, 24, 12, 28, 10, 30, 14, 24, 19)]);
      face(g, f, 6, 19, { mouth: 9 });
    },
    spr3(g, f) {
      g.part(C.wood, [p(17, 14, 9, 13, 3, 7, 3, 1, 6, 6, 10, 8, 10, 0, 13, 0, 14, 8, 20, 11)], m);
      g.part(C.green, [e(4, 3, 3.6, 3), e(11, 1.5, 3, 2.4), e(6, 10, 3, 2.4)], m);
      g.part(C.pink, [e(4, 3, 1.3, 1.3), e(10, 9, 1.3, 1.3)], { m: true, line: false });
      g.part(C.moss, [p(14, 22, 34, 22, 41, 46, 7, 46)]);
      g.part(C.green, [p(15, 26, 33, 26, 35, 33, 31, 31, 28, 36, 24, 32, 20, 36, 17, 31, 13, 33)]);
      g.part(C.green, [p(10, 38, 38, 38, 40, 46, 36, 43, 32, 47, 28, 43, 24, 47, 20, 43, 16, 47, 12, 43, 8, 46)]);
      g.part(C.moss, [p(14, 25, 5, 33, 9, 38, 16, 33)], m);
      g.part(C.wood, [e(8, 36, 2.6, 2.6)], m);
      g.part(C.wood, [r(41, 14, 2, 32)]);
      g.part(C.gold, [e(42, 14, 3.4, 3.4)]);
      g.part(C.wood, [p(14, 11, 34, 11, 35, 20, 30, 26, 18, 26, 13, 20)]);
      g.part(C.cream, [p(16, 20, 32, 20, 31, 28, 27, 33, 24, 40, 21, 33, 17, 28)]);
      g.part(C.green, [p(13, 13, 16, 7, 24, 10, 32, 7, 35, 13, 24, 15)]);
      face(g, f, 5, 15, { mouth: 8 });
      g.rect('#fff0d2', 16, 13, 5, 2); g.rect('#fff0d2', 27, 13, 5, 2);
    },
    swt1(g, f) {
      g.part(C.mochi, [p(36, 40, 42, 36, 42, 30, 45, 31, 45, 38, 38, 44)]);
      g.part(C.mochi, [p(12, 30, 11, 18, 21, 25)], m);
      g.part(C.pink, [p(14, 26, 13, 21, 18, 25)], { m: true, line: false });
      g.part(C.mochi, [e(24, 36, 15, 10.5), r(12, 40, 24, 6)]);
      g.part(C.pink, [e(24, 27.5, 5, 2.2)], { line: false });
      g.part(C.mochi, [e(17, 45, 3, 2)], m);
      face(g, f, 6, 32, { big: true, cheek: '#ff9ec4', mouth: 6 });
      g.px('#c98aa0', [10, 36], [11, 36], [10, 38], [11, 38], [36, 36], [37, 36], [36, 38], [37, 38]);
    },
    swt2(g, f) {
      g.part(C.choco, [e(17, 45, 4, 2)], m);
      g.part(C.steel, [e(24, 43, 17, 2.6)]);
      g.part(C.custard, [e(8, 31, 3, 4.6)], m);
      g.part(C.custard, [p(13, 15, 35, 15, 39, 42, 9, 42)]);
      g.part(C.caramel, [p(13, 11, 35, 11, 37, 23, 33, 21, 32, 26, 29, 25, 28, 20, 24, 22, 20, 20, 18, 28, 15, 27, 14, 21, 11, 23)]);
      g.part(C.mochi, [e(24, 10, 7.5, 3), e(24, 7, 4.5, 3)]);
      g.part(C.cherry, [e(24, 3.5, 3, 3)]);
      g.px('#ffffff', [23, 2]);
      face(g, f, 6, 28, { big: true, cheek: '#ff8f6b', mouth: 6 });
    },
    swt3(g, f) {
      g.part(C.custard, [p(35, 42, 43, 38, 43, 28, 45, 28, 46, 40, 37, 46)]);
      g.part(C.choco, [e(44, 26.5, 3, 3)]);
      g.part(C.custard, [e(16, 43, 5, 3.4)], m);
      g.part(C.custard, [e(24, 38, 11, 8)]);
      g.part(C.cream, [e(24, 40, 6, 5)], { line: false });
      g.part(C.caramel, [e(24, 18.5, 19, 17.5)]);
      g.part(C.pink, [e(24, 17.5, 17.5, 16), e(8, 24, 2.4, 4), e(39, 25, 2.4, 5), e(14, 32, 3, 3), e(33, 33, 2.6, 2.6)]);
      const sp = ['#ffe032', '#4a92f5', '#5cc04c', '#ffffff', '#f04058'];
      [[12, 8], [17, 4], [25, 3], [33, 6], [37, 12], [39, 19], [37, 26], [9, 14], [8, 21], [11, 27], [30, 3], [21, 5], [34, 30], [15, 31]]
        .forEach(([x, y], i) => g.rect(sp[i % 5], x, y, i % 2 ? 2 : 1, i % 2 ? 1 : 2));
      g.part(C.custard, [e(15.5, 11.5, 3, 3)], m);
      g.part(C.custard, [e(24, 19, 10.5, 10)]);
      g.part(C.cream, [e(24, 23.5, 5.4, 3.8)], { line: false });
      g.rect(C.choco[1], 22, 20, 4, 2);
      face(g, f, 5.5, 15, { cheek: '#ff8f6b', mouth: 8 });
    },
    sun(g, f) {
      g.part(C.fire, [p(24, -4, 27, 3, 35, -1, 34, 6, 42, 6, 38, 12, 45, 17, 38, 19, 40, 26, 24, 26, 8, 26, 10, 19, 3, 17, 10, 12, 6, 6, 14, 6, 13, -1, 21, 3)]);
      g.part(C.ice, [p(16, 28, 7, 20, 0, 21, 2, 28, 1, 34, 6, 33, 9, 38, 15, 35)], m);
      g.part(C.sky, [p(15, 30, 8, 24, 3, 24, 5, 29, 10, 33, 15, 33)], { m: true, line: false });
      g.part(C.gold, [p(32, 42, 41, 44, 45, 38, 47, 42, 43, 47, 32, 47)]);
      g.part(C.gold, [e(16.5, 43.5, 5, 3.4)], m);
      g.part(C.gold, [e(24, 36, 10, 9.5)]);
      g.part(C.cream, [e(24, 38, 6, 7)], { line: false });
      g.rect('#e0c8a0', 20, 35, 8, 1); g.rect('#e0c8a0', 19, 39, 10, 1); g.rect('#e0c8a0', 20, 43, 8, 1);
      g.part(C.gold, [e(13.5, 34, 2.8, 4)], m);
      g.part(C.cream, [p(17, 9, 11, 3, 12, -2, 16, 2, 21, 7)], m);
      g.part(C.gold, [p(13, 16, 7, 15, 12, 22, 16, 22)], m);
      g.part(C.gold, [e(24, 16, 11, 9.5)]);
      g.part(C.cream, [e(24, 21, 6.5, 4.2)], { line: false });
      g.part(C.red, [e(24, 10.5, 2, 2.4)]);
      g.px(K, [22, 19], [25, 19]);
      face(g, f, 6, 13, { big: true, cheek: '#ff8f6b', mouth: 9, iris: '#4a92f5' });
    },
  };

  const icon = {
    bowl: (g) => g.part(C.ice, [e(8, 6, 5, 3)]).part(C.red, [p(1, 7, 15, 7, 12, 14, 4, 14)]),
    meat: (g) => g.part(C.bone, [p(10, 9, 14, 12, 15, 15, 12, 14, 9, 11)]).part(C.brown, [e(6.5, 6.5, 5.5, 5)]).part(C.red, [e(6, 6, 2.4, 2)], { line: false }),
    leaf: (g) => g.part(C.green, [p(2, 13, 2, 6, 7, 2, 14, 2, 14, 8, 9, 13)]).px(C.green[0], [4, 12], [5, 11], [6, 10], [7, 9], [8, 8], [9, 7], [10, 6], [3, 13], [2, 14]),
    apple: (g) => g.part(C.wood, [r(8, 1, 1, 4)]).part(C.cherry, [e(5.5, 9, 4, 5), e(10.5, 9, 4, 5)]).part(C.green, [e(11, 3, 2, 1.2)]),
    cup: (g) => g.part(C.sky, [p(3, 2, 13, 2, 11, 14, 5, 14)]).part(C.blue, [p(3.6, 6, 12.4, 6, 11, 14, 5, 14)], { line: false }),
    cake: (g) => g.part(C.custard, [r(2, 8, 12, 6)]).part(C.pink, [p(2, 6, 14, 6, 14, 10, 11, 9, 9, 11, 6, 9, 4, 11, 2, 10)]).part(C.cherry, [e(8, 4, 2, 2)]),
    shoe: (g) => g.part(C.blue, [p(2, 4, 7, 4, 9, 8, 14, 9, 14, 12, 2, 12)]).part(C.ice, [r(2, 12, 12, 2)]).px(WH, [7, 6], [8, 7], [6, 8]),
    bell: (g) => g.part(C.steel, [r(4, 7, 8, 2)]).part(C.navy, [r(2, 4, 3, 8)], { m: true }).part(C.navy, [r(1, 6, 1, 4)], { m: true }),
    lotus: (g) => g.part(C.pink, [p(1, 7, 8, 9, 8, 14, 4, 13)], m).part(C.mochi, [p(8, 2, 11, 8, 8, 14, 5, 8)]),
    flame: (g) => g.part(C.fire, [p(8, 1, 12, 6, 13, 10, 11, 14, 5, 14, 3, 10, 4, 6, 6, 8)]).part(C.volt, [e(8, 11.5, 2.4, 2.8)], { line: false }),
    noodle: (g) => g.part(C.volt, [e(8, 6, 5.5, 3)]).part(C.wood, [p(10, 6, 14, 0, 15, 1, 12, 7)]).part(C.navy, [p(1, 7, 15, 7, 12, 14, 4, 14)]),
    star: (g) => g.part(C.gold, [p(8, 1, 10, 6, 15, 6, 11, 9.5, 12.5, 15, 8, 11.5, 3.5, 15, 5, 9.5, 1, 6, 6, 6)]),
    heart: (g) => g.part(C.cherry, [e(5, 6, 3.6, 3.6), e(11, 6, 3.6, 3.6), p(1.8, 7.5, 14.2, 7.5, 8, 14)]),
    house: (g) => g.part(C.cream, [r(3, 7, 10, 7)]).part(C.red, [p(0, 8, 8, 1, 16, 8)]).rect(C.brown[2], 7, 10, 3, 4),
    book: (g) => g.part(C.blue, [r(2, 2, 12, 12)]).part(C.ice, [r(4, 4, 8, 8)], { line: false }).rect('#4a92f5', 5, 6, 6, 1).rect('#4a92f5', 5, 8, 6, 1).rect('#4a92f5', 5, 10, 4, 1),
    egg: (g) => g.part(C.cream, [e(8, 9, 5, 6)]).part(C.pink, [e(6, 7, 1.4, 1.4), e(10, 11, 1.6, 1.4)], { line: false }),
    chart: (g) => g.part(C.green, [r(2, 9, 3, 5)]).part(C.volt, [r(7, 5, 3, 9)]).part(C.red, [r(12, 2, 2, 12)]),
    face: (g) => g.part(C.gold, [e(8, 8, 6, 6)]).rect(K, 5, 6, 2, 2).rect(K, 9, 6, 2, 2).px(K, [5, 10], [10, 10]).rect(K, 6, 11, 4, 1),
    pow: (g) => icon.bell(g), spd: (g) => g.part(C.volt, [p(9, 1, 14, 1, 10, 6, 13, 6, 5, 15, 7, 9, 3, 9)]), spr: (g) => icon.leaf(g), swt: (g) => icon.cake(g),
    empty: (g) => g.part(['#8b93b8', '#c8cee4', '#dde2f2', '#eef1fa'], [p(3, 2, 13, 2, 11, 14, 5, 14)]),
  };
  const catIcon = { rice: 'bowl', noodle: 'noodle', protein: 'meat', veg: 'leaf', fruit: 'apple', drink: 'cup', snack: 'cake' };

  const cache = new Map();
  const memo = (k, fn) => { if (!cache.has(k)) cache.set(k, fn()); return cache.get(k); };
  // รูปที่ผู้ใช้ใส่เอง: วางลงกรอบเดียวกับมอนที่วาดไว้ (48×53 ที่ความละเอียด 4 เท่า) เท้าอยู่ระดับเดียวกัน
  const skins = {}, SIZE = [30, 32, 40, 46, 50], Q = 4;
  function fit(im, form) {
    const c = document.createElement('canvas'); c.width = 48 * Q; c.height = 53 * Q; const g = c.getContext('2d');
    const box = SIZE[MF.forms[form].stage] * Q, w0 = im.naturalWidth, h0 = im.naturalHeight, pixel = Math.max(w0, h0) <= 96;
    let k = Math.min(box / Math.max(w0, h0), c.width / w0); if (pixel && k > 1) k = Math.floor(k);
    const w = Math.round(w0 * k), h = Math.round(h0 * k); g.imageSmoothingEnabled = !pixel; g.imageSmoothingQuality = 'high';
    g.drawImage(im, Math.round((c.width - w) / 2), 52 * Q - h, w, h); return c;
  }
  async function setSkin(s) {
    const old = skins[s.form]; for (const k of cache.keys()) if (k.slice(1).startsWith(s.form + '|')) cache.delete(k);
    if (!s.img && !s.name) { delete skins[s.form]; return; }
    const next = { name: s.name, src: s.img, cv: old && old.src === s.img ? old.cv : null }; skins[s.form] = next;
    if (s.img && !next.cv) try { const im = new Image(); im.src = s.img; await im.decode(); if (skins[s.form] === next) next.cv = fit(im, s.form); } catch { next.src = ''; }
  }
  const tint = (cv, col) => { const c = document.createElement('canvas'); c.width = cv.width; c.height = cv.height; const g = c.getContext('2d'); g.drawImage(cv, 0, 0); g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height); return c; };
  const skinned = (form) => !!(skins[form] && skins[form].cv);
  const formName = (form) => (skins[form] && skins[form].name) || MF.forms[form].name;

  // เตรียมรูปก่อนเก็บ: ลบพื้นหลังสีพื้นจากขอบ ตัดขอบว่าง แล้วย่อ
  async function prepare(file, cut) {
    const url = URL.createObjectURL(file);
    try {
      const im = new Image(); im.src = url; await im.decode();
      const k = Math.min(1, 512 / Math.max(im.naturalWidth, im.naturalHeight)), W = Math.max(1, Math.round(im.naturalWidth * k)), H = Math.max(1, Math.round(im.naturalHeight * k));
      const c = document.createElement('canvas'); c.width = W; c.height = H; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0, W, H);
      const d = g.getImageData(0, 0, W, H), a = d.data, at = (i, q) => a[i * 4 + q];
      const corner = [0, W - 1, (H - 1) * W, H * W - 1], far = (i, j) => Math.abs(at(i, 0) - at(j, 0)) + Math.abs(at(i, 1) - at(j, 1)) + Math.abs(at(i, 2) - at(j, 2));
      const plain = corner.every((i) => at(i, 3) > 200 && far(i, 0) < 60);
      if (plain && cut !== false) {
        const seen = new Uint8Array(W * H), todo = [], ref = [at(0, 0), at(0, 1), at(0, 2)];
        const add = (i) => { if (!seen[i] && Math.abs(at(i, 0) - ref[0]) + Math.abs(at(i, 1) - ref[1]) + Math.abs(at(i, 2) - ref[2]) < 72) { seen[i] = 1; todo.push(i); } };
        for (let x = 0; x < W; x++) { add(x); add((H - 1) * W + x); } for (let y = 0; y < H; y++) { add(y * W); add(y * W + W - 1); }
        while (todo.length) { const i = todo.pop(), x = i % W; if (x) add(i - 1); if (x < W - 1) add(i + 1); if (i >= W) add(i - W); if (i < W * (H - 1)) add(i + W); }
        seen.forEach((v, i) => { if (v) a[i * 4 + 3] = 0; }); g.putImageData(d, 0, 0);
      }
      let x0 = W, y0 = H, x1 = -1, y1 = -1;
      for (let i = 0; i < W * H; i++) if (at(i, 3) > 16) { const x = i % W, y = (i / W) | 0; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      if (x1 < 0) throw new Error('empty');
      const w = x1 - x0 + 1, h = y1 - y0 + 1;
      for (const max of [192, 128, 96]) {
        const s = Math.min(1, max / Math.max(w, h)), o = document.createElement('canvas'); o.width = Math.max(1, Math.round(w * s)); o.height = Math.max(1, Math.round(h * s));
        const q = o.getContext('2d'); q.imageSmoothingEnabled = s < 1; q.imageSmoothingQuality = 'high'; q.drawImage(c, x0, y0, w, h, 0, 0, o.width, o.height);
        const img = o.toDataURL('image/png'); if (img.length < 150000 || max === 96) return { img, plain };
      }
    } finally { URL.revokeObjectURL(url); }
  }

  const drawn = (form, eye, mouth, sil) => memo(`m${form}|${eye}|${mouth}|${sil}`, () => { const g = Pen(48, 48, 5); draw[form](g, { eye, mouth }); return g.canvas(sil); });
  const mon = (form, eye = 'open', mouth = 'smile', sil = '') => skinned(form) ? (sil ? memo(`s${form}|${sil}`, () => tint(skins[form].cv, sil)) : skins[form].cv) : drawn(form, eye, mouth, sil);
  const drawnUrl = (form) => drawn(form, 'open', 'smile', '').toDataURL();
  const ico = (name) => memo('i' + name, () => { const g = Pen(16, 16); icon[name](g); return g.canvas(); });
  const monUrl = (form, sil) => memo(`u${form}|${sil || ''}`, () => mon(form, 'open', 'smile', sil || '').toDataURL());
  const icoUrl = (name) => memo('v' + name, () => ico(name).toDataURL());

  Object.assign(MF, { formName, spr: { skins, skinned, setSkin, prepare, drawnUrl, mon, ico, monUrl, icoUrl, catIcon, C } });
})(globalThis);
