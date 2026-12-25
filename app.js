'use strict';
// Amounts are stored as integer satang so sums never pick up floating-point error.
const KEY = 'money-tracker:v1';
const CATS = {
  expense: ['อาหาร', 'เดินทาง', 'ของใช้', 'ที่อยู่/บิล', 'สุขภาพ', 'บันเทิง', 'ครอบครัว', 'อื่นๆ'],
  income: ['เงินเดือน', 'ขายของ', 'งานเสริม', 'ได้รับมา', 'อื่นๆ'],
};
// [icon, tile colour]
const LOOK = new Map(Object.entries({
  'อาหาร': ['🍜', '#ffb98a'], 'เดินทาง': ['🛵', '#8fcdf0'], 'ของใช้': ['🧺', '#f6cf62'], 'ที่อยู่/บิล': ['🏠', '#b9a5ee'],
  'สุขภาพ': ['💊', '#86d6b4'], 'บันเทิง': ['🎮', '#f49ac4'], 'ครอบครัว': ['🧸', '#dcb08c'], 'อื่นๆ': ['🎀', '#f59aa9'],
  'เงินเดือน': ['💰', '#86d6b4'], 'ขายของ': ['🛍️', '#f6cf62'], 'งานเสริม': ['✏️', '#8fcdf0'], 'ได้รับมา': ['🎁', '#f49ac4'],
}));
const look = name => LOOK.get(name) || ['🏷️', '#c9bcc4'];
const $ = id => document.getElementById(id);
const form = $('form'), dlg = $('dlg');
const money = s => (s < 0 ? '−' : '') + '฿' + (Math.abs(s) / 100).toLocaleString('en-US', { minimumFractionDigits: 2 });
const pad = n => String(n).padStart(2, '0');
const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const localDate = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };

function valid(e) {
  return !!e && typeof e.id === 'string' && Object.hasOwn(CATS, e.type) &&
    Number.isSafeInteger(e.amount) && e.amount > 0 &&
    typeof e.category === 'string' && typeof e.note === 'string' &&
    /^\d{4}-\d\d-\d\d$/.test(e.date) && iso(localDate(e.date)) === e.date;
}
function load() {
  const raw = localStorage.getItem(KEY);
  if (!raw) return [];
  try {
    const data = JSON.parse(raw);
    if (Array.isArray(data) && data.every(valid)) return data;
  } catch { /* handled below */ }
  // Keep unreadable data aside rather than letting the next save overwrite it.
  localStorage.setItem(`${KEY}:damaged:${Date.now()}`, raw);
  toast('อ่านข้อมูลเดิมบางส่วนไม่ได้ เก็บต้นฉบับแยกไว้ให้แล้ว');
  return Array.isArray(safeParse(raw)) ? safeParse(raw).filter(valid) : [];
}
function safeParse(s) { try { return JSON.parse(s); } catch { return null; } }
function save(next) {
  try { localStorage.setItem(KEY, JSON.stringify(next)); }
  catch { toast('บันทึกไม่สำเร็จ พื้นที่ในเครื่องอาจเต็ม'); return false; }
  entries = next;
  render();
  return true;
}
let toastTimer;
function toast(msg) {
  $('toast').textContent = msg;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 3500);
}

const now = new Date();
let entries = load();
let view = new Date(now.getFullYear(), now.getMonth(), 1);
let editing = null;

