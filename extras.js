'use strict';
/* Các món tự vẽ (cửa sổ, khung ảnh, bảng gỗ, lọ sao), giấy lưng tủ, bảng tên, nhật ký đọc.
   Mọi món được vẽ bằng canvas để ảnh widget giống hệt trên màn hình. */

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
const showDate = s => s ? s.split('-').reverse().join('/') : '';
const rand = (i, k = 0) => { const v = Math.sin(i * 127.1 + k * 311.7) * 43758.5453; return v - Math.floor(v); };
const frac = v => v - Math.floor(v);
function gradient(g, x0, y0, x1, y1, colors) {
  const l = g.createLinearGradient(x0, y0, x1, y1);
  colors.forEach((c, i) => l.addColorStop(i / (colors.length - 1), c));
  return l;
}
function disc(g, x, y, r, color) { g.fillStyle = color; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill(); }
function oval(g, x, y, rx, ry, color, turn = 0) { g.fillStyle = color; g.beginPath(); g.ellipse(x, y, rx, ry, turn, 0, Math.PI * 2); g.fill(); }
function star(g, x, y, r, color, turn = 0) {
  g.fillStyle = color; g.beginPath();
  for (let i = 0; i < 10; i++) {
    const a = turn - Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? r * .48 : r;
    g.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d);
  }
  g.closePath(); g.fill();
}
function coverImage(g, img, x, y, w, h) {   // giống object-fit: cover
  const k = Math.max(w / img.width, h / img.height), sw = w / k, sh = h / k;
  g.drawImage(img, (img.width - sw) / 2, (img.height - sh) / 2, sw, sh, x, y, w, h);
}

/* ---------- Cửa sổ ---------- */
function liveWeather(w) {
  if (w !== 'auto') return w;
  const h = new Date().getHours();
  return state.night || h >= 19 || h < 5 ? 'night' : h >= 17 || h < 7 ? 'sunset' : 'sunny';
}
const SKY = {
  sunny: ['#5aaee8', '#bfe6fb'], cloudy: ['#8d9db0', '#cdd5de'], rain: ['#3d4a5e', '#76869a'], snow: ['#8fa3bd', '#dfe8f2'],
  sunset: ['#4a3b78', '#e9707a', '#ffc46b'], night: ['#070b24', '#23305c'], sakura: ['#9ecbee', '#ffdbe6'], autumn: ['#86aaca', '#f6ddb0']
};
function cloud(g, x, y, s, color) {
  for (const [dx, dy, r] of [[0, 0, 1], [.9, .15, .75], [-.9, .2, .7], [.35, -.45, .75], [-.35, -.3, .65]]) disc(g, x + dx * s, y + dy * s, r * s, color);
}
function hill(g, x, y, w, h, color, lift) {
  g.fillStyle = color; g.beginPath(); g.moveTo(x, y + h);
  g.lineTo(x, y + h * (.82 - lift));
  g.quadraticCurveTo(x + w * .3, y + h * (.66 - lift), x + w * .6, y + h * (.82 - lift));
  g.quadraticCurveTo(x + w * .82, y + h * (.92 - lift), x + w, y + h * (.76 - lift));
  g.lineTo(x + w, y + h); g.fill();
}
function drawSky(g, x, y, w, h, kind, t) {
  const s = Math.min(w, h), many = base => Math.round(base * Math.max(.6, Math.min(3, w / h)));
  g.fillStyle = gradient(g, 0, y, 0, y + h, SKY[kind]); g.fillRect(x, y, w, h);
  const drift = (i, speed) => x + frac(rand(i, 3) + t * speed) * (w + s) - s / 2;
  if (kind === 'sunny') {
    const sx = x + w * .74, sy = y + h * .24;
    const halo = g.createRadialGradient(sx, sy, 0, sx, sy, s * .38);
    halo.addColorStop(0, '#fff6b0'); halo.addColorStop(1, '#fff6b000');
    g.fillStyle = halo; g.fillRect(x, y, w, h);
    disc(g, sx, sy, s * .1, '#ffe46b');
    for (let i = 0; i < 2; i++) cloud(g, drift(i, .012), y + h * (.3 + i * .2), s * .08, '#ffffffdd');
  }
  if (kind === 'cloudy' || kind === 'rain' || kind === 'snow') {
    const tone = kind === 'rain' ? '#586477' : kind === 'snow' ? '#f1f5fa' : '#eef1f5';
    for (let i = 0; i < many(3); i++) cloud(g, drift(i, .008 + rand(i) * .008), y + h * (.14 + rand(i, 5) * .22), s * (.09 + rand(i, 6) * .05), tone);
  }
  if (kind === 'night') {
    for (let i = 0; i < many(28); i++) {
      g.globalAlpha = .35 + .65 * Math.abs(Math.sin(t * (.6 + rand(i, 4)) + i));
      disc(g, x + rand(i) * w, y + rand(i, 1) * h * .72, s * (.004 + rand(i, 2) * .008), '#fff');
    }
    g.globalAlpha = 1;
    const mx = x + w * .72, my = y + h * .24, r = s * .11;
    const halo = g.createRadialGradient(mx, my, 0, mx, my, r * 3);
    halo.addColorStop(0, '#fdf3c455'); halo.addColorStop(1, '#fdf3c400');
    g.fillStyle = halo; g.fillRect(x, y, w, h);
    g.fillStyle = '#fdf3c4'; g.beginPath(); g.arc(mx, my, r, -Math.PI / 2, Math.PI / 2);
    g.bezierCurveTo(mx + r * .8, my + r * .55, mx + r * .8, my - r * .55, mx, my - r); g.fill();
  }
  if (kind === 'sunset') {
    disc(g, x + w * .5, y + h * .72, s * .17, '#ffe08a');
    for (let i = 0; i < 2; i++) cloud(g, drift(i, .006), y + h * (.25 + i * .18), s * .06, '#ffb3a0aa');
  }
  const ground = { sunny: ['#7cba5c', '#5b9c48'], cloudy: ['#8aa37a', '#6c8763'], rain: ['#4c6150', '#374a3d'], snow: ['#e6eef7', '#fff'], sunset: ['#6d3f63', '#402642'], night: ['#111a33', '#070d1f'], sakura: ['#9cc98a', '#7cb06c'], autumn: ['#c98b3f', '#9c6030'] }[kind];
  hill(g, x, y, w, h, ground[0], .06);
  hill(g, x + w, y, -w, h, ground[1], -.03);
  if (kind === 'rain') {
    g.strokeStyle = '#cfe0f5aa'; g.lineWidth = Math.max(.7, s * .006); g.beginPath();
    for (let i = 0; i < many(55); i++) {
      const p = frac(rand(i, 1) + t * (.9 + rand(i, 2) * .5)), rx = x + rand(i) * w * 1.1 - p * w * .1, ry = y + p * h;
      g.moveTo(rx, ry); g.lineTo(rx - s * .018, ry + s * .075);
    }
    g.stroke();
    for (let i = 0; i < 10; i++) disc(g, x + rand(i, 8) * w, y + rand(i, 9) * h, s * .01, '#e8f2ff77');
  }
  if (kind === 'snow') for (let i = 0; i < many(45); i++) {
    const p = frac(rand(i, 1) + t * (.06 + rand(i, 2) * .08));
    disc(g, x + rand(i) * w + Math.sin(t + i) * s * .03, y + p * h, s * (.008 + rand(i, 3) * .014), '#fff');
  }
  if (kind === 'sakura' || kind === 'autumn') {
    const colors = kind === 'sakura' ? ['#ffb7cd', '#ff9ab8', '#ffd6e2'] : ['#d9622b', '#e8a22c', '#a8421f'];
    for (let i = 0; i < many(18); i++) {
      const p = frac(rand(i, 1) + t * (.05 + rand(i, 2) * .06));
      oval(g, x + rand(i) * w + Math.sin(t * 1.3 + i) * s * .06, y + p * h, s * .028, s * .015, colors[i % 3], t + i);
    }
    g.strokeStyle = '#6a4330'; g.lineWidth = s * .022; g.beginPath(); g.moveTo(x, y + h * .12); g.quadraticCurveTo(x + w * .18, y + h * .14, x + w * .36, y + h * .26); g.stroke();
    for (let i = 0; i < 16; i++) disc(g, x + rand(i, 11) * w * .38, y + h * (.06 + rand(i, 12) * .24), s * .035, colors[i % 3]);
  }
}
function drawWindow(g, w, h, it, t) {
  const s = Math.min(w, h), f = Math.max(2, s * .065), sill = f * 1.1;
  const wood = getComputedStyle(document.documentElement).getPropertyValue('--wood').trim() || '#b9864f';
  const timber = (x, y, bw, bh) => {
    g.fillStyle = wood; g.fillRect(x, y, bw, bh);
    g.fillStyle = bw > bh ? gradient(g, 0, y, 0, y + bh, ['#fff5', '#0000', '#0005']) : gradient(g, x, 0, x + bw, 0, ['#fff4', '#0000', '#0005']);
    g.fillRect(x, y, bw, bh);
  };
  g.clearRect(0, 0, w, h);
  const gx = f, gy = f, gw = w - f * 2, gh = h - f - sill;
  g.save(); g.beginPath(); g.rect(gx, gy, gw, gh); g.clip();
  drawSky(g, gx, gy, gw, gh, liveWeather(it.weather || 'auto'), t);
  g.fillStyle = gradient(g, gx, gy, gx + gw, gy + gh, ['#ffffff30', '#ffffff00', '#ffffff00', '#ffffff18']);
  g.fillRect(gx, gy, gw, gh);
  g.strokeStyle = '#0007'; g.lineWidth = f * .6; g.strokeRect(gx, gy, gw, gh);
  g.restore();
  const panes = Math.max(2, Math.round(gw / gh * 1.6));   // cửa càng rộng càng nhiều cánh
  for (let i = 1; i < panes; i++) timber(gx + gw * i / panes - f * .25, gy, f * .5, gh);
  timber(gx, gy + gh * .42, gw, f * .45);
  timber(0, 0, w, f); timber(0, 0, f, h - sill); timber(w - f, 0, f, h - sill);
  timber(0, h - sill, w, sill);
}

