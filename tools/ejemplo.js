// Proyecto de ejemplo con todas las opciones (lo usa tools/verificar.js y la plantilla "Ejemplo" de la app)
'use strict';
// textura 1x1 png (gris) solo para la prueba
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkaGj4DwAEhgGAvTsW2QAAAABJRU5ErkJggg==';
module.exports = {
  format: 1,
  mod: { id: 'rubies', name: 'Rubíes de Forja', version: '1.0.0', author: 'alias', description: 'Rubíes, comida y herramientas.' },
  target: { mc: '1.20.1', forge: '47.3.0' },
  tab: { enabled: true, name: 'Rubíes', icon: 'rubi' },
  textures: { t: PNG },
  blocks: [
    { id: 'mena_de_rubi', name: 'Mena de rubí', texture: 't', hardness: 3, resistance: 3, sound: 'STONE', mapColor: 'STONE', tool: 'pickaxe', toolLevel: 'iron', requiresTool: true,
      drop: { item: 'rubi', min: 1, max: 2, fortune: true, silkTouchSelf: true }, ore: { enabled: true, size: 6, perChunk: 7, minY: -60, maxY: 30 } },
    { id: 'bloque_de_rubi', name: 'Bloque de rubí', texture: 't', hardness: 5, resistance: 6, sound: 'METAL', mapColor: 'COLOR_RED', tool: 'pickaxe', toolLevel: 'iron', requiresTool: true, light: 7 },
    { id: 'cristal_rojo', name: 'Cristal rojo', texture: 't', hardness: 0.3, sound: 'GLASS', transparent: true, slippery: true, speed: 1.2, jump: 1.5, item: { rarity: 'RARE', fireResistant: true } }
  ],
  items: [
    { id: 'rubi', name: 'Rubí', texture: 't', kind: 'basic', rarity: 'UNCOMMON' },
    { id: 'pastel_de_rubi', name: 'Pastel de rubí', texture: 't', kind: 'food', stack: 16, food: { nutrition: 8, saturation: 0.8, alwaysEat: true, fast: true, meat: false } },
    { id: 'espada_de_rubi', name: 'Espada de rubí', texture: 't', kind: 'sword', tier: 'DIAMOND', damage: 4, speed: -2.2 },
    { id: 'pico_de_rubi', name: 'Pico de rubí', texture: 't', kind: 'pickaxe', tier: 'DIAMOND' },
    { id: 'hacha_de_rubi', name: 'Hacha de rubí', texture: 't', kind: 'axe', tier: 'DIAMOND' },
    { id: 'pala_de_rubi', name: 'Pala de rubí', texture: 't', kind: 'shovel', tier: 'IRON' },
    { id: 'azada_de_rubi', name: 'Azada de rubí', texture: 't', kind: 'hoe', tier: 'IRON' },
    { id: 'casco_de_rubi', name: 'Casco de rubí', texture: 't', kind: 'helmet', armorMaterial: 'DIAMOND' },
    { id: 'pechera_de_rubi', name: 'Pechera de rubí', texture: 't', kind: 'chestplate', armorMaterial: 'DIAMOND', fireResistant: true, rarity: 'EPIC' },
    { id: 'baston', name: 'Bastón', texture: 't', kind: 'basic', stack: 1, durability: 100 }
  ],
  recipes: [
    { id: 'bloque_de_rubi', type: 'shaped', grid: ['rubi', 'rubi', 'rubi', 'rubi', 'rubi', 'rubi', 'rubi', 'rubi', 'rubi'], result: 'bloque_de_rubi', count: 1 },
    { id: 'rubi_de_bloque', type: 'shapeless', grid: ['bloque_de_rubi'], result: 'rubi', count: 9 },
    { id: 'espada', type: 'shaped', grid: ['', 'rubi', '', '', 'rubi', '', '', 'minecraft:stick', ''], result: 'espada_de_rubi' },
    { id: 'rubi_horno', type: 'smelting', input: 'mena_de_rubi', result: 'rubi', xp: 1, time: 200 }
  ]
};
// mobs de ejemplo con programación
module.exports.mobs = [
  { id: 'zombi_de_rubi', name: 'Zombi de rubí', base: 'zombie', texture: 't', health: 30, damage: 5, speed: 0.28, armor: 4, scale: 1.3, vars: ['enojo'],
    egg: { c1: '#e0303a', c2: '#333333' }, spawn: { enabled: true, weight: 30, min: 1, max: 3 }, drops: { list: [{ item: 'rubi', min: 0, max: 2, chance: 60 }] },
    events: {
      tick: [{ t: 'if', cond: { k: 'and', a: { k: 'cmp', op: '<', a: { k: 'health' }, b: { k: 'num', v: 10 } }, b: { k: 'night' } }, then: [{ t: 'heal', v: 1 }], else: [] }],
      every: [{ n: 20, list: [
        { t: 'if', cond: { k: 'cmp', op: '<', a: { k: 'dist' }, b: { k: 'num', v: 6 } }, then: [{ t: 'say', text: 'Estoy en {x}, {y}, {z} con {vida} de vida (a {dist} bloques). Enojo: {enojo}' }, { t: 'set', var: 'enojo', op: '+=', v: { k: 'num', v: 1 } }], else: [{ t: 'jump', v: 0.5 }] },
        { t: 'if', cond: { k: 'or', a: { k: 'cmp', op: '>=', a: { k: 'var', name: 'enojo' }, b: { k: 'num', v: 3 } }, b: { k: 'not', a: { k: 'ground' } } }, then: [{ t: 'effect', who: 'self', effect: 'minecraft:speed', secs: 5, level: 2 }, { t: 'set', var: 'enojo', op: '=', v: { k: 'num', v: 0 } }] }
      ] }],
      hurt: [{ t: 'if', cond: { k: 'chance', p: 30 }, then: [{ t: 'tp', x: { k: 'op', op: '-', a: { k: 'rand' }, b: { k: 'num', v: 50 } }, y: 0, z: 3 }, { t: 'sound', sound: 'minecraft:entity.enderman.teleport' }] }],
      attack: [{ t: 'effect', who: 'target', effect: 'minecraft:poison', secs: 3, level: 1 }, { t: 'fire', who: 'target', secs: 2 }],
      death: [{ t: 'explode', power: 2, blocks: false }, { t: 'lightning' }, { t: 'summon', entity: 'minecraft:zombie', count: 2 }, { t: 'drop', item: 'rubi', count: 3 }],
      interact: [{ t: 'say', to: 'player', text: '¡No me toques!' }, { t: 'repeat', n: { k: 'num', v: 3 }, body: [{ t: 'jump', v: 0.3 }] }]
    } },
  { id: 'vaca_dorada', name: 'Vaca dorada', base: 'cow', health: 20, speed: 0.25, spawn: { enabled: true, weight: 8 }, drops: { mode: 'base' },
    events: { interact: [{ t: 'drop', item: 'minecraft:gold_nugget' }, { t: 'say', to: 'player', text: 'Muu' }] } },
  { id: 'aranita', name: 'Arañita', base: 'spider', scale: 0.5, health: 6, egg: { enabled: false } }
];
