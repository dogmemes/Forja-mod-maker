// Forja Mod Maker — interfaz
'use strict';

// ---------- utilidades ----------
function el(tag, attrs, ...kids) {
  const e = document.createElement(tag);
  for (const k in (attrs || {})) {
    const v = attrs[k]; if (v == null || v === false) continue;
    if (k.startsWith('on') && typeof v === 'function') e.addEventListener(k.slice(2), v);
    else if (k === 'class') e.className = v; else if (k === 'style') e.style.cssText = v;
    else if (k in e && typeof v !== 'string') e[k] = v; else e.setAttribute(k, v === true ? '' : v);
  }
  for (const c of kids.flat()) if (c != null && c !== false) e.append(c.nodeType ? c : String(c));
  return e;
}
let toastT = 0;
function toast(msg) { const t = document.getElementById('toast'); t.textContent = msg; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), 2600); }
function openDialog(title, onClose) {
  const body = el('div', { class: 'bd' });
  const back = el('div', { class: 'back' });
  const d = { back, body, onClose };
  back.append(el('div', { class: 'dlg' }, el('div', { class: 'hd' }, el('span', {}, title), el('button', { class: 'jb white', onclick: () => closeDialog(d) }, '✕')), body));
  back.addEventListener('pointerdown', (e) => { if (e.target === back) closeDialog(d); });
  document.body.append(back);
  return d;
}
function closeDialog(d) { d.back.remove(); }
const uid = () => Math.random().toString(36).slice(2, 9);
function slug(s) { return String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/ñ/g, 'n').replace(/[^a-z0-9]+/g, '_').replace(/^_+|_+$/g, '').slice(0, 48) || 'cosa'; }
function download(name, data, type) { const a = el('a', { href: URL.createObjectURL(new Blob([data], { type: type || 'application/octet-stream' })), download: name }); document.body.append(a); a.click(); setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 2000); }
const NATIVE = window.forjaNative || null;   // en la app de escritorio (Electron)

// ---------- guardado ----------
const Store = {
  index() { try { return JSON.parse(localStorage.getItem('fmm_index') || '[]'); } catch (e) { return []; } },
  setIndex(v) { localStorage.setItem('fmm_index', JSON.stringify(v)); },
  load(id) { try { return JSON.parse(localStorage.getItem('fmm_p_' + id)); } catch (e) { return null; } },
  save(p) {
    p.saved = Date.now();
    try { localStorage.setItem('fmm_p_' + p.uid, JSON.stringify(p)); }
    catch (e) { toast('No hay espacio para guardar: exporta el proyecto como archivo'); return false; }
    const idx = Store.index().filter(x => x.uid !== p.uid); idx.unshift({ uid: p.uid, name: p.mod.name, id: p.mod.id, saved: p.saved, icon: firstIcon(p) }); Store.setIndex(idx); return true;
  },
  del(id) { localStorage.removeItem('fmm_p_' + id); Store.setIndex(Store.index().filter(x => x.uid !== id)); },
  forge() { try { return JSON.parse(localStorage.getItem('fmm_forge') || 'null'); } catch (e) { return null; } },
  setForge(f) { localStorage.setItem('fmm_forge', JSON.stringify(f)); }
};
function firstIcon(p) { const x = (p.items || [])[0] || (p.blocks || [])[0]; return x ? texOf(p, x) : (p.mod.logo || ''); }
function texOf(p, x) { const t = x.textures && x.textures.mode === 'sides' ? x.textures.side : (x.textures ? x.textures.all : x.texture); return (p.textures || {})[t] || ''; }

// ---------- estado ----------
let P = null;          // proyecto abierto
let TAB = 'mod';
let SEL = null;        // { kind:'block'|'item'|'recipe', idx }
let saveT = 0;
function changed() { clearTimeout(saveT); saveT = setTimeout(() => P && Store.save(P), 500); }

function newProject(name) {
  const f = Store.forge() || { mc: '1.20.1', forge: '47.3.0' };
  const id = slug(name).replace(/^[^a-z]+/, '') || 'mi_mod';
  return { uid: uid(), format: 1, mod: { id: id.slice(0, 40), name, version: '1.0.0', author: '', description: '', license: 'Todos los derechos reservados', logo: '' },
    target: { mc: f.mc, forge: f.forge }, tab: { enabled: true, name, icon: '' }, textures: {}, blocks: [], items: [], mobs: [], recipes: [] };
}

