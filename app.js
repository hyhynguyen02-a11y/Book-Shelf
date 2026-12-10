'use strict';
const $ = s => document.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const svg = (w, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 100" preserveAspectRatio="xMidYMax meet">${body}</svg>`;
const DECOR = {
  plant:  { name: 'Chậu cây', w: 70, cm: 18, body: '<path d="M35 62C10 55 5 30 12 22c15 5 25 20 23 40z" fill="#4f8a4a"/><path d="M35 62C60 55 66 32 60 20 45 25 34 42 35 62z" fill="#68a85a"/><path d="M35 62C25 40 28 12 36 2c10 12 12 38-1 60z" fill="#3d7340"/><path d="M15 60h40l-6 40H21z" fill="#c2653d"/><path d="M13 58h44v9H13z" fill="#d8784c"/>' },
  vase:   { name: 'Bình hoa', w: 60, cm: 20, body: '<path d="M30 52V18M30 52L14 28M30 52l16-28" stroke="#4f7a44" stroke-width="2" fill="none"/><circle cx="30" cy="14" r="9" fill="#e8798f"/><circle cx="13" cy="25" r="8" fill="#f2c14e"/><circle cx="47" cy="22" r="8" fill="#fff3e6"/><path d="M23 48h14v10c18 10 16 34 2 42H21C7 92 5 68 23 58z" fill="#3f6f8f"/>' },
  cat:    { name: 'Mèo', w: 80, cm: 13, body: '<path d="M55 100c25 0 26-30 12-34" stroke="#d9923b" stroke-width="9" fill="none" stroke-linecap="round"/><ellipse cx="38" cy="75" rx="25" ry="25" fill="#e8a248"/><circle cx="38" cy="38" r="22" fill="#e8a248"/><path d="M18 30l1-24 17 12zM58 30l-1-24-17 12z" fill="#e8a248"/><circle cx="30" cy="36" r="3"/><circle cx="46" cy="36" r="3"/><path d="M34 45q4 4 8 0" stroke="#5a3418" stroke-width="2" fill="none"/>' },
  globe:  { name: 'Quả địa cầu', w: 70, cm: 19, body: '<circle cx="35" cy="42" r="30" fill="#4b93c3"/><path d="M18 28q14-14 24-2-2 12-14 12t-10-10zM38 52q18-6 18 4-8 16-16 12z" fill="#7bb661"/><path d="M60 14a38 38 0 01-45 59" stroke="#b08a3e" stroke-width="4" fill="none"/><path d="M32 76h6v18h-6z" fill="#b08a3e"/><ellipse cx="35" cy="96" rx="20" ry="4" fill="#8a6a2c"/>' },
  lamp:   { name: 'Đèn bàn', w: 70, cm: 24, body: '<path d="M18 4h34l14 40H4z" fill="#f3d27a"/><path d="M32 44h6v48h-6z" fill="#6d5a45"/><ellipse cx="35" cy="95" rx="22" ry="5" fill="#6d5a45"/>' },
  candle: { name: 'Nến', w: 40, cm: 12, body: '<path d="M20 4q14 18 0 28Q6 22 20 4z" fill="#ffb02e"/><path d="M19 29h2v10h-2z"/><rect x="6" y="38" width="28" height="62" rx="4" fill="#f4e6d0"/>' },
  clock:  { name: 'Đồng hồ', w: 90, cm: 12, body: '<circle cx="45" cy="52" r="42" fill="#7a3f2a"/><circle cx="45" cy="52" r="33" fill="#fbf5e8"/><path d="M45 52V28M45 52l17 10" stroke="#2b211c" stroke-width="4" stroke-linecap="round"/><path d="M18 100l8-14h10zm54 0l-8-14H54z" fill="#7a3f2a"/>' },
  stack:  { name: 'Sách nằm', w: 160, cm: 7, body: '<rect x="8" y="68" width="148" height="32" rx="4" fill="#355c7d"/><rect x="0" y="34" width="140" height="34" rx="4" fill="#c06c5b"/><rect x="18" y="2" width="124" height="32" rx="4" fill="#6c8a5b"/>' }
};

/* ---------- Lưu trữ (IndexedDB): bố cục và ảnh để riêng ---------- */
let db, state = { shelves: [[], [], []], wood: 'oak' }, images = {};
const req = r => new Promise((ok, no) => { r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
function openDB() {
  const r = indexedDB.open('ke-sach', 1);
  r.onupgradeneeded = () => { r.result.createObjectStore('state'); r.result.createObjectStore('images'); };
  return req(r);
}
function tx(stores, fn) {
  return new Promise((ok, no) => {
    const t = db.transaction(stores, 'readwrite');
    fn(t);
    t.oncomplete = ok;
    t.onerror = t.onabort = () => no(t.error);
  });
}
const fail = e => alert('Không lưu được dữ liệu (có thể máy hết dung lượng). ' + (e && e.message || ''));
const save = () => tx(['state'], t => t.objectStore('state').put(state, 'main')).catch(fail);
async function addImage(data) {
  const id = uid();
  images[id] = data;
  await tx(['images'], t => t.objectStore('images').put(data, id)).catch(fail);
  return id;
}
function cleanImages() {
  const used = new Set(state.shelves.flat().flatMap(i => [i.spine, i.cover, i.img, i.spineSrc, i.coverSrc]).filter(Boolean));
  const dead = Object.keys(images).filter(k => !used.has(k));
  dead.forEach(k => delete images[k]);
  return tx(['images'], t => dead.forEach(k => t.objectStore('images').delete(k))).catch(fail);
}

/* ---------- Vân gỗ: tự vẽ, không cần tải ảnh nên chạy được offline ---------- */
const grain = (() => {
  const W = 720, H = 180, c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d');
  let seed = 7;
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const knots = [[170, 55], [520, 135]];
  for (let i = 0; i < 95; i++) {
    const y = rnd() * H, amp = 1 + rnd() * 3, waves = 1 + (rnd() * 3 | 0), phase = rnd() * 7, light = rnd() < .28;
    g.strokeStyle = light ? `rgba(255,228,185,${.06 + rnd() * .16})` : `rgba(45,20,4,${.07 + rnd() * .27})`;
    g.lineWidth = .5 + rnd() * (rnd() < .1 ? 5 : 1.6);
    for (const shift of [-H, 0, H]) {   // vẽ lặp để ghép liền mép trên và dưới
      g.beginPath();
      for (let x = 0; x <= W; x += 6) {
        let py = y + shift + amp * Math.sin(x / W * Math.PI * 2 * waves + phase);
        for (const [kx, ky] of knots) {   // vân uốn quanh mắt gỗ
          const dy = py - ky;
          py += (dy < 0 ? -1 : 1) * 9 * Math.exp(-(((x - kx) / 38) ** 2) - (dy / 20) ** 2);
        }
        x ? g.lineTo(x, py) : g.moveTo(x, py);
      }
      g.stroke();
    }
  }
  for (const [x, y] of knots) {
    for (let r = 4; r > 0; r--) {
      g.strokeStyle = 'rgba(45,20,4,.28)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(x, y, r * 4, r * 1.7, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = 'rgba(45,20,4,.45)';
    g.beginPath();
    g.ellipse(x, y, 5, 2.5, 0, 0, Math.PI * 2);
    g.fill();
  }
  return c;
})();
document.documentElement.style.setProperty('--grain', `url(${grain.toDataURL()})`);

/* ---------- Vẽ kệ ---------- */
const find = id => state.shelves.flat().find(i => i.id === id);
function textColor(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 140 ? '#222' : '#fff';
}
function itemEl(it) {
  const el = document.createElement('div');
  el.className = 'item ' + (it.type === 'book' ? 'book' : 'decor');
  el.dataset.id = it.id;
  el.style.setProperty('--cm', it.cm);
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', it.title || 'Vật trang trí');
  if (it.type === 'book') {
    el.title = it.title;
    el.style.setProperty('--r', it.ratio || .16);
    if (images[it.spine]) el.append(Object.assign(new Image(), { src: images[it.spine], alt: it.title }));
    else {
      const s = document.createElement('span');
      s.textContent = it.title;
      s.style.backgroundColor = it.color;
      s.style.color = textColor(it.color);
      el.append(s);
    }
  } else if (it.kind === 'photo') {
    el.append(Object.assign(new Image(), { src: images[it.img] || '', alt: '' }));
  } else if (DECOR[it.kind]) {
    const d = DECOR[it.kind];
    el.innerHTML = svg(d.w, d.body);
    el.style.width = `calc(var(--cm) * var(--u) * ${d.w / 100})`;
  }
  return el;
}
function render() {
  document.body.dataset.wood = state.wood;
  $('#mWood').value = state.wood;
  $('#shelves').replaceChildren(...state.shelves.flatMap(row => {
    const s = document.createElement('section');
    s.className = 'shelf';
    s.append(...row.map(itemEl));
    return [s, Object.assign(document.createElement('div'), { className: 'board' })];
  }));
  applySearch();
}
const norm = s => (s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/gi, 'd').toLowerCase();
function applySearch() {
  const q = norm($('#search').value.trim());
  let first;
  document.querySelectorAll('.item').forEach(el => {
    const it = find(el.dataset.id);
    const hit = !q || (it.type === 'book' && norm(it.title + ' ' + it.author).includes(q));
    el.classList.toggle('dim', !hit);
    if (q && hit && !first) first = el;
  });
  if (first) first.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
$('#search').oninput = applySearch;

function place(item) {
  const rows = [...document.querySelectorAll('.shelf')];
  // Chọn tầng đầu tiên còn chỗ
  let i = rows.findIndex(r => [...r.children].reduce((a, c) => a + c.offsetWidth + 2, 20) + 80 < r.clientWidth);
  if (i < 0) i = state.shelves.push([]) - 1;
  state.shelves[i].push(item);
  save(); render();
  const el = document.querySelector(`[data-id="${item.id}"]`);
  el.scrollIntoView({ block: 'center', inline: 'nearest' });
}
function removeItem(id) {
  state.shelves = state.shelves.map(r => r.filter(i => i.id !== id));
  save(); cleanImages(); render();
}

/* ---------- Cắt ảnh ---------- */
function loadImage(file) {
  return new Promise((ok, no) => {
    const url = URL.createObjectURL(file), img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); ok(img); };
    img.onerror = () => { URL.revokeObjectURL(url); no(new Error('Không đọc được ảnh này. Hãy thử ảnh JPG hoặc PNG.')); };
    img.src = url;
  });
}
function brighten(canvas, amount) {
  // Tự tính từng điểm ảnh vì Safari không hỗ trợ ctx.filter
  if (!amount) return;
  const g = canvas.getContext('2d'), d = g.getImageData(0, 0, canvas.width, canvas.height), p = d.data;
  for (let i = 0; i < p.length; i += 4) { p[i] += amount; p[i + 1] += amount; p[i + 2] += amount; }
  g.putImageData(d, 0, 0);
}
function crop(img, { png = false, max = 1000, edit = null, full = false } = {}) {
  return new Promise(done => {
    const dlg = $('#dlgCrop'), view = $('#cropCanvas'), box = $('#cropBox'), stage = $('#cropStage');
    const PAD = 14;
    const base = document.createElement('canvas');
    const k = Math.min(1, 1600 / Math.max(img.width, img.height));
    base.width = Math.round(img.width * k); base.height = Math.round(img.height * k);
    base.getContext('2d').drawImage(img, 0, 0, base.width, base.height);
    const whole = full ? { x: 0, y: 0, w: 1, h: 1 } : { x: .05, y: .05, w: .9, h: .9 };
    let turn = edit?.turn || 0, r;
    let part = { ...(edit?.box || whole) };   // khung cắt, tính theo tỉ lệ 0..1
    $('#cTilt').value = edit?.tilt || 0;
    $('#cBright').value = edit?.bright || 0;

    // Ảnh sau khi xoay và chỉnh nghiêng, ở bề rộng mong muốn
    function turned(scale) {
      const side = turn % 2, c = document.createElement('canvas');
      c.width = Math.max(1, Math.round((side ? base.height : base.width) * scale));
      c.height = Math.max(1, Math.round((side ? base.width : base.height) * scale));
      const g = c.getContext('2d');
      g.translate(c.width / 2, c.height / 2);
      g.rotate(turn * Math.PI / 2 + $('#cTilt').value * Math.PI / 180);
      g.drawImage(base, -base.width * scale / 2, -base.height * scale / 2, base.width * scale, base.height * scale);
      return c;
    }
    const paint = () => Object.assign(box.style, { left: r.x + PAD + 'px', top: r.y + PAD + 'px', width: r.w + 'px', height: r.h + 'px' });
    function layout() {
      const side = turn % 2, w = side ? base.height : base.width, h = side ? base.width : base.height;
      const s = Math.min((Math.min(440, innerWidth * .94) - 40 - PAD * 2) / w, innerHeight * .42 / h);
      const c = turned(s);
      brighten(c, +$('#cBright').value);
      view.width = c.width; view.height = c.height;
      view.getContext('2d').drawImage(c, 0, 0);
      r = { x: part.x * view.width, y: part.y * view.height, w: part.w * view.width, h: part.h * view.height };
      paint();
    }
    const remember = () => part = { x: r.x / view.width, y: r.y / view.height, w: r.w / view.width, h: r.h / view.height };
    stage.onpointerdown = e => {
      const corner = e.target.dataset.c, move = e.target === box;
      if (!corner && !move) return;
      e.preventDefault();
      stage.setPointerCapture(e.pointerId);
      const o = { ...r }, sx = e.clientX, sy = e.clientY, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
      stage.onpointermove = ev => {
        const dx = ev.clientX - sx, dy = ev.clientY - sy;
        if (move) { r.x = clamp(o.x + dx, 0, view.width - o.w); r.y = clamp(o.y + dy, 0, view.height - o.h); }
        else {
          let x1 = o.x, y1 = o.y, x2 = o.x + o.w, y2 = o.y + o.h;
          if (corner[1] === 'w') x1 = clamp(x1 + dx, 0, x2 - 16); else x2 = clamp(x2 + dx, x1 + 16, view.width);
          if (corner[0] === 'n') y1 = clamp(y1 + dy, 0, y2 - 16); else y2 = clamp(y2 + dy, y1 + 16, view.height);
          r = { x: x1, y: y1, w: x2 - x1, h: y2 - y1 };
        }
        paint();
        remember();
      };
      stage.onpointerup = stage.onpointercancel = () => { stage.onpointermove = null; };
    };
    const finish = v => { dlg.close(); done(v); };
    $('#cTilt').oninput = $('#cBright').oninput = layout;
    $('#cRotate').onclick = () => {
      turn = (turn + 1) % 4;
      part = { x: 1 - part.y - part.h, y: part.x, w: part.h, h: part.w };
      layout();
    };
    $('#cCancel').onclick = () => finish(null);
    dlg.oncancel = () => done(null);
    $('#cOk').onclick = () => {
      const src = turned(1);
      const sw = part.w * src.width, sh = part.h * src.height;
      const t = Math.min(1, max / Math.max(sw, sh));
      const out = document.createElement('canvas');
      out.width = Math.max(1, Math.round(sw * t)); out.height = Math.max(1, Math.round(sh * t));
      out.getContext('2d').drawImage(src, part.x * src.width, part.y * src.height, sw, sh, 0, 0, out.width, out.height);
      brighten(out, +$('#cBright').value);
      finish({
        data: png ? out.toDataURL('image/png') : out.toDataURL('image/jpeg', .85),
        ratio: out.width / out.height,
        edit: { turn, tilt: +$('#cTilt').value, bright: +$('#cBright').value, box: part },
        source: png ? null : base.toDataURL('image/jpeg', .85)
      });
    };
    dlg.showModal();
    layout();
  });
}
async function pickAndCrop(input, opts) {
  const file = input.files[0];
  input.value = '';
  if (!file) return null;
  try { return await crop(await loadImage(file), opts); }
  catch (e) { alert(e.message); return null; }
}

/* ---------- Thêm / sửa sách ---------- */
let draft, editing;
function preview(label, data) {
  const input = label.querySelector('input');
  label.replaceChildren(data ? Object.assign(new Image(), { src: data, alt: 'Chạm để đổi ảnh' }) : 'Chụp / chọn ảnh', input);
}
let thickTouched;
// Hiện độ dày và kéo dãn ảnh gáy xem trước cho đúng tỉ lệ
function showThick() {
  const t = +$('#fThick').value, cm = +$('#fHeight').value || 21;
  $('#thickVal').textContent = t.toFixed(1).replace('.', ',') + ' cm';
  const img = $('#pSpine img');
  if (img) Object.assign(img.style, { width: t * 5 + 'px', height: Math.min(33, cm) * 5 + 'px', maxHeight: 'none', objectFit: 'fill' });
}
$('#fThick').oninput = () => { thickTouched = true; showThick(); };
$('#fHeight').oninput = showThick;
function openBook(it) {
  editing = it || null;
  draft = { spine: null, cover: null };
  $('#bookHeading').textContent = it ? 'Sửa sách' : 'Thêm sách';
  $('#fTitle').value = it?.title || '';
  $('#fAuthor').value = it?.author || '';
  $('#fNote').value = it?.note || '';
  $('#fHeight').value = it?.cm || 21;
  $('#fColor').value = it?.color || '#' + ['7a2e2e', '2f4b6e', '3f6244', 'b07a2a', '5b3f6b'][Math.random() * 5 | 0];
  preview($('#pSpine'), images[it?.spine]);
  preview($('#pCover'), images[it?.cover]);
  $('#rowColor').hidden = !!images[it?.spine];
  $('#eSpine').hidden = !images[it?.spine];
  $('#eCover').hidden = !images[it?.cover];
  thickTouched = false;
  $('#fThick').value = it ? it.cm * (it.ratio || .16) : 3.4;
  showThick();
  $('#dlgBook').showModal();
}
for (const [inp, label, btn, key] of [['#fSpine', '#pSpine', '#eSpine', 'spine'], ['#fCover', '#pCover', '#eCover', 'cover']]) {
  const max = key === 'spine' ? 900 : 1100;
  const use = res => {
    draft[key] = res;
    preview($(label), res.data);
    $(btn).hidden = false;
    if (key === 'spine') { $('#rowColor').hidden = true; showThick(); }
  };
  $(inp).onchange = async e => {
    const res = await pickAndCrop(e.target, { max });
    if (!res) return;
    if (key === 'spine' && !thickTouched) $('#fThick').value = (+$('#fHeight').value || 21) * Math.min(.8, res.ratio);
    use(res);
  };
  $(btn).onclick = async () => {
    // Ảnh vừa chọn trong lần này, hoặc ảnh đã lưu của cuốn sách
    const d = draft[key];
    const srcId = d ? d.srcId : editing[key + 'Src'] || editing[key];
    const source = d ? d.source : images[srcId];
    const edit = d ? d.edit : editing[key + 'Edit'];
    try {
      const res = await crop(await loadImage(await (await fetch(source)).blob()), { max, edit, full: true });
      if (res) use({ ...res, source, srcId });
    } catch (e) { alert('Không mở được ảnh để chỉnh. ' + e.message); }
  };
}
$('#dlgBook form').onsubmit = async e => {
  if (e.submitter?.value !== 'ok') return;
  const it = editing || { id: uid(), type: 'book' }, isNew = !editing, d = draft;
  Object.assign(it, {
    title: $('#fTitle').value.trim() || 'Không tên',
    author: $('#fAuthor').value.trim(),
    note: $('#fNote').value.trim(),
    cm: Math.min(33, Math.max(10, +$('#fHeight').value || 21)),
    color: $('#fColor').value
  });
  for (const key of ['spine', 'cover']) {
    const p = d[key];
    if (!p) continue;
    it[key] = await addImage(p.data);
    it[key + 'Src'] = p.srcId || await addImage(p.source);
    it[key + 'Edit'] = p.edit;
  }
  it.ratio = +$('#fThick').value / it.cm;
  if (isNew) place(it); else { await save(); await cleanImages(); render(); }
};

let current;
function openItem(id) {
  current = find(id);
  if (current.type !== 'book') {
    $('#dSize').value = current.cm;
    $('#dlgItem').showModal();
    return;
  }
  const pic = images[current.cover] || images[current.spine];
  $('#vCover').hidden = !pic;
  if (pic) $('#vCover').src = pic;
  $('#vTitle').textContent = current.title;
  $('#vAuthor').textContent = current.author;
  $('#vNote').textContent = current.note;
  $('#dlgView').showModal();
}
$('#vEdit').onclick = () => { $('#dlgView').close(); openBook(current); };
$('#vDelete').onclick = () => { if (confirm(`Xoá “${current.title}”?`)) { $('#dlgView').close(); removeItem(current.id); } };
$('#dDelete').onclick = () => { $('#dlgItem').close(); removeItem(current.id); };
$('#dSave').onclick = () => { current.cm = +$('#dSize').value; $('#dlgItem').close(); save(); render(); };

/* ---------- Trang trí ---------- */
for (const [kind, d] of Object.entries(DECOR)) {
  const b = document.createElement('button');
  b.innerHTML = svg(d.w, d.body) + `<span>${d.name}</span>`;
  b.onclick = () => { $('#dlgDecor').close(); place({ id: uid(), type: 'decor', kind, cm: d.cm }); };
  $('#decorList').append(b);
}
$('#fDecor').onchange = async e => {
  const res = await pickAndCrop(e.target, { png: true, max: 600 });
  if (!res) return;
  $('#dlgDecor').close();
  place({ id: uid(), type: 'decor', kind: 'photo', cm: 16, img: await addImage(res.data) });
};

/* ---------- Kéo thả ---------- */
let justDragged = false;
$('#shelves').addEventListener('pointerdown', e => {
  const el = e.target.closest('.item');
  if (!el || !document.body.classList.contains('arrange') || e.button) return;
  e.preventDefault();
  const box = el.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
  let ghost;
  const move = ev => {
    if (ev.pointerId !== e.pointerId) return;
    if (!ghost) {
      if (Math.hypot(ev.clientX - sx, ev.clientY - sy) < 6) return;
      ghost = el.cloneNode(true);
      ghost.classList.add('ghost');
      Object.assign(ghost.style, { width: box.width + 'px', height: box.height + 'px' });
      document.body.append(ghost);
      el.classList.add('dragging');
    }
    ghost.style.left = box.left + ev.clientX - sx + 'px';
    ghost.style.top = box.top + ev.clientY - sy + 'px';
    if (ev.clientY < 110) scrollBy(0, -12);
    if (ev.clientY > innerHeight - 60) scrollBy(0, 12);
    const row = document.elementFromPoint(ev.clientX, ev.clientY)?.closest('.shelf');
    if (!row) return;
    const rb = row.getBoundingClientRect();
    if (ev.clientX > rb.right - 30) row.scrollLeft += 10;
    if (ev.clientX < rb.left + 30) row.scrollLeft -= 10;
    const next = [...row.children].find(c => {
      if (c === el) return false;
      const b = c.getBoundingClientRect();
      return ev.clientX < b.left + b.width / 2;
    });
    row.insertBefore(el, next || null);
  };
  const end = ev => {
    if (ev.pointerId !== e.pointerId) return;
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', end);
    removeEventListener('pointercancel', end);
    if (!ghost) return;
    ghost.remove();
    el.classList.remove('dragging');
    state.shelves = [...document.querySelectorAll('.shelf')].map(r => [...r.children].map(c => find(c.dataset.id)));
    save();
    justDragged = true;
    setTimeout(() => justDragged = false, 50);
  };
  addEventListener('pointermove', move);
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
});
function closeBook(el) {
  const front = el.querySelector('.front');
  el.classList.remove('open');
  if (!front) return;
  front.classList.add('out');
  setTimeout(() => front.remove(), 300);
}
async function toggleBook(el) {
  if (el.classList.contains('open')) return closeBook(el);
  if (el.dataset.busy) return;
  el.dataset.busy = 1;
  const it = find(el.dataset.id);
  const img = images[it.cover] && await picture(images[it.cover]);
  delete el.dataset.busy;
  el.querySelector('.front')?.remove();
  const front = document.createElement('div');
  front.className = 'front';
  if (img) front.append(Object.assign(img, { alt: 'Bìa ' + it.title }));
  else {
    const plain = document.createElement('div'), t = document.createElement('strong'), a = document.createElement('small');
    plain.className = 'plain';
    plain.style.backgroundColor = it.color;
    plain.style.color = textColor(it.color);
    t.textContent = it.title;
    a.textContent = it.author || '';
    plain.append(t, a);
    front.append(plain);
  }
  el.style.setProperty('--cr', img ? img.width / img.height : .68);
  el.append(front);
  el.classList.add('open');
  setTimeout(() => el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }), 460);
}
function activate(el) {
  if (el.classList.contains('book') && !document.body.classList.contains('arrange')) toggleBook(el);
  else openItem(el.dataset.id);
}
$('#shelves').onclick = e => {
  const el = e.target.closest('.item');
  if (!el || justDragged) return;
  activate(el);
};
$('#shelves').onkeydown = e => { if (e.key === 'Enter' && e.target.dataset.id) { e.preventDefault(); activate(e.target); } };

/* ---------- Nút chung, sao lưu ---------- */
$('#btnBook').onclick = () => openBook();
$('#btnDecor').onclick = () => $('#dlgDecor').showModal();
$('#btnMore').onclick = () => $('#dlgMore').showModal();
$('#btnArrange').onclick = () => {
  const on = document.body.classList.toggle('arrange');
  document.querySelectorAll('.book.open').forEach(closeBook);
  $('#btnArrange').textContent = on ? 'Xong' : 'Sắp xếp';
  $('#hint').hidden = !on;
};
document.querySelectorAll('[data-close]').forEach(b => b.onclick = () => b.closest('dialog').close());
$('#mAddShelf').onclick = () => { state.shelves.push([]); save(); render(); $('#dlgMore').close(); };
$('#mDelShelf').onclick = () => {
  const i = state.shelves.map(r => r.length).lastIndexOf(0);
  if (i < 0 || state.shelves.length === 1) return alert('Không có tầng trống để bỏ.');
  state.shelves.splice(i, 1); save(); render(); $('#dlgMore').close();
};
$('#mWood').onchange = e => { state.wood = e.target.value; save(); render(); };
$('#mExport').onclick = async () => {
  const name = `ke-sach-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([JSON.stringify({ app: 'ke-sach', state, images })], name, { type: 'application/json' });
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); } catch (e) { /* người dùng huỷ */ }
    return;
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};
$('#mImport').onchange = async e => {
  const file = e.target.files[0];
  e.target.value = '';
  if (!file) return;
  try {
    const d = JSON.parse(await file.text());
    if (d.app !== 'ke-sach' || !Array.isArray(d.state?.shelves) || !d.state.shelves.every(Array.isArray)) throw new Error('Đây không phải file sao lưu Kệ Sách.');
    const pics = Object.entries(d.images || {}).filter(([, v]) => typeof v === 'string' && v.startsWith('data:image/'));
    if (!confirm('Thay toàn bộ kệ hiện tại bằng bản sao lưu này?')) return;
    await tx(['state', 'images'], t => {
      t.objectStore('images').clear();
      pics.forEach(([k, v]) => t.objectStore('images').put(v, k));
      t.objectStore('state').put(d.state, 'main');
    });
    state = d.state;
    images = Object.fromEntries(pics);
    render();
    $('#dlgMore').close();
  } catch (err) { alert('Không khôi phục được: ' + err.message); }
};

/* ---------- Xuất ảnh kệ sách ---------- */
const picture = src => new Promise(ok => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = () => ok(null);
  i.src = src;
});
function shadeBook(g, x, y, w, h) {
  const across = g.createLinearGradient(x, 0, x + w, 0);
  [[0, '#0009'], [.08, '#0003'], [.28, '#fff4'], [.45, '#fff0'], [.75, '#0002'], [1, '#000a']].forEach(s => across.addColorStop(...s));
  g.fillStyle = across;
  g.fillRect(x, y, w, h);
  const down = g.createLinearGradient(0, y, 0, y + h);
  [[0, '#fff5'], [.03, '#0000'], [.9, '#0000'], [1, '#0007']].forEach(s => down.addColorStop(...s));
  g.fillStyle = down;
  g.fillRect(x, y, w, h);
  g.fillStyle = '#e9dfc6';
  g.fillRect(x + w * .12, y - 7, w * .76, 7);
}
async function shelfImage(size) {
  const large = size === 'large';
  const W = 1050, H = large ? 1100 : 490, edge = 24, board = 22;
  const used = state.shelves.filter(r => r.length);
  const count = large ? 3 : 1;
  const rows = Array.from({ length: count }, (_, i) => used[i] || []);
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d');
  const css = n => getComputedStyle(document.body).getPropertyValue(n).trim();
  g.fillStyle = css('--edge');
  g.fillRect(0, 0, W, H);
  const rowH = (H - edge * (count + 1)) / count, inner = W - edge * 2;
  const wood = (x, y, w, h) => { g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(x, y, w, h); };
  wood(0, 0, W, H);

  for (let n = 0; n < count; n++) {
    const top = edge + n * (rowH + edge), floor = top + rowH - board;
    g.fillStyle = css('--back');
    g.fillRect(edge, top, inner, rowH);
    wood(edge, top, inner, rowH);
    const shade = g.createLinearGradient(0, top, 0, top + rowH * .3);
    shade.addColorStop(0, '#0006');
    shade.addColorStop(1, '#0000');
    g.fillStyle = shade;
    g.fillRect(edge, top, inner, rowH * .3);
    g.fillStyle = css('--wood');
    g.fillRect(edge, floor, inner, board);
    wood(edge, floor, inner, board);

    // Đo bề rộng (cm) từng món để thu nhỏ cho vừa một tầng
    const parts = await Promise.all(rows[n].map(async it => {
      if (it.type === 'book') return { it, w: Math.max(2.4, it.cm * (it.ratio || .16)), img: images[it.spine] && await picture(images[it.spine]) };
      if (it.kind === 'photo') {
        const img = images[it.img] && await picture(images[it.img]);
        return { it, img, w: img ? it.cm * img.width / img.height : 0 };
      }
      const d = DECOR[it.kind];
      if (!d) return { it, w: 0 };
      const src = svg(d.w, d.body).replace('<svg ', `<svg width="${d.w * 6}" height="600" `);
      return { it, w: it.cm * d.w / 100, img: await picture('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src)) };
    }));
    const gap = p => p.it.type === 'book' ? .3 : 1.6;
    const total = parts.reduce((a, p) => a + p.w + gap(p), 0);
    const u = Math.min((rowH - board - 12) / 34, (inner - 32) / (total || 1));
    let x = edge + 16;
    for (const p of parts) {
      const w = p.w * u, h = p.it.cm * u, y = floor - h;
      if (p.it.type !== 'book') x += .65 * u;
      if (p.img) g.drawImage(p.img, x, y, w, h);
      else if (p.it.type === 'book') {
        g.fillStyle = p.it.color;
        g.fillRect(x, y, w, h);
        g.save();
        g.beginPath();
        g.rect(x, y + 6, w, h - 12);
        g.clip();
        g.translate(x + w / 2, y + h / 2);
        g.rotate(Math.PI / 2);
        g.fillStyle = textColor(p.it.color);
        g.font = `600 ${Math.min(w * .6, 30)}px Georgia, serif`;
        g.textAlign = 'center';
        g.textBaseline = 'middle';
        g.fillText(p.it.title, 0, 0);
        g.restore();
      }
      if (p.it.type === 'book') shadeBook(g, x, y, w, h);
      x += w + (p.it.type === 'book' ? .3 : .95) * u;
    }
  }
  return c;
}
let shotFile;
async function showShot() {
  $('#sSave').disabled = true;
  const c = await shelfImage($('#sSize').value);
  $('#sImg').src = c.toDataURL('image/png');
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png'));
  shotFile = new File([blob], 'ke-sach.png', { type: 'image/png' });
  $('#sSave').disabled = false;
}
$('#mShot').onclick = () => { $('#dlgMore').close(); $('#dlgShot').showModal(); showShot(); };
$('#sSize').onchange = showShot;
$('#sSave').onclick = async () => {
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [shotFile] })) {
    try { await navigator.share({ files: [shotFile] }); } catch (e) { /* người dùng huỷ */ }
    return;
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(shotFile), download: shotFile.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

(async () => {
  try {
    db = await openDB();
    const t = db.transaction(['state', 'images']);
    const [s, keys, vals] = await Promise.all([
      req(t.objectStore('state').get('main')),
      req(t.objectStore('images').getAllKeys()),
      req(t.objectStore('images').getAll())
    ]);
    if (s) state = s;
    keys.forEach((k, i) => images[k] = vals[i]);
  } catch (e) { alert('Trình duyệt không cho lưu dữ liệu. Đừng dùng chế độ ẩn danh.'); }
  render();
  navigator.storage?.persist?.();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
})();