function el(tag, cls, text) {
  const n = document.createElement(tag);
  if (cls) n.className = cls;
  if (text != null) n.textContent = text;
  return n;
}
function tile(name) {
  const [icon, color] = look(name), t = el('span', 'tile', icon);
  t.style.setProperty('--c', color);
  t.setAttribute('aria-hidden', 'true');
  return t;
}
function mood(inc, exp, any) {
  const [face, words] = !any ? ['', 'เดือนนี้ยังว่างอยู่ มาจดรายการแรกกัน']
    : exp > inc ? ['worried', inc ? 'เดือนนี้จ่ายเกินรายรับแล้วนะ' : 'จดรายจ่ายไว้แล้ว อย่าลืมจดรายรับด้วยนะ']
      : exp > inc * .8 ? ['', 'ใช้ไปเกิน 80% ของรายรับแล้ว ค่อยๆ ใช้นะ']
        : ['glad', 'ยังมีเงินเหลือเก็บ เก่งมาก!'];
  document.documentElement.dataset.mood = inc || !any ? face : '';
  $('say').textContent = words;
}
function render() {
  $('month').textContent = view.toLocaleDateString('th-TH', { month: 'long', year: 'numeric' });
  const month = iso(view).slice(0, 7);
  const items = entries.filter(e => e.date.startsWith(month));
  const sum = type => items.reduce((t, e) => t + (e.type === type ? e.amount : 0), 0);
  const inc = sum('income'), exp = sum('expense');
  $('income').textContent = money(inc);
  $('expense').textContent = money(exp);
  $('balance').textContent = money(inc - exp);

  mood(inc, exp, items.length > 0);
  const today = iso(new Date()), past = entries.filter(e => e.date <= today);
  Pets.feed(past.length ? past.reduce((t, e) => t + (e.type === 'income' ? e.amount : -e.amount), 0) : null);

  const byCat = new Map();
  for (const e of items) if (e.type === 'expense') byCat.set(e.category, (byCat.get(e.category) || 0) + e.amount);
  $('catSection').hidden = !byCat.size;
  $('cats').replaceChildren(...[...byCat].sort((a, b) => b[1] - a[1]).map(([name, amt]) => {
    const li = el('li'), body = el('div', 'grow'), line = el('div', 'line'), track = el('div', 'track'), fill = el('i');
    line.append(el('span', '', name), el('span', '', `${money(amt)} (${Math.round(amt / exp * 100)}%)`));
    fill.style.width = `${amt / exp * 100}%`;
    fill.style.background = look(name)[1];
    track.append(fill); body.append(line, track); li.append(tile(name), body);
    return li;
  }));

  $('empty').hidden = !!items.length;
  const out = [];
  let day = '';
  // Reverse first so that, within a day, the newest entry comes first (sort is stable).
  for (const e of [...items].reverse().sort((a, b) => b.date.localeCompare(a.date))) {
    if (e.date !== day) {
      day = e.date;
      out.push(el('h3', '', localDate(day).toLocaleDateString('th-TH', { weekday: 'long', day: 'numeric', month: 'short' })));
    }
    const b = el('button', 'item'), left = el('span', 'grow', e.category);
    if (e.note) left.append(el('small', '', e.note));
    b.append(tile(e.category), left, el('b', e.type === 'income' ? 'income' : '', (e.type === 'income' ? '+' : '−') + money(e.amount)));
    b.onclick = () => openForm(e);
    out.push(b);
  }
  $('list').replaceChildren(...out);
}

function renderChips(type, selected) {
  const names = [...CATS[type]];
  if (selected && !names.includes(selected)) names.push(selected);
  $('chips').replaceChildren(...names.map((name, i) => {
    const l = el('label'), r = el('input');
    r.type = 'radio'; r.name = 'category'; r.value = name;
    r.checked = selected ? name === selected : i === 0;
    const face = el('span'), icon = el('i', '', look(name)[0]);
    icon.setAttribute('aria-hidden', 'true');
    face.append(icon, name);
    l.append(r, face);
    return l;
  }));
}
function openForm(e) {
  editing = e;
  form.reset();
  clearScan();
  $('scan').hidden = !!e;
  $('error').textContent = '';
  $('dlgTitle').textContent = e ? 'แก้ไขรายการ' : 'เพิ่มรายการ';
  $('del').hidden = !e;
  form.elements.type.value = e ? e.type : 'expense';
  renderChips(e ? e.type : 'expense', e && e.category);
  const today = iso(new Date());
  form.elements.amount.value = e ? (e.amount / 100).toFixed(2) : '';
  form.elements.date.value = e ? e.date : today.startsWith(iso(view).slice(0, 7)) ? today : iso(view);
  form.elements.note.value = e ? e.note : '';
  dlg.showModal();
  if (!e) $('amount').focus();
}

