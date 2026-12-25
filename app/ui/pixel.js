// Forja Mod Maker — editor de píxeles 16x16 para texturas
'use strict';

const BASE_PAL = ['#000000', '#3b3b3b', '#7a7a7a', '#b5b5b5', '#ffffff', '#5a3a1e', '#8b5a2b', '#c98b4b',
  '#e0303a', '#ff7a3d', '#ffd23d', '#7bd23d', '#2e9c3a', '#3dd6c9', '#3d7bff', '#8a3dff', '#ff5ad6', '#ffb3c8', '#b8e6ff', '#2a2a6e', '#6e1e1e', '#d8c090', '#5aa0ff', '#a0ffa0'];

// abre el editor. src: dataURL (o vacío); opts: { title, kind, isBlock, color } ; onSave(dataURL)
function openPixelEditor(src, opts, onSave) {
  opts = opts || {};
  const W = opts.w || 16, H = opts.h || 16, N = W;
  const Z = Math.max(4, Math.floor(416 / Math.max(W, H)));
  let px = new Uint8ClampedArray(W * H * 4);
  const undo = [];
  let tool = 'lapiz', color = opts.color || '#e0303a', tplColor = opts.color || '#e0303a', down = false, dirty = false;
  const cv = el('canvas', { class: 'paint', width: W * Z, height: H * Z, style: `width:${W * Z}px;height:${H * Z}px` });
  const ctx = cv.getContext('2d');
  const small = el('canvas', { width: W, height: H, style: `width:${W * 2}px;height:${H * 2}px` }), med = el('canvas', { width: W, height: H, style: `width:${W * 4}px;height:${H * 4}px` });
  const cube = cubeEl('', true);
  const palBox = el('div', { class: 'pal' });
  const colorIn = el('input', { type: 'color', value: color, oninput: (e) => { color = e.target.value; tplColor = color; drawPal(); } });

  function push() { undo.push(px.slice()); if (undo.length > 60) undo.shift(); }
  function get(x, y) { const i = (y * W + x) * 4; return [px[i], px[i + 1], px[i + 2], px[i + 3]]; }
  function set(x, y, c) { const i = (y * W + x) * 4; px[i] = c[0]; px[i + 1] = c[1]; px[i + 2] = c[2]; px[i + 3] = c[3]; }
  const rgba = () => { const [r, g, b] = hexToRgb(color); return [r, g, b, 255]; };
  function render() {
    ctx.clearRect(0, 0, cv.width, cv.height);
    const id = new ImageData(px.slice(), W, H);
    const off = document.createElement('canvas'); off.width = W; off.height = H; off.getContext('2d').putImageData(id, 0, 0);
    ctx.imageSmoothingEnabled = false; ctx.drawImage(off, 0, 0, W * Z, H * Z);
    ctx.strokeStyle = 'rgba(0,0,0,.12)'; ctx.lineWidth = 1;
    if (Z >= 8) { for (let i = 1; i < W; i++) { ctx.beginPath(); ctx.moveTo(i * Z + .5, 0); ctx.lineTo(i * Z + .5, H * Z); ctx.stroke(); } for (let i = 1; i < H; i++) { ctx.beginPath(); ctx.moveTo(0, i * Z + .5); ctx.lineTo(W * Z, i * Z + .5); ctx.stroke(); } }
    [small, med].forEach(c => c.getContext('2d').putImageData(id, 0, 0));
    const url = off.toDataURL('image/png'); cube.querySelectorAll('.f').forEach(f => f.style.backgroundImage = `url(${url})`);
  }
  function fill(x, y, c) {
    const t = get(x, y); if (t.every((v, i) => v === c[i])) return;
    const st = [[x, y]];
    while (st.length) { const [a, b] = st.pop(); if (a < 0 || b < 0 || a >= W || b >= H) continue; const g = get(a, b); if (!g.every((v, i) => v === t[i])) continue; set(a, b, c); st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); }
  }
  function at(e) { const r = cv.getBoundingClientRect(); return [Math.floor((e.clientX - r.left) / r.width * W), Math.floor((e.clientY - r.top) / r.height * H)]; }
  function act(e, first) {
    const [x, y] = at(e); if (x < 0 || y < 0 || x >= W || y >= H) return;
    if (tool === 'gotero') { const g = get(x, y); if (g[3]) { color = '#' + g.slice(0, 3).map(v => v.toString(16).padStart(2, '0')).join(''); colorIn.value = color; drawPal(); } setTool('lapiz'); return; }
    if (first) push();
    if (tool === 'lapiz') set(x, y, rgba());
    else if (tool === 'borrar') set(x, y, [0, 0, 0, 0]);
    else if (tool === 'balde' && first) fill(x, y, rgba());
    else if (tool === 'aclarar' || tool === 'oscurecer') { const g = get(x, y); if (g[3]) set(x, y, mix(g.slice(0, 3), tool === 'aclarar' ? [255, 255, 255] : [0, 0, 0], 0.15).concat([g[3]])); }
    dirty = true; render();
  }
  cv.addEventListener('pointerdown', (e) => { down = true; cv.setPointerCapture(e.pointerId); act(e, true); });
  cv.addEventListener('pointermove', (e) => { if (down && tool !== 'balde') act(e, false); });
  cv.addEventListener('pointerup', () => { down = false; });
  cv.addEventListener('contextmenu', (e) => e.preventDefault());

  const tools = [['lapiz', '✏️ Lápiz'], ['borrar', '🧽 Borrar'], ['balde', '🪣 Balde'], ['gotero', '💧 Gotero'], ['aclarar', '☀️ Aclarar'], ['oscurecer', '🌑 Oscurecer']];
  const toolBox = el('div', { class: 'tools' });
  function setTool(t) { tool = t; toolBox.querySelectorAll('[data-t]').forEach(b => b.classList.toggle('on', b.dataset.t === t)); }
  tools.forEach(([t, n]) => toolBox.append(el('button', { class: 'jb white', 'data-t': t, onclick: () => setTool(t) }, n)));
  toolBox.append(
    el('button', { class: 'jb white', onclick: () => { if (undo.length) { px = undo.pop(); render(); } } }, '↶ Deshacer'),
    el('button', { class: 'jb white', onclick: () => { push(); const o = px.slice(); for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) for (let k = 0; k < 4; k++) px[(y * W + x) * 4 + k] = o[(y * W + (W - 1 - x)) * 4 + k]; render(); } }, '⇋ Espejo'),
    el('button', { class: 'jb white', onclick: () => { push(); px = new Uint8ClampedArray(W * H * 4); render(); } }, '🗑 Limpiar'),
    el('button', { class: 'jb blue', onclick: () => pickImage((img) => { push(); loadImg(img); }) }, '📁 Subir PNG'));
  setTool('lapiz');

  function drawPal() {
    palBox.innerHTML = '';
    const used = new Set(); for (let i = 0; i < px.length; i += 4) if (px[i + 3]) used.add('#' + [px[i], px[i + 1], px[i + 2]].map(v => v.toString(16).padStart(2, '0')).join(''));
    [...BASE_PAL, ...[...used].slice(0, 16)].forEach(c => palBox.append(el('button', { class: c === color ? 'on' : '', style: 'background:' + c, title: c, onclick: () => { color = c; colorIn.value = c; tplColor = c; drawPal(); } })));
  }
  function loadImg(img) {
    const o = document.createElement('canvas'); o.width = W; o.height = H; const c = o.getContext('2d'); c.imageSmoothingEnabled = false;
    c.drawImage(img, 0, 0, W, H); px = new Uint8ClampedArray(c.getImageData(0, 0, W, H).data); dirty = true; render(); drawPal();
  }
  // plantillas
  const tplBox = el('div', { class: 'tpl' });
  if (opts.mobBase) {
    tplBox.append(el('button', { class: 'jb white', style: 'grid-column:span 6', onclick: () => { push(); px = mobPixels(opts.mobBase, tplColor, W, H); dirty = true; render(); drawPal(); } }, '🎨 Rellenar todo con el color elegido (con ojos)'));
  } else Object.keys(PLANTILLAS).forEach(k => {
    const c = el('canvas', { width: 16, height: 16 });
    tplBox.append(el('button', { title: 'Usar plantilla (con el color elegido)', onclick: () => { push(); px = plantillaPixels(k, tplColor); dirty = true; render(); drawPal(); } }, c, PLANTILLA_NOMBRES[k]));
    c._k = k;
  });
  const drawTpls = () => tplBox.querySelectorAll('canvas').forEach(c => c.getContext('2d').putImageData(new ImageData(plantillaPixels(c._k, tplColor), 16, 16), 0, 0));
  if (opts.help) tplBox.after && setTimeout(() => tplBox.before(el('p', { class: 'note' }, opts.help)));

  const dlg = openDialog(opts.title || 'Dibujar textura', () => true);
  dlg.body.append(el('div', { class: 'px' },
    el('div', {}, toolBox, cv),
    el('div', {},
      el('div', { class: 'row' }, el('b', {}, 'Color'), colorIn),
      palBox,
      el('h3', {}, opts.mobBase ? 'Rápido' : 'Plantillas (se pintan con el color elegido)'), tplBox,
      el('h3', {}, 'Así se ve'), el('div', { class: 'prevs' }, small, med, opts.isBlock ? cube : null),
      el('div', { class: 'row', style: 'margin-top:16px' },
        el('button', { class: 'jb big', onclick: () => { const o = document.createElement('canvas'); o.width = W; o.height = H; o.getContext('2d').putImageData(new ImageData(px.slice(), W, H), 0, 0); onSave(o.toDataURL('image/png')); closeDialog(dlg); } }, '✔ Usar esta textura'),
        el('button', { class: 'jb white', onclick: () => closeDialog(dlg) }, 'Cancelar')))));
  colorIn.addEventListener('input', drawTpls);
  if (src) { const img = new Image(); img.onload = () => loadImg(img); img.src = src; }
  else if (opts.mobBase) { px = mobPixels(opts.mobBase, color, W, H); }
  else { px = plantillaPixels(plantillaPorTipo(opts.kind, opts.isBlock), color); }
  render(); drawPal(); drawTpls();
}

