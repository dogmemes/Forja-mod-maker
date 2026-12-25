// Forja Mod Maker — página de Mobs y el editor de programación con bloques
'use strict';

const BASES_UI = [['zombie', 'Zombi', '🧟'], ['skeleton', 'Esqueleto', '💀'], ['creeper', 'Creeper', '💥'], ['spider', 'Araña', '🕷️'], ['cow', 'Vaca', '🐄'], ['pig', 'Cerdo', '🐖'], ['chicken', 'Pollo', '🐔'], ['sheep', 'Oveja', '🐑']];
const EVENTS_UI = [['tick', 'Siempre (cada tick)', '🔁'], ['every', 'Cada cierto tiempo', '⏱️'], ['hurt', 'Al recibir daño', '💢'], ['attack', 'Al atacar', '⚔️'], ['interact', 'Al hacerle clic', '👆'], ['death', 'Al morir', '☠️']];
const EFFECTS = [['speed', 'Velocidad'], ['slowness', 'Lentitud'], ['haste', 'Prisa minera'], ['strength', 'Fuerza'], ['instant_health', 'Curación instantánea'], ['instant_damage', 'Daño instantáneo'], ['jump_boost', 'Salto'], ['regeneration', 'Regeneración'], ['resistance', 'Resistencia'], ['fire_resistance', 'Resistencia al fuego'], ['water_breathing', 'Respirar bajo el agua'], ['invisibility', 'Invisibilidad'], ['blindness', 'Ceguera'], ['night_vision', 'Visión nocturna'], ['hunger', 'Hambre'], ['weakness', 'Debilidad'], ['poison', 'Veneno'], ['wither', 'Wither'], ['glowing', 'Brillo'], ['levitation', 'Levitación'], ['slow_falling', 'Caída lenta'], ['darkness', 'Oscuridad']].map(([k, n]) => ['minecraft:' + k, n]);
const SOUNDS = [['entity.generic.explode', 'Explosión'], ['entity.enderman.teleport', 'Teletransporte'], ['entity.zombie.ambient', 'Zombi'], ['entity.creeper.primed', 'Creeper a punto'], ['entity.lightning_bolt.thunder', 'Trueno'], ['entity.player.levelup', 'Subir de nivel'], ['entity.experience_orb.pickup', 'Experiencia'], ['block.note_block.pling', 'Nota (pling)'], ['block.anvil.land', 'Yunque'], ['entity.wolf.howl', 'Aullido'], ['entity.ghast.scream', 'Grito de ghast'], ['entity.villager.no', 'Aldeano: no'], ['entity.cat.ambient', 'Gato'], ['entity.cow.ambient', 'Vaca'], ['entity.wither.spawn', 'Wither aparece'], ['entity.ender_dragon.growl', 'Dragón'], ['entity.firework_rocket.launch', 'Cohete']].map(([k, n]) => ['minecraft:' + k, n]);
const VANILLA_MOBS = [['zombie', 'Zombi'], ['skeleton', 'Esqueleto'], ['creeper', 'Creeper'], ['spider', 'Araña'], ['cave_spider', 'Araña de cueva'], ['slime', 'Slime'], ['silverfish', 'Lepisma'], ['bat', 'Murciélago'], ['blaze', 'Blaze'], ['enderman', 'Enderman'], ['witch', 'Bruja'], ['vex', 'Vex'], ['phantom', 'Phantom'], ['wolf', 'Lobo'], ['iron_golem', 'Gólem de hierro'], ['villager', 'Aldeano'], ['cow', 'Vaca'], ['pig', 'Cerdo'], ['chicken', 'Pollo'], ['sheep', 'Oveja'], ['tnt', 'TNT encendida'], ['experience_bottle', 'Botella de experiencia']].map(([k, n]) => ['minecraft:' + k, n]);