// Receipt scanning only fills in the form; nothing is saved until the user presses save.
let scan = null, photoUrl = '';
function clearScan() {
  scan?.abort();
  scan = null;
  if (photoUrl) URL.revokeObjectURL(photoUrl);
  photoUrl = '';
  $('photoImg').removeAttribute('src');
  $('photo').hidden = $('options').hidden = true;
  $('scanMsg').textContent = '';
  $('shoot').disabled = $('pick').disabled = false;
}
async function scanPhoto(file) {
  clearScan();
  const job = scan = new AbortController(), f = form.elements;
  photoUrl = URL.createObjectURL(file);
  $('photoImg').src = photoUrl;
  $('photo').hidden = false;
  $('shoot').disabled = $('pick').disabled = true;
  $('scanMsg').textContent = 'กำลังเตรียมตัวอ่านบิล ครั้งแรกอาจรอสักครู่';
  const before = { amount: f.amount.value, date: f.date.value, note: f.note.value, type: f.type.value, category: f.category.value };
  try {
    const text = await Receipt.read(photoUrl, p => {
      if (scan === job) $('scanMsg').textContent = `กำลังอ่านบิล ${Math.round(p * 100)}%`;
    }, job.signal);
    if (scan !== job) return;
    const r = Receipt.parse(text);
    // Leave alone anything the user changed while the photo was being read.
    const same = k => f[k].value === before[k];
    if (r.amount && same('amount')) f.amount.value = (r.amount / 100).toFixed(2);
    if (r.date && same('date')) f.date.value = r.date;
    if (r.note && same('note') && !before.note) f.note.value = r.note;
    if (r.category && f.type.value === 'expense' && same('type') && same('category')) renderChips('expense', r.category);
    showOptions(r.options);
    $('error').textContent = '';
    $('scanMsg').textContent = !r.amount ? 'หายอดเงินในบิลไม่เจอ ดูจากรูปแล้วพิมพ์เอง หรือลองถ่ายใหม่ให้ชัดและตรง'
      : r.date ? 'อ่านแล้ว ตรวจยอดเงินและวันที่กับรูปก่อนบันทึก'
        : 'อ่านยอดเงินแล้ว แต่หาวันที่ไม่เจอ ตรวจทั้งสองอย่างก่อนบันทึก';
  } catch {
    if (scan !== job) return;
    $('scanMsg').textContent = navigator.onLine ? 'อ่านรูปนี้ไม่ได้ ลองรูปอื่น หรือพิมพ์ยอดเงินเอง'
      : 'ยังอ่านบิลไม่ได้ การอ่านครั้งแรกต้องต่ออินเทอร์เน็ต';
  } finally {
    if (scan === job) $('shoot').disabled = $('pick').disabled = false;
  }
}
function showOptions(list) {
  $('options').hidden = list.length < 2;
  $('optionList').replaceChildren(...list.map(n => {
    const b = el('button', '', money(n));
    b.type = 'button';
    b.onclick = () => { form.elements.amount.value = (n / 100).toFixed(2); };
    return b;
  }));
}
for (const [btn, input] of [['shoot', 'camera'], ['pick', 'gallery']]) {
  $(btn).onclick = () => $(input).click();
  $(input).onchange = ev => {
    const file = ev.target.files[0];
    if (file) scanPhoto(file);
    ev.target.value = '';
  };
}
// Closing the file picker sends a bubbling "cancel"; only the dialog's own close matters here.
dlg.addEventListener('close', clearScan);
function parseAmount(s) {
  s = s.trim().replace(/[๐-๙]/g, c => c.charCodeAt(0) - 0x0e50);
  if (!/^(\d+|\d{1,3}(,\d{3})+)?(\.\d{1,2})?$/.test(s)) return 0;
  const n = Math.round(Number(s.replace(/,/g, '')) * 100);
  return n > 0 && n <= 1e11 ? n : 0;
}
form.addEventListener('change', e => { if (e.target.name === 'type') renderChips(e.target.value); });
form.addEventListener('submit', ev => {
  ev.preventDefault();
  const f = form.elements, amount = parseAmount(f.amount.value);
  if (!amount) { $('error').textContent = 'ใส่จำนวนเงินมากกว่า 0 ทศนิยมไม่เกิน 2 ตำแหน่ง'; f.amount.focus(); return; }
  if (!f.date.value) { $('error').textContent = 'เลือกวันที่'; f.date.focus(); return; }
  const id = editing ? editing.id : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
  const e = { id, type: f.type.value, amount, category: f.category.value, date: f.date.value, note: f.note.value.trim() };
  if (!valid(e)) { $('error').textContent = 'วันที่ไม่ถูกต้อง'; return; }
  const oldView = view, d = localDate(e.date);
  view = new Date(d.getFullYear(), d.getMonth(), 1);
  if (save(editing ? entries.map(x => x.id === id ? e : x) : [...entries, e])) {
    dlg.close(); toast('บันทึกแล้ว');
    navigator.storage?.persist?.().catch(() => {});
  } else { view = oldView; $('error').textContent = 'บันทึกไม่สำเร็จ พื้นที่ในเครื่องอาจเต็ม'; }
});
$('del').onclick = () => {
  if (confirm('ลบรายการนี้?') && save(entries.filter(x => x.id !== editing.id))) { dlg.close(); toast('ลบแล้ว'); }
};
$('close').onclick = () => dlg.close();
$('add').onclick = () => openForm(null);
const shift = n => { view = new Date(view.getFullYear(), view.getMonth() + n, 1); render(); };
$('prev').onclick = () => shift(-1);
$('next').onclick = () => shift(1);