// ================= pantalla de inicio =================
function renderHome() {
  P = null; const app = document.getElementById('app'); app.innerHTML = '';
  const f = Store.forge();
  app.append(topBar());
  const main = el('div', { id: 'main', class: 'home' });
  const wrap = el('div', { class: 'home-wrap' });
  wrap.append(el('div', { class: 'hero' }, el('img', { src: 'logo.png', class: 'pix' }), el('div', {}, el('h1', {}, 'Forja Mod Maker'), el('p', {}, 'Haz mods de Minecraft Forge sin programar. Solo necesitas el jar de Forge.'))));

  // 1) jar de Forge
  const drop = el('div', { class: 'drop' }, el('span', { class: 'big' }, '📦'), f ? 'Cambiar el jar de Forge' : 'Toca aquí o arrastra el jar de Forge',
    el('div', { class: 'note' }, 'Sirve el instalador (forge-1.20.1-47.x.x-installer.jar) o el jar de la versión con Forge. Forja lo lee para saber qué versión usar; no se sube a ningún lado.'));
  const info = el('div', {});
  const showInfo = (fi) => { info.innerHTML = ''; if (!fi) return;
    const sup = ForjaMappings.SUPPORTED.includes(fi.mc);
    info.append(el('div', { class: sup ? 'ok' : 'warn' }, sup ? `✔ Forge ${fi.forge} para Minecraft ${fi.mc} (${fi.kind}). ¡Listo para hacer mods!` : `Forge ${fi.forge || '?'} para Minecraft ${fi.mc || '?'}: por ahora Forja Mod Maker hace mods para Minecraft ${ForjaMappings.SUPPORTED.join(', ')}. Igual puedes diseñar el mod.`)); };
  showInfo(f);
  const take = async (file) => {
    try { const fi = await ForjaForgeJar.inspectForgeJar(new Uint8Array(await file.arrayBuffer()), file.name);
      if (!fi.ok) { info.innerHTML = ''; info.append(el('div', { class: 'err' }, 'No encontré la versión de Forge en "' + file.name + '". ¿Seguro que es el jar de Forge?')); return; }
      Store.setForge(fi); showInfo(fi); toast('Jar de Forge listo: ' + fi.mc + ' / ' + fi.forge); renderHome();
    } catch (e) { info.innerHTML = ''; info.append(el('div', { class: 'err' }, 'No se pudo leer: ' + e.message)); }
  };
  drop.onclick = () => { const i = el('input', { type: 'file', accept: '.jar', style: 'display:none', onchange: () => i.files[0] && take(i.files[0]) }); document.body.append(i); i.click(); };
  drop.addEventListener('dragover', (e) => { e.preventDefault(); drop.classList.add('on'); });
  drop.addEventListener('dragleave', () => drop.classList.remove('on'));
  drop.addEventListener('drop', (e) => { e.preventDefault(); drop.classList.remove('on'); const fl = e.dataTransfer.files[0]; if (fl) take(fl); });
  wrap.append(el('div', { class: 'panel' }, el('h2', {}, '1. El jar de Forge'), drop, info));

  // 2) mis mods
  const list = el('div', { class: 'projlist' });
  Store.index().forEach(x => list.append(el('div', { class: 'proj', onclick: () => openProject(Store.load(x.uid)) },
    x.icon ? el('img', { src: x.icon, class: 'pix' }) : el('div', { class: 'ph' }),
    el('div', {}, el('b', {}, x.name), el('small', { class: 'mono' }, x.id), el('br'), el('small', {}, new Date(x.saved).toLocaleString())),
    el('button', { class: 'x', title: 'Borrar', onclick: (e) => { e.stopPropagation(); if (confirm('¿Borrar el mod "' + x.name + '"? No se puede deshacer.')) { Store.del(x.uid); renderHome(); } } }, '🗑'))));
  wrap.append(el('div', { class: 'panel' }, el('h2', {}, '2. Tus mods'),
    el('div', { class: 'row' },
      el('button', { class: 'jb big', onclick: () => { const n = prompt('Nombre del mod', 'Mi primer mod'); if (n) { const p = newProject(n.trim() || 'Mi mod'); Store.save(p); openProject(p); } } }, '＋ Nuevo mod'),
      el('button', { class: 'jb blue', onclick: () => openProject(ejemploProyecto()) }, '💎 Ejemplo: Rubíes'),
      el('button', { class: 'jb white', onclick: importProject }, '📂 Abrir archivo .forjamod')),
    Store.index().length ? list : el('p', { class: 'note' }, 'Todavía no tienes mods. ¡Crea uno!')));
  wrap.append(el('div', { class: 'panel' }, el('h2', {}, '¿Cómo funciona?'),
    el('p', {}, 'Creas bloques, ítems, comida, herramientas, armaduras, recetas y minerales que aparecen en el mundo. Al final tocas ', el('b', {}, 'Crear .jar'), ' y Forja escribe el mod listo para poner en la carpeta ', el('span', { class: 'mono' }, '.minecraft/mods'), '.'),
    el('p', { class: 'note' }, 'No necesitas Java, Gradle, ni el MDK: Forja escribe el código del mod (bytecode) por su cuenta.')));
  main.append(wrap); app.append(main);
}
function importProject() {
  const i = el('input', { type: 'file', accept: '.forjamod,.json,.jar', style: 'display:none' });
  i.onchange = async () => { const f = i.files[0]; if (!f) return;
    try {
      let txt;
      if (/\.jar$/i.test(f.name)) { const z = ForjaZip.readZip(new Uint8Array(await f.arrayBuffer())); txt = await z.text('forja/proyecto.forjamod'); if (!txt) throw new Error('ese jar no fue hecho con Forja Mod Maker'); toast('Ojo: un jar no guarda las texturas del proyecto completo'); }
      else txt = await f.text();
      const p = JSON.parse(txt); if (!p.mod) throw new Error('no es un proyecto'); p.uid = uid(); p.textures = p.textures || {}; p.blocks = p.blocks || []; p.items = p.items || []; p.recipes = p.recipes || []; p.mobs = p.mobs || []; p.target = p.target || { mc: '1.20.1', forge: '47.3.0' }; p.tab = p.tab || { enabled: true, name: p.mod.name };
      Store.save(p); openProject(p);
    } catch (e) { alert('No se pudo abrir: ' + e.message); } };
  document.body.append(i); i.click();
}
function ejemploProyecto() {
  const p = newProject('Rubíes de Forja'); p.mod.id = 'rubies'; p.mod.description = 'Rubíes, comida y herramientas.';
  const R = '#e0303a';
  const tx = (n, c) => { const k = uid(); p.textures[k] = plantillaURL(n, c || R); return k; };
  p.blocks.push({ id: 'mena_de_rubi', name: 'Mena de rubí', textures: { all: tx('mena') }, hardness: 3, resistance: 3, sound: 'STONE', mapColor: 'STONE', tool: 'pickaxe', toolLevel: 'iron', requiresTool: true, drop: { item: 'rubi', min: 1, max: 1, fortune: true, silkTouchSelf: true }, ore: { enabled: true, size: 6, perChunk: 7, minY: -60, maxY: 30 } });
  p.blocks.push({ id: 'bloque_de_rubi', name: 'Bloque de rubí', textures: { all: tx('bloque') }, hardness: 5, resistance: 6, sound: 'METAL', mapColor: 'COLOR_RED', tool: 'pickaxe', toolLevel: 'iron', requiresTool: true, light: 0 });
  p.items.push({ id: 'rubi', name: 'Rubí', texture: tx('gema'), kind: 'basic', stack: 64, rarity: 'UNCOMMON' });
  p.items.push({ id: 'espada_de_rubi', name: 'Espada de rubí', texture: tx('espada'), kind: 'sword', tier: 'DIAMOND', damage: 4, speed: -2.4 });
  p.items.push({ id: 'pico_de_rubi', name: 'Pico de rubí', texture: tx('pico'), kind: 'pickaxe', tier: 'DIAMOND', damage: 1, speed: -2.8 });
  p.items.push({ id: 'manzana_de_rubi', name: 'Manzana de rubí', texture: tx('manzana'), kind: 'food', stack: 64, rarity: 'RARE', food: { nutrition: 6, saturation: 1.2, alwaysEat: true } });
  p.items.push({ id: 'casco_de_rubi', name: 'Casco de rubí', texture: tx('casco'), kind: 'helmet', armorMaterial: 'DIAMOND' });
  p.recipes.push({ id: 'bloque_de_rubi', type: 'shaped', grid: Array(9).fill('rubi'), result: 'bloque_de_rubi', count: 1 });
  p.recipes.push({ id: 'rubi_desde_bloque', type: 'shapeless', grid: ['bloque_de_rubi'], result: 'rubi', count: 9 });
  p.recipes.push({ id: 'espada_de_rubi', type: 'shaped', grid: ['', 'rubi', '', '', 'rubi', '', '', 'minecraft:stick', ''], result: 'espada_de_rubi', count: 1 });
  p.recipes.push({ id: 'pico_de_rubi', type: 'shaped', grid: ['rubi', 'rubi', 'rubi', '', 'minecraft:stick', '', '', 'minecraft:stick', ''], result: 'pico_de_rubi', count: 1 });
  p.recipes.push({ id: 'manzana_de_rubi', type: 'shaped', grid: ['rubi', 'rubi', 'rubi', 'rubi', 'minecraft:apple', 'rubi', 'rubi', 'rubi', 'rubi'], result: 'manzana_de_rubi', count: 1 });
  p.recipes.push({ id: 'casco_de_rubi', type: 'shaped', grid: ['rubi', 'rubi', 'rubi', 'rubi', '', 'rubi', '', '', ''], result: 'casco_de_rubi', count: 1 });
  p.recipes.push({ id: 'rubi_horno', type: 'smelting', input: 'mena_de_rubi', result: 'rubi', xp: 1, time: 200 });
  { const k = uid(); p.textures[k] = (() => { const c = document.createElement('canvas'); c.width = 64; c.height = 64; c.getContext('2d').putImageData(new ImageData(mobPixels('zombie', '#c0303a', 64, 64), 64, 64), 0, 0); return c.toDataURL('image/png'); })();
    p.mobs.push({ id: 'zombi_de_rubi', name: 'Zombi de rubí', base: 'zombie', texture: k, health: 30, damage: 5, speed: 0.26, armor: 2, scale: 1.2, vars: ['enojo'], egg: { c1: '#e0303a', c2: '#3b3b3b' },
      spawn: { enabled: true, dimension: 'overworld', weight: 20, min: 1, max: 2 }, drops: { mode: 'list', list: [{ item: 'rubi', min: 0, max: 2, chance: 50 }] },
      events: { tick: [], every: [{ n: 40, list: [{ t: 'if', cond: { k: 'cmp', op: '<', a: { k: 'dist' }, b: { k: 'num', v: 8 } }, then: [{ t: 'say', text: '¡Te veo! Estoy en {x}, {y}, {z}', r: 16 }], else: [] }] }],
        hurt: [{ t: 'if', cond: { k: 'cmp', op: '<', a: { k: 'health' }, b: { k: 'num', v: 10 } }, then: [{ t: 'effect', who: 'self', effect: 'minecraft:speed', secs: 5, level: 2 }, { t: 'tp', rel: true, x: { k: 'num', v: 4 }, y: 0, z: 0 }], else: [] }],
        death: [{ t: 'lightning' }, { t: 'drop', item: 'rubi', count: 1 }], attack: [{ t: 'effect', who: 'target', effect: 'minecraft:poison', secs: 3, level: 1 }], interact: [] } }); }
  p.tab.icon = 'rubi'; p.tab.name = 'Rubíes';
  p.mod.logo = p.textures[p.items[0].texture];
  Store.save(p); return p;
}