/* ---------- Khung ảnh ---------- */
const FRAMES = { wood: ['Gỗ', '#8a5a33'], gold: ['Vàng cổ điển', '#c8a04e'], black: ['Đen tối giản', '#262322'], white: ['Trắng', '#f4f1ea'], polaroid: ['Polaroid', '#fdfcf8'] };
function poly(g, points, fill) {
  g.fillStyle = fill; g.beginPath();
  points.forEach(p => g.lineTo(p[0], p[1]));
  g.closePath(); g.fill();
}
// Một vòng gờ vát: bốn cạnh sáng tối khác nhau để khung nổi khối
function bevel(g, x, y, w, h, t, [top, left, right, bottom]) {
  poly(g, [[x, y], [x + w, y], [x + w - t, y + t], [x + t, y + t]], top);
  poly(g, [[x, y], [x + t, y + t], [x + t, y + h - t], [x, y + h]], left);
  poly(g, [[x + w, y], [x + w, y + h], [x + w - t, y + h - t], [x + w - t, y + t]], right);
  poly(g, [[x, y + h], [x + t, y + h - t], [x + w - t, y + h - t], [x + w, y + h]], bottom);
}
function glass(g, x, y, w, h) {
  g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
  poly(g, [[x, y], [x + w * .55, y], [x, y + h * .62]], '#ffffff1f');
  poly(g, [[x + w * .72, y], [x + w * .86, y], [x, y + h * .96], [x, y + h * .8]], '#ffffff14');
  g.restore();
}
function photoIn(g, img, x, y, w, h) {
  if (img) coverImage(g, img, x, y, w, h); else { g.fillStyle = '#cfc6b8'; g.fillRect(x, y, w, h); }
}
// Polaroid dựng trên đế gỗ
function drawPolaroid(g, w, h, it, img) {
  const side = h * .035, cw = w - side * 2, m = h * .055, ch = h * .95, base = h * .13;
  g.save(); g.shadowColor = '#0006'; g.shadowBlur = h * .03; g.shadowOffsetX = h * .015;
  g.fillStyle = '#fdfcf8'; g.fillRect(side, h * .01, cw, ch); g.restore();
  g.fillStyle = gradient(g, side, 0, side + cw, h, ['#ffffff00', '#00000000', '#00000018']); g.fillRect(side, h * .01, cw, ch);
  const x = side + m, y = h * .01 + m, pw = cw - m * 2, ph = h * .74 - y;
  photoIn(g, img, x, y, pw, ph); glass(g, x, y, pw, ph);
  if (it.text) {
    g.fillStyle = '#3a3430'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.font = `italic ${h * .08}px "Bradley Hand", "Segoe Print", cursive`;
    g.fillText(it.text, w / 2, h * .808, cw * .9);
  }
  const top = h - base;
  poly(g, [[side * .6, top], [w - side * .6, top], [w, top + base * .35], [0, top + base * .35]], '#c89560');
  g.fillStyle = '#3a22108c'; g.fillRect(side, top + base * .1, cw, base * .1);   // khe cắm ảnh
  g.fillStyle = gradient(g, 0, top + base * .35, 0, h, ['#a5713f', '#6e4524']); g.fillRect(0, top + base * .35, w, base * .65);
  g.fillStyle = '#ffffff44'; g.fillRect(0, top + base * .35, w, Math.max(1, h * .006));
}
function drawFrame(g, w, h, it, t, img) {
  const style = it.frame || 'wood';
  g.clearRect(0, 0, w, h);
  if (style === 'polaroid') return drawPolaroid(g, w, h, it, img);
  const color = (FRAMES[style] || FRAMES.wood)[1];
  const stand = h * .15, depth = h * .035, fw = w - stand - depth, top = h * .008, fh = h - top;
  // chân chống phía sau
  poly(g, [[fw - depth, h * .36], [fw + depth + h * .012, h * .4], [w, h], [w - h * .065, h]], '#5a3c24');
  poly(g, [[fw - depth, h * .36], [fw + depth + h * .012, h * .4], [w, h], [w - h * .018, h]], '#8a6240');
  g.fillStyle = gradient(g, fw, 0, w, 0, ['#0000007a', '#00000010']); g.fillRect(fw, h * .975, stand + depth, h * .025);
  // cạnh dày bên hông
  const side = [[fw, top], [fw + depth, top + depth], [fw + depth, h - depth * .25], [fw, h]];
  poly(g, side, color); poly(g, side, '#00000073');
  // mặt trước
  const f = h * (style === 'gold' ? .095 : .075);
  g.fillStyle = color; g.fillRect(0, top, fw, fh);
  g.fillStyle = gradient(g, 0, top, fw, h, ['#ffffff55', '#ffffff00', '#00000040', '#ffffff2a', '#00000033']); g.fillRect(0, top, fw, fh);
  bevel(g, 0, top, fw, fh, f * .42, ['#ffffff70', '#ffffff38', '#00000052', '#00000073']);
  bevel(g, f * .62, top + f * .62, fw - f * 1.24, fh - f * 1.24, f * .38, ['#00000070', '#0000004d', '#ffffff3d', '#ffffff66']);
  if (style === 'gold') {
    g.fillStyle = '#6d511c';
    for (let p = f; p < fw - f * .8; p += f * .3) { disc(g, p, top + f * .52, f * .055, '#7c5d22'); disc(g, p, h - f * .52, f * .055, '#7c5d22'); }
    for (let p = top + f; p < h - f * .8; p += f * .3) { disc(g, f * .52, p, f * .055, '#7c5d22'); disc(g, fw - f * .52, p, f * .055, '#7c5d22'); }
  }
  // giấy bo, ảnh và mặt kính
  const mx = f, my = top + f, mw = fw - f * 2, mh = fh - f * 2, mat = h * .05;
  g.fillStyle = '#f7f2e7'; g.fillRect(mx, my, mw, mh);
  g.fillStyle = gradient(g, 0, my, 0, my + mat, ['#00000052', '#00000000']); g.fillRect(mx, my, mw, mat * .8);
  g.fillStyle = gradient(g, mx, 0, mx + mat, 0, ['#00000038', '#00000000']); g.fillRect(mx, my, mat * .7, mh);
  const x = mx + mat, y = my + mat, pw = mw - mat * 2, ph = mh - mat * 2;
  photoIn(g, img, x, y, pw, ph);
  g.strokeStyle = '#0005'; g.lineWidth = Math.max(1, h * .006); g.strokeRect(x, y, pw, ph);
  glass(g, mx, my, mw, mh);
}

