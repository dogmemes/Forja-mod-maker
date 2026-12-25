// Forja Mod Maker — plantillas de texturas 16x16 (dibujadas a mano en texto) y lista de ítems de Minecraft
'use strict';

// letras: . vacío, k borde oscuro, d oscuro, m medio, l claro, w brillo, s piedra, S piedra oscura, b madera(palo), B madera oscura
const PLANTILLAS = {
  gema: [
    '................', '................', '.....kkkkkk.....', '....kwwllmmk....', '...kwwlllmmmk...', '..kwllllmmmmdk..', '..kllllmmmmddk..', '...kllmmmmddk...',
    '....kllmmddk....', '.....klmmdk.....', '......kmdk......', '.......kk.......', '................', '................', '................', '................'],
  lingote: [
    '................', '................', '................', '................', '.....kkkkkkkk...', '....kwwllllmmk..', '...kwllllllmmdk.', '..kllllllmmmddk.',
    '..kmmmmmmmmdddk.', '..kddddddddddk..', '...kkkkkkkkkk...', '................', '................', '................', '................', '................'],
  polvo: [
    '................', '................', '................', '................', '.......w........', '......lml.......', '....l.mmd..l....', '...lmlmddm.ml...',
    '..lmmmddmdmmd...', '..mmddmdddddm...', '...kddddddddk...', '....kkkkkkkk....', '................', '................', '................', '................'],
  manzana: [
    '................', '.......B........', '.......bk.......', '....kkkbkkk.....', '...kwlllmmmk....', '..kwllllmmmdk...', '..kllllmmmmdk...', '..kllllmmmmdk...',
    '..klllmmmmddk...', '..kllmmmmmddk...', '...klmmmmddk....', '....kmmddddk....', '.....kkkkkk.....', '................', '................', '................'],
  carne: [
    '................', '................', '................', '.....kkkkk......', '....kllmmmkk....', '...kllmmmmmmk...', '..kwlmmmmmmddk..', '..kllmmmmmmddk..',
    '..klmmmmmmmddk.k', '...kmmmmmddkkwk.', '....kkmmddkwwwk.', '......kkkk.kwk..', '...........k....', '................', '................', '................'],
  espada: [
    '.............kkk', '............kwlk', '...........kwlmk', '..........kwlmk.', '.........kwlmk..', '........kwlmk...', '.......kwlmk....', '..kk..kwlmk.....',
    '..kmkkwlmk......', '...kmmlmk.......', '....kbmk........', '...kbkkmk.......', '..kbk..kmk......', '.kbk....kk......', '.kk.............', '................'],
  pico: [
    '................', '....kkkkkkk.....', '...kwllllllkk...', '..kwlkkkkkbllk..', '..kkk....kbkllk.', '........kbk.kmk.', '.......kbk..kmk.', '......kbk....kk.',
    '.....kbk........', '....kbk.........', '...kbk..........', '..kbk...........', '.kbk............', '.kk.............', '................', '................'],
  hacha: [
    '................', '.......kkk......', '......kwllk.....', '.....kwllmmk....', '.....kllmkbk....', '......kmkbk.....', '.......kbk......', '......kbk.......',
    '.....kbk........', '....kbk.........', '...kbk..........', '..kbk...........', '.kbk............', '.kk.............', '................', '................'],
  pala: [
    '................', '...........kkk..', '..........kwlmk.', '.........kwllmk.', '.........kllmdk.', '........kbkmdk..', '.......kbk.kk...', '......kbk.......',
    '.....kbk........', '....kbk.........', '...kbk..........', '..kbk...........', '.kbk............', '.kk.............', '................', '................'],
  azada: [
    '................', '.......kkkkk....', '......kwlllmk...', '......kkkkbmk...', '.........kbkk...', '........kbk.....', '.......kbk......', '......kbk.......',
    '.....kbk........', '....kbk.........', '...kbk..........', '..kbk...........', '.kbk............', '.kk.............', '................', '................'],
  casco: [
    '................', '................', '................', '....kkkkkkkk....', '...kwllllllmk...', '..kwllllllmmdk..', '..kllkkkkkkmdk..', '..klk......kdk..',
    '..kmk......kdk..', '..kkk......kkk..', '................', '................', '................', '................', '................', '................'],
  pechera: [
    '................', '..kkkk....kkkk..', '..kwlk....kmdk..', '..kllkkkkkkmdk..', '..kllllllllmdk..', '...kllllllmdk...', '...kllllllmdk...', '...kllllllmdk...',
    '...kllllllmdk...', '...kllllllmdk...', '...kllllllmdk...', '...kkkkkkkkkk...', '................', '................', '................', '................'],
  palo: [
    '................', '................', '............kk..', '...........kbk..', '..........kbk...', '.........kbk....', '........kbk.....', '.......kbk......',
    '......kbk.......', '.....kbk........', '....kbk.........', '...kbk..........', '...kk...........', '................', '................', '................'],
  mena: [
    'sssSssssssSsssss', 'ssssssSsssssssSs', 'sSsskkssssssssss', 'sssklmkssSssssss', 'ssskmdksssssskks', 'Ssssksssssssklmk', 'sssssssSsssskmdk', 'ssssSsssssssskks',
    'sssssskkssSsssss', 'sssssklmksssssSs', 'Ssssskmdksssssss', 'ssssssksssssssss', 'ssskkssssSsskkss', 'ssklmkssssssklmk', 'sskmdkssSsssskdk', 'sssksssssssssskS'],
  bloque: [
    'wwwwwwwwwwwwwwwl', 'wllllllllllllllm', 'wlmmmmmmmmmmmmlm', 'wlmllllllllllmdm', 'wlmlmmmmmmmmlmdm', 'wlmlmllllllmlmdm', 'wlmlmlmmmmlmlmdm', 'wlmlmlmmmmlmlmdm',
    'wlmlmlmmmmlmlmdm', 'wlmlmlmmmmlmlmdm', 'wlmlmlddddlmlmdm', 'wlmlmmmmmmmmlmdm', 'wlmllllllllllmdm', 'wlmddddddddddddm', 'wlmmmmmmmmmmmmmm', 'lmmmmmmmmmmmmmmd'],
  ladrillos: [
    'mmmmmmmdmmmmmmmd', 'lllllllklllllllk', 'mmmmmmmkmmmmmmmk', 'ddddddddkddddddd', 'mmmdmmmmmmmdmmmm', 'lllklllllllklllll'.slice(0, 16), 'mmmkmmmmmmmkmmmm', 'ddddddddddddkddd',
    'mmmmmmmdmmmmmmmd', 'lllllllklllllllk', 'mmmmmmmkmmmmmmmk', 'dddddddddddddddd', 'mmmdmmmmmmmdmmmm', 'lllkllllllllklll', 'mmmkmmmmmmmkmmmm', 'dddddddddddddddd'],
  cristal: [
    'kkkkkkkkkkkkkkkk', 'k..............k', 'k.w............k', 'k..w...........k', 'k...w..........k', 'k..............k', 'k..............k', 'k..............k',
    'k..............k', 'k..............k', 'k..........w...k', 'k...........w..k', 'k..............k', 'k..............k', 'k..............k', 'kkkkkkkkkkkkkkkk'],
  liso: Array.from({ length: 16 }, (_, y) => Array.from({ length: 16 }, (_, x) => ((x * 7 + y * 13) % 11 === 0 ? 'l' : (x * 5 + y * 3) % 13 === 0 ? 'd' : 'm')).join(''))
};
const PLANTILLA_NOMBRES = { gema: 'Gema', lingote: 'Lingote', polvo: 'Polvo', manzana: 'Fruta', carne: 'Carne', espada: 'Espada', pico: 'Pico', hacha: 'Hacha', pala: 'Pala', azada: 'Azada', casco: 'Casco', pechera: 'Pechera', palo: 'Palo', mena: 'Mena', bloque: 'Bloque', ladrillos: 'Ladrillos', cristal: 'Cristal', liso: 'Liso' };