async function exportFile(name, type, text) {
  const file = new File([text], name, { type });
  // The share sheet is the dependable way to save a file from an installed iPhone app.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; }
    catch (err) { if (err.name === 'AbortError') return; }
  }
  const a = el('a');
  a.href = URL.createObjectURL(file); a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 60000);
}
$('backup').onclick = () => exportFile(`money-${iso(new Date())}.json`, 'application/json', JSON.stringify(entries, null, 1));
$('csv').onclick = () => {
  // A leading apostrophe stops spreadsheets running a note such as "=1+1" as a formula.
  const cell = s => `"${String(s).replace(/^[=+\-@\t\r]/, "'$&").replace(/"/g, '""')}"`;
  const rows = [...entries].sort((a, b) => a.date.localeCompare(b.date)).map(e =>
    [e.date, e.type === 'income' ? 'รายรับ' : 'รายจ่าย', cell(e.category), (e.amount / 100).toFixed(2), cell(e.note)].join(','));
  exportFile(`money-${iso(new Date())}.csv`, 'text/csv', '\ufeff' + ['วันที่,ประเภท,หมวด,จำนวนเงิน,บันทึก', ...rows].join('\r\n'));
};
$('restore').onclick = () => $('file').click();
$('file').onchange = async ev => {
  const file = ev.target.files[0];
  if (!file) return;
  const data = safeParse(await file.text());
  ev.target.value = '';
  if (!Array.isArray(data) || !data.every(valid)) return toast('ไฟล์นี้ไม่ใช่ไฟล์สำรองของแอป ข้อมูลเดิมไม่เปลี่ยน');
  // Merge by id: only entries that are missing here are added.
  const merged = new Map(data.map(e => [e.id, e]));
  for (const e of entries) merged.set(e.id, e);
  const added = merged.size - entries.length;
  if (save([...merged.values()])) toast(`นำเข้าแล้ว เพิ่ม ${added} รายการ`);
};
// Another open tab changed the data.
addEventListener('storage', e => { if (e.key === KEY) { entries = load(); render(); } });

render();
Pets.start();
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
