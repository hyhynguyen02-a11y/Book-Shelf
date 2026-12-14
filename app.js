'use strict';
const $ = s => document.querySelector(s);
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const DEFS = '<defs><filter id="b3" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur in="SourceAlpha" stdDeviation="3" result="bl"/><feDiffuseLighting in="bl" surfaceScale="5" diffuseConstant="1.15" lighting-color="#fff" result="df"><feDistantLight azimuth="225" elevation="60"/></feDiffuseLighting><feComposite in="df" in2="SourceAlpha" operator="in" result="d2"/><feComposite in="SourceGraphic" in2="d2" operator="arithmetic" k1="1" k2="0" k3="0" k4="0" result="lit"/><feSpecularLighting in="bl" surfaceScale="5" specularConstant=".7" specularExponent="24" lighting-color="#fff" result="sp"><fePointLight x="-25" y="-35" z="80"/></feSpecularLighting><feComposite in="sp" in2="SourceAlpha" operator="in" result="hl"/><feComposite in="lit" in2="hl" operator="arithmetic" k1="0" k2="1" k3="1" k4="0"/></filter></defs>';
const svg = (w, body) => `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} 100" preserveAspectRatio="xMidYMax meet">${DEFS}<g filter="url(#b3)">${body}</g></svg>`;
// Sách nằm ngang: các cuốn liền nhau xếp chồng lên
// Chế độ "mở hết bìa": sách khớp bộ lọc được dựng đứng và mở bìa, đồ đặt trên chồng sách tạm ẩn
const show = { on: false, filter: '*', saved: null, run: 0 };
const wanted = it => !!it && it.type === 'book' && show.on && (show.filter === '*' || (it.status || '') === show.filter);
const isFlat = it => !!it && it.type === 'book' && !!it.flat && !wanted(it);
function stackInfo(items) {
  const out = []; let run = null, base = null;   // run: chồng đang thấy; base: chồng gốc (kể cả sách đã dựng lên)
  for (const it of items) {
    const lying = it && it.type === 'book' && it.flat;
    if (lying && !wanted(it)) {
      const k = run ? run.n : 0, off = [0, .5, -.4, .3, -.3][k % 5], t = it.cm * (it.ratio || .16);
      out.push(run ? { ml: -run.w - .3 + off - run.off, lift: run.lift } : { ml: 0, lift: 0 });
      run = { w: it.cm, off, lift: (run ? run.lift : 0) + t, n: k + 1 };
      base = base || { up: false };
    } else if (lying) {   // sách nằm được dựng lên
      out.push({ ml: 0, lift: 0 });
      run = null; base = base || { up: false }; base.up = true;
    } else if (it && it.type === 'decor' && it.onStack && base) {
      if (base.up) out.push({ ml: 0, lift: 0, hide: true });
      else {
        // đứng giữa trên đỉnh chồng; chừa lề phải để món sau không đè vào sách
        const spare = Math.max(0, (run.w - widthCm(it)) / 2);
        out.push({ ml: spare - run.off - run.w - .3, mr: spare, lift: run.lift, on: true });
      }
      run = null; base = null;
    } else { out.push({ ml: 0, lift: 0 }); run = null; base = null; }
  }
  return out;
}
function applyStacks() {
  document.querySelectorAll('.shelf').forEach(row => {
    const els = [...row.children], info = stackInfo(els.map(e => find(e.dataset.id)));
    els.forEach((e, i) => {
      e.style.marginLeft = info[i].ml ? `calc(var(--u)*${info[i].ml.toFixed(2)})` : '';
      e.style.marginBottom = info[i].lift ? `calc(var(--u)*${info[i].lift.toFixed(2)})` : '';
      e.style.marginRight = info[i].on ? `calc(var(--u)*${info[i].mr.toFixed(2)})` : '';
      e.classList.toggle('stacked', !!info[i].on);
      e.classList.toggle('gone', !!info[i].hide);
    });
  });
}
const NEW_NAMES = { window: 'Cửa sổ', frame: 'Khung ảnh', sign: 'Bảng gỗ', jar: 'Lọ ngôi sao' };
const WEATHER_NAMES = { auto: 'Theo giờ trong ngày', sunny: 'Nắng', cloudy: 'Nhiều mây', rain: 'Mưa', snow: 'Tuyết rơi', sunset: 'Hoàng hôn', night: 'Trăng sao', sakura: 'Hoa anh đào', autumn: 'Lá thu' };
const FRAME_NAMES = { wood: 'Gỗ', gold: 'Vàng cổ điển', black: 'Đen tối giản', white: 'Trắng', polaroid: 'Polaroid' };
const COATS = { orange: 'Vàng cam', black: 'Mun đen', white: 'Trắng', gray: 'Xám', cream: 'Kem', brown: 'Nâu', tabby: 'Mướp', tabbyOrange: 'Mướp vàng', calico: 'Tam thể', tuxedo: 'Đen trắng', siamese: 'Mèo Xiêm', custom: 'Màu tự chọn…' };
const PLAIN = { orange: '#e8a248', black: '#2e2a2c', white: '#f4efe8', gray: '#8f96a1', cream: '#ecd3a6', brown: '#8a5a3c', tabby: '#9a8f7d', tabbyOrange: '#e8a248', calico: '#f4efe8', tuxedo: '#2e2a2c', siamese: '#eadcc4' };
const shadeHex = (hex, k) => '#' + [1, 3, 5].map(i => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
function catBody(coat = 'orange', custom = '#c98bb0') {
  const base = coat === 'custom' ? custom : PLAIN[coat] || PLAIN.orange;
  const dark = [1, 3, 5].reduce((n, i, k) => n + parseInt(base.slice(i, i + 2), 16) * [.3, .6, .1][k], 0) < 95;
  const point = coat === 'siamese' ? '#5d4336' : null;
  const tail = point || (coat === 'calico' ? '#3a3235' : shadeHex(base, dark ? 1.25 : .88));
  const ears = point || base;
  let art = `<path d="M55 100c25 0 26-30 12-34" stroke="${tail}" stroke-width="9" fill="none" stroke-linecap="round"/>`
    + `<ellipse cx="38" cy="75" rx="25" ry="25" fill="${base}"/><circle cx="38" cy="38" r="22" fill="${base}"/>`
    + `<path d="M18 30l1-24 17 12z" fill="${coat === 'calico' ? '#e0923c' : ears}"/><path d="M58 30l-1-24-17 12z" fill="${coat === 'calico' ? '#3a3235' : ears}"/>`
    + `<path d="M22 23l1-11 9 7zM54 23l-1-11-9 7z" fill="#e89a9a"/>`;
  if (coat === 'tabby' || coat === 'tabbyOrange') {
    const s = shadeHex(base, .58);
    art += `<path d="M38 17v11M30 19l3 9M46 19l-3 9M16 40l10 2M60 40l-10 2M15 68q9 0 13 4M14 80q9 0 13 3M61 68q-9 0-13 4M62 80q-9 0-13 3" stroke="${s}" stroke-width="3.5" fill="none" stroke-linecap="round"/>`
      + `<path d="M74 74l-9 3M73 86l-9-3" stroke="${s}" stroke-width="3" fill="none"/>`;
  }
  if (coat === 'calico') art += '<path d="M17 31q6-17 21-15-1 16-12 22-8 2-9-7z" fill="#e0923c"/><path d="M59 33q-2-15-16-17-1 12 7 18 6 4 9-1z" fill="#3a3235"/><path d="M15 68q14-6 18 8-8 12-18 6z" fill="#e0923c"/><path d="M48 82q12-8 15-1-3 14-15 17z" fill="#3a3235"/>';
  if (coat === 'tuxedo') art += '<ellipse cx="38" cy="47" rx="11" ry="9" fill="#f6f2ec"/><path d="M25 62q13 8 26 0-2 22-13 33-11-11-13-33z" fill="#f6f2ec"/><ellipse cx="27" cy="97" rx="8" ry="4" fill="#f6f2ec"/><ellipse cx="49" cy="97" rx="8" ry="4" fill="#f6f2ec"/>';
  if (point) art += `<ellipse cx="38" cy="42" rx="13" ry="12" fill="${point}"/><ellipse cx="27" cy="97" rx="8" ry="4" fill="${point}"/><ellipse cx="49" cy="97" rx="8" ry="4" fill="${point}"/>`;
  const iris = point ? '#7ec4ee' : dark || coat === 'tuxedo' ? '#f2cc4b' : null;
  art += iris ? `<ellipse cx="30" cy="36" rx="4.2" ry="3.8" fill="${iris}"/><ellipse cx="46" cy="36" rx="4.2" ry="3.8" fill="${iris}"/><ellipse cx="30" cy="36" rx="1.4" ry="3.2"/><ellipse cx="46" cy="36" rx="1.4" ry="3.2"/>`
    : '<circle cx="30" cy="36" r="3"/><circle cx="46" cy="36" r="3"/>';
  const line = dark || point || coat === 'tuxedo' ? '#d8cfc8' : '#5a3418';
  return art + `<path d="M35.5 41.5h5l-2.5 3z" fill="#d9777f"/><path d="M34 46q2 2.5 4 0q2 2.500 4 0" stroke="${coat === 'tuxedo' ? '#5a3418' : line}" stroke-width="1.6" fill="none"/>`
    + `<path d="M25 43l-14-2M25 47l-13 3M51 43l14-2M51 47l13 3" stroke="${line}" stroke-width=".9" opacity=".7"/>`;
}
const artOf = it => it.kind === 'cat' ? catBody(it.coat, it.fur) : DECOR[it.kind].body;
const DECOR = {
  plant:  { name: 'Chậu cây', w: 70, cm: 18, body: '<path d="M35 62C10 55 5 30 12 22c15 5 25 20 23 40z" fill="#4f8a4a"/><path d="M35 62C60 55 66 32 60 20 45 25 34 42 35 62z" fill="#68a85a"/><path d="M35 62C25 40 28 12 36 2c10 12 12 38-1 60z" fill="#3d7340"/><path d="M15 60h40l-6 40H21z" fill="#c2653d"/><path d="M13 58h44v9H13z" fill="#d8784c"/>' },
  vase:   { name: 'Bình hoa', w: 60, cm: 20, body: '<path d="M30 52V18M30 52L14 28M30 52l16-28" stroke="#4f7a44" stroke-width="2" fill="none"/><circle cx="30" cy="14" r="9" fill="#e8798f"/><circle cx="13" cy="25" r="8" fill="#f2c14e"/><circle cx="47" cy="22" r="8" fill="#fff3e6"/><path d="M23 48h14v10c18 10 16 34 2 42H21C7 92 5 68 23 58z" fill="#3f6f8f"/>' },
  cat:    { name: 'Mèo', w: 80, cm: 13, body: catBody() },
  globe:  { name: 'Quả địa cầu', w: 70, cm: 19, body: '<circle cx="35" cy="42" r="30" fill="#4b93c3"/><path d="M18 28q14-14 24-2-2 12-14 12t-10-10zM38 52q18-6 18 4-8 16-16 12z" fill="#7bb661"/><path d="M60 14a38 38 0 01-45 59" stroke="#b08a3e" stroke-width="4" fill="none"/><path d="M32 76h6v18h-6z" fill="#b08a3e"/><ellipse cx="35" cy="96" rx="20" ry="4" fill="#8a6a2c"/>' },
  lamp:   { name: 'Đèn bàn', w: 70, cm: 24, body: '<path d="M18 4h34l14 40H4z" fill="#f3d27a"/><path d="M32 44h6v48h-6z" fill="#6d5a45"/><ellipse cx="35" cy="95" rx="22" ry="5" fill="#6d5a45"/>' },
  candle: { name: 'Nến', w: 40, cm: 12, body: '<path d="M20 4q14 18 0 28Q6 22 20 4z" fill="#ffb02e"/><path d="M19 29h2v10h-2z"/><rect x="6" y="38" width="28" height="62" rx="4" fill="#f4e6d0"/>' },
  clock:  { name: 'Đồng hồ', w: 90, cm: 12, body: '<circle cx="45" cy="52" r="42" fill="#7a3f2a"/><circle cx="45" cy="52" r="33" fill="#fbf5e8"/><path d="M45 52V28M45 52l17 10" stroke="#2b211c" stroke-width="4" stroke-linecap="round"/><path d="M18 100l8-14h10zm54 0l-8-14H54z" fill="#7a3f2a"/>' },
  stack:  { name: 'Sách nằm', w: 160, cm: 7, body: '<rect x="8" y="68" width="148" height="32" rx="4" fill="#355c7d"/><rect x="0" y="34" width="140" height="34" rx="4" fill="#c06c5b"/><rect x="18" y="2" width="124" height="32" rx="4" fill="#6c8a5b"/>' }
};

/* ---------- Lưu trữ (IndexedDB): bố cục và ảnh để riêng ---------- */
let db, state = { shelves: [[], [], []], wood: 'oak', width: 143, tier: 34 }, images = {}, openIds = new Set();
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
  for (let i = 0; i < 80; i++) {
    const y = rnd() * H, amp = 1 + rnd() * 3, waves = 1 + (rnd() * 3 | 0), phase = rnd() * 7, light = rnd() < .28;
    g.strokeStyle = light ? `rgba(255,236,205,${.03 + rnd() * .08})` : `rgba(45,20,4,${.025 + rnd() * .075})`;
    g.lineWidth = .4 + rnd() * (rnd() < .08 ? 2.6 : 1.2);
    for (const shift of [-H, 0, H]) {   // vẽ lặp để ghép liền mép trên và dưới
      g.beginPath();
      for (let x = 0; x <= W; x += 6) {
        let py = y + shift + amp * Math.sin(x / W * Math.PI * 2 * waves + phase);
        for (const [kx, ky] of knots) {   // vân uốn quanh mắt gỗ
          const dy = py - ky;
          py += (dy < 0 ? -1 : 1) * 6 * Math.exp(-(((x - kx) / 38) ** 2) - (dy / 20) ** 2);
        }
        x ? g.lineTo(x, py) : g.moveTo(x, py);
      }
      g.stroke();
    }
  }
  for (const [x, y] of knots) {
    for (let r = 4; r > 0; r--) {
      g.strokeStyle = 'rgba(45,20,4,.09)';
      g.lineWidth = 1.2;
      g.beginPath();
      g.ellipse(x, y, r * 4, r * 1.7, 0, 0, Math.PI * 2);
      g.stroke();
    }
    g.fillStyle = 'rgba(45,20,4,.18)';
    g.beginPath();
    g.ellipse(x, y, 5, 2.5, 0, 0, Math.PI * 2);
    g.fill();
  }
  return c;
})();
document.documentElement.style.setProperty('--grain', `url(${grain.toDataURL()})`);