function hexToRgb(h) { h = h.replace('#', ''); const n = parseInt(h.length === 3 ? h.split('').map(c => c + c).join('') : h, 16); return [n >> 16 & 255, n >> 8 & 255, n & 255]; }
function mix(a, b, t) { return a.map((v, i) => Math.round(v + (b[i] - v) * t)); }
// pinta una plantilla con un color; devuelve ImageData 16x16 (array RGBA)
function plantillaPixels(nombre, color) {
  const rows = PLANTILLAS[nombre] || PLANTILLAS.liso; const c = hexToRgb(color || '#e0303a');
  const pal = { k: mix(c, [0, 0, 0], 0.72), d: mix(c, [0, 0, 0], 0.35), m: c, l: mix(c, [255, 255, 255], 0.3), w: mix(c, [255, 255, 255], 0.65), s: [125, 125, 125], S: [100, 100, 100], b: [137, 103, 57], B: [94, 66, 34] };
  const px = new Uint8ClampedArray(16 * 16 * 4);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const ch = (rows[y] || '')[x] || '.'; const col = pal[ch]; const i = (y * 16 + x) * 4;
    if (col) { px[i] = col[0]; px[i + 1] = col[1]; px[i + 2] = col[2]; px[i + 3] = 255; }
  }
  if (nombre === 'cristal') for (let i = 0; i < px.length; i += 4) if (!px[i + 3]) { const cc = mix(c, [255, 255, 255], 0.5); px[i] = cc[0]; px[i + 1] = cc[1]; px[i + 2] = cc[2]; px[i + 3] = 70; }
  return px;
}
function plantillaPorTipo(kind, isBlock) {
  if (isBlock) return 'bloque';
  return ({ food: 'manzana', sword: 'espada', pickaxe: 'pico', axe: 'hacha', shovel: 'pala', hoe: 'azada', helmet: 'casco', chestplate: 'pechera', leggings: 'pechera', boots: 'casco' })[kind] || 'gema';
}