// ================= barra de arriba =================
function topBar() {
  const f = Store.forge();
  const bar = el('div', { id: 'top' }, el('div', { class: 'logo', onclick: () => P && confirmLeave() }, el('img', { src: 'logo.png', class: 'pix' }), el('span', {}, 'Forja Mod Maker')));
  bar.append(el('div', { class: 'ttl' }, P ? [el('b', {}, P.mod.name), ' · ', el('span', { class: 'mono' }, P.mod.id)] : ''));
  bar.append(el('span', { class: 'chip' + (f && ForjaMappings.SUPPORTED.includes(f.mc) ? '' : ' bad'), title: f ? f.file : '' }, f ? `Forge ${f.forge} · MC ${f.mc}` : 'Sin jar de Forge'));
  if (P) {
    bar.append(el('button', { class: 'jb white', onclick: () => { Store.save(P); toast('Guardado'); } }, '💾'),
      el('button', { class: 'jb', onclick: () => exportJar(false) }, '⬇ Crear .jar'));
    if (NATIVE) bar.append(el('button', { class: 'jb blue', onclick: () => exportJar(true) }, '▶ Instalar en mods'));
  }
  return bar;
}
function confirmLeave() { Store.save(P); renderHome(); }

// ================= editor =================
function openProject(p) { if (!p) return; P = p; P.mobs = P.mobs || []; TAB = 'mod'; SEL = null; const f = Store.forge(); if (f && f.ok) P.target = { mc: f.mc, forge: f.forge }; renderEditor(); }
function renderEditor() {
  const app = document.getElementById('app'); app.innerHTML = '';
  app.append(topBar());
  const tabs = [['mod', '⚙️', 'Mod'], ['blocks', '🧱', 'Bloques', P.blocks.length], ['items', '💎', 'Ítems', P.items.length], ['mobs', '🧟', 'Mobs', (P.mobs || []).length], ['recipes', '🛠️', 'Recetas', P.recipes.length], ['tab', '📑', 'Pestaña'], ['export', '📦', 'Exportar']];
  app.append(el('div', { id: 'side' }, ...tabs.map(([k, ic, n, cnt]) => el('button', { class: TAB === k ? 'on' : '', onclick: () => { TAB = k; SEL = null; renderEditor(); } }, ic + ' ' + n, cnt != null ? el('span', { class: 'n' }, cnt) : null)),
    el('div', { style: 'flex:1' }), el('button', { onclick: confirmLeave }, '🏠 Mis mods')));
  const main = el('div', { id: 'main' }); app.append(main);
  ({ mod: pageMod, blocks: pageBlocks, items: pageItems, mobs: pageMobs, recipes: pageRecipes, tab: pageTab, export: pageExport })[TAB](main);
}

// campos
function field(label, input, help) { return el('div', { class: 'row' }, el('label', {}, label), input, help ? el('span', { class: 'note' }, help) : null); }
function txt(obj, key, opts) { opts = opts || {}; return el(opts.area ? 'textarea' : 'input', { type: 'text', value: obj[key] == null ? '' : obj[key], placeholder: opts.ph || '', rows: 3, class: opts.mono ? 'mono' : '', oninput: (e) => { obj[key] = opts.filter ? opts.filter(e.target.value) : e.target.value; if (opts.filter && e.target.value !== obj[key]) e.target.value = obj[key]; changed(); opts.on && opts.on(); } }); }
function num(obj, key, def, min, max, step) { return el('input', { type: 'number', value: obj[key] == null ? def : obj[key], min, max, step: step || 1, oninput: (e) => { obj[key] = e.target.value === '' ? def : +e.target.value; changed(); } }); }
function range(obj, key, def, min, max, step, fmt) {
  const v = el('span', { class: 'val' }, (fmt || String)(obj[key] == null ? def : obj[key]));
  return el('span', { class: 'row', style: 'margin:0' }, el('input', { type: 'range', min, max, step: step || 1, value: obj[key] == null ? def : obj[key], oninput: (e) => { obj[key] = +e.target.value; v.textContent = (fmt || String)(obj[key]); changed(); } }), v);
}
function sel(obj, key, opts, def, on) { return el('select', { onchange: (e) => { obj[key] = e.target.value; changed(); on && on(); } }, ...opts.map(([v, n]) => el('option', { value: v, selected: (obj[key] == null ? def : obj[key]) === v }, n))); }
function check(obj, key, label, on) { return el('label', { class: 'tog' }, el('input', { type: 'checkbox', checked: !!obj[key], onchange: (e) => { obj[key] = e.target.checked; changed(); on && on(); } }), label); }
function seg(obj, key, opts, def, on) { const s = el('span', { class: 'seg' }); opts.forEach(([v, n]) => s.append(el('button', { class: (obj[key] == null ? def : obj[key]) === v ? 'on' : '', onclick: () => { obj[key] = v; changed(); on && on(); } }, n))); return s; }