/* ---------- Màu gỗ và giao diện ---------- */
const WOODS = { oak: ['Gỗ sồi', '#b9864f'], walnut: ['Óc chó', '#6b4630'], white: ['Trắng', '#f3efe8'], maple: ['Gỗ thích', '#d9b98c'], birch: ['Bạch dương', '#e6d3b3'], cherry: ['Anh đào', '#9a4a32'], ebony: ['Mun', '#3b322c'], gray: ['Xám', '#8d8f91'], sage: ['Xanh rêu', '#7f9370'], navy: ['Xanh navy', '#3f5671'], rose: ['Hồng phấn', '#d9a8a0'] };
const currentHex = () => state.wood === 'custom' ? (state.woodColor || '#b9864f') : (WOODS[state.wood] || WOODS.oak)[1];
function toHsl(hex) {
  const n = parseInt(hex.slice(1), 16), r = (n >> 16) / 255, g = ((n >> 8) & 255) / 255, b = (n & 255) / 255;
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0, s = 0;
  if (d) { s = l > .5 ? d / (2 - mx - mn) : d / (mx + mn); h = (mx === r ? (g - b) / d + (g < b ? 6 : 0) : mx === g ? (b - r) / d + 2 : (r - g) / d + 4) * 60; }
  return [h, s, l];
}
const hsl = (h, s, l) => `hsl(${Math.round(h)}, ${Math.round(Math.max(0, Math.min(1, s)) * 100)}%, ${Math.round(Math.max(0, Math.min(1, l)) * 100)}%)`;
function tierCm() {
  const tallest = Math.max(0, ...state.shelves.flatMap(row => {
    const info = stackInfo(row);
    return row.map((i, n) => i.type === 'divider' || isFlat(i) || info[n].hide ? 0 : (i.cm || 0) + (info[n].on ? info[n].lift : 0));
  }));
  return Math.max(state.tier, Math.ceil(tallest) + 1);
}
function applyTheme() {
  const [h, s0, l] = toHsl(currentHex()), s = Math.min(s0, .75), set = (k, v) => document.documentElement.style.setProperty(k, v);
  const light = l > .7, bgL = l * .92;
  set('--wood', hsl(h, s, l));
  set('--edge', hsl(h, s, light ? l - .14 : l * .72));
  set('--back', hsl(h, s, Math.max(.07, light ? l - .1 : l * .55)));
  set('--bg', hsl(h, s * .85, bgL));
  set('--page-ink', bgL < .56 ? '#fff' : '#2b211c');
  set('--hdr', hsl(h, s * .6, Math.min(.2, l * .4)));
  set('--accent', hsl(h, Math.min(.65, Math.max(s, .4)), .36));
  set('--paper', hsl(h, s * .5, .96));
  set('--ink', hsl(h, .3, .15));
  set('--line', hsl(h, s * .3, .72));
  set('--mute', hsl(h, .15, .4));
  set('--sh', tierCm());
  set('--sw', state.width);
  document.body.classList.toggle('night', !!state.night);
  $('#btnNight').textContent = state.night ? '☀️' : '🌙';
  requestAnimationFrame(updateLights);
  requestAnimationFrame(() => paintStrings());
  document.querySelector('meta[name=theme-color]').content = hsl(h, s * .6, Math.min(.2, l * .4));
  syncMore();
}
function syncMore() {
  $('#mWidth').value = state.width; $('#mTier').value = state.tier;
  $('#wVal').textContent = state.width + ' cm';
  const eff = tierCm();
  $('#tVal').textContent = state.tier + ' cm' + (eff > state.tier ? ` (đang nâng lên ${eff} cm cho vừa sách cao nhất)` : '');
  $('#mWoodCustom').value = currentHex();
  document.querySelectorAll('#woodList button').forEach(b => b.classList.toggle('on', b.dataset.wood === state.wood));
}