/* ---------- Bảng gỗ / bảng đồng khắc chữ ---------- */
function drawPlaque(g, w, h, text, style = 'wood') {
  g.clearRect(0, 0, w, h);
  const r = h * .18, path = (i = 0) => { g.beginPath(); if (g.roundRect) g.roundRect(i, i, w - i * 2, h - i * 2, Math.max(0, r - i)); else g.rect(i, i, w - i * 2, h - i * 2); };
  g.save(); path(); g.clip();
  if (style === 'brass') {
    g.fillStyle = gradient(g, 0, 0, w, h, ['#8f7132', '#f3d98e', '#b8933f', '#f0d488', '#8a6b2b']); g.fillRect(0, 0, w, h);
  } else {
    g.fillStyle = '#b07c48'; g.fillRect(0, 0, w, h);
    const p = g.createPattern(grain, 'repeat'), k = h / 90;
    p.setTransform?.(new DOMMatrix([k * .6, 0, 0, k * .6, 0, 0]));
    g.fillStyle = p; g.fillRect(0, 0, w, h);
    g.fillStyle = gradient(g, 0, 0, 0, h, ['#ffffff55', '#ffffff00', '#00000040']); g.fillRect(0, 0, w, h);
  }
  g.restore();
  g.strokeStyle = style === 'brass' ? '#6b5220' : '#5b3a1e'; g.lineWidth = h * .045;
  path(h * .03); g.stroke(); path(h * .13); g.lineWidth = h * .02; g.stroke();
  for (const sx of [h * .27, w - h * .27]) { disc(g, sx, h / 2, h * .055, '#5a4420'); disc(g, sx - h * .012, h / 2 - h * .012, h * .028, '#e9d49a'); }
  let size = h * .48;
  g.textAlign = 'center'; g.textBaseline = 'middle';
  g.font = `700 ${size}px Georgia, serif`;
  const room = w - h * .95, wide = g.measureText(text).width;
  if (wide > room) g.font = `700 ${size = size * room / wide}px Georgia, serif`;
  g.fillStyle = '#fff1c9aa'; g.fillText(text, w / 2, h / 2 + h * .035);   // mép sáng dưới nét khắc
  g.fillStyle = style === 'brass' ? '#4a3510' : '#3d230f'; g.fillText(text, w / 2, h / 2 + h * .008);
}
const drawSign = (g, w, h, it) => drawPlaque(g, w, h, it.text || 'Góc của tôi', it.metal);