function pickImage(cb) {
  const inp = el('input', { type: 'file', accept: 'image/png,image/*', style: 'display:none' });
  inp.onchange = () => { const f = inp.files[0]; if (!f) return; const r = new FileReader(); r.onload = () => { const img = new Image(); img.onload = () => cb(img, r.result); img.src = r.result; }; r.readAsDataURL(f); };
  document.body.append(inp); inp.click(); setTimeout(() => inp.remove(), 60000);
}
// una textura nueva desde plantilla, como dataURL
function plantillaURL(nombre, color) {
  const c = document.createElement('canvas'); c.width = 16; c.height = 16;
  c.getContext('2d').putImageData(new ImageData(plantillaPixels(nombre, color), 16, 16), 0, 0);
  return c.toDataURL('image/png');
}
// cubo 3D con una textura (o {top,side,bottom})
function cubeEl(tex, big) {
  const t = typeof tex === 'string' ? { top: tex, side: tex, bottom: tex } : (tex || {});
  const f = (cls, u) => el('div', { class: 'f ' + cls, style: u ? `background-image:url(${u})` : 'background:#8b8b8b' });
  return el('div', { class: 'cube3' + (big ? ' big spin' : '') }, el('div', { class: 'c' }, f('t', t.top), f('b', t.bottom || t.top), f('fr', t.side), f('bk', t.side), f('l', t.side), f('r', t.side)));
}

// textura de mob de un color (con un poco de ruido y ojos en la cara)
const MOB_EYES = { zombie: [9, 12, 13, 12], skeleton: [9, 12, 13, 12], creeper: [9, 11, 13, 11], pig: [9, 11, 14, 11], sheep: [8, 11, 12, 11], cow: [7, 9, 11, 9], spider: [41, 14, 45, 14], chicken: [3, 5, 5, 5] };
function mobPixels(base, color, W, H) {
  const c = hexToRgb(color || '#7bd23d'); const px = new Uint8ClampedArray(W * H * 4);
  let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < W * H; i++) { const k = 0.82 + rnd() * 0.3; px[i * 4] = Math.min(255, c[0] * k); px[i * 4 + 1] = Math.min(255, c[1] * k); px[i * 4 + 2] = Math.min(255, c[2] * k); px[i * 4 + 3] = 255; }
  const e = MOB_EYES[base]; if (e) { const put = (x, y, col) => { if (x < W && y < H) { const i = (y * W + x) * 4; px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; } };
    [[e[0], e[1]], [e[2], e[3]]].forEach(([x, y]) => { put(x, y, [255, 255, 255]); put(x + 1, y, [20, 20, 20]); }); }
  return px;
}