/* ---------- Vẽ kệ ---------- */
const find = id => state.shelves.flat().find(i => i.id === id);
function textColor(hex) {
  const n = parseInt(hex.slice(1), 16);
  return ((n >> 16) * 299 + ((n >> 8) & 255) * 587 + (n & 255) * 114) / 1000 > 140 ? '#222' : '#fff';
}
function itemEl(it) {
  const el = document.createElement('div');
  el.className = 'item ' + (it.type === 'book' ? 'book' + (isFlat(it) ? ' flat' : '') : it.type === 'divider' ? 'divider' : 'decor');
  el.dataset.id = it.id;
  el.style.setProperty('--cm', it.cm || 1.6);
  el.tabIndex = 0;
  el.setAttribute('role', 'button');
  el.setAttribute('aria-label', it.title || (it.type === 'divider' ? 'Ngăn chia' : 'Vật trang trí'));
  if (it.status) el.dataset.status = it.status;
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
    if (openIds.has(it.id) && !isFlat(it)) reopen(el, it);
  } else if (it.type === 'divider') {
    /* chỉ là tấm gỗ đứng */
  } else if (DRAWN[it.kind]) {
    el.classList.add(it.kind);
    el.setAttribute('aria-label', DRAWN[it.kind].name);
    el.style.width = `calc(var(--u) * ${widthCm(it).toFixed(2)})`;
    el.append(drawnCanvas(it));
  } else if (it.kind === 'photo') {
    el.append(Object.assign(new Image(), { src: images[it.img] || '', alt: '' }));
  } else if (DECOR[it.kind]) {
    const d = DECOR[it.kind];
    el.innerHTML = svg(d.w, artOf(it));
    el.style.width = `calc(var(--cm) * var(--u) * ${d.w / 100})`;
  }
  return el;
}
function render() {
  for (const id of [...openIds]) { const it = find(id); if (!it || isFlat(it)) openIds.delete(id); }
  applyTheme();
  applyWall();
  applyName();
  const crown = crownElement();
  $('#shelves').replaceChildren(...(crown ? [crown] : []), ...state.shelves.flatMap((row, n) => {
    const s = document.createElement('section');
    s.className = 'shelf';
    s.dataset.tier = n;
    s.append(...row.map(itemEl));
    return [s, Object.assign(document.createElement('div'), { className: 'board' })];
  }));
  applyStacks();
  applySearch();
  applySel();
  paintTierBars();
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
  $('#fStatus').value = it?.status || '';
  $('#fDoneAt').value = it?.doneAt || (it?.status === 'done' ? '' : today());
  $('#rowDone').hidden = it?.status !== 'done';
  $('#fFlat').checked = !!it?.flat;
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
    color: $('#fColor').value,
    flat: $('#fFlat').checked,
    status: $('#fStatus').value
  });
  it.doneAt = it.status === 'done' ? $('#fDoneAt').value : '';
  if (it.flat) openIds.delete(it.id);
  for (const key of ['spine', 'cover']) {
    const p = d[key];
    if (!p) continue;
    it[key] = await addImage(p.data);
    it[key + 'Src'] = p.srcId || await addImage(p.source);
    it[key + 'Edit'] = p.edit;
    if (key === 'cover') it.coverRatio = p.ratio;
  }
  it.ratio = +$('#fThick').value / it.cm;
  if (isNew) place(it); else { await save(); await cleanImages(); render(); }
};

let current;
const fmt = n => String(Math.round(n * 10) / 10).replace('.', ',');
let newPhoto = null;
function openItem(id) {
  current = find(id);
  if (current.type !== 'book') return openThing(current);
  const pic = images[current.cover] || images[current.spine];
  $('#vCover').hidden = !pic;
  if (pic) $('#vCover').src = pic;
  $('#vTitle').textContent = current.title;
  $('#vAuthor').textContent = current.author;
  $('#vInfo').textContent = `Cao ${fmt(current.cm)} cm · Dày ${fmt(current.cm * (current.ratio || .16))} cm`;
  $('#vNote').textContent = current.note;
  $('#vFold').hidden = !openIds.has(current.id);
  showStatus();
  $('#dlgView').showModal();
}
$('#vFold').onclick = () => { $('#dlgView').close(); const el = document.querySelector(`[data-id="${current.id}"]`); if (el) closeBook(el); };
$('#vEdit').onclick = () => { $('#dlgView').close(); openBook(current); };
$('#vDelete').onclick = () => { if (confirm(`Xoá “${current.title}”?`)) { $('#dlgView').close(); removeItem(current.id); } };
$('#dDelete').onclick = () => { $('#dlgItem').close(); removeItem(current.id); };
for (const [v, name] of Object.entries(WEATHER_NAMES)) $('#dWeather').append(new Option(name, v));
for (const [v, name] of Object.entries(FRAME_NAMES)) $('#dFrame').append(new Option(name, v));
for (const [v, name] of Object.entries(COATS)) $('#dCoat').append(new Option(name, v));
$('#dCoat').onchange = () => { $('#rowFur').hidden = $('#dCoat').value !== 'custom'; };
function openThing(it) {
  const k = it.kind, div = it.type === 'divider';
  newPhoto = null;
  $('#itemHeading').textContent = div ? 'Ngăn chia' : DRAWN[k]?.name || DECOR[k]?.name || 'Vật trang trí';
  $('#sizeLabel').textContent = div ? 'Độ dày' : k === 'window' || k === 'sign' ? 'Chiều cao' : 'Kích thước';
  Object.assign($('#dSize'), div ? { min: .8, max: 5, step: .2 } : { min: k === 'sign' ? 4 : 6, max: 33, step: .5 });
  $('#dSize').value = it.cm || 1.6;
  $('#rowWidth').hidden = !(k === 'window' || k === 'sign');
  $('#dWidth').value = it.wc || 20;
  $('#rowText').hidden = !(k === 'sign' || k === 'frame');
  $('#dText').value = it.text || '';
  $('#rowMetal').hidden = k !== 'sign';
  $('#dMetal').value = it.metal || 'wood';
  $('#rowWeather').hidden = k !== 'window';
  $('#dWeather').value = it.weather || 'auto';
  $('#rowFrame').hidden = $('#rowPhoto').hidden = k !== 'frame';
  $('#dFrame').value = it.frame || 'wood';
  $('#rowCoat').hidden = k !== 'cat';
  $('#dCoat').value = it.coat || 'orange';
  $('#dFur').value = it.fur || '#c98bb0';
  $('#rowFur').hidden = k !== 'cat' || $('#dCoat').value !== 'custom';
  $('#dlgItem').showModal();
}
$('#dPhoto').onchange = async e => {
  const res = await pickAndCrop(e.target, { max: 900 });
  if (res) newPhoto = res;
};
$('#dSave').onclick = async () => {
  const it = current, k = it.kind;
  it.cm = +$('#dSize').value;
  if (k === 'window' || k === 'sign') it.wc = +$('#dWidth').value;
  if (k === 'sign' || k === 'frame') it.text = $('#dText').value.trim();
  if (k === 'sign') it.metal = $('#dMetal').value;
  if (k === 'window') it.weather = $('#dWeather').value;
  if (k === 'cat') { it.coat = $('#dCoat').value; it.fur = $('#dFur').value; }
  if (k === 'frame') {
    it.frame = $('#dFrame').value;
    if (newPhoto) { it.img = await addImage(newPhoto.data); it.pr = newPhoto.ratio; }
  }
  $('#dlgItem').close();
  await save(); await cleanImages(); render();
};
$('#phEdit').onclick = () => { $('#dlgPhoto').close(); openThing(current); };