// ---------- página ----------
function pageMobs(main) {
  P.mobs = P.mobs || [];
  if (SEL && SEL.kind === 'mob' && P.mobs[SEL.idx]) return editMob(main, P.mobs[SEL.idx], SEL.idx);
  const g = el('div', { class: 'grid' });
  P.mobs.forEach((m, i) => g.append(el('div', { class: 'card', onclick: () => { SEL = { kind: 'mob', idx: i }; renderEditor(); } },
    el('span', { class: 'tag' }, (BASES_UI.find(b => b[0] === m.base) || BASES_UI[0])[1].toUpperCase()),
    m.texture && P.textures[m.texture] ? el('img', { class: 'icon64 pix', src: P.textures[m.texture], style: 'object-fit:contain;background:#c6c6c6' }) : el('div', { class: 'icon64', style: 'display:inline-flex;align-items:center;justify-content:center;font-size:38px;background:#c6c6c6' }, (BASES_UI.find(b => b[0] === m.base) || BASES_UI[0])[2]),
    el('b', {}, m.name || m.id), el('small', {}, m.id))));
  main.append(el('div', { class: 'panel' }, el('h2', {}, 'Mobs'),
    el('p', { class: 'note' }, 'Cada mob se basa en uno de Minecraft: hereda cómo camina, cómo ataca y su forma. Tú le cambias la vida, el daño, la velocidad, el tamaño, la textura, dónde aparece, qué suelta… y lo puedes programar con bloques.'),
    el('div', { class: 'row' }, ...BASES_UI.map(([k, n, ic]) => el('button', { class: 'jb white', onclick: () => {
      const nm = prompt('Nombre del mob', n + ' nuevo'); if (!nm) return;
      const B = ForjaMobGen.BASES[k];
      P.mobs.push({ id: uniqueId(nm), name: nm.trim(), base: k, texture: '', health: B.health, damage: B.damage || undefined, speed: B.speed, scale: 1, vars: [],
        egg: { enabled: true, c1: '#3d7bff', c2: '#ffd23d' }, spawn: { enabled: false, dimension: 'overworld', weight: 20, min: 1, max: 3 }, drops: { mode: 'base', list: [] },
        events: { tick: [], every: [], hurt: [], attack: [], interact: [], death: [] } });
      SEL = { kind: 'mob', idx: P.mobs.length - 1 }; changed(); renderEditor(); } }, ic + ' ' + n))), g));
  if (!P.mobs.length) g.append(el('p', { class: 'note' }, 'Elige arriba en qué mob de Minecraft se basa el tuyo.'));
}