// ---------- página: Mod ----------
function pageMod(main) {
  const m = P.mod;
  const logo = el('img', { class: 'icon128 pix', src: m.logo || 'logo.png' });
  main.append(el('div', { class: 'panel' }, el('h2', {}, 'Datos del mod'),
    el('div', { class: 'ed' },
      el('div', { class: 'prev' }, logo, el('div', { class: 'row', style: 'justify-content:center' },
        el('button', { class: 'jb white', onclick: () => openPixelEditor(m.logo, { title: 'Logo del mod' }, (u) => { m.logo = u; changed(); renderEditor(); }) }, '✏️ Dibujar'),
        el('button', { class: 'jb white', onclick: () => pickImage((img, url) => { const c = document.createElement('canvas'); const s = Math.min(256, Math.max(img.width, img.height)); c.width = s; c.height = s; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, s, s); m.logo = c.toDataURL('image/png'); changed(); renderEditor(); }) }, '📁 Subir'))),
      el('div', {},
        field('Nombre', txt(m, 'name', { on: () => { document.querySelector('#top .ttl b').textContent = m.name; } })),
        field('ID del mod', txt(m, 'id', { mono: true, filter: (v) => v.toLowerCase().replace(/[^a-z0-9_]/g, '').slice(0, 64) }), 'minúsculas, números y _ ; no lo cambies después de publicar'),
        field('Versión', txt(m, 'version', { mono: true })),
        field('Autor', txt(m, 'author')),
        field('Descripción', txt(m, 'description', { area: true })),
        field('Licencia', txt(m, 'license')),
        el('p', { class: 'note' }, `Se hará para Minecraft ${P.target.mc} con Forge ${P.target.forge}. Para cambiarlo, elige otro jar de Forge en la pantalla de inicio.`)))));
}

// ---------- tarjetas ----------
function blockCard(b, i) {
  const t = b.textures || {}; const T = P.textures;
  const tex = t.mode === 'sides' ? { top: T[t.top], side: T[t.side], bottom: T[t.bottom || t.top] } : T[t.all];
  return el('div', { class: 'card', onclick: () => { SEL = { kind: 'block', idx: i }; renderEditor(); } }, b.ore && b.ore.enabled ? el('span', { class: 'tag' }, 'MINERAL') : null, cubeEl(tex), el('b', {}, b.name || b.id), el('small', {}, b.id));
}
const KIND_N = { basic: 'Normal', food: 'Comida', sword: 'Espada', pickaxe: 'Pico', axe: 'Hacha', shovel: 'Pala', hoe: 'Azada', helmet: 'Casco', chestplate: 'Pechera', leggings: 'Pantalones', boots: 'Botas' };
function itemCard(it, i) {
  return el('div', { class: 'card', onclick: () => { SEL = { kind: 'item', idx: i }; renderEditor(); } }, el('span', { class: 'tag' }, (KIND_N[it.kind] || 'Normal').toUpperCase()), el('img', { class: 'icon64 pix', src: P.textures[it.texture] || '' }), el('b', {}, it.name || it.id), el('small', {}, it.id));
}
function uniqueId(base) { let id = slug(base), n = 2; const used = new Set(P.blocks.concat(P.items, P.mobs || []).map(x => x.id)); while (used.has(id)) id = slug(base) + '_' + n++; return id; }