/* ---------- Trang trí ---------- */
for (const [kind, d] of Object.entries(DECOR)) {
  const b = document.createElement('button');
  b.innerHTML = svg(d.w, d.body) + `<span>${d.name}</span>`;
  b.onclick = () => { $('#dlgDecor').close(); place({ id: uid(), type: 'decor', kind, cm: d.cm }); };
  $('#decorList').append(b);
}
{
  const b = document.createElement('button');
  b.innerHTML = svg(70, '<rect x="27" y="4" width="16" height="96" rx="2" fill="#b9864f"/>') + '<span>Ngăn chia</span>';
  b.onclick = () => { $('#dlgDecor').close(); place({ id: uid(), type: 'divider', cm: 1.6 }); };
  $('#decorList').prepend(b);
}
const ICONS = {
  window: svg(80, '<rect x="6" y="8" width="68" height="84" fill="#8a5a33"/><rect x="13" y="15" width="54" height="68" fill="#8fcdf2"/><path d="M38 15h4v68h-4zM13 44h54v4H13z" fill="#8a5a33"/><circle cx="55" cy="29" r="7" fill="#ffe46b"/>'),
  frame: svg(80, '<rect x="10" y="12" width="60" height="80" fill="#c8a04e"/><rect x="18" y="20" width="44" height="64" fill="#f7f2e7"/><circle cx="40" cy="44" r="10" fill="#d99a7a"/><path d="M24 80q16-30 32 0z" fill="#6c8a9b"/>'),
  sign: svg(110, '<rect x="4" y="36" width="102" height="44" rx="8" fill="#b07c48"/><path d="M20 52h70v5H20zM30 64h50v4H30z" fill="#4a2d14"/>'),
  jar: svg(60, '<rect x="18" y="4" width="24" height="12" fill="#b98a55"/><rect x="8" y="16" width="44" height="80" rx="12" fill="#cfeaf7"/><path d="M22 66l4 9 10 1-8 6 3 10-9-6-9 6 3-10-8-6 10-1zM38 50l3 6 7 1-5 4 2 7-7-4-6 4 2-7-5-4 7-1z" fill="#ffc933"/>')
};
{
  const b = Object.assign(document.createElement('button'), { type: 'button', className: 'tool' });
  b.innerHTML = svg(90, '<path d="M4 20q41 46 82 0" stroke="#4a4035" stroke-width="3" fill="none"/><circle cx="16" cy="42" r="8" fill="#ff6b6b"/><circle cx="34" cy="56" r="8" fill="#ffd23f"/><circle cx="56" cy="56" r="8" fill="#5fd38d"/><circle cx="74" cy="42" r="8" fill="#58b7ff"/>') + '<span>Dây đèn</span>';
  b.onclick = () => { $('#dlgDecor').close(); openLights(); };
  $('#decorList').prepend(b);
}
for (const kind of ['jar', 'sign', 'frame', 'window']) {
  const frame = kind === 'frame', b = document.createElement(frame ? 'label' : 'button');
  b.className = 'tool';
  b.innerHTML = ICONS[kind] + `<span>${NEW_NAMES[kind]}</span>`;
  if (frame) {   // khung ảnh cần chọn ảnh trước
    const input = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*', id: 'fFrame' });
    input.onchange = async () => {
      const res = await pickAndCrop(input, { max: 900 });
      if (!res) return;
      $('#dlgDecor').close();
      place({ id: uid(), type: 'decor', kind, cm: 14, frame: 'wood', pr: res.ratio, img: await addImage(res.data) });
    };
    b.append(input);
  } else {
    b.type = 'button';
    b.onclick = () => {
      $('#dlgDecor').close();
      const it = { id: uid(), type: 'decor', kind, ...DRAWN[kind].make() };
      place(it);
      if (kind !== 'jar') openItem(it.id);
    };
  }
  $('#decorList').prepend(b);
}
$('#fDecor').onchange = async e => {
  const res = await pickAndCrop(e.target, { png: true, max: 600 });
  if (!res) return;
  $('#dlgDecor').close();
  place({ id: uid(), type: 'decor', kind: 'photo', cm: 16, pr: res.ratio, img: await addImage(res.data) });
};

/* ---------- Kéo thả ---------- */
// Chuột: kéo là đi. Cảm ứng: nhấn giữ khoảng 0,4 giây rồi kéo (hoặc kéo ngay khi đang bật "Sắp xếp").
let justDragged = false, dragLock = false;
document.addEventListener('touchmove', e => { if (dragLock && e.cancelable) e.preventDefault(); }, { passive: false });
$('#shelves').addEventListener('contextmenu', e => { if (e.target.closest('.item')) e.preventDefault(); });
$('#shelves').addEventListener('pointerdown', e => {
  const el = e.target.closest('.item'), cls = document.body.classList;
  if (!el || e.button || show.on || cls.contains('select') || e.target.closest('.x')) return;
  const hold = e.pointerType !== 'mouse' && !cls.contains('arrange');
  if (!hold) e.preventDefault();
  const box = el.getBoundingClientRect(), sx = e.clientX, sy = e.clientY;
  let ghost, timer, tick, lastX = sx, lastY = sy;
  const begin = () => {
    ghost = el.cloneNode(true);
    ghost.classList.add('ghost');
    Object.assign(ghost.style, { width: box.width + 'px', height: box.height + 'px', margin: '0', left: box.left + 'px', top: box.top + 'px' });
    ghost.querySelector('.front')?.classList.add('instant');
    const from = el.querySelector('canvas');
    if (from) ghost.querySelector('canvas').getContext('2d').drawImage(from, 0, 0);
    document.body.append(ghost);
    el.classList.add('dragging');
    dragLock = true;
    navigator.vibrate?.(12);
    tick = setInterval(follow, 30);   // vẫn cuộn tiếp khi ngón tay đứng yên sát mép
  };
  const follow = () => {
    ghost.style.left = box.left + lastX - sx + 'px';
    ghost.style.top = box.top + lastY - sy + 'px';
    if (lastY < 110) scrollBy(0, -12);
    if (lastY > innerHeight - 60) scrollBy(0, 12);
    const row = document.elementFromPoint(lastX, lastY)?.closest('.shelf');
    if (!row) return;
    const rb = row.getBoundingClientRect();
    if (lastX > rb.right - 30) row.scrollLeft += 10;
    if (lastX < rb.left + 30) row.scrollLeft -= 10;
    const next = [...row.children].find(c => {
      if (c === el) return false;
      const b = c.getBoundingClientRect();
      return lastX < b.left + b.width / 2;
    }) || null;
    if (el.parentElement !== row || el.nextElementSibling !== next) row.insertBefore(el, next);
  };
  const stop = () => {
    clearTimeout(timer); clearInterval(tick);
    removeEventListener('pointermove', move);
    removeEventListener('pointerup', end);
    removeEventListener('pointercancel', end);
  };
  const move = ev => {
    if (ev.pointerId !== e.pointerId) return;
    lastX = ev.clientX; lastY = ev.clientY;
    if (!ghost) {
      const far = Math.hypot(lastX - sx, lastY - sy);
      if (hold) { if (far > 10) stop(); return; }   // ngón tay đã trượt đi: là cuộn trang, không phải kéo
      if (far < 6) return;
      begin();
    }
    follow();
  };
  const end = ev => {
    if (ev.pointerId !== e.pointerId) return;
    stop();
    dragLock = false;
    if (!ghost) return;
    ghost.remove();
    el.classList.remove('dragging');
    const moved = find(el.dataset.id);
    if (moved.type === 'decor') moved.onStack = dropOnStack(el, ev.clientX, ev.clientY);
    state.shelves = [...document.querySelectorAll('.shelf')].map(r => [...r.children].map(c => find(c.dataset.id)));
    save(); applyStacks(); updateLights();
    justDragged = true;
    setTimeout(() => justDragged = false, 50);
  };
  if (hold) timer = setTimeout(() => { if (Math.hypot(lastX - sx, lastY - sy) <= 10) begin(); }, 380);
  addEventListener('pointermove', move);
  addEventListener('pointerup', end);
  addEventListener('pointercancel', end);
});