function editMob(main, m, i) {
  const B = ForjaMobGen.BASES[m.base] || ForjaMobGen.BASES.zombie;
  m.events = m.events || {}; m.vars = m.vars || []; m.egg = m.egg || {}; m.egg.enabled = m.egg.enabled !== false; m.spawn = m.spawn || {}; m.drops = m.drops || { mode: 'base', list: [] };
  const T = P.textures;
  const setTex = (u) => { const k = m.texture && T[m.texture] !== undefined ? m.texture : uid(); T[k] = u; m.texture = k; changed(); renderEditor(); };
  const prev = m.texture && T[m.texture] ? el('img', { class: 'pix', src: T[m.texture], style: `width:192px;height:${192 * B.tex[1] / B.tex[0]}px;border:2px solid #000;border-radius:6px;background:#c6c6c6` }) : el('div', { style: 'font-size:90px;line-height:1.2' }, (BASES_UI.find(b => b[0] === m.base) || BASES_UI[0])[2]);
  const drops = m.drops;
  main.append(el('div', { class: 'panel' },
    el('div', { class: 'row' }, el('button', { class: 'jb white', onclick: () => { SEL = null; renderEditor(); } }, '← Mobs'), el('h2', { style: 'margin:0' }, m.name || m.id)),
    el('div', { class: 'ed' },
      el('div', { class: 'prev' }, prev,
        el('p', { class: 'note' }, m.texture ? `Textura propia (${B.tex[0]}×${B.tex[1]}, con el mismo orden que la del ${B.name.toLowerCase()} de Minecraft)` : 'Se ve como el ' + B.name.toLowerCase() + ' de Minecraft.'),
        el('div', { class: 'row', style: 'justify-content:center' },
          el('button', { class: 'jb white', onclick: () => openPixelEditor(T[m.texture], { title: 'Textura de ' + (m.name || m.id), w: B.tex[0], h: B.tex[1], mobBase: m.base, help: 'La textura de un mob es como una caja desarmada: cada parte del cuerpo va en su lugar. Lo más fácil es abrir la textura original del ' + B.name.toLowerCase() + ' (en el .jar de Minecraft, carpeta assets/minecraft/textures/entity), pintarla y subirla aquí.' }, setTex) }, '✏️ Pintar'),
          el('button', { class: 'jb white', onclick: () => pickImage((img) => { const c = document.createElement('canvas'); c.width = B.tex[0]; c.height = B.tex[1]; const x = c.getContext('2d'); x.imageSmoothingEnabled = false; x.drawImage(img, 0, 0, B.tex[0], B.tex[1]); setTex(c.toDataURL('image/png')); }) }, '📁 PNG')),
        m.texture ? el('button', { class: 'jb white', onclick: () => { m.texture = ''; changed(); renderEditor(); } }, 'Usar la original') : null),
      el('div', {},
        field('Nombre', txt(m, 'name')),
        field('ID', txt(m, 'id', { mono: true, filter: (v) => v.toLowerCase().replace(/[^a-z0-9_]/g, '') })),
        field('Basado en', seg(m, 'base', BASES_UI.map(([k, n]) => [k, n]), 'zombie', () => renderEditor())),
        el('h3', {}, 'Estadísticas'),
        field('Vida', range(m, 'health', B.health, 1, 300, 1, (v) => v + ' (' + (v / 2) + ' ❤)')),
        field('Daño al atacar', range(m, 'damage', B.damage || 0, 0, 50, 0.5), B.animal || m.base === 'creeper' ? 'este mob no ataca con golpes' : ''),
        field('Velocidad', range(m, 'speed', B.speed, 0.05, 0.6, 0.01)),
        field('Armadura', range(m, 'armor', 0, 0, 30, 1)),
        field('Distancia para seguirte', range(m, 'follow', 16, 4, 64, 1, (v) => v + ' bloques')),
        field('Resistencia al empuje', range(m, 'knockback', 0, 0, 1, 0.1)),
        field('Tamaño', range(m, 'scale', 1, 0.3, 5, 0.1, (v) => '×' + v)),
        el('h3', {}, 'Huevo para hacerlo aparecer'),
        field('', check(m.egg, 'enabled', 'Tener huevo en el creativo', () => renderEditor())),
        m.egg.enabled !== false ? field('Colores', el('span', {}, el('input', { type: 'color', value: m.egg.c1 || '#3d7bff', oninput: (e) => { m.egg.c1 = e.target.value; changed(); } }), ' ', el('input', { type: 'color', value: m.egg.c2 || '#ffd23d', oninput: (e) => { m.egg.c2 = e.target.value; changed(); } }))) : null,
        el('h3', {}, 'Aparece solo en el mundo'),
        field('', check(m.spawn, 'enabled', B.animal ? 'Aparece en el pasto, como los animales' : 'Aparece en lugares oscuros, como los monstruos', () => renderEditor())),
        m.spawn.enabled ? el('div', { class: 'sub' },
          field('Dónde', seg(m.spawn, 'dimension', [['overworld', 'Mundo normal'], ['nether', 'Nether'], ['end', 'End']], 'overworld')),
          field('Qué tan seguido', range(m.spawn, 'weight', 20, 1, 100, 1), 'zombi 100 · vaca 8 · enderman 10'),
          field('En grupos de', el('span', {}, num(m.spawn, 'min', 1, 1, 16), ' a ', num(m.spawn, 'max', 3, 1, 16)))) : null,
        el('h3', {}, 'Qué suelta al morir'),
        field('Suelta', seg(drops, 'mode', [['base', 'Lo mismo que el ' + B.name.toLowerCase()], ['list', 'Lo que yo elija']], 'base', () => renderEditor())),
        drops.mode === 'list' ? el('div', { class: 'sub' }, ...(drops.list = drops.list || []).map((d, k) => el('div', { class: 'row' },
          itemSlot(d.item, (v) => { d.item = v; changed(); renderEditor(); }), el('span', {}, 'de ', num(d, 'min', 0, 0, 64), ' a ', num(d, 'max', 1, 1, 64), ' · prob. ', num(d, 'chance', 100, 1, 100), '%'),
          el('button', { class: 'jb red', onclick: () => { drops.list.splice(k, 1); changed(); renderEditor(); } }, '🗑'))),
          el('button', { class: 'jb white', onclick: () => { drops.list.push({ item: (P.items[0] || {}).id || 'minecraft:bone', min: 0, max: 2, chance: 100 }); changed(); renderEditor(); } }, '＋ Agregar')) : null,
        el('div', { class: 'row', style: 'margin-top:22px' },
          el('button', { class: 'jb yellow', onclick: () => { const c = JSON.parse(JSON.stringify(m)); c.id = uniqueId(m.id + '_copia'); c.name = m.name + ' (copia)'; P.mobs.push(c); SEL = { kind: 'mob', idx: P.mobs.length - 1 }; changed(); renderEditor(); } }, '⧉ Duplicar'),
          el('button', { class: 'jb red', onclick: () => { if (confirm('¿Borrar ' + (m.name || m.id) + '?')) { P.mobs.splice(i, 1); SEL = null; changed(); renderEditor(); } } }, '🗑 Borrar mob'))))));
  main.append(programPanel(m));
}