// ---------- página: Bloques ----------
const SOUND_N = { STONE: 'Piedra', WOOD: 'Madera', METAL: 'Metal', GLASS: 'Vidrio', GRAVEL: 'Grava', GRASS: 'Pasto', SAND: 'Arena', WOOL: 'Lana', SNOW: 'Nieve', ANVIL: 'Yunque', SLIME_BLOCK: 'Slime', HONEY_BLOCK: 'Miel', AMETHYST: 'Amatista', COPPER: 'Cobre', DEEPSLATE: 'Pizarra profunda', DEEPSLATE_BRICKS: 'Ladrillos de pizarra', NETHERRACK: 'Netherrack', NETHER_BRICKS: 'Ladrillos del Nether', NETHER_ORE: 'Mena del Nether', NETHERITE_BLOCK: 'Netherita', ANCIENT_DEBRIS: 'Escombros ancestrales', BONE_BLOCK: 'Hueso', MOSS: 'Musgo', SCULK: 'Sculk', MUD: 'Barro', CHERRY_WOOD: 'Madera de cerezo', CHAIN: 'Cadena', LANTERN: 'Farol', LADDER: 'Escalera', CORAL_BLOCK: 'Coral', BAMBOO: 'Bambú', CROP: 'Cultivo', TUFF: 'Toba', CALCITE: 'Calcita', BASALT: 'Basalto', SOUL_SAND: 'Arena de almas' };
const COLOR_N = { STONE: 'Piedra', DIRT: 'Tierra', WOOD: 'Madera', METAL: 'Metal', GRASS: 'Pasto', SAND: 'Arena', SNOW: 'Nieve', ICE: 'Hielo', WATER: 'Agua', COLOR_RED: 'Rojo', COLOR_ORANGE: 'Naranja', COLOR_YELLOW: 'Amarillo', COLOR_LIGHT_GREEN: 'Verde claro', COLOR_GREEN: 'Verde', COLOR_CYAN: 'Cian', COLOR_LIGHT_BLUE: 'Celeste', COLOR_BLUE: 'Azul', COLOR_PURPLE: 'Morado', COLOR_MAGENTA: 'Magenta', COLOR_PINK: 'Rosa', COLOR_BROWN: 'Café', COLOR_BLACK: 'Negro', COLOR_GRAY: 'Gris', COLOR_LIGHT_GRAY: 'Gris claro', GOLD: 'Oro', DIAMOND: 'Diamante', EMERALD: 'Esmeralda', LAPIS: 'Lapislázuli', NETHER: 'Nether', DEEPSLATE: 'Pizarra profunda', QUARTZ: 'Cuarzo', WOOL: 'Lana', FIRE: 'Fuego', PLANT: 'Planta', CLAY: 'Arcilla', NONE: 'Ninguno' };
function pageBlocks(main) {
  if (SEL && SEL.kind === 'block' && P.blocks[SEL.idx]) return editBlock(main, P.blocks[SEL.idx], SEL.idx);
  const g = el('div', { class: 'grid' });
  g.append(el('div', { class: 'card add', onclick: () => {
    const n = prompt('Nombre del bloque', 'Bloque nuevo'); if (!n) return;
    const k = uid(); P.textures[k] = plantillaURL('bloque', '#3d7bff');
    P.blocks.push({ id: uniqueId(n), name: n.trim(), textures: { all: k }, hardness: 2, resistance: 3, sound: 'STONE', mapColor: 'STONE', tool: 'pickaxe', toolLevel: '', requiresTool: false, light: 0 });
    SEL = { kind: 'block', idx: P.blocks.length - 1 }; changed(); renderEditor(); } }, el('span', {}, '＋'), 'Nuevo bloque'));
  P.blocks.forEach((b, i) => g.append(blockCard(b, i)));
  main.append(el('div', { class: 'panel' }, el('h2', {}, 'Bloques'), el('p', { class: 'note' }, 'Cada bloque trae su ítem para tenerlo en el inventario. Activa "Mineral" para que aparezca solo al generar el mundo.'), g));
}
function texButtons(get, set, opts) {
  return el('div', { class: 'row', style: 'justify-content:center' },
    el('button', { class: 'jb white', onclick: () => openPixelEditor(get(), opts, set) }, '✏️ Dibujar'),
    el('button', { class: 'jb white', onclick: () => pickImage((img) => { const c = document.createElement('canvas'); c.width = 16; c.height = 16; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, 16, 16); set(c.toDataURL('image/png')); }) }, '📁 PNG'));
}
function editBlock(main, b, i) {
  const t = b.textures = b.textures || { all: b.texture };
  const T = P.textures;
  const setTex = (slot) => (u) => { const k = t[slot] && T[t[slot]] !== undefined ? t[slot] : uid(); T[k] = u; t[slot] = k; changed(); renderEditor(); };
  const prevTex = t.mode === 'sides' ? { top: T[t.top], side: T[t.side], bottom: T[t.bottom || t.top] } : T[t.all];
  const texArea = el('div', {});
  if (t.mode === 'sides') [['top', 'Arriba'], ['side', 'Lados'], ['bottom', 'Abajo']].forEach(([s, n]) => texArea.append(el('div', {}, el('b', {}, n), texButtons(() => T[t[s]], setTex(s), { title: 'Textura: ' + n, isBlock: true }))));
  else texArea.append(texButtons(() => T[t.all], setTex('all'), { title: 'Textura de ' + (b.name || b.id), isBlock: true }));
  const drop = b.drop = b.drop || {};
  const ore = b.ore = b.ore || { enabled: false, size: 8, perChunk: 8, minY: -64, maxY: 64, dimension: 'overworld' };
  main.append(el('div', { class: 'panel' },
    el('div', { class: 'row' }, el('button', { class: 'jb white', onclick: () => { SEL = null; renderEditor(); } }, '← Bloques'), el('h2', { style: 'margin:0' }, b.name || b.id)),
    el('div', { class: 'ed' },
      el('div', { class: 'prev' }, cubeEl(prevTex, true), el('div', { class: 'row', style: 'justify-content:center' }, seg(t, 'mode', [['all', 'Igual en todo'], ['sides', 'Arriba / lados']], 'all', () => { if (t.mode === 'sides' && !t.side) { t.side = t.all; t.top = t.all; } renderEditor(); })), texArea),
      el('div', {},
        field('Nombre', txt(b, 'name')),
        field('ID', txt(b, 'id', { mono: true, filter: (v) => v.toLowerCase().replace(/[^a-z0-9_]/g, '') })),
        el('h3', {}, 'Resistencia'),
        field('Dureza', range(b, 'hardness', 2, 0, 50, 0.5), 'tierra 0.5 · piedra 1.5 · hierro 5 · obsidiana 50'),
        field('Resistencia a explosiones', range(b, 'resistance', 3, 0, 1200, 1), 'piedra 6 · obsidiana 1200'),
        field('', check(b, 'instabreak', 'Se rompe al instante (como una flor)')),
        el('h3', {}, 'Herramienta'),
        field('Se rompe mejor con', seg(b, 'tool', [['none', 'Mano'], ['pickaxe', 'Pico'], ['axe', 'Hacha'], ['shovel', 'Pala'], ['hoe', 'Azada']], 'none')),
        field('Nivel mínimo', seg(b, 'toolLevel', [['', 'Cualquiera'], ['stone', 'Piedra'], ['iron', 'Hierro'], ['diamond', 'Diamante']], '')),
        field('', check(b, 'requiresTool', 'Solo suelta algo si se rompe con la herramienta correcta')),
        el('h3', {}, 'Cómo se siente'),
        field('Sonido', sel(b, 'sound', ForjaMappings.SOUNDS.map(s => [s, SOUND_N[s] || s]).sort((a, c) => a[1].localeCompare(c[1])), 'STONE')),
        field('Color en el mapa', sel(b, 'mapColor', ForjaMappings.MAPCOLORS.map(s => [s, COLOR_N[s] || s]).sort((a, c) => a[1].localeCompare(c[1])), 'STONE')),
        field('Luz que da', range(b, 'light', 0, 0, 15, 1), 'antorcha 14 · piedra luminosa 15'),
        field('', el('span', {}, check(b, 'transparent', 'Transparente (como el vidrio)'), ' ', check(b, 'slippery', 'Resbaloso (como el hielo)'), ' ', check(b, 'noCollision', 'Se puede atravesar'), ' ', check(b, 'flammable', 'Se prende con lava'))),
        field('Velocidad al caminar encima', range(b, 'speed', 1, 0.2, 2, 0.1, (v) => '×' + v)),
        field('Salto encima', range(b, 'jump', 1, 0.2, 2, 0.1, (v) => '×' + v)),
        el('h3', {}, 'Qué suelta al romperse'),
        field('Suelta', seg(drop, 'mode', [['self', 'El mismo bloque'], ['item', 'Otro ítem'], ['none', 'Nada']], drop.none ? 'none' : drop.item ? 'item' : 'self', () => { if (drop.mode === 'self') { delete drop.item; drop.none = false; } else if (drop.mode === 'none') { drop.none = true; delete drop.item; } else { drop.none = false; drop.item = drop.item || 'minecraft:diamond'; } renderEditor(); })),
        drop.item ? el('div', { class: 'sub' },
          field('Ítem', itemSlot(drop.item, (v) => { drop.item = v; changed(); renderEditor(); })),
          field('Cantidad', el('span', {}, 'de ', num(drop, 'min', 1, 1, 64), ' a ', num(drop, 'max', 1, 1, 64))),
          field('', el('span', {}, check(drop, 'fortune', 'Fortuna da más'), ' ', check(drop, 'silkTouchSelf', 'Con toque de seda suelta el bloque')))) : null,
        el('h3', {}, 'Mineral (aparece en el mundo)'),
        field('', check(ore, 'enabled', 'Generar este bloque en mundos nuevos', () => renderEditor())),
        ore.enabled ? el('div', { class: 'sub' },
          field('Dónde', seg(ore, 'dimension', [['overworld', 'Mundo normal'], ['nether', 'Nether'], ['end', 'End']], 'overworld')),
          field('Bloques por veta', range(ore, 'size', 8, 1, 32, 1)),
          field('Vetas por chunk', range(ore, 'perChunk', 8, 1, 64, 1), 'hierro ~10 · diamante ~7'),
          field('Altura', el('span', {}, 'de Y ', num(ore, 'minY', -64, -64, 320), ' a Y ', num(ore, 'maxY', 64, -64, 320)), 'diamante: -64 a 16'),
          (ore.dimension || 'overworld') === 'overworld' ? field('Versión en pizarra profunda', el('span', {}, ore.deepslate ? itemSlot(ore.deepslate, (v) => { ore.deepslate = v; changed(); renderEditor(); }, true) : el('span', { class: 'note' }, 'ninguna'), ' ', el('button', { class: 'jb white', onclick: () => { if (ore.deepslate) delete ore.deepslate; else ore.deepslate = (P.blocks.find(x => x !== b) || b).id; changed(); renderEditor(); } }, ore.deepslate ? 'Quitar' : 'Elegir'))) : null) : null,
        el('h3', {}, 'Su ítem'),
        field('Rareza', rarity(b.item = b.item || {})),
        field('', check(b.item, 'fireResistant', 'No se quema en lava')),
        el('div', { class: 'row', style: 'margin-top:22px' },
          el('button', { class: 'jb yellow', onclick: () => { const c = JSON.parse(JSON.stringify(b)); c.id = uniqueId(b.id + '_copia'); c.name = b.name + ' (copia)'; P.blocks.push(c); SEL = { kind: 'block', idx: P.blocks.length - 1 }; changed(); renderEditor(); } }, '⧉ Duplicar'),
          el('button', { class: 'jb red', onclick: () => { if (confirm('¿Borrar ' + (b.name || b.id) + '?')) { P.blocks.splice(i, 1); SEL = null; changed(); renderEditor(); } } }, '🗑 Borrar bloque'))))));
}
function rarity(o) { return seg(o, 'rarity', [['COMMON', 'Común'], ['UNCOMMON', 'Poco común'], ['RARE', 'Raro'], ['EPIC', 'Épico']], 'COMMON'); }