/* ---------- Đổi chỗ các tầng ---------- */
function moveTier(from, to) {
  if (to < 0 || to >= state.shelves.length || from === to) return;
  const order = state.shelves.map((_, n) => n);
  order.splice(to, 0, ...order.splice(from, 1));
  applyOrder(order);
}
function applyOrder(order) {   // order[vị trí mới] = vị trí cũ
  if (order.every((o, n) => o === n)) return placeTierBars();
  if (state.strings) {   // dây đèn đi theo tầng của nó
    const next = {};
    order.forEach((o, n) => { if (state.strings[o]) next[n] = state.strings[o]; });
    state.strings = next;
  }
  state.shelves = order.map(o => state.shelves[o]);
  save(); render();
}
function placeTierBars() {
  const main = $('#shelves');
  main.querySelectorAll('.tierbar').forEach(bar => {
    const shelf = main.querySelector(`.shelf[data-tier="${bar.dataset.tier}"]`);
    if (shelf) Object.assign(bar.style, { left: shelf.offsetLeft + 8 + 'px', top: shelf.offsetTop + 8 + 'px' });
  });
}
function paintTierBars() {
  const main = $('#shelves');
  main.querySelectorAll('.tierbar').forEach(n => n.remove());
  if (!document.body.classList.contains('arrange')) return;
  const total = state.shelves.length;
  for (let i = 0; i < total; i++) {
    const bar = document.createElement('div');
    bar.className = 'tierbar'; bar.dataset.tier = i;
    const up = Object.assign(document.createElement('button'), { type: 'button', textContent: '▲', title: 'Đưa tầng này lên', disabled: i === 0 }),
      down = Object.assign(document.createElement('button'), { type: 'button', textContent: '▼', title: 'Đưa tầng này xuống', disabled: i === total - 1 }),
      grip = Object.assign(document.createElement('span'), { className: 'grip', textContent: '⠿ Tầng ' + (i + 1), title: 'Kéo để đổi chỗ tầng' });
    up.onclick = () => moveTier(i, i - 1);
    down.onclick = () => moveTier(i, i + 1);
    bar.append(up, grip, down);
    main.append(bar);
  }
  placeTierBars();
}
window.addEventListener('resize', placeTierBars);
$('#shelves').addEventListener('pointerdown', e => {
  const grip = e.target.closest('.grip');
  if (!grip || e.button) return;
  e.preventDefault();
  const main = $('#shelves'), tier = grip.parentElement.dataset.tier;
  const section = main.querySelector(`.shelf[data-tier="${tier}"]`), board = section.nextElementSibling;
  section.classList.add('dragging'); board.classList.add('dragging');
  dragLock = true;
  let lastY = e.clientY, tick;
  const follow = () => {
    if (lastY < 110) scrollBy(0, -12);
    if (lastY > innerHeight - 60) scrollBy(0, 12);
    const others = [...main.querySelectorAll('.shelf')].filter(s => s !== section);
    const at = others.filter(s => { const r = s.getBoundingClientRect(); return lastY > r.top + r.height / 2; }).length;
    const wantAfter = others[at - 1] ? others[at - 1].nextElementSibling : null;   // bảng gỗ của tầng đứng trước
    if (at === 0) { const first = others[0]; if (first && section.nextElementSibling.nextElementSibling !== first) { main.insertBefore(section, first); main.insertBefore(board, first); } }
    else if (wantAfter && wantAfter.nextElementSibling !== section) { wantAfter.after(section, board); }
    placeTierBars();
  };
  tick = setInterval(follow, 30);
  const end = ev => {
    if (ev.pointerId !== e.pointerId) return;
    clearInterval(tick);
    removeEventListener('pointermove', move); removeEventListener('pointerup', end); removeEventListener('pointercancel', end);
    dragLock = false;
    applyOrder([...main.querySelectorAll('.shelf')].map(s => +s.dataset.tier));
    section.classList.remove('dragging'); board.classList.remove('dragging');
    paintTierBars();
  };
  const move = ev => { if (ev.pointerId === e.pointerId) lastY = ev.clientY; };
  addEventListener('pointermove', move); addEventListener('pointerup', end); addEventListener('pointercancel', end);
});

// Thả một món trang trí vào vùng phía trên chồng sách thì đặt nó lên đỉnh chồng
function dropOnStack(el, x, y) {
  for (const row of document.querySelectorAll('.shelf')) {
    const rb = row.getBoundingClientRect();
    if (y < rb.top || y > rb.bottom) continue;
    let run = [];
    for (const child of [...row.children, null]) {
      if (child === el) continue;
      const it = child && find(child.dataset.id);
      if (it?.type === 'book' && it.flat) { run.push(child); continue; }
      if (run.length) {
        const boxes = run.map(c => c.getBoundingClientRect());
        if (x >= Math.min(...boxes.map(b => b.left)) && x <= Math.max(...boxes.map(b => b.right))) {
          const top = run[run.length - 1];
          const above = top.nextElementSibling === el ? el.nextElementSibling : top.nextElementSibling;
          if (above) find(above.dataset.id).onStack = false;
          top.after(el);
          return true;
        }
        run = [];
      }
    }
  }
  return false;
}
function buildFront(el, it, img, ratio) {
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
  front.append(Object.assign(document.createElement('button'), { className: 'x', type: 'button', textContent: '×', title: 'Gấp bìa lại' }));
  el.style.setProperty('--cr', ratio);
  el.append(front);
  return front;
}
function reopen(el, it) {   // vẽ lại sách đang mở bìa sau khi kệ được dựng lại
  const src = images[it.cover];
  buildFront(el, it, src ? Object.assign(new Image(), { src }) : null, it.coverRatio || .68).classList.add('instant');
  el.classList.add('open');
  if (src && !it.coverRatio) picture(src).then(i => i && el.style.setProperty('--cr', i.width / i.height));
}
function closeBook(el) {
  openIds.delete(el.dataset.id);
  const front = el.querySelector('.front');
  el.classList.remove('open');
  if (!front) return;
  front.classList.add('out');
  setTimeout(() => front.remove(), 300);
}
async function toggleBook(el, quiet) {
  if (el.classList.contains('open')) return closeBook(el);
  if (el.dataset.busy) return;
  el.dataset.busy = 1;
  const it = find(el.dataset.id);
  const img = images[it.cover] && await picture(images[it.cover]);
  delete el.dataset.busy;
  buildFront(el, it, img, img ? img.width / img.height : .68);
  el.classList.add('open');
  openIds.add(it.id);
  if (!quiet) setTimeout(() => el.scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }), 460);
}
function activate(el) {
  const it = find(el.dataset.id);
  if (document.body.classList.contains('select')) return toggleSel(it);
  if (it.type === 'book' && !isFlat(it) && !document.body.classList.contains('arrange')) {
    if (el.classList.contains('open')) openItem(it.id); else toggleBook(el);   // bìa đang mở: bấm để xem chi tiết / sửa
  } else if (it.kind === 'jar' && !document.body.classList.contains('arrange')) openJar();
  else if (it.kind === 'frame' && !document.body.classList.contains('arrange')) {
    current = it;
    $('#phImg').src = images[it.img] || '';
    $('#phText').textContent = it.text || '';
    $('#dlgPhoto').showModal();
  } else openItem(it.id);
}
$('#shelves').onclick = e => {
  if (e.target.closest('.crown')) { $('#dlgMore').showModal(); return; }
  const x = e.target.closest('.x');
  if (x) return closeBook(x.closest('.item'));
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
  if (show.on) endShow(false);
  if (document.body.classList.contains('select')) endSelect();
  const on = document.body.classList.toggle('arrange');
  paintTierBars();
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
for (const [id, [name, hex]] of Object.entries(WOODS)) {
  const b = document.createElement('button');
  b.type = 'button'; b.dataset.wood = id;
  b.innerHTML = `<i style="background-color:${hex}"></i><span>${name}</span>`;
  b.onclick = () => { state.wood = id; save(); render(); };
  $('#woodList').append(b);
}
$('#mWoodCustom').oninput = e => { state.wood = 'custom'; state.woodColor = e.target.value; applyTheme(); };
$('#mWoodCustom').onchange = () => { save(); render(); };
$('#mWidth').oninput = e => { state.width = +e.target.value; applyTheme(); };
$('#mTier').oninput = e => { state.tier = +e.target.value; applyTheme(); };
$('#mWidth').onchange = $('#mTier').onchange = save;
const backedUp = () => { state.backedAt = Date.now(); save(); backupNote(); };
$('#mExport').onclick = async () => {
  const name = `ke-sach-${new Date().toISOString().slice(0, 10)}.json`;
  const file = new File([JSON.stringify({ app: 'ke-sach', state, images })], name, { type: 'application/json' });
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); backedUp(); } catch (e) { /* người dùng huỷ */ }
    return;
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(file), download: name });
  a.click();
  backedUp();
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
    const ns = Object.assign({ width: 143, tier: 34, wood: 'oak' }, d.state);
    ns.shelves = ns.shelves.map(r => r.filter(Boolean));
    await tx(['state', 'images'], t => {
      t.objectStore('images').clear();
      pics.forEach(([k, v]) => t.objectStore('images').put(v, k));
      t.objectStore('state').put(ns, 'main');
    });
    state = ns;
    show.on = false; show.saved = null; $('#showBar').hidden = true;
    openIds.clear();
    images = Object.fromEntries(pics);
    render();
    $('#dlgMore').close();
  } catch (err) { alert('Không khôi phục được: ' + err.message); }
};

/* ---------- Mở hết bìa ---------- */
const FILTER_NAMES = { '*': 'tất cả sách', '': 'sách chưa đọc', reading: 'sách đang đọc', done: 'sách đã đọc' };
function showText() {
  const n = state.shelves.flat().filter(wanted).length;
  $('#showText').textContent = n ? `Đang mở bìa ${n} cuốn (${FILTER_NAMES[show.filter]}).` : `Không có cuốn nào trong nhóm “${FILTER_NAMES[show.filter]}”.`;
}
function startShow(filter) {
  const cls = document.body.classList;
  if (cls.contains('arrange')) $('#btnArrange').click();
  if (cls.contains('select')) endSelect();
  endPick();
  if (!show.on) show.saved = new Set(openIds);
  show.run++;
  const run = show.run;
  show.on = true; show.filter = filter;
  openIds = new Set(show.saved);   // quay về những cuốn đã mở từ trước rồi mở thêm theo bộ lọc
  $('#showFilter').value = filter;
  $('#showBar').hidden = false;
  $('#btnShow').classList.add('on');
  render();
  showText();
  const todo = [...document.querySelectorAll('.book')].filter(el => wanted(find(el.dataset.id)) && !el.classList.contains('open'));
  const step = Math.max(25, Math.min(70, 1400 / (todo.length || 1)));
  todo.forEach((el, i) => setTimeout(() => { if (show.on && show.run === run && el.isConnected) toggleBook(el, true); }, 80 + i * step));
  if (todo[0]) setTimeout(() => { if (show.run === run) todo[0].scrollIntoView({ block: 'nearest', inline: 'nearest', behavior: 'smooth' }); }, 120);
}
function endShow(animate = true) {
  if (!show.on) return;
  const run = ++show.run;
  const finish = () => {
    if (show.run !== run) return;
    openIds = show.saved || new Set();
    show.on = false; show.saved = null;
    $('#showBar').hidden = true;
    $('#btnShow').classList.remove('on');
    render();
  };
  const mine = [...document.querySelectorAll('.book.open')].filter(el => !show.saved.has(el.dataset.id));
  if (!animate || !mine.length) return finish();
  const step = Math.max(15, Math.min(45, 700 / mine.length));
  mine.forEach((el, i) => setTimeout(() => { if (show.run === run) closeBook(el); }, i * step));
  setTimeout(finish, mine.length * step + 380);
}
$('#btnShow').onclick = () => show.on ? endShow() : startShow(show.filter);
$('#showEnd').onclick = () => endShow();
$('#showHide').onclick = () => { $('#showBar').hidden = true; };   // chỉ ẩn thông báo, kệ vẫn đang mở bìa
// chừa chỗ ở cuối trang để thanh thông báo không che sách
const fitBar = () => {
  const h = Math.max(...['#showBar', '#selBar'].map(q => $(q).hidden ? 0 : $(q).offsetHeight));
  document.body.style.setProperty('--bar', h ? h + 24 + 'px' : '0px');
};
const barWatch = new ResizeObserver(fitBar);
barWatch.observe($('#showBar')); barWatch.observe($('#selBar'));
$('#showFilter').onchange = () => startShow($('#showFilter').value);