/* ---------- Lọ ngôi sao ---------- */
const STAR_COLORS = ['#ffd54a', '#ff8fa3', '#8fd3ff', '#b8e986', '#d3a6ff', '#ffb067'];
function drawJar(g, w, h) {
  g.clearRect(0, 0, w, h);
  const neck = h * .17, jar = () => {
    g.beginPath();
    g.moveTo(w * .22, h * .1); g.lineTo(w * .78, h * .1); g.lineTo(w * .78, neck);
    g.quadraticCurveTo(w * .97, neck + h * .06, w * .96, neck + h * .18);
    g.lineTo(w * .96, h * .9); g.quadraticCurveTo(w * .96, h * .99, w * .82, h * .99);
    g.lineTo(w * .18, h * .99); g.quadraticCurveTo(w * .04, h * .99, w * .04, h * .9);
    g.lineTo(w * .04, neck + h * .18); g.quadraticCurveTo(w * .03, neck + h * .06, w * .22, neck);
    g.closePath();
  };
  jar(); g.fillStyle = '#dff3ff33'; g.fill();
  g.save(); jar(); g.clip();
  const total = (state.stars || []).length, shown = Math.min(total, 140), per = 5, r = w * .105;
  for (let i = 0; i < shown; i++) {
    const row = Math.floor(i / per), col = i % per;
    const x = w * .14 + (col + (row % 2) * .5) * w * .16 + (rand(i) - .5) * w * .04;
    const y = h * .93 - row * r * .98 - rand(i, 1) * r * .4;
    star(g, x, y, r, STAR_COLORS[i % STAR_COLORS.length], rand(i, 2) * 6);
  }
  g.restore();
  jar(); g.strokeStyle = '#ffffffaa'; g.lineWidth = Math.max(1, w * .025); g.stroke();
  g.fillStyle = '#ffffff55'; g.fillRect(w * .13, h * .3, w * .07, h * .55);
  g.fillStyle = gradient(g, w * .24, 0, w * .76, 0, ['#8d5f35', '#d6a56c', '#8d5f35']); g.fillRect(w * .24, 0, w * .52, h * .11);
  g.fillStyle = '#c9a15a'; g.fillRect(w * .2, h * .13, w * .6, h * .025);
}

const DRAWN = {
  window: { name: 'Cửa sổ', draw: drawWindow, make: () => ({ cm: 22, wc: 20, weather: 'auto' }) },
  frame: { name: 'Khung ảnh', draw: drawFrame },
  sign: { name: 'Bảng gỗ', draw: drawSign, make: () => ({ cm: 7, wc: 24, text: 'Góc của tôi' }) },
  jar: { name: 'Lọ ngôi sao', draw: drawJar, make: () => ({ cm: 15 }) }
};
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
// Bề rộng thật (cm) của một món
function widthCm(it) {
  if (it.type === 'divider') return it.cm || 1.6;
  if (it.type === 'book') return it.flat ? it.cm : it.cm * (it.ratio || .16);
  if (it.kind === 'window' || it.kind === 'sign') return it.wc;
  if (it.kind === 'frame') return it.cm * (clamp(it.pr || .75, .55, 1.8) + (it.frame === 'polaroid' ? .07 : .17));
  if (it.kind === 'jar') return it.cm * .68;
  if (it.kind === 'photo') return it.cm * (it.pr || 1);
  return it.cm * (DECOR[it.kind]?.w || 100) / 100;
}
const loadedPics = {};
const pictureOf = id => images[id] ? (loadedPics[id] ||= picture(images[id])) : Promise.resolve(null);
async function paintItem(canvas, it, t = performance.now() / 1000) {
  const img = it.img && await pictureOf(it.img);
  DRAWN[it.kind].draw(canvas.getContext('2d'), canvas.width, canvas.height, it, t, img);
}
function drawnCanvas(it) {
  const u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 7;
  const k = Math.min(2.5, devicePixelRatio || 1);
  const c = Object.assign(document.createElement('canvas'), { width: Math.round(widthCm(it) * u * k), height: Math.round(it.cm * u * k) });
  paintItem(c, it);
  return c;
}
// Cho mưa, tuyết, sao... chuyển động
const still = matchMedia('(prefers-reduced-motion: reduce)');
setInterval(() => {
  if (document.hidden || still.matches) return;
  document.querySelectorAll('.shelf .window').forEach(el => {
    const r = el.getBoundingClientRect(), it = find(el.dataset.id);
    if (it && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth) paintItem(el.querySelector('canvas'), it);
  });
}, 70);