// ---------- página: Ítems ----------
const TIER_N = [['WOOD', 'Madera'], ['STONE', 'Piedra'], ['IRON', 'Hierro'], ['GOLD', 'Oro'], ['DIAMOND', 'Diamante'], ['NETHERITE', 'Netherita']];
const ARMOR_N = [['LEATHER', 'Cuero'], ['CHAIN', 'Malla'], ['IRON', 'Hierro'], ['GOLD', 'Oro'], ['DIAMOND', 'Diamante'], ['TURTLE', 'Tortuga'], ['NETHERITE', 'Netherita']];
function pageItems(main) {
  if (SEL && SEL.kind === 'item' && P.items[SEL.idx]) return editItem(main, P.items[SEL.idx], SEL.idx);
  const g = el('div', { class: 'grid' });
  const add = (kind, label, ico) => el('button', { class: 'jb white', onclick: () => {
    const n = prompt('Nombre', label); if (!n) return;
    const k = uid(); P.textures[k] = plantillaURL(plantillaPorTipo(kind), '#3dd6c9');
    const it = { id: uniqueId(n), name: n.trim(), texture: k, kind, stack: 64 };
    if (kind === 'food') it.food = { nutrition: 4, saturation: 0.3 };
    if (['sword', 'pickaxe', 'axe', 'shovel', 'hoe'].includes(kind)) it.tier = 'IRON';
    if (['helmet', 'chestplate', 'leggings', 'boots'].includes(kind)) it.armorMaterial = 'IRON';
    P.items.push(it); SEL = { kind: 'item', idx: P.items.length - 1 }; changed(); renderEditor(); } }, ico + ' ' + label);
  main.append(el('div', { class: 'panel' }, el('h2', {}, 'Ítems'),
    el('div', { class: 'row' }, add('basic', 'Ítem', '💎'), add('food', 'Comida', '🍎'), add('sword', 'Espada', '🗡️'), add('pickaxe', 'Pico', '⛏️'), add('axe', 'Hacha', '🪓'), add('shovel', 'Pala', '🥄'), add('hoe', 'Azada', '🌾'),
      add('helmet', 'Casco', '⛑️'), add('chestplate', 'Pechera', '🦺'), add('leggings', 'Pantalones', '👖'), add('boots', 'Botas', '🥾')), g));
  P.items.forEach((it, i) => g.append(itemCard(it, i)));
  if (!P.items.length) g.append(el('p', { class: 'note' }, 'Elige arriba qué tipo de ítem quieres crear.'));
}
function editItem(main, it, i) {
  const T = P.textures;
  const setTex = (u) => { const k = it.texture && T[it.texture] !== undefined ? it.texture : uid(); T[k] = u; it.texture = k; changed(); renderEditor(); };
  const k = it.kind || 'basic';
  const tool = ['sword', 'pickaxe', 'axe', 'shovel', 'hoe'].includes(k), armor = ['helmet', 'chestplate', 'leggings', 'boots'].includes(k);
  const food = it.food = it.food || { nutrition: 4, saturation: 0.3 };
  main.append(el('div', { class: 'panel' },
    el('div', { class: 'row' }, el('button', { class: 'jb white', onclick: () => { SEL = null; renderEditor(); } }, '← Ítems'), el('h2', { style: 'margin:0' }, it.name || it.id)),
    el('div', { class: 'ed' },
      el('div', { class: 'prev' }, el('img', { class: 'icon128 pix', src: T[it.texture] || '' }), texButtons(() => T[it.texture], setTex, { title: 'Textura de ' + (it.name || it.id), kind: k })),
      el('div', {},
        field('Nombre', txt(it, 'name')),
        field('ID', txt(it, 'id', { mono: true, filter: (v) => v.toLowerCase().replace(/[^a-z0-9_]/g, '') })),
        field('Tipo', sel(it, 'kind', Object.entries(KIND_N), 'basic', () => { if (['sword', 'pickaxe', 'axe', 'shovel', 'hoe'].includes(it.kind)) it.tier = it.tier || 'IRON'; if (['helmet', 'chestplate', 'leggings', 'boots'].includes(it.kind)) it.armorMaterial = it.armorMaterial || 'IRON'; renderEditor(); })),
        !tool && !armor ? field('Cuántos por casilla', range(it, 'stack', 64, 1, 64, 1)) : null,
        field('Rareza (color del nombre)', rarity(it)),
        field('', check(it, 'fireResistant', 'No se quema en lava (como la netherita)')),
        k === 'basic' ? field('Durabilidad', num(it, 'durability', 0, 0, 10000), '0 = no se gasta') : null,
        k === 'food' ? el('div', {}, el('h3', {}, 'Comida'),
          field('Llena', range(food, 'nutrition', 4, 1, 20, 1, (v) => v + ' (' + (v / 2) + ' 🍗)')),
          field('Saturación', range(food, 'saturation', 0.3, 0, 2, 0.1)),
          field('', el('span', {}, check(food, 'alwaysEat', 'Se puede comer con hambre llena'), ' ', check(food, 'fast', 'Se come rápido'), ' ', check(food, 'meat', 'Es carne (para los lobos)')))) : null,
        tool ? el('div', {}, el('h3', {}, 'Herramienta'),
          field('Material', seg(it, 'tier', TIER_N, 'IRON'), 'define la velocidad de minado, durabilidad y qué bloques puede romper'),
          field('Daño extra', num(it, 'damage', k === 'sword' ? 3 : k === 'axe' ? 6 : k === 'shovel' ? 1.5 : k === 'pickaxe' ? 1 : 0, -10, 100, k === 'axe' || k === 'shovel' ? 0.5 : 1)),
          field('Velocidad de ataque', num(it, 'speed', k === 'sword' ? -2.4 : k === 'pickaxe' ? -2.8 : k === 'axe' ? -3.1 : -3, -4, 4, 0.1), 'más negativo = más lento')) : null,
        armor ? el('div', {}, el('h3', {}, 'Armadura'), field('Material', seg(it, 'armorMaterial', ARMOR_N, 'IRON'), 'define la protección; puesta se ve como ese material')) : null,
        el('div', { class: 'row', style: 'margin-top:22px' },
          el('button', { class: 'jb yellow', onclick: () => { const c = JSON.parse(JSON.stringify(it)); c.id = uniqueId(it.id + '_copia'); c.name = it.name + ' (copia)'; P.items.push(c); SEL = { kind: 'item', idx: P.items.length - 1 }; changed(); renderEditor(); } }, '⧉ Duplicar'),
          el('button', { class: 'jb red', onclick: () => { if (confirm('¿Borrar ' + (it.name || it.id) + '?')) { P.items.splice(i, 1); SEL = null; changed(); renderEditor(); } } }, '🗑 Borrar ítem'))))));
}