/* ---------- Chọn nhiều sách, random chiều cao ---------- */
const sel = new Set();
let heightBackup = null;
function applySel() {
  document.querySelectorAll('.item').forEach(el => el.classList.toggle('sel', sel.has(el.dataset.id)));
  if (!document.body.classList.contains('select')) return;
  const n = sel.size;
  $('#selText').textContent = n ? `Đã chọn ${n} cuốn. Chạm sách để chọn hoặc bỏ chọn.` : 'Chạm vào các cuốn sách để chọn.';
  $('#selRandom').disabled = !n;
}
function toggleSel(it) {
  if (it.type !== 'book') return;
  sel.has(it.id) ? sel.delete(it.id) : sel.add(it.id);
  applySel();
}
function startSelect() {
  if (show.on) endShow(false);
  if (document.body.classList.contains('arrange')) $('#btnArrange').click();
  endPick();
  sel.clear(); heightBackup = null; $('#selUndo').hidden = true;
  document.body.classList.add('select');
  $('#selBar').hidden = false;
  applySel();
}
function endSelect() {
  document.body.classList.remove('select');
  $('#selBar').hidden = true;
  sel.clear(); applySel();
}
$('#mSelect').onclick = () => { $('#dlgMore').close(); startSelect(); };
$('#selDone').onclick = endSelect;
$('#selQuick').onchange = () => {
  const v = $('#selQuick').value;
  $('#selQuick').value = '';
  if (!v) return;
  sel.clear();
  if (v !== 'none') for (const it of state.shelves.flat()) {
    if (it.type === 'book' && (v === '*' || (v === 'unread' ? !it.status : it.status === v))) sel.add(it.id);
  }
  applySel();
};
$('#selRandom').onclick = () => {
  const lo = Math.max(10, Math.min(33, +$('#hMin').value || 18)), hi = Math.max(lo, Math.min(33, +$('#hMax').value || 28));
  $('#hMin').value = lo; $('#hMax').value = hi;
  const books = state.shelves.flat().filter(i => sel.has(i.id));
  const upright = books.filter(b => !b.flat);
  if (!upright.length) return alert('Các cuốn đã chọn đều đang nằm ngang nên không đổi chiều cao được.');
  heightBackup = new Map(upright.map(b => [b.id, b.cm]));
  for (const b of upright) b.cm = Math.round((lo + Math.random() * (hi - lo)) * 2) / 2;
  save(); render();
  $('#selUndo').hidden = false;
  if (upright.length < books.length) $('#selText').textContent = `Đã đổi ${upright.length} cuốn. ${books.length - upright.length} cuốn nằm ngang được giữ nguyên.`;
};
$('#selUndo').onclick = () => {
  if (!heightBackup) return;
  for (const [id, cm] of heightBackup) { const b = find(id); if (b) b.cm = cm; }
  heightBackup = null; $('#selUndo').hidden = true;
  save(); render();
};

/* ---------- Trạng thái đọc ---------- */
function showStatus() {
  document.querySelectorAll('#vStatus button').forEach(b => b.setAttribute('aria-pressed', b.dataset.s === (current.status || '')));
}
function setStatus(it, status) {
  if (status !== (it.status || '')) it.doneAt = status === 'done' ? today() : '';
  it.status = status; save(); render();
}
$('#fStatus').onchange = () => {
  $('#rowDone').hidden = $('#fStatus').value !== 'done';
  if (!$('#fDoneAt').value) $('#fDoneAt').value = today();
};
document.querySelectorAll('#vStatus button').forEach(b => b.onclick = () => { setStatus(current, b.dataset.s); showStatus(); });

/* ---------- Hôm nay đọc gì? ---------- */
let picked;
function endPick() { $('#pick').hidden = true; }
function pickBook() {
  const unread = state.shelves.flat().filter(i => i.type === 'book' && !i.status);
  if (!unread.length) return alert('Không còn cuốn nào “Chưa đọc”. Hãy thêm sách, hoặc đổi trạng thái một cuốn.');
  if (document.body.classList.contains('arrange')) $('#btnArrange').click();
  if (document.body.classList.contains('select')) endSelect();
  if (show.on) endShow(false);
  $('#search').value = '';
  applySearch();
  const pool = unread.length > 1 ? unread.filter(i => i !== picked) : unread;
  const previous = picked && document.querySelector(`.item[data-id="${picked.id}"]`);
  previous?.classList.remove('picked');
  if (previous?.classList.contains('open')) closeBook(previous);
  picked = pool[Math.random() * pool.length | 0];
  const el = document.querySelector(`.item[data-id="${picked.id}"]`);
  el.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
  el.classList.add('picked');
  setTimeout(() => el.classList.remove('picked'), 1600);
  if (!picked.flat && !el.classList.contains('open')) setTimeout(() => toggleBook(el), 650);
  $('#pickTitle').textContent = picked.title + (picked.author ? ' · ' + picked.author : '');
  $('#pick').hidden = false;
}
$('#btnPick').onclick = $('#pickAgain').onclick = pickBook;
$('#pickClose').onclick = endPick;
$('#pickRead').onclick = () => { if (find(picked.id)) setStatus(picked, 'reading'); endPick(); };

/* ---------- Chế độ ban đêm ---------- */
// Vị trí nguồn sáng tính theo tỉ lệ chiều cao của món đồ
const LIGHTS = { lamp: { y: .3, r: 1.7 }, candle: { y: .18, r: 1.9, flame: true } };
function updateLights() {
  const main = $('#shelves');
  main.querySelectorAll('.glow,.flame').forEach(n => n.remove());
  if (!state.night) return;
  const base = main.getBoundingClientRect();
  main.querySelectorAll('.item.decor').forEach(el => {
    const light = LIGHTS[find(el.dataset.id)?.kind];
    if (!light) return;
    const r = el.getBoundingClientRect(), row = el.parentElement.getBoundingClientRect();
    const x = r.left + r.width / 2, y = r.top + r.height * light.y;
    if (x < row.left || x > row.right) return;   // đang bị cuộn khuất
    const spot = (cls, size) => {
      const n = document.createElement('i');
      n.className = cls + (light.flame ? ' flicker' : '');
      Object.assign(n.style, { left: x - base.left + 'px', top: y - base.top + 'px', width: size + 'px', height: size + 'px' });
      main.append(n);
    };
    spot('glow', r.height * light.r * 2);
    if (light.flame) spot('flame', r.height * .3);
  });
}
$('#shelves').addEventListener('scroll', updateLights, true);
$('#shelves').addEventListener('transitionend', updateLights);
addEventListener('resize', updateLights);
$('#btnNight').onclick = () => {
  state.night = !state.night;
  save(); applyTheme();
};

/* ---------- Khoá phóng to / thu nhỏ ---------- */
for (const type of ['gesturestart', 'gesturechange', 'gestureend', 'dblclick'])   // Safari bỏ qua user-scalable=no
  document.addEventListener(type, e => e.preventDefault(), { passive: false });
document.addEventListener('touchmove', e => { if (e.touches.length > 1) e.preventDefault(); }, { passive: false });
addEventListener('wheel', e => { if (e.ctrlKey || e.metaKey) e.preventDefault(); }, { passive: false });
addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && ['+', '-', '=', '0'].includes(e.key)) e.preventDefault(); });