/* ---------- Dây đèn trang trí ---------- */
const STRINGS = { '': 'Không treo', warm: 'Bóng tròn ánh vàng', color: 'Bóng nhiều màu', star: 'Ngôi sao', moon: 'Trăng khuyết', heart: 'Trái tim', lantern: 'Đèn lồng' };
const BULBS = ['#ff6b6b', '#ffd23f', '#5fd38d', '#58b7ff', '#d38bff'];
function bulb(g, x, y, r, style, color) {
  g.fillStyle = color;
  if (style === 'star') star(g, x, y + r * .3, r * 1.5, color);
  else if (style === 'heart') {
    g.beginPath(); g.moveTo(x, y + r * 1.5);
    g.bezierCurveTo(x - r * 2.2, y, x - r * .9, y - r * 1.3, x, y - r * .2);
    g.bezierCurveTo(x + r * .9, y - r * 1.3, x + r * 2.2, y, x, y + r * 1.5); g.fill();
  } else if (style === 'moon') {
    g.beginPath(); g.arc(x, y + r * .3, r * 1.35, -Math.PI / 2, Math.PI / 2);
    g.bezierCurveTo(x + r * 1.1, y + r * 1.05, x + r * 1.1, y - r * .45, x, y - r * 1.05); g.fill();
  } else if (style === 'lantern') {
    oval(g, x, y + r * .7, r * 1.35, r * 1.5, color);
    g.fillStyle = '#7a3b12'; g.fillRect(x - r * .7, y - r * .95, r * 1.4, r * .4); g.fillRect(x - r * .6, y + r * 2, r * 1.2, r * .35);
    g.fillRect(x - r * .08, y + r * 2.3, r * .16, r * .9);
  } else {
    oval(g, x, y + r * .25, r * .8, r * 1.1, color);
    g.fillStyle = '#4a4035'; g.fillRect(x - r * .45, y - r * 1.15, r * .9, r * .5);
  }
}
// u: số điểm ảnh cho 1 cm
function drawString(g, left, top, width, u, cfg, night, t) {
  const spans = Math.max(1, Math.round(width / ((cfg.gap || 32) * u))), span = width / spans, y0 = top + u * .5, dip = (cfg.sag ?? 2.5) * u;
  const per = Math.max(2, Math.round(span / (u * 4.2)));
  for (let s = 0; s < spans; s++) {
    const x0 = left + s * span;
    g.strokeStyle = '#2f2a22'; g.lineWidth = Math.max(1, u * .16);
    g.beginPath(); g.moveTo(x0, y0); g.quadraticCurveTo(x0 + span / 2, y0 + dip * 2, x0 + span, y0); g.stroke();
    for (let i = 0; i < per; i++) {
      const q = (i + .5) / per, x = x0 + span * q, y = y0 + 4 * q * (1 - q) * dip + u * .85, n = s * per + i;
      const color = cfg.style === 'color' ? BULBS[n % BULBS.length] : cfg.style === 'heart' ? '#ff8fa8' : cfg.style === 'lantern' ? '#ff8a3d' : '#ffd877';
      const shine = .75 + .25 * Math.sin(t * 2.4 + n * 1.9), r = u * (night ? 3.4 : 1.9);
      const halo = g.createRadialGradient(x, y, 0, x, y, r);
      halo.addColorStop(0, color + (night ? 'bb' : '77')); halo.addColorStop(1, color + '00');
      g.globalAlpha = shine; g.fillStyle = halo; g.fillRect(x - r, y - r, r * 2, r * 2); g.globalAlpha = 1;
      bulb(g, x, y, u * .68, cfg.style, color);
      disc(g, x - u * .16, y - u * .05, u * .17, '#ffffffcc');
    }
    disc(g, x0, y0, u * .32, '#b99a5a');
  }
  disc(g, left + width, y0, u * .32, '#b99a5a');
}
function paintStrings(t = performance.now() / 1000) {
  const main = $('#shelves'), u = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--u')) || 7;
  const k = Math.min(2, devicePixelRatio || 1);
  main.querySelectorAll('.shelf').forEach((shelf, i) => {
    const cfg = state.strings?.[i];
    let c = main.querySelector(`canvas.string[data-tier="${i}"]`);
    if (!cfg?.style) return c?.remove();
    if (!c) { c = Object.assign(document.createElement('canvas'), { className: 'string' }); c.dataset.tier = i; main.append(c); }
    const w = shelf.clientWidth, h = Math.min(shelf.clientHeight, Math.ceil(((cfg.sag ?? 2.5) + 7) * u));
    if (c.width !== Math.round(w * k) || c.height !== Math.round(h * k)) Object.assign(c, { width: Math.round(w * k), height: Math.round(h * k) });
    Object.assign(c.style, { left: shelf.offsetLeft + 'px', top: shelf.offsetTop + 'px', width: w + 'px', height: h + 'px' });
    const g = c.getContext('2d');
    g.setTransform(k, 0, 0, k, 0, 0); g.clearRect(0, 0, w, h);
    drawString(g, 0, 0, w, u, cfg, state.night, t);
  });
}
setInterval(() => { if (!document.hidden && !still.matches && Object.keys(state.strings || {}).length) paintStrings(); }, 180);
window.addEventListener('resize', () => paintStrings());
for (const [v, name] of Object.entries(STRINGS)) $('#lStyle').append(new Option(name, v));
function showStringSettings() {
  const tier = $('#lTier').value, cfg = state.strings?.[tier === 'all' ? 0 : tier];
  $('#lStyle').value = cfg?.style || '';
  $('#lSag').value = cfg?.sag ?? 2.5;
  $('#lGap').value = cfg?.gap || 32;
}
function openLights() {
  $('#lTier').replaceChildren(new Option('Tất cả các tầng', 'all'), ...state.shelves.map((_, i) => new Option('Tầng ' + (i + 1), i)));
  showStringSettings();
  if (!$('#lStyle').value) {   // mở lần đầu thì treo thử luôn cho thấy
    if (!Object.keys(state.strings || {}).length) { $('#lStyle').value = 'warm'; changeString(); }
  }
  $('#dlgLights').showModal();
}
function changeString() {
  const tier = $('#lTier').value, style = $('#lStyle').value;
  state.strings ||= {};
  for (const i of tier === 'all' ? state.shelves.map((_, n) => n) : [+tier]) {
    if (style) state.strings[i] = { style, sag: +$('#lSag').value, gap: +$('#lGap').value };
    else delete state.strings[i];
  }
  save(); paintStrings();
}
$('#lTier').onchange = showStringSettings;
$('#lStyle').onchange = $('#lSag').oninput = $('#lGap').oninput = changeString;