// ================= programación =================
let EV_TAB = 'every';
function programPanel(m) {
  const evs = m.events;
  const tabs = el('div', { class: 'seg', style: 'margin-bottom:12px' }, ...EVENTS_UI.map(([k, n, ic]) => {
    const cnt = k === 'every' ? (evs.every || []).reduce((s, e) => s + countB(e.list), 0) : countB(evs[k]);
    return el('button', { class: EV_TAB === k ? 'on' : '', onclick: () => { EV_TAB = k; renderEditor(); } }, ic + ' ' + n + (cnt ? ' (' + cnt + ')' : ''));
  }));
  const body = el('div', {});
  if (EV_TAB === 'every') {
    evs.every = evs.every || [];
    evs.every.forEach((e, k) => body.append(el('div', { class: 'bev' },
      el('div', { class: 'bevh' }, '⏱️ Cada ', el('input', { type: 'number', value: e.n || 20, min: 1, max: 72000, style: 'width:80px', oninput: (ev) => { e.n = Math.max(1, +ev.target.value | 0); changed(); } }), ' ticks ', el('span', { class: 'note', style: 'color:#ddd' }, '(20 ticks = 1 segundo)'),
        el('button', { class: 'bx', onclick: () => { evs.every.splice(k, 1); changed(); renderEditor(); } }, '✕')),
      blockList(e.list = e.list || [], m))));
    body.append(el('button', { class: 'jb white', onclick: () => { evs.every.push({ n: 20, list: [] }); changed(); renderEditor(); } }, '＋ Otro "cada cierto tiempo"'));
  } else {
    evs[EV_TAB] = evs[EV_TAB] || [];
    const ev = EVENTS_UI.find(x => x[0] === EV_TAB);
    body.append(el('div', { class: 'bev' }, el('div', { class: 'bevh' }, ev[2] + ' ' + ev[1]), blockList(evs[EV_TAB], m)));
  }
  // variables
  const vars = el('div', { class: 'row' }, el('b', {}, 'Variables del mob:'), ...m.vars.map((v, k) => el('span', { class: 'chip', style: 'background:#ff8a3d;color:#000;border-color:#000' }, v, el('button', { style: 'background:none;border:0;cursor:pointer', onclick: () => { m.vars.splice(k, 1); changed(); renderEditor(); } }, '✕'))),
    el('button', { class: 'jb white', onclick: () => { const n = prompt('Nombre de la variable (sin espacios ni tildes)', 'contador'); if (!n) return; const v = n.trim().replace(/[^A-Za-z0-9_]/g, '_'); if (v && !m.vars.includes(v)) m.vars.push(v); changed(); renderEditor(); } }, '＋ Variable'));
  return el('div', { class: 'panel' }, el('h2', {}, '🧩 Programación'),
    el('p', { class: 'note' }, 'Arma lo que hace tu mob con bloques. Se ejecutan en el servidor, en el momento que eliges arriba. En los textos puedes usar {x} {y} {z} {vida} {vidamax} {dist} y tus variables, como {contador}.'),
    vars, tabs, body);
}
function countB(l) { return (l || []).reduce((n, s) => n + 1 + countB(s.then) + countB(s.else) + countB(s.body), 0); }