/* ---------- Xuất ảnh kệ sách ---------- */
const picture = src => new Promise(ok => {
  const i = new Image();
  i.onload = () => ok(i);
  i.onerror = () => ok(null);
  i.src = src;
});
function shadeBook(g, x, y, w, h) {
  const across = g.createLinearGradient(x, 0, x + w, 0);
  [[0, '#0007'], [.11, '#0001'], [.32, '#ffffff1c'], [.58, '#0000'], [.82, '#0002'], [1, '#0008']].forEach(a => across.addColorStop(...a));
  g.fillStyle = across;
  g.fillRect(x, y, w, h);
  const down = g.createLinearGradient(0, y, 0, y + h);
  [[0, '#fff3'], [.012, '#0000'], [.86, '#0000'], [1, '#0005']].forEach(a => down.addColorStop(...a));
  g.fillStyle = down;
  g.fillRect(x, y, w, h);
}
// Bóng đổ mềm phía sau sách
function castShadow(g, color, x, y, w, h, u) {
  g.save();
  g.shadowColor = '#0009'; g.shadowBlur = u * 1.9; g.shadowOffsetX = u * 1.2; g.shadowOffsetY = -u * .4;
  g.fillStyle = color; g.fillRect(x, y, w, h);
  g.restore();
}
function drawStatus(g, it, x, y, w, h) {
  if (it.status === 'reading') {
    g.save();
    g.shadowColor = '#0008'; g.shadowBlur = 5; g.shadowOffsetY = 2;
    g.fillStyle = '#d32f2f';
    g.beginPath();
    if (it.flat) {
      const t = h * .4, l = w * .2, top = y + h / 2 - t / 2;
      g.moveTo(x, top); g.lineTo(x + l, top); g.lineTo(x + l * .78, top + t / 2); g.lineTo(x + l, top + t); g.lineTo(x, top + t);
    } else {
      const t = w * .34, l = h * .2, left = x + w * .56;
      g.moveTo(left, y); g.lineTo(left + t, y); g.lineTo(left + t, y + l); g.lineTo(left + t / 2, y + l * .8); g.lineTo(left, y + l);
    }
    g.fill();
    g.restore();
  } else if (it.status === 'done') {
    const r = Math.min(w, h) * .22, cx = isFlat(it) ? x + w - r * 1.6 : x + w / 2, cy = it.flat ? y + h / 2 : y + h - r * 1.5;
    g.fillStyle = '#e2b33c';
    g.beginPath(); g.arc(cx, cy, r, 0, Math.PI * 2); g.fill();
    g.strokeStyle = '#3a2706'; g.lineWidth = r * .28;
    g.beginPath(); g.moveTo(cx - r * .5, cy); g.lineTo(cx - r * .1, cy + r * .4); g.lineTo(cx + r * .52, cy - r * .35); g.stroke();
  }
}
function board(g, x, y, w, h, wood) {
  g.fillStyle = wood; g.fillRect(x, y, w, h);
  g.fillStyle = g.createPattern(grain, 'repeat'); g.fillRect(x, y, w, h);
  const sh = g.createLinearGradient(x, 0, x + w, 0);
  [[0, '#0004'], [.3, '#fff2'], [.7, '#0000'], [1, '#0003']].forEach(a => sh.addColorStop(...a));
  g.fillStyle = sh; g.fillRect(x, y, w, h);
}
function coverText(g, it, x, y, w, h) {
  g.fillStyle = it.color; g.fillRect(x, y, w, h);
  g.fillStyle = textColor(it.color); g.textAlign = 'center'; g.textBaseline = 'middle';
  const fs = Math.max(11, w * .1); g.font = `700 ${fs}px Georgia, serif`;
  const lines = []; let cur = '';
  for (const word of it.title.split(/\s+/)) { const t = cur ? cur + ' ' + word : word; if (cur && g.measureText(t).width > w * .8) { lines.push(cur); cur = word; } else cur = t; }
  lines.push(cur);
  const top = y + h / 2 - (lines.length * fs * 1.25) / 2;
  lines.forEach((ln, i) => g.fillText(ln, x + w / 2, top + (i + .5) * fs * 1.25));
  if (it.author) { g.font = `${fs * .75}px Georgia, serif`; g.fillText(it.author, x + w / 2, top + lines.length * fs * 1.25 + fs); }
}
async function shelfImage({ from, count, format, named }) {
  // Widget iPhone: lớn 338×354, vừa 338×158. Viền dày hơn để góc bo không cắt mất sách.
  const edge = format === 'auto' ? 24 : 40, bd = 22, tier = tierCm(), opened = new Set(openIds);
  const crownH = named && state.name ? (format === 'wide' ? 66 : 92) : 0;
  let W = 1050, H, rowH;
  if (format === 'auto') {
    const ppc = Math.min(24, (W - edge * 2) / state.width);
    W = Math.round(ppc * state.width + edge * 2);
    rowH = tier * ppc + bd + 12;
    H = Math.round(rowH * count + edge * (count + 1) + crownH);
  } else {
    H = format === 'square' ? 1100 : 490;
    rowH = (H - crownH - edge * (count + 1)) / count;
  }
  const rows = Array.from({ length: count }, (_, i) => state.shelves[from + i] || []);
  const c = Object.assign(document.createElement('canvas'), { width: W, height: H });
  const g = c.getContext('2d'), inner = W - edge * 2;
  const css = n => getComputedStyle(document.body).getPropertyValue(n).trim();
  const WOOD = css('--wood');
  const measured = await Promise.all(rows.map(async row => {
    const info = stackInfo(row);
    const parts = await Promise.all(row.map(async (it, i) => {
      if (it.type === 'divider') return { it, w: it.cm || 1.6, pre: 0, gap: .25 };
      if (info[i].hide) return { it, w: 0, pre: 0, gap: 0 };
      if (isFlat(it)) {
        const st = info[i];
        return { it, flat: true, img: images[it.spine] && await picture(images[it.spine]), w: it.cm, h: it.cm * (it.ratio || .16), pre: st.ml, lift: st.lift, gap: .3 };
      }
      if (it.type === 'book') {
        if (opened.has(it.id)) {
          const cov = images[it.cover] && await picture(images[it.cover]);
          return { it, cov, open: true, w: it.cm * (cov ? cov.width / cov.height : it.coverRatio || .68), pre: .86, gap: 1.16 };
        }
        return { it, w: Math.max(2.4, it.cm * (it.ratio || .16)), img: images[it.spine] && await picture(images[it.spine]), pre: 0, gap: .3 };
      }
      const st = info[i], at = st.on ? { pre: st.ml, lift: st.lift, gap: st.mr + .3 } : { pre: .65, gap: .95 };
      if (DRAWN[it.kind]) return { it, drawn: true, pic: it.img && await pictureOf(it.img), w: widthCm(it), ...at };
      if (it.kind === 'photo') {
        const img = images[it.img] && await picture(images[it.img]);
        return { it, img, w: img ? it.cm * img.width / img.height : 0, ...at };
      }
      const d = DECOR[it.kind];
      if (!d) return { it, w: 0, pre: 0, gap: 0 };
      const src = svg(d.w, artOf(it)).replace('<svg ', `<svg width="${d.w * 6}" height="600" `);
      return { it, w: it.cm * d.w / 100, img: await picture('data:image/svg+xml;charset=utf-8,' + encodeURIComponent(src)), ...at };
    }));
    return parts;
  }));
  // Một tỉ lệ cho mọi tầng, để sách các tầng to bằng nhau và không tầng nào bị tràn
  const u = Math.min((rowH - bd - 12) / tier, ...measured.map(ps => (inner - 32) / (ps.reduce((a, p) => a + p.w + p.pre + p.gap, 0) || 1)));
  board(g, 0, 0, W, H, css('--edge'));
  const night = !!state.night;
  const fadeDown = (x, y, w, h, stops) => {
    const l = g.createLinearGradient(0, y, 0, y + h);
    stops.forEach(a => l.addColorStop(...a));
    g.fillStyle = l;
    g.fillRect(x, y, w, h);
  };
  if (night) { g.fillStyle = '#000a'; g.fillRect(0, 0, W, H); }
  if (crownH) {
    const pw = Math.min(inner * .7, 640), ph = crownH - 20, plate = Object.assign(document.createElement('canvas'), { width: pw, height: ph });
    drawPlaque(plate.getContext('2d'), pw, ph, state.name, state.plaque);
    g.drawImage(plate, (W - pw) / 2, edge * .6);
  }
  const tile = paperTile(state.paper);
  const screenU = parseFloat(css('--u')) || 7;
  // Ảnh làm widget: bo góc lòng kệ chạy song song với góc bo của widget
  const lamps = [];
  g.save();
  if (format !== 'auto' && g.roundRect) {
    g.beginPath();
    g.roundRect(edge, edge + crownH, inner, H - edge * 2 - crownH, 48);
    g.clip();
  }
  for (let n = 0; n < count; n++) {
    const top = edge + crownH + n * (rowH + edge), floor = top + rowH - bd;
    if (tile) {   // giấy dán lưng tủ, cùng cỡ hoạ tiết như trên màn hình
      const p = g.createPattern(tile, 'repeat'), k = u / screenU * 120 / tile.width;
      p.setTransform?.(new DOMMatrix([k, 0, 0, k, edge, top]));
      g.fillStyle = p; g.fillRect(edge, top, inner, rowH);
    } else board(g, edge, top, inner, rowH, css('--back'));
    const shade = g.createLinearGradient(0, top, 0, top + rowH * .3);
    shade.addColorStop(0, tile ? '#0007' : '#000a'); shade.addColorStop(1, '#0000');
    if (night && tile) { g.fillStyle = '#150a0288'; g.fillRect(edge, top, inner, rowH); }
    g.fillStyle = shade; g.fillRect(edge, top, inner, rowH * .3);
    if (night) {   // ánh đèn trên lưng tủ
      g.save();
      g.beginPath(); g.rect(edge, top, inner, floor - top); g.clip();
      g.translate(edge + inner / 2, top);
      g.scale(inner * .72, (floor - top) * .95);
      const lit = g.createRadialGradient(0, 0, 0, 0, 0, 1);
      [[0, 'rgba(255,184,92,.62)'], [.45, 'rgba(255,138,44,.3)'], [1, 'rgba(255,112,24,0)']].forEach(a => lit.addColorStop(...a));
      g.fillStyle = lit; g.fillRect(-1, 0, 2, 1.1);
      g.restore();
    }
    board(g, edge, floor, inner, bd, WOOD);
    if (night) {
      fadeDown(edge, floor, inner, bd, [[0, '#0006'], [1, '#000a']]);
      fadeDown(edge, floor, inner, bd * .25, [[0, '#ffb45e77'], [1, '#ffb45e00']]);
    }
    const parts = measured[n];
    let x = edge + 16;
    for (const p of parts) {
      x += p.pre * u;
      const it = p.it, w = p.w * u;
      if (it.type === 'divider') {
        board(g, x, top, w, floor - top, WOOD);
        if (night) {
          fadeDown(x, top, w, floor - top, [[0, '#0007'], [1, '#0007']]);
          fadeDown(x, top, w, (floor - top) * .4, [[0, '#ff9c4440'], [1, '#ff9c4400']]);
        }
        g.fillStyle = '#0003'; g.fillRect(x + w, top, 4, floor - top);
      } else {
        const h = (p.h || it.cm) * u, y = floor - (p.lift || 0) * u - h;
        if (it.type === 'book' && !p.open) castShadow(g, it.color, x, y, w, h, u);
        if (p.flat) {
          if (p.img) { g.save(); g.translate(x + w / 2, y + h / 2); g.rotate(-Math.PI / 2); g.drawImage(p.img, -h / 2, -w / 2, h, w); g.restore(); }
          else {
            g.fillStyle = it.color; g.fillRect(x, y, w, h);
            g.fillStyle = textColor(it.color); g.font = `600 ${Math.min(h * .55, 26)}px Georgia, serif`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.title, x + w / 2, y + h / 2, w * .9);
          }
          const v = g.createLinearGradient(0, y, 0, y + h);
          [[0, '#ffffff22'], [.3, '#0000'], [.75, '#0000'], [1, '#0003']].forEach(a => v.addColorStop(...a));
          g.fillStyle = v; g.fillRect(x, y, w, h);
          g.fillStyle = '#0005'; g.fillRect(x, y + h, w, 3);
        } else if (p.open) {
          g.save(); g.shadowColor = '#0009'; g.shadowBlur = u * 2.2; g.shadowOffsetX = u * 1.3;
          if (p.cov) g.drawImage(p.cov, x, y, w, h); else coverText(g, it, x, y, w, h);
          g.restore();
          const sh = g.createLinearGradient(x, 0, x + w, 0);
          [[0, '#0003'], [.04, '#ffffff22'], [.06, '#0002'], [.11, '#0000'], [.94, '#0000'], [1, '#0001']].forEach(a => sh.addColorStop(...a));
          g.fillStyle = sh; g.fillRect(x, y, w, h);
        } else if (p.drawn) {
          const art = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w)), height: Math.max(1, Math.round(h)) });
          DRAWN[it.kind].draw(art.getContext('2d'), art.width, art.height, it, performance.now() / 1000, p.pic);
          g.save(); g.shadowColor = '#0008'; g.shadowBlur = 12; g.shadowOffsetX = 6; g.drawImage(art, x, y, w, h); g.restore();
        } else if (p.img && it.type !== 'book') {   // vật trang trí 3D: bóng chạm sàn và bóng đổ
          g.save(); g.translate(x + w / 2, y + h - 2); g.scale(1, .13);
          const r = g.createRadialGradient(0, 0, 1, 0, 0, w * .62);
          r.addColorStop(0, '#000b'); r.addColorStop(1, '#0000');
          g.fillStyle = r; g.fillRect(-w, -w, w * 2, w * 2); g.restore();
          g.save(); g.shadowColor = '#0008'; g.shadowBlur = 12; g.shadowOffsetX = 6; g.drawImage(p.img, x, y, w, h); g.restore();
        } else if (p.img) g.drawImage(p.img, x, y, w, h);
        else if (it.type === 'book') {
          g.fillStyle = it.color; g.fillRect(x, y, w, h);
          g.save(); g.beginPath(); g.rect(x, y + 6, w, h - 12); g.clip();
          g.translate(x + w / 2, y + h / 2); g.rotate(Math.PI / 2);
          g.fillStyle = textColor(it.color); g.font = `600 ${Math.min(w * .6, 30)}px Georgia, serif`;
          g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(it.title, 0, 0);
          g.restore();
        }
        if (it.type === 'book' && !p.open && !p.flat) shadeBook(g, x, y, w, h);
        if (it.type === 'book' && !p.open) drawStatus(g, it, x, y, w, h);
        if (night && it.type === 'book') {   // đèn rọi vào đầu sách
          fadeDown(x, y, w, h, [[0, 'rgba(255,164,76,.3)'], [.3, 'rgba(255,138,50,.07)'], [.55, 'rgba(255,138,50,0)'], [1, '#0006']]);
        }
        if (LIGHTS[it.kind]) lamps.push({ x: x + w / 2, y: y + h * LIGHTS[it.kind].y, r: h * LIGHTS[it.kind].r });
      }
      x += w + p.gap * u;
    }
    const string = state.strings?.[from + n];
    if (string?.style) drawString(g, edge, top, inner, u, string, night, 1);
    if (night) {   // dải LED
      fadeDown(edge, top, inner, 30, [[0, '#ffa04499'], [1, '#ff8c2c00']]);
      g.fillStyle = '#ffd592'; g.fillRect(edge, top, inner, 4);
    }
  }
  g.restore();
  if (night) {   // ánh nến và đèn bàn
    g.save();
    g.globalCompositeOperation = 'screen';
    for (const l of lamps) {
      const glow = g.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
      [[0, 'rgba(255,190,90,.45)'], [.4, 'rgba(255,150,55,.18)'], [1, 'rgba(255,120,30,0)']].forEach(a => glow.addColorStop(...a));
      g.fillStyle = glow;
      g.fillRect(l.x - l.r, l.y - l.r, l.r * 2, l.r * 2);
    }
    g.restore();
  }
  return c;
}
let shotFile, shotToken = 0;
function fillCount(want) {
  const max = state.shelves.length - (+$('#sFrom').value) + 1, c = $('#sCount');
  c.replaceChildren(...Array.from({ length: max }, (_, i) => new Option(`${i + 1} tầng`, i + 1)));
  c.value = Math.min(want, max);
}
function fillShotOptions() {
  const T = state.shelves.length, f = $('#sFrom'), keep = Math.min(+f.value || 1, T);
  f.replaceChildren(...Array.from({ length: T }, (_, i) => new Option('Tầng ' + (i + 1), i + 1)));
  f.value = keep;
  fillCount(+$('#sCount').value || Math.min(3, T));
}
async function showShot() {
  const my = ++shotToken;
  $('#sSave').disabled = true;
  const format = $('#sFormat').value;
  const c = await shelfImage({ from: +$('#sFrom').value - 1, count: +$('#sCount').value, format, named: $('#sName').checked });
  const blob = await new Promise(ok => c.toBlob(ok, 'image/png'));
  if (my !== shotToken) return;   // đã có lựa chọn mới hơn, bỏ kết quả cũ
  $('#sImg').src = c.toDataURL('image/png');
  $('#sImg').style.borderRadius = { square: '6.5% / 6.2%', wide: '6.5% / 14%' }[format] || '4px';
  shotFile = new File([blob], 'ke-sach.png', { type: 'image/png' });
  $('#sSave').disabled = false;
}
$('#mShot').onclick = () => { $('#dlgMore').close(); $('#sName').closest('label').hidden = !state.name; fillShotOptions(); $('#dlgShot').showModal(); showShot(); };
$('#sFrom').onchange = () => { fillCount(+$('#sCount').value); showShot(); };
$('#sCount').onchange = $('#sFormat').onchange = $('#sName').onchange = showShot;
$('#sSave').onclick = async () => {
  if (/iPhone|iPad/.test(navigator.userAgent) && navigator.canShare?.({ files: [shotFile] })) {
    try { await navigator.share({ files: [shotFile] }); } catch (e) { /* người dùng huỷ */ }
    return;
  }
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(shotFile), download: shotFile.name });
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
};