/* ---------- Giấy dán lưng tủ ---------- */
function flower(g, x, y, r, petal, heart) {
  for (let i = 0; i < 5; i++) { const a = i * Math.PI * 2 / 5; disc(g, x + Math.cos(a) * r, y + Math.sin(a) * r, r * .72, petal); }
  disc(g, x, y, r * .55, heart);
}
// Vẽ lặp quanh mép để hoạ tiết ghép liền
const tiled = (size, draw) => (x, y) => { for (const dx of [-size, 0, size]) for (const dy of [-size, 0, size]) draw(x + dx, y + dy); };
const PAPERS = {
  wood: { name: 'Gỗ trơn' },
  damask: { name: 'Cổ điển', bg: '#5b2f35', draw(g) {
    const ink = '#e0bd7c45';
    const motif = tiled(120, (x, y) => {
      oval(g, x, y - 15, 5, 13, ink);
      g.strokeStyle = ink; g.lineWidth = 3; g.lineCap = 'round';
      for (const f of [1, -1]) {
        g.beginPath(); g.moveTo(x + 2 * f, y + 4); g.bezierCurveTo(x + 6 * f, y - 18, x + 25 * f, y - 14, x + 19 * f, y - 2);
        g.bezierCurveTo(x + 15 * f, y + 4, x + 9 * f, y - 2, x + 14 * f, y - 6); g.stroke();
        oval(g, x + 9 * f, y + 14, 10, 3.2, ink, .7 * f);
        oval(g, x + 17 * f, y + 7, 7, 2.4, ink, -.5 * f);
      }
      g.fillStyle = ink; g.fillRect(x - 9, y + 3, 18, 3);
      oval(g, x, y + 16, 3, 9, ink); disc(g, x, y - 33, 2.6, ink); disc(g, x, y + 30, 2, ink);
    });
    motif(30, 32); motif(90, 92);
  } },
  floral: { name: 'Hoa nhí', bg: '#f2eadb', draw(g) {
    const put = tiled(120, (x, y) => { oval(g, x + 7, y + 5, 5, 2.4, '#8fa57c', .6); flower(g, x, y, 3.6, '#d98a93', '#f4d06a'); });
    const tiny = tiled(120, (x, y) => flower(g, x, y, 2.2, '#8ea6c4', '#fff4d0'));
    [[18, 16], [74, 42], [34, 78], [100, 104]].forEach(p => put(...p));
    [[56, 8], [108, 20], [10, 52], [62, 106], [88, 74]].forEach(p => tiny(...p));
  } },
  blossom: { name: 'Hoa đêm', bg: '#1f2d3d', draw(g) {
    const put = tiled(120, (x, y) => { oval(g, x - 8, y + 6, 7, 2.6, '#5f7f6a99', -.6); flower(g, x, y, 4.2, '#e9d8c8aa', '#d9a441'); });
    [[22, 24], [82, 54], [42, 94], [108, 112]].forEach(p => put(...p));
    for (let i = 0; i < 18; i++) disc(g, rand(i, 20) * 120, rand(i, 21) * 120, .9, '#e9d8c855');
  } },
  stripe: { name: 'Sọc thanh lịch', bg: '#e7ded0', draw(g) {
    for (let x = 0; x < 120; x += 30) { g.fillStyle = '#b9a88c55'; g.fillRect(x + 4, 0, 11, 120); g.fillStyle = '#8f7c5f66'; g.fillRect(x + 20, 0, 1.5, 120); }
  } },
  linen: { name: 'Vải lanh', bg: '#d8ccb6', draw(g) {
    for (let i = 0; i < 120; i += 2) {
      g.fillStyle = rand(i, 30) > .5 ? '#ffffff30' : '#6b5a3c22'; g.fillRect(0, i, 120, 1);
      g.fillStyle = rand(i, 31) > .5 ? '#ffffff22' : '#6b5a3c1c'; g.fillRect(i, 0, 1, 120);
    }
  } },
  leaves: { name: 'Lá xanh', bg: '#2f4438', draw(g) {
    const sprig = tiled(120, (x, y) => {
      g.strokeStyle = '#a9bfa066'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, y + 22); g.quadraticCurveTo(x - 6, y, x + 3, y - 22); g.stroke();
      for (let i = 0; i < 4; i++) { const ly = y + 14 - i * 11, f = i % 2 ? 1 : -1; oval(g, x - 2 + 8 * f, ly - 3, 8, 3.2, '#a9bfa055', -.6 * f); }
    });
    sprig(30, 30); sprig(90, 90);
  } },
  geo: { name: 'Hình học', bg: '#e9e2d6', draw(g) {
    g.strokeStyle = '#a58d63aa'; g.lineWidth = 1;
    for (let x = 0; x <= 120; x += 30) for (let y = 0; y <= 120; y += 30) {
      g.beginPath(); g.arc(x, y, 15, 0, Math.PI * 2); g.stroke();
      disc(g, x + 15, y + 15, 1.8, '#a58d63');
    }
  } },
  brick: { name: 'Gạch cũ', bg: '#cbbbaa', draw(g) {
    for (let r = 0; r < 6; r++) for (let c = -1; c < 4; c++) {
      const x = c * 40 + (r % 2) * 20, y = r * 20, tone = ['#a45a45', '#b0654c', '#96503e', '#b87258'][Math.floor(rand((c + 3) % 3, r) * 4)];
      g.fillStyle = tone; g.fillRect(x + 1.5, y + 1.5, 37, 17);
      g.fillStyle = '#ffffff1c'; g.fillRect(x + 1.5, y + 1.5, 37, 3);
    }
  } },
  starry: { name: 'Trời sao', bg: '#1b2142', draw(g) {
    for (let i = 0; i < 34; i++) disc(g, rand(i, 40) * 116 + 2, rand(i, 41) * 116 + 2, .5 + rand(i, 42), '#f5e7b4');
    for (const [x, y] of [[28, 36], [88, 20], [66, 92]]) star(g, x, y, 4, '#f5e7b4cc');
  } }
};
const paperTiles = {};
function paperTile(key) {
  const p = PAPERS[key];
  if (!p?.draw) return null;
  if (!paperTiles[key]) {
    const c = Object.assign(document.createElement('canvas'), { width: 240, height: 240 }), g = c.getContext('2d');
    g.scale(2, 2); g.fillStyle = p.bg; g.fillRect(0, 0, 120, 120); p.draw(g);
    paperTiles[key] = c;
  }
  return paperTiles[key];
}
function applyWall() {
  const key = PAPERS[state.paper] ? state.paper : 'wood', tile = paperTile(key);
  document.documentElement.style.setProperty('--wall', tile ? `url(${tile.toDataURL()}) 0 0/120px 120px,${PAPERS[key].bg}` : 'var(--grain) 40px 25px/480px 120px,var(--back)');
  document.body.classList.toggle('papered', !!tile);
  document.querySelectorAll('#paperList button').forEach(b => b.classList.toggle('on', b.dataset.paper === key));
}
for (const [key, p] of Object.entries(PAPERS)) {
  const b = Object.assign(document.createElement('button'), { type: 'button' });
  b.dataset.paper = key;
  const sample = document.createElement('i'), tile = paperTile(key);
  sample.style.background = tile ? `url(${tile.toDataURL()}) 0 0/60px 60px` : 'var(--grain) 0 0/180px 45px,var(--back)';
  b.append(sample, Object.assign(document.createElement('span'), { textContent: p.name }));
  b.onclick = () => { state.paper = key; save(); applyWall(); };
  $('#paperList').append(b);
}