// ítems y bloques de Minecraft para recetas y botín (id → nombre)
const VANILLA = [
  ['stick', 'Palo'], ['oak_planks', 'Tablones de roble'], ['oak_log', 'Tronco de roble'], ['cobblestone', 'Roca'], ['stone', 'Piedra'], ['deepslate', 'Pizarra profunda'],
  ['iron_ingot', 'Lingote de hierro'], ['gold_ingot', 'Lingote de oro'], ['copper_ingot', 'Lingote de cobre'], ['diamond', 'Diamante'], ['emerald', 'Esmeralda'], ['netherite_ingot', 'Lingote de netherita'],
  ['coal', 'Carbón'], ['redstone', 'Redstone'], ['lapis_lazuli', 'Lapislázuli'], ['quartz', 'Cuarzo'], ['amethyst_shard', 'Fragmento de amatista'], ['glowstone_dust', 'Polvo de piedra luminosa'],
  ['string', 'Cuerda'], ['leather', 'Cuero'], ['feather', 'Pluma'], ['bone', 'Hueso'], ['gunpowder', 'Pólvora'], ['slime_ball', 'Bola de slime'], ['ender_pearl', 'Perla de ender'], ['blaze_rod', 'Vara de blaze'],
  ['sand', 'Arena'], ['gravel', 'Grava'], ['glass', 'Vidrio'], ['dirt', 'Tierra'], ['clay_ball', 'Bola de arcilla'], ['brick', 'Ladrillo'], ['obsidian', 'Obsidiana'], ['wool', 'Lana blanca', 'white_wool'],
  ['wheat', 'Trigo'], ['sugar', 'Azúcar'], ['egg', 'Huevo'], ['milk_bucket', 'Cubo de leche'], ['apple', 'Manzana'], ['carrot', 'Zanahoria'], ['potato', 'Papa'], ['beef', 'Carne cruda'], ['cocoa_beans', 'Semillas de cacao'], ['honey_bottle', 'Botella de miel'],
  ['bucket', 'Cubo'], ['water_bucket', 'Cubo de agua'], ['bowl', 'Cuenco'], ['paper', 'Papel'], ['book', 'Libro'], ['flint', 'Pedernal'], ['iron_nugget', 'Pepita de hierro'], ['gold_nugget', 'Pepita de oro'],
  ['red_dye', 'Tinte rojo'], ['blue_dye', 'Tinte azul'], ['green_dye', 'Tinte verde'], ['yellow_dye', 'Tinte amarillo'], ['black_dye', 'Tinte negro'], ['white_dye', 'Tinte blanco'],
  ['nether_star', 'Estrella del Nether'], ['diamond_block', 'Bloque de diamante'], ['iron_block', 'Bloque de hierro'], ['gold_block', 'Bloque de oro'], ['tnt', 'TNT'], ['torch', 'Antorcha']
].map(([id, name, real]) => ({ id: 'minecraft:' + (real || id), name }));