// ---------- elegir ítems (para recetas y botín) ----------
function allChoices(onlyBlocks) {
  const mine = P.blocks.map(b => ({ id: b.id, name: b.name || b.id, img: texOf(P, b), block: true })).concat(onlyBlocks ? [] : P.items.map(x => ({ id: x.id, name: x.name || x.id, img: P.textures[x.texture] })));
  return { mine, vanilla: onlyBlocks ? [] : VANILLA };
}
function nameOf(id) { if (!id) return ''; const m = P.blocks.concat(P.items).find(x => x.id === id); if (m) return m.name || m.id; const v = VANILLA.find(x => x.id === id); return v ? v.name : id.replace(/^minecraft:/, ''); }
function iconOf(id) { const m = P.blocks.concat(P.items).find(x => x.id === id); return m ? texOf(P, m) : ''; }
function slotContent(id) { if (!id) return []; const img = iconOf(id); return img ? [el('img', { class: 'pix', src: img, title: nameOf(id) })] : [el('span', { class: 'vchip', title: id }, nameOf(id))]; }
function pickItem(cb, opts) {
  opts = opts || {};
  const d = openDialog(opts.title || 'Elige un ítem');
  const { mine, vanilla } = allChoices(opts.onlyBlocks);
  const q = el('input', { class: 'search', placeholder: 'Buscar… (o escribe un id como minecraft:diamond)' });
  const box = el('div', {});
  const draw = () => {
    const s = q.value.toLowerCase(); box.innerHTML = '';
    const f = (x) => !s || x.name.toLowerCase().includes(s) || x.id.includes(s);
    const g1 = el('div', { class: 'pick' }), g2 = el('div', { class: 'pick' });
    if (opts.empty) g1.append(el('button', { onclick: () => { closeDialog(d); cb(''); } }, el('span', { style: 'font-size:30px' }, '✕'), 'Vacío'));
    mine.filter(f).forEach(x => g1.append(el('button', { onclick: () => { closeDialog(d); cb(x.id); } }, x.img ? el('img', { class: 'pix', src: x.img }) : el('span', { class: 'vchip' }, '?'), x.name)));
    vanilla.filter(f).forEach(x => g2.append(el('button', { onclick: () => { closeDialog(d); cb(x.id); } }, el('span', { class: 'vchip' }, x.name.split(' ')[0]), x.name)));
    box.append(el('h3', {}, 'De tu mod'), g1);
    if (vanilla.length) box.append(el('h3', {}, 'De Minecraft'), g2);
    if (/^[a-z0-9_]+:[a-z0-9_/]+$/.test(s)) box.append(el('div', { class: 'row' }, el('button', { class: 'jb', onclick: () => { closeDialog(d); cb(s); } }, 'Usar "' + s + '"')));
  };
  q.oninput = draw; d.body.append(q, box); draw(); q.focus();
}
function itemSlot(id, onPick, onlyBlocks) { return el('div', { class: 'slot', title: nameOf(id), onclick: () => pickItem(onPick, { onlyBlocks }) }, ...slotContent(id)); }