/* ---------- Bảng tên kệ ---------- */
function crownElement() {
  if (!state.name) return null;
  const box = document.createElement('div'), c = document.createElement('canvas');
  box.className = 'crown';
  const g = c.getContext('2d');
  g.font = '700 21px Georgia, serif';
  const w = Math.round(clamp(g.measureText(state.name).width + 80, 170, Math.min(420, innerWidth - 60))), h = 42;
  Object.assign(c, { width: w * 2, height: h * 2 });
  Object.assign(c.style, { width: w + 'px', height: h + 'px' });
  c.setAttribute('role', 'img'); c.setAttribute('aria-label', state.name);
  drawPlaque(c.getContext('2d'), w * 2, h * 2, state.name, state.plaque);
  box.append(c);
  return box;
}
const memories = () => (state.log || []).length + (state.stars || []).length + state.shelves.flat().filter(i => i.kind === 'frame').length;
function backupNote() {
  const days = state.backedAt ? Math.floor((Date.now() - state.backedAt) / 864e5) : null;
  const due = memories() > 0 && (days === null || days >= 30);
  $('#btnMore').classList.toggle('due', due);
  $('#backupNote').textContent = (days === null ? 'Chưa sao lưu lần nào.' : days ? `Sao lưu gần nhất: ${days} ngày trước.` : 'Đã sao lưu hôm nay.') + (due ? ' Nên sao lưu để giữ ảnh và kỷ niệm.' : '');
}
function applyName() {
  backupNote();
  $('#title').textContent = state.name || 'Kệ Sách';
  $('#mName').value = state.name || '';
  $('#mPlaque').value = state.plaque || 'wood';
}
$('#mName').onchange = $('#mPlaque').onchange = () => {
  state.name = $('#mName').value.trim();
  state.plaque = $('#mPlaque').value;
  save(); render();
};

/* ---------- Lọ ngôi sao ---------- */
function listRow(main, sub, onDelete) {
  const li = document.createElement('li'), body = document.createElement('div');
  body.append(Object.assign(document.createElement('small'), { textContent: sub }), Object.assign(document.createElement('p'), { textContent: main }));
  li.append(body);
  if (onDelete) {
    const x = Object.assign(document.createElement('button'), { type: 'button', textContent: '×', title: 'Xoá' });
    x.onclick = () => { if (confirm('Xoá mục này?')) onDelete(); };
    li.append(x);
  }
  return li;
}
function showStars() {
  const stars = state.stars || [];
  $('#starCount').textContent = stars.length ? `Trong lọ có ${stars.length} ngôi sao.` : 'Lọ còn trống. Bỏ ngôi sao đầu tiên nhé.';
  $('#starPick').disabled = !stars.length;
  $('#starList').replaceChildren(...stars.slice().reverse().map(s => listRow(s.text, showDate(s.d), () => {
    state.stars = state.stars.filter(x => x.id !== s.id); save(); showStars(); render();
  })));
}
function openJar() {
  $('#starText').value = ''; $('#starDrawn').hidden = true;
  showStars(); $('#dlgJar').showModal();
}
$('#starAdd').onclick = () => {
  const text = $('#starText').value.trim();
  if (!text) return $('#starText').focus();
  (state.stars ||= []).push({ id: uid(), d: today(), text });
  save(); $('#starText').value = ''; showStars(); render();   // render cập nhật cả nhắc sao lưu
};
$('#starPick').onclick = () => {
  const s = state.stars[Math.random() * state.stars.length | 0];
  $('#starDrawn').textContent = `★ ${showDate(s.d)}: ${s.text}`;
  $('#starDrawn').hidden = false;
};

