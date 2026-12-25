'use strict';
// Reads a receipt photo on this device. The picture is never uploaded.
const Receipt = (() => {
  const DIR = new URL('ocr/7.0.0/', document.baseURI).href;
  let lib;
  const loadLib = () => lib ||= new Promise((ok, fail) => {
    const s = document.createElement('script');
    s.src = DIR + 'tesseract.min.js';
    s.onload = ok;
    s.onerror = () => { lib = null; s.remove(); fail(new Error('load')); };
    document.head.append(s);
  });

  // Greyscale, and divide by the local background so shadows on the paper disappear.
  async function prepare(url) {
    const img = new Image();
    img.src = url;
    await img.decode();
    const w0 = img.naturalWidth, h0 = img.naturalHeight;
    const k = Math.min(1600 / w0, 3200 / h0, 2);
    const w = Math.max(1, Math.round(w0 * k)), h = Math.max(1, Math.round(h0 * k));
    const draw = (src, cw, ch) => {
      const c = document.createElement('canvas');
      c.width = cw; c.height = ch;
      const x = c.getContext('2d', { willReadFrequently: true });
      x.fillStyle = '#fff'; x.fillRect(0, 0, cw, ch);
      x.imageSmoothingQuality = 'high';
      x.drawImage(src, 0, 0, cw, ch);
      return c;
    };
    const main = draw(img, w, h);
    const back = draw(draw(main, Math.ceil(w / 40), Math.ceil(h / 40)), w, h);
    const ctx = main.getContext('2d');
    const px = ctx.getImageData(0, 0, w, h), p = px.data;
    const q = back.getContext('2d').getImageData(0, 0, w, h).data;
    for (let i = 0; i < p.length; i += 4) {
      const v = p[i] * .3 + p[i + 1] * .59 + p[i + 2] * .11;
      const b = q[i] * .3 + q[i + 1] * .59 + q[i + 2] * .11;
      p[i] = p[i + 1] = p[i + 2] = Math.min(255, v / Math.max(b, 1) * 235);
    }
    ctx.putImageData(px, 0, 0);
    return main;
  }

  async function read(url, onProgress, signal) {
    const stop = () => { if (signal.aborted) throw new DOMException('', 'AbortError'); };
    const [canvas] = await Promise.all([prepare(url), loadLib()]);
    stop();
    const worker = await Tesseract.createWorker(['tha', 'eng'], 1, {
      workerPath: DIR + 'worker.min.js', corePath: DIR, langPath: DIR, workerBlobURL: false,
      logger: m => { if (m.status === 'recognizing text') onProgress(m.progress); },
    });
    try {
      stop();
      await worker.setParameters({ tessedit_pageseg_mode: '6', preserve_interword_spaces: '1' });
      const job = worker.recognize(canvas);
      const aborted = new Promise((_, no) => signal.addEventListener('abort', () => no(new DOMException('', 'AbortError')), { once: true }));
      return (await Promise.race([job, aborted])).data.text;
    } finally { worker.terminate(); }
  }

  // Thai vowel and tone marks are what OCR gets wrong most, so compare words without them.
  const squash = s => s.toLowerCase().replace(/ํา/g, 'ำ').replace(/เเ/g, 'แ').replace(/[\s\u0e31\u0e34-\u0e3a\u0e47-\u0e4e]/g, '');
  const words = list => { const w = list.split('|').map(squash); return s => w.some(x => s.includes(x)); };
  const STRONG = words('สุทธิ|รวมทั้งสิ้น|รวมทั้งหมด|ยอดชำระ|ยอดที่ต้องชำระ|ยอดโอน|จำนวนเงินที่ชำระ|grand total|net total|total due|amount due|net amount|total amount');
  const TOTAL = words('รวม|ยอด|จำนวน|total|amount');
  const NOT = words('ก่อน|เงินสด|ทอน|ภาษี|ส่วนลด|ธรรมเนียม|คงเหลือ|แต้ม|คะแนน|change|cash|vat|tax|discount|sub total|subtotal|balance|point');
  const MONTHS = ['มค|jan', 'กพ|feb', 'มีค|มีนา|mar', 'เมย|เมษา|apr', 'พค|พฤษภา|may', 'มิย|มิถุ|jun', 'กค|กรกฎ|jul', 'สค|สิงหา|aug', 'กย|กันยา|sep', 'ตค|ตุลา|oct', 'พย|พฤศจิ|nov', 'ธค|ธันวา|dec', ].map(s => s.split('|').map(squash));
  MONTHS[0].push(squash('มกรา')); MONTHS[1].push(squash('กุมภา'));
  // name (used as the note), category, spellings
  const SHOPS = [
    ['7-Eleven', 'ของใช้', '7-eleven|7eleven|seven eleven|เซเว่น|ซีพี ออลล์|cp all'],
    ["Lotus's", 'ของใช้', 'lotus|โลตัส'], ['Big C', 'ของใช้', 'big c|บิ๊กซี'], ['Makro', 'ของใช้', 'makro|แม็คโคร'],
    ['Tops', 'ของใช้', 'tops market|tops daily|ท็อปส์'], ['CJ', 'ของใช้', 'cj more|cj express|ซีเจ'],
    ['Shopee', 'ของใช้', 'shopee'], ['Lazada', 'ของใช้', 'lazada'],
    ['Café Amazon', 'อาหาร', 'cafe amazon|café amazon|คาเฟ่ อเมซอน'], ['Starbucks', 'อาหาร', 'starbucks'],
    ['KFC', 'อาหาร', 'kfc'], ['MK', 'อาหาร', 'mk restaurant|เอ็มเค'], ["McDonald's", 'อาหาร', 'mcdonald'],
    ['', 'ที่อยู่/บิล', 'ค่าไฟฟ้า|การไฟฟ้า|การประปา|ค่าน้ำประปา'],
    ['', 'สุขภาพ', 'โรงพยาบาล|ร้านขายยา|เภสัช|คลินิก|pharmacy|hospital|clinic'],
    ['PTT', 'เดินทาง', 'ptt station|ปตท'], ['', 'เดินทาง', 'ดีเซล|แก๊สโซฮอล์|gasohol|diesel|ทางพิเศษ'],
    ['', 'อาหาร', 'ร้านอาหาร|ภัตตาคาร|กาแฟ|ก๋วยเตี๋ยว|restaurant|coffee|cafe'],
  ].map(([note, category, w]) => ({ note, category, hit: words(w) }));

  function toDate(y, m, d, today) {
    y = Number(y); m = Number(m); d = Number(d);
    if (y < 100) y += y > today.getFullYear() % 100 + 1 ? 2500 : 2000;
    if (y > 2400) y -= 543;
    const t = new Date(y, m - 1, d);
    // A receipt is from the recent past; anything else is a misread.
    if (t.getMonth() !== m - 1 || t.getDate() !== d || t > today || today - t > 5 * 366 * 864e5) return '';
    return `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  }
  function findDate(line, today) {
    let m = line.match(/(?:^|\D)(20\d\d|25\d\d)[-\/.](\d\d?)[-\/.](\d\d?)(?!\d)/);
    if (m) { const r = toDate(m[1], m[2], m[3], today); if (r) return r; }
    m = line.match(/(?:^|\D)(\d\d?)\s?[-\/.]\s?(\d\d?)\s?[-\/.]\s?(\d{4}|\d\d)(?!\d)/);
    if (m) { const r = toDate(m[3], m[2], m[1], today); if (r) return r; }
    m = line.match(/(?:^|\D)(\d\d?)[\s\-\/]*([ก-๎a-zA-Z][ก-๎a-zA-Z.\s]{1,14}?)[\s.\-\/,]*(\d{4}|\d\d)(?!\d)/);
    if (m) {
      const name = squash(m[2]).replace(/\./g, '');
      // Compare marks for มี.ค. and มิ.ย. only through their consonants: มค = ม.ค. or มี.ค.
      let i = MONTHS.findIndex(w => w.some(x => name.startsWith(x)));
      if (i === 0 && /ม\s*[ีิึื]/.test(m[2])) i = 2;
      if (i >= 0) return toDate(m[3], i + 1, m[1], today);
    }
    return '';
  }
  function numbers(line, whole) {
    const out = [];
    const re = whole ? /(\d{1,3}(?:,\d{3})+|\d+)(?:\s?[.,]\s?(\d\d)(?!\d))?/g : /(\d{1,3}(?:,\d{3})+|\d+)\s?[.,]\s?(\d\d)(?!\d)/g;
    for (const m of line.matchAll(re)) {
      const before = line[m.index - 1] || '', after = line[m.index + m[0].length] || '';
      if (/[\d.:\/\-a-z]/i.test(before) && before !== '-' || /[\d:\/%a-z]/i.test(after)) continue;
      const n = Number(m[1].replace(/,/g, '')) * 100 + Number(m[2] || 0);
      if (n > 0 && n <= 1e9) out.push(n);
    }
    return out;
  }

  function parse(text, today = new Date()) {
    const lines = text.replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0x0e50).split('\n').map(s => s.trim()).filter(Boolean);
    let date = '', best = null;
    const seen = [];
    lines.forEach((line, i) => {
      const d = findDate(line, today);
      if (d) { date ||= d; line = line.replace(/\d\d?\s?[-\/.]\s?\d\d?\s?[-\/.]\s?\d{2,4}/g, ' '); }
      const key = squash(line);
      const score = STRONG(key) ? 3 : NOT(key) ? 0 : TOTAL(key) ? 2 : 1;
      let found = numbers(line, false);
      if (!found.length && score >= 2) {
        found = numbers(lines[i + 1] || '', false);
        if (!found.length && /บาท|baht|thb|฿/i.test(line)) found = numbers(line, true);
      }
      if (!found.length) return;
      const amount = found[found.length - 1];
      seen.push({ amount, score });
      if (score && (!best || score > best.score || score === best.score && amount > best.amount)) best = { amount, score };
    });
    const options = [...new Set(seen.sort((a, b) => b.score - a.score || b.amount - a.amount).map(s => s.amount))].slice(0, 5);
    const all = squash(text), shop = SHOPS.find(s => s.hit(all));
    return { amount: best ? best.amount : 0, options, date, note: shop ? shop.note : '', category: shop ? shop.category : '' };
  }
  return { read, parse };
})();