// ---- bloques ----
const BLOCK_DEFS = [
  { cat: 'Control', col: '#ffb000', items: [['if', 'Si … entonces'], ['repeat', 'Repetir']] },
  { cat: 'Mensajes y sonido', col: '#8a3dff', items: [['say', 'Decir'], ['sound', 'Sonido']] },
  { cat: 'Movimiento', col: '#3d7bff', items: [['jump', 'Saltar'], ['push', 'Empujar'], ['tp', 'Teletransportar']] },
  { cat: 'Vida y efectos', col: '#e0303a', items: [['heal', 'Curar'], ['effect', 'Efecto'], ['fire', 'Prender fuego']] },
  { cat: 'Mundo', col: '#2e9c3a', items: [['explode', 'Explotar'], ['lightning', 'Rayo'], ['summon', 'Invocar mob'], ['drop', 'Soltar ítem']] },
  { cat: 'Variables', col: '#ff8a3d', items: [['set', 'Cambiar variable']] },
  { cat: 'Fin', col: '#555', items: [['remove', 'Desaparecer'], ['kill', 'Morir']] }
];
const colOf = (t) => (BLOCK_DEFS.find(d => d.items.some(x => x[0] === t)) || BLOCK_DEFS[0]).col;
function newBlock(t, m) {
  switch (t) {
    case 'if': return { t, cond: { k: 'cmp', op: '<', a: { k: 'health' }, b: { k: 'num', v: 10 } }, then: [], else: [] };
    case 'repeat': return { t, n: { k: 'num', v: 3 }, body: [] };
    case 'say': return { t, text: '¡Hola! Estoy en {x}, {y}, {z}', to: 'nearest', r: 16 };
    case 'sound': return { t, sound: 'minecraft:entity.enderman.teleport', vol: 1, pitch: 1 };
    case 'jump': return { t, v: { k: 'num', v: 0.6 } };
    case 'push': return { t, x: { k: 'num', v: 0 }, y: { k: 'num', v: 0.5 }, z: { k: 'num', v: 0 } };
    case 'tp': return { t, rel: true, x: { k: 'num', v: 0 }, y: { k: 'num', v: 5 }, z: { k: 'num', v: 0 } };
    case 'heal': return { t, v: { k: 'num', v: 4 } };
    case 'effect': return { t, who: 'self', effect: 'minecraft:speed', secs: { k: 'num', v: 10 }, level: 1 };
    case 'fire': return { t, who: 'target', secs: 5 };
    case 'explode': return { t, power: { k: 'num', v: 3 }, blocks: false };
    case 'lightning': return { t, at: 'self' };
    case 'summon': return { t, entity: 'minecraft:zombie', count: 1, at: 'self' };
    case 'drop': return { t, item: (P.items[0] || {}).id || 'minecraft:diamond', count: 1 };
    case 'set': return { t, var: m.vars[0] || 'contador', op: '+=', v: { k: 'num', v: 1 } };
    default: return { t };
  }
}
function blockList(list, m) {
  const box = el('div', { class: 'blist' });
  list.forEach((s, k) => box.append(blockEl(s, list, k, m)));
  box.append(el('button', { class: 'badd', onclick: (e) => blockMenu(e.currentTarget, (t) => { list.push(newBlock(t, m)); changed(); renderEditor(); }) }, '＋ bloque'));
  return box;
}
function blockMenu(anchor, cb) {
  const d = openDialog('Elige un bloque');
  d.body.append(...BLOCK_DEFS.map(def => el('div', {}, el('h3', {}, def.cat), el('div', { class: 'row' }, ...def.items.map(([t, n]) => el('button', { class: 'blk-pick', style: '--c:' + def.col, onclick: () => { closeDialog(d); cb(t); } }, n))))));
}
function blockEl(s, list, k, m) {
  const redraw = () => { changed(); renderEditor(); };
  const W = (t) => el('span', { class: 'bw' }, t);
  const line = el('div', { class: 'bl' });
  const blk = el('div', { class: 'blk', style: '--c:' + colOf(s.t) }, line);
  const tools = el('span', { class: 'btools' },
    el('button', { title: 'Subir', onclick: () => { if (k > 0) { list.splice(k - 1, 0, list.splice(k, 1)[0]); redraw(); } } }, '▲'),
    el('button', { title: 'Bajar', onclick: () => { if (k < list.length - 1) { list.splice(k + 1, 0, list.splice(k, 1)[0]); redraw(); } } }, '▼'),
    el('button', { title: 'Duplicar', onclick: () => { list.splice(k + 1, 0, JSON.parse(JSON.stringify(s))); redraw(); } }, '⧉'),
    el('button', { title: 'Borrar', onclick: () => { list.splice(k, 1); redraw(); } }, '✕'));
  const whoSel = (key, opts) => sel(s, key, opts || [['self', 'a sí mismo'], ['target', 'a su objetivo'], ['player', 'al jugador más cercano']], (opts || [['self']])[0][0]);
  switch (s.t) {
    case 'if':
      line.append(W('Si'), condEl(s, 'cond', m), W('entonces'));
      blk.append(el('div', { class: 'bin' }, blockList(s.then = s.then || [], m)), el('div', { class: 'bl' }, W('si no')), el('div', { class: 'bin' }, blockList(s.else = s.else || [], m)));
      break;
    case 'repeat': line.append(W('Repetir'), valEl(s, 'n', m), W('veces')); blk.append(el('div', { class: 'bin' }, blockList(s.body = s.body || [], m))); break;
    case 'say': line.append(W('Decir'), el('input', { type: 'text', class: 'btxt', value: s.text || '', oninput: (e) => { s.text = e.target.value; changed(); } }), sel(s, 'to', EV_TAB === 'interact' ? [['player', 'al jugador que hizo clic'], ['nearest', 'al jugador más cercano']] : [['nearest', 'al jugador más cercano']], 'nearest')); break;
    case 'sound': line.append(W('Sonido'), sel(s, 'sound', SOUNDS, SOUNDS[0][0]), W('volumen'), num(s, 'vol', 1, 0, 10, 0.1), W('tono'), num(s, 'pitch', 1, 0.5, 2, 0.1)); break;
    case 'jump': line.append(W('Saltar con fuerza'), valEl(s, 'v', m)); break;
    case 'push': line.append(W('Empujar'), W('x'), valEl(s, 'x', m), W('y'), valEl(s, 'y', m), W('z'), valEl(s, 'z', m)); break;
    case 'tp': line.append(W('Teletransportar'), sel(s, 'rel', [[true, 'moviéndose'], [false, 'a la posición']].map(([v, n]) => [String(v), n]), 'true', null), W('x'), valEl(s, 'x', m), W('y'), valEl(s, 'y', m), W('z'), valEl(s, 'z', m));
      line.querySelector('select').onchange = (e) => { s.rel = e.target.value === 'true'; changed(); }; line.querySelector('select').value = String(s.rel !== false); break;
    case 'heal': line.append(W('Curarse'), valEl(s, 'v', m), W('de vida')); break;
    case 'effect': line.append(W('Dar efecto'), sel(s, 'effect', EFFECTS, EFFECTS[0][0]), W('nivel'), num(s, 'level', 1, 1, 10), W('por'), valEl(s, 'secs', m), W('seg'), whoSel('who')); break;
    case 'fire': line.append(W('Prender fuego'), whoSel('who', [['target', 'a su objetivo'], ['self', 'a sí mismo'], ['player', 'al jugador más cercano']]), W('por'), num(s, 'secs', 5, 1, 60), W('seg')); break;
    case 'explode': line.append(W('Explotar con fuerza'), valEl(s, 'power', m), check(s, 'blocks', 'rompe bloques')); break;
    case 'lightning': line.append(W('Caer un rayo'), sel(s, 'at', [['self', 'sobre sí mismo'], ['target', 'sobre su objetivo']], 'self')); break;
    case 'summon': line.append(W('Invocar'), num(s, 'count', 1, 1, 20), sel(s, 'entity', (P.mobs || []).map(x => [x.id, x.name + ' (tuyo)']).concat(VANILLA_MOBS), 'minecraft:zombie'), sel(s, 'at', [['self', 'aquí'], ['target', 'junto a su objetivo']], 'self')); break;
    case 'drop': line.append(W('Soltar'), num(s, 'count', 1, 1, 64), itemSlot(s.item, (v) => { s.item = v; redraw(); })); break;
    case 'set': line.append(W('Variable'), m.vars.length ? sel(s, 'var', m.vars.map(v => [v, v]), m.vars[0]) : el('span', { class: 'bw', style: 'color:#ffd' }, '(crea una variable arriba)'), sel(s, 'op', [['=', '='], ['+=', '+='], ['-=', '−=']], '+='), valEl(s, 'v', m)); break;
    case 'remove': line.append(W('Desaparecer (sin soltar nada)')); break;
    case 'kill': line.append(W('Morir')); break;
  }
  line.append(tools);
  return blk;
}