// ---------- página: Recetas ----------
const RTYPE = [['shaped', 'Mesa (con forma)'], ['shapeless', 'Mesa (sin forma)'], ['smelting', 'Horno'], ['blasting', 'Alto horno'], ['smoking', 'Ahumador'], ['campfire_cooking', 'Fogata'], ['stonecutting', 'Cortapiedras']];
function pageRecipes(main) {
  const list = el('div', {});
  P.recipes.forEach((r, i) => list.append(recipeEl(r, i)));
  main.append(el('div', { class: 'panel' }, el('h2', {}, 'Recetas'),
    el('p', { class: 'note' }, 'Toca una casilla para poner un ítem. En "Mesa (con forma)" importa dónde pones cada cosa; en "sin forma" no.'),
    el('div', { class: 'row' }, ...RTYPE.map(([t, n]) => el('button', { class: 'jb white', onclick: () => { P.recipes.push({ id: 'receta_' + (P.recipes.length + 1), type: t, grid: Array(9).fill(''), result: (P.items[0] || P.blocks[0] || {}).id || '', count: 1, xp: 0.5 }); changed(); renderEditor(); } }, '＋ ' + n))),
    P.recipes.length ? list : el('p', { class: 'note' }, 'Sin recetas todavía.')));
}
function recipeEl(r, i) {
  const cook = ['smelting', 'blasting', 'smoking', 'campfire_cooking', 'stonecutting'].includes(r.type);
  const redraw = () => { changed(); renderEditor(); };
  const left = cook
    ? el('div', { class: 'slot big', onclick: () => pickItem((v) => { r.input = v; redraw(); }) }, ...slotContent(r.input))
    : el('div', { class: 'g3' }, ...Array.from({ length: 9 }, (_, k) => el('div', { class: 'slot', onclick: () => pickItem((v) => { r.grid[k] = v; redraw(); }, { empty: true }) }, ...slotContent((r.grid || [])[k]))));
  const res = el('div', { class: 'slot big', onclick: () => pickItem((v) => { r.result = v; redraw(); }) }, ...slotContent(r.result), r.count > 1 ? el('span', { class: 'cnt' }, r.count) : null);
  return el('div', { class: 'panel', style: 'box-shadow:none;background:#f7f7f7' },
    el('div', { class: 'row' }, sel(r, 'type', RTYPE, 'shaped', redraw), el('span', { class: 'note' }, 'nombre:'), txt(r, 'id', { mono: true, filter: (v) => v.toLowerCase().replace(/[^a-z0-9_]/g, '') }),
      el('button', { class: 'jb red', style: 'margin-left:auto', onclick: () => { P.recipes.splice(i, 1); redraw(); } }, '🗑')),
    el('div', { class: 'craft' }, left, el('span', { class: 'arrow' }, cook ? '🔥➜' : '➜'), res,
      el('div', {}, r.type === 'smelting' || r.type === 'blasting' || r.type === 'smoking' || r.type === 'campfire_cooking' ? [field('Experiencia', num(r, 'xp', 0.5, 0, 100, 0.1)), field('Tiempo (ticks)', num(r, 'time', r.type === 'smelting' ? 200 : 100, 1, 10000), '20 ticks = 1 segundo')] : field('Cantidad', num(r, 'count', 1, 1, 64)))));
}

// ---------- página: Pestaña ----------
function pageTab(main) {
  const t = P.tab = P.tab || { enabled: true };
  const opts = [['', '(el primero)']].concat(P.blocks.concat(P.items).map(x => [x.id, x.name || x.id]));
  main.append(el('div', { class: 'panel' }, el('h2', {}, 'Pestaña del modo creativo'),
    field('', check(t, 'enabled', 'Poner todo el mod en una pestaña propia', () => renderEditor())),
    t.enabled !== false ? [field('Nombre de la pestaña', txt(t, 'name', { ph: P.mod.name })), field('Ícono', sel(t, 'icon', opts, '', () => renderEditor())),
      el('div', { class: 'row' }, ...P.blocks.concat(P.items).slice(0, 40).map(x => el('img', { class: 'pix', src: texOf(P, x), style: 'width:32px;height:32px;border:2px solid #000;border-radius:4px;background:#8b8b8b', title: x.name })))] : el('p', { class: 'note' }, 'Sin pestaña propia: tus cosas se encuentran buscándolas en el inventario creativo.')));
}

// ---------- página: Exportar ----------
function pageExport(main) {
  const v = ForjaModGen.validate(P);
  const f = Store.forge();
  main.append(el('div', { class: 'panel' }, el('h2', {}, 'Crear el mod'),
    !f ? el('div', { class: 'warn' }, 'Aún no elegiste el jar de Forge (pantalla de inicio). Se usará Minecraft ' + P.target.mc + ' / Forge ' + P.target.forge + '.') : null,
    ...v.errs.map(e => el('div', { class: 'err' }, '✗ ' + e)), ...v.warn.map(e => el('div', { class: 'warn' }, '⚠ ' + e)),
    !v.errs.length ? el('div', { class: 'ok' }, `✔ Todo listo: ${P.blocks.length} bloques, ${P.items.length} ítems, ${(P.mobs || []).length} mobs, ${P.recipes.length} recetas. Para Minecraft ${P.target.mc} con Forge ${P.target.forge}+.`) : null,
    el('div', { class: 'row' },
      el('button', { class: 'jb big', disabled: v.errs.length > 0, onclick: () => exportJar(false) }, '⬇ Crear ' + P.mod.id + '-' + (P.mod.version || '1.0.0') + '.jar'),
      NATIVE ? el('button', { class: 'jb big blue', disabled: v.errs.length > 0, onclick: () => exportJar(true) }, '▶ Instalar en .minecraft/mods') : null,
      el('button', { class: 'jb white', onclick: () => download(P.mod.id + '.forjamod', JSON.stringify(P), 'application/json') }, '💾 Guardar proyecto como archivo')),
    el('h3', {}, 'Cómo probarlo'),
    el('ol', {}, el('li', {}, 'Abre el launcher con el perfil de Forge ' + P.target.mc + ' (el mismo del jar que elegiste).'), el('li', {}, 'Copia el .jar en la carpeta ', el('span', { class: 'mono' }, '.minecraft/mods'), '.'), el('li', {}, 'Entra a un mundo nuevo (los minerales solo aparecen en chunks nuevos).'), el('li', {}, 'Busca tus cosas en la pestaña "' + (P.tab.name || P.mod.name) + '" del creativo.')),
    el('p', { class: 'note' }, 'El mismo jar funciona en un servidor Forge: ponlo en su carpeta mods y también en la de cada jugador.')));
}
async function exportJar(install) {
  const v = ForjaModGen.validate(P);
  if (v.errs.length) { TAB = 'export'; renderEditor(); toast('Hay cosas por arreglar'); return; }
  try {
    const { jar } = await ForjaModGen.buildMod(P);
    const name = P.mod.id + '-' + (P.mod.version || '1.0.0') + '.jar';
    if (install && NATIVE) { const r = await NATIVE.installJar(name, jar); toast(r ? 'Instalado en ' + r : 'No se instaló'); }
    else if (NATIVE && NATIVE.saveJar) { const r = await NATIVE.saveJar(name, jar); if (r) toast('Guardado: ' + r); }
    else { download(name, jar, 'application/java-archive'); toast('¡Mod creado! Ponlo en .minecraft/mods'); }
    Store.save(P);
  } catch (e) { alert('No se pudo crear el mod:\n' + e.message); }
}

renderHome();