/* ---------- Nhật ký và mục tiêu đọc ---------- */
const books = () => state.shelves.flat().filter(i => i.type === 'book');
function showJournal() {
  const year = today().slice(0, 4), goal = state.goal || 0;
  const done = books().filter(b => b.status === 'done' && b.doneAt?.startsWith(year)).sort((a, b) => b.doneAt.localeCompare(a.doneAt));
  $('#goalTitle').textContent = `Mục tiêu năm ${year}`;
  $('#goalInput').value = goal || '';
  $('#goalBar').style.width = (goal ? Math.min(100, done.length / goal * 100) : 0) + '%';
  $('#goalText').textContent = !goal ? `Đã đọc xong ${done.length} cuốn trong năm. Đặt mục tiêu để theo dõi tiến độ.`
    : done.length >= goal ? `Đạt mục tiêu rồi: ${done.length}/${goal} cuốn 🎉` : `${done.length}/${goal} cuốn, còn ${goal - done.length} cuốn nữa.`;
  $('#doneList').replaceChildren(...done.map(b => listRow(b.title, 'Xong ngày ' + showDate(b.doneAt))));
  $('#doneBox').hidden = !done.length;
  const log = (state.log || []).slice().sort((a, b) => b.d.localeCompare(a.d) || b.id.localeCompare(a.id));
  $('#logList').replaceChildren(...log.map(e => listRow(e.text || '(không ghi chú)',
    [showDate(e.d), e.title, e.pages && e.pages + ' trang'].filter(Boolean).join(' · '),
    () => { state.log = state.log.filter(x => x.id !== e.id); save(); showJournal(); })));
}
function openJournal(bookId) {
  const order = { reading: 0, '': 1, done: 2 };
  const list = books().sort((a, b) => order[a.status || ''] - order[b.status || ''] || a.title.localeCompare(b.title, 'vi'));
  $('#logBook').replaceChildren(new Option('(Không gắn với sách nào)', ''), ...list.map(b => new Option((b.status === 'reading' ? '🔖 ' : '') + b.title, b.id)));
  $('#logBook').value = bookId || list.find(b => b.status === 'reading')?.id || '';
  $('#logDate').value = today();
  $('#logPages').value = ''; $('#logText').value = '';
  showJournal(); $('#dlgJournal').showModal();
}
$('#goalInput').onchange = () => { state.goal = Math.max(0, Math.round(+$('#goalInput').value || 0)); save(); showJournal(); };
$('#logAdd').onclick = () => {
  const text = $('#logText').value.trim(), pages = Math.max(0, Math.round(+$('#logPages').value || 0)), book = find($('#logBook').value);
  if (!text && !pages) return $('#logText').focus();
  (state.log ||= []).push({ id: uid(), d: $('#logDate').value || today(), book: book?.id || '', title: book?.title || '', pages, text });
  save(); $('#logText').value = ''; $('#logPages').value = ''; showJournal(); backupNote();
};
$('#btnJournal').onclick = () => openJournal();
$('#vLog').onclick = () => { $('#dlgView').close(); openJournal(current.id); };

/* ---------- Nhớ cách bạn đang xem kệ (đêm/ngày, bìa đang mở, chế độ mở hết bìa, vị trí cuộn) ---------- */
const VIEW_KEY = 'ke-sach-view';
let lastView = '';
function writeView() {
  try {
    const v = {
      night: !!state.night, open: [...openIds], search: $('#search').value, y: Math.round(scrollY),
      rows: [...document.querySelectorAll('.shelf')].map(r => Math.round(r.scrollLeft)),
      show: show.on ? { filter: show.filter, saved: [...(show.saved || [])], bar: !$('#showBar').hidden } : null
    };
    const s = JSON.stringify(v);
    if (s !== lastView) { localStorage.setItem(VIEW_KEY, s); lastView = s; }
  } catch (e) { /* trình duyệt không cho lưu: bỏ qua */ }
}
function readView() { try { return JSON.parse(localStorage.getItem(VIEW_KEY)); } catch (e) { return null; } }

/* ---------- Khởi động ---------- */
(async () => {
  try {
    db = await openDB();
    const t = db.transaction(['state', 'images']);
    const [s, keys, vals] = await Promise.all([
      req(t.objectStore('state').get('main')),
      req(t.objectStore('images').getAllKeys()),
      req(t.objectStore('images').getAll())
    ]);
    if (s) state = Object.assign({ width: 143, tier: 34 }, s);
    keys.forEach((k, i) => images[k] = vals[i]);
    for (const it of state.shelves.flat()) {
      if (it.kind === 'photo' && !it.pr) { const img = await pictureOf(it.img); if (img) it.pr = img.width / img.height; }
    }
  } catch (e) { alert('Trình duyệt không cho lưu dữ liệu. Đừng dùng chế độ ẩn danh.'); }
  const view = readView();
  if (view) {
    if (typeof view.night === 'boolean') state.night = view.night;
    openIds = new Set(Array.isArray(view.open) ? view.open : []);
    $('#search').value = view.search || '';
    if (view.show && FILTER_NAMES[view.show.filter] !== undefined) {
      show.on = true; show.filter = view.show.filter; show.saved = new Set(view.show.saved || []);
    }
  }
  render();
  if (show.on) {
    $('#showFilter').value = show.filter; $('#showBar').hidden = !view.show.bar; $('#btnShow').classList.add('on'); showText();
  }
  if (view) {   // trả về đúng chỗ đang cuộn, thử lại một lần sau khi bìa mở xong
    const back = () => { scrollTo(0, view.y || 0); document.querySelectorAll('.shelf').forEach((r, i) => { r.scrollLeft = (view.rows || [])[i] || 0; }); };
    requestAnimationFrame(back); setTimeout(back, 400);
    setTimeout(() => { writeView(); setInterval(writeView, 1000); }, 900);
  } else setInterval(writeView, 1000);
  addEventListener('pagehide', writeView);
  document.addEventListener('visibilitychange', () => { if (document.hidden) writeView(); });
  navigator.storage?.persist?.();
  if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js');
})();