// ---- valores (números) ----
const VAL_KINDS = [['num', 'número'], ['x', 'su X'], ['y', 'su Y'], ['z', 'su Z'], ['health', 'su vida'], ['maxHealth', 'su vida máxima'], ['dist', 'distancia al jugador'], ['rand', 'azar 0-100'], ['tick', 'ticks vivo'], ['var', 'variable'], ['op', 'operación…']];
function valEl(obj, key, m) {
  let v = obj[key]; if (v == null || typeof v !== 'object') v = obj[key] = { k: 'num', v: typeof v === 'number' ? v : 0 };
  const box = el('span', { class: 'bval' });
  const kind = el('select', { onchange: (e) => { const k = e.target.value; obj[key] = k === 'num' ? { k, v: 0 } : k === 'var' ? { k, name: m.vars[0] || '' } : k === 'op' ? { k, op: '+', a: v, b: { k: 'num', v: 1 } } : { k }; changed(); renderEditor(); } },
    ...VAL_KINDS.filter(([k]) => k !== 'var' || m.vars.length).map(([k, n]) => el('option', { value: k, selected: v.k === k }, n)));
  if (v.k === 'num') { box.append(el('input', { type: 'number', step: 'any', value: v.v == null ? 0 : v.v, style: 'width:70px', oninput: (e) => { v.v = +e.target.value; changed(); } }), kind); kind.classList.add('mini'); }
  else if (v.k === 'var') box.append(kind, sel(v, 'name', m.vars.map(x => [x, x]), m.vars[0]));
  else if (v.k === 'op') box.append('(', valEl(v, 'a', m), sel(v, 'op', [['+', '+'], ['-', '−'], ['*', '×'], ['/', '÷'], ['%', 'resto']], '+'), valEl(v, 'b', m), ')', kind);
  else box.append(kind);
  return box;
}
// ---- condiciones ----
const COND_KINDS = [['cmp', 'comparar'], ['and', '… y …'], ['or', '… o …'], ['not', 'no …'], ['day', 'es de día'], ['night', 'es de noche'], ['water', 'está en el agua'], ['ground', 'está en el suelo'], ['fire', 'se está quemando'], ['hasTarget', 'tiene a quién atacar'], ['playerNear', 'hay un jugador cerca'], ['chance', 'probabilidad']];
function condEl(obj, key, m) {
  let c = obj[key] = obj[key] || { k: 'cmp', op: '<', a: { k: 'health' }, b: { k: 'num', v: 10 } };
  const box = el('span', { class: 'bcond' });
  const kind = el('select', { onchange: (e) => { const k = e.target.value; obj[key] = k === 'cmp' ? { k, op: '<', a: { k: 'health' }, b: { k: 'num', v: 10 } } : (k === 'and' || k === 'or') ? { k, a: c, b: { k: 'day' } } : k === 'not' ? { k, a: c } : k === 'playerNear' ? { k, r: 8 } : k === 'chance' ? { k, p: 50 } : { k }; changed(); renderEditor(); } },
    ...COND_KINDS.map(([k, n]) => el('option', { value: k, selected: c.k === k }, n)));
  if (c.k === 'cmp') box.append(valEl(c, 'a', m), sel(c, 'op', [['<', '<'], ['<=', '≤'], ['>', '>'], ['>=', '≥'], ['==', '='], ['!=', '≠']], '<'), valEl(c, 'b', m), kind);
  else if (c.k === 'and' || c.k === 'or') box.append('(', condEl(c, 'a', m), el('b', {}, c.k === 'and' ? ' y ' : ' o '), condEl(c, 'b', m), ')', kind);
  else if (c.k === 'not') box.append(el('b', {}, 'no '), '(', condEl(c, 'a', m), ')', kind);
  else if (c.k === 'playerNear') box.append(kind, W2('a menos de'), num(c, 'r', 8, 1, 128), W2('bloques'));
  else if (c.k === 'chance') box.append(kind, num(c, 'p', 50, 1, 100), W2('%'));
  else box.append(kind);
  return box;
}
function W2(t) { return el('span', { class: 'bw' }, t); }
