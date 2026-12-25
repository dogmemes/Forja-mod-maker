// Forja Mod Maker — arma el .jar del mod (clases + texturas + modelos + recetas + generación de mundo)
'use strict';

(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const { ClassFile, ACC } = node ? require('./classfile.js') : root.ForjaClass;
  const Zip = node ? require('./zip.js') : root.ForjaZip;
  const Map_ = node ? require('./mappings.js') : root.ForjaMappings;
  const { C, L } = Map_;
  const MobGen = node ? require('./mobgen.js') : root.ForjaMobGen;

  const ID_RE = /^[a-z0-9_]+$/;
  const MODID_RE = /^[a-z][a-z0-9_]{1,63}$/;
  const PUB = ACC.PUBLIC, PSF = ACC.PUBLIC | ACC.STATIC | ACC.FINAL, PS = ACC.PUBLIC | ACC.STATIC;

  // ---------- revisión del proyecto ----------
  function validate(p) {
    const errs = [], warn = [];
    const m = p.mod || {};
    if (!MODID_RE.test(m.id || '')) errs.push('El ID del mod debe empezar con letra y usar solo minúsculas, números y _ (ej: mi_mod)');
    if (['minecraft', 'forge', 'java', 'mcp'].includes(m.id)) errs.push('El ID "' + m.id + '" está reservado');
    if (!m.name) errs.push('Ponle un nombre al mod');
    const ids = new Set();
    (p.blocks || []).concat(p.items || []).concat(p.mobs || []).forEach(x => {
      if (!ID_RE.test(x.id || '')) errs.push('"' + (x.name || x.id) + '": el ID solo puede tener minúsculas, números y _');
      else if (ids.has(x.id)) errs.push('El ID "' + x.id + '" está repetido (cada bloque e ítem necesita uno distinto)');
      ids.add(x.id);
    });
    const tbl = Map_.tableFor((p.target || {}).mc || '1.20.1');
    if (!tbl) errs.push('Por ahora Forja Mod Maker hace mods para Minecraft ' + Map_.SUPPORTED.join(', ') + ' con Forge. Tu jar es de ' + p.target.mc + '.');
    (p.mobs || []).forEach(m => { (m.vars || []).forEach(v => { if (!/^[A-Za-z_][A-Za-z0-9_]*$/.test(v)) errs.push('Variable "' + v + '" de ' + (m.name || m.id) + ': usa solo letras sin tilde, números y _'); }); });
    if (!(p.blocks || []).length && !(p.items || []).length && !(p.mobs || []).length) warn.push('El mod no tiene bloques, ítems ni mobs todavía');
    return { errs, warn };
  }

  // ---------- utilidades ----------
  const json = (o) => JSON.stringify(o, null, 2);
  const ref = (modid, x) => !x ? '' : (x.includes(':') ? x : modid + ':' + x);
  function dataUrlBytes(u) {
    const m = /^data:[^;,]*(;base64)?,(.*)$/.exec(u || ''); if (!m) return null;
    if (m[1]) { if (typeof atob === 'function') { const s = atob(m[2]); const b = new Uint8Array(s.length); for (let i = 0; i < s.length; i++) b[i] = s.charCodeAt(i); return b; } return new Uint8Array(Buffer.from(m[2], 'base64')); }
    return new TextEncoder().encode(decodeURIComponent(m[2]));
  }
  function camel(s) { const r = String(s).replace(/[^A-Za-z0-9]+/g, ' ').trim().split(/\s+/).map(w => w[0].toUpperCase() + w.slice(1)).join(''); return /^[A-Za-z]/.test(r) ? r : 'Mod' + r; }
  const TOML = (s) => '"' + String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/"/g, '\\"').replace(/\n/g, '\\n') + '"';

  // ---------- código (bytecode) ----------
  function buildClasses(p) {
    const modid = p.mod.id, T = Map_.tableFor(p.target.mc).m, TS = Map_.tableFor(p.target.mc);
    const pkg = 'forja/mods/' + modid + '/';
    const main = pkg + camel(p.mod.name || modid) + 'Mod';
    const classes = [];
    const RO = L(C.RO), DR = L(C.DR);
    const blocks = p.blocks || [], items = p.items || [];
    const supplier = (name, build) => { const cf = new ClassFile(pkg + name, null, ['java/util/function/Supplier'], PUB | ACC.SUPER | ACC.FINAL); cf.defaultInit(); cf.method(PUB, 'get', '()Ljava/lang/Object;', (c) => { build(c); c.areturn(); }); classes.push(cf); return pkg + name; };
    const newInit = (c, cls) => { c.anew(cls).dup().invokespecial(cls, '<init>', '()V'); };
    const roGet = (c, field, cast) => { c.getstatic(main, field, RO).invokevirtual(C.RO, 'get', '()Ljava/lang/Object;').checkcast(cast); };
    const P = (n) => T['Props.' + n];
    const IP = (n) => T['ItemProps.' + n];

    // Item.Properties con sus opciones
    function itemProps(c, it) {
      newInit(c, C.ItemProps);
      const ipd = '()' + L(C.ItemProps);
      if (it.stack && it.stack !== 64 && !isTool(it)) c.iconst(Math.max(1, Math.min(64, it.stack | 0))).invokevirtual(C.ItemProps, IP('stacksTo'), '(I)' + L(C.ItemProps));
      if (it.fireResistant) c.invokevirtual(C.ItemProps, IP('fireResistant'), ipd);
      if (it.rarity && it.rarity !== 'COMMON') c.getstatic(C.Rarity, it.rarity, L(C.Rarity)).invokevirtual(C.ItemProps, IP('rarity'), '(' + L(C.Rarity) + ')' + L(C.ItemProps));
      if (it.kind === 'food' || (it.food && it.food.enabled)) {
        const f = it.food || {};
        newInit(c, C.FoodB);
        const fb = L(C.FoodB);
        c.iconst(f.nutrition == null ? 4 : f.nutrition | 0).invokevirtual(C.FoodB, T['FoodB.nutrition'], '(I)' + fb);
        c.fconst(f.saturation == null ? 0.3 : +f.saturation).invokevirtual(C.FoodB, T['FoodB.saturationMod'], '(F)' + fb);
        if (f.meat) c.invokevirtual(C.FoodB, T['FoodB.meat'], '()' + fb);
        if (f.alwaysEat) c.invokevirtual(C.FoodB, T['FoodB.alwaysEat'], '()' + fb);
        if (f.fast) c.invokevirtual(C.FoodB, T['FoodB.fast'], '()' + fb);
        c.invokevirtual(C.FoodB, T['FoodB.build'], '()' + L(C.Food));
        c.invokevirtual(C.ItemProps, IP('food'), '(' + L(C.Food) + ')' + L(C.ItemProps));
      }
      if (it.kind === 'basic' && it.durability > 0) c.iconst(it.durability | 0).invokevirtual(C.ItemProps, IP('durability'), '(I)' + L(C.ItemProps));
    }

    // luz: una clase chiquita que implementa ToIntFunction y devuelve siempre el mismo nivel
    function lightFn(i, level) {
      const cf = new ClassFile(pkg + 'Luz' + i, null, ['java/util/function/ToIntFunction'], PUB | ACC.SUPER | ACC.FINAL);
      cf.defaultInit(); cf.method(PUB, 'applyAsInt', '(Ljava/lang/Object;)I', (c) => { c.iconst(level).ireturn(); });
      classes.push(cf); return pkg + 'Luz' + i;
    }

    const fields = [];   // [nombre, para qué]
    const regs = [];     // (c) => registra en <clinit>
    blocks.forEach((b, i) => {
      const sb = supplier('Bloque' + i, (c) => {
        const pd = L(C.Props);
        c.anew(C.Block).dup();
        c.invokestatic(C.Props, P('of'), '()' + pd);
        if (b.mapColor && TS.mapColor[b.mapColor]) c.getstatic(C.MapColor, TS.mapColor[b.mapColor], L(C.MapColor)).invokevirtual(C.Props, P('mapColor'), '(' + L(C.MapColor) + ')' + pd);
        if (b.instabreak) c.invokevirtual(C.Props, P('instabreak'), '()' + pd);
        else c.fconst(+b.hardness || 0).fconst(+(b.resistance == null ? b.hardness : b.resistance) || 0).invokevirtual(C.Props, P('strength2'), '(FF)' + pd);
        const snd = TS.sound[b.sound || 'STONE'] || TS.sound.STONE;
        c.getstatic(C.SoundType, snd, L(C.SoundType)).invokevirtual(C.Props, P('sound'), '(' + L(C.SoundType) + ')' + pd);
        if (b.requiresTool && b.tool && b.tool !== 'none') c.invokevirtual(C.Props, P('requiresCorrectToolForDrops'), '()' + pd);
        if (b.light > 0) { const lf = lightFn(i, Math.min(15, b.light | 0)); c.anew(lf).dup().invokespecial(lf, '<init>', '()V').invokevirtual(C.Props, P('lightLevel'), '(Ljava/util/function/ToIntFunction;)' + pd); }
        if (b.transparent) c.invokevirtual(C.Props, P('noOcclusion'), '()' + pd);
        if (b.noCollision) c.invokevirtual(C.Props, P('noCollission'), '()' + pd);
        if (b.slippery) c.fconst(0.98).invokevirtual(C.Props, P('friction'), '(F)' + pd);
        if (b.speed && b.speed !== 1) c.fconst(+b.speed).invokevirtual(C.Props, P('speedFactor'), '(F)' + pd);
        if (b.jump && b.jump !== 1) c.fconst(+b.jump).invokevirtual(C.Props, P('jumpFactor'), '(F)' + pd);
        if (b.flammable) c.invokevirtual(C.Props, P('ignitedByLava'), '()' + pd);
        c.invokespecial(C.Block, '<init>', '(' + pd + ')V');
      });
      const sbi = supplier('ItemDeBloque' + i, (c) => {
        c.anew(C.BlockItem).dup();
        roGet(c, 'B' + i, C.Block);
        itemProps(c, Object.assign({ kind: 'basic' }, b.item || {}));
        c.invokespecial(C.BlockItem, '<init>', '(' + L(C.Block) + L(C.ItemProps) + ')V');
      });
      fields.push('B' + i, 'BI' + i);
      regs.push((c) => {
        c.getstatic(main, 'BLOCKS', DR).ldc(b.id); newInit(c, sb); c.invokevirtual(C.DR, 'register', '(Ljava/lang/String;Ljava/util/function/Supplier;)' + RO).putstatic(main, 'B' + i, RO);
        c.getstatic(main, 'ITEMS', DR).ldc(b.id); newInit(c, sbi); c.invokevirtual(C.DR, 'register', '(Ljava/lang/String;Ljava/util/function/Supplier;)' + RO).putstatic(main, 'BI' + i, RO);
      });
    });
    items.forEach((it, i) => {
      const si = supplier('Item' + i, (c) => {
        const k = it.kind || 'basic';
        const tier = (c2) => c2.getstatic(C.Tiers, it.tier || 'IRON', L(C.Tiers));
        const pdesc = L(C.ItemProps);
        if (k === 'sword' || k === 'pickaxe' || k === 'hoe') {
          const cls = k === 'sword' ? C.Sword : k === 'pickaxe' ? C.Pickaxe : C.Hoe;
          const dmg = it.damage != null ? it.damage | 0 : (k === 'sword' ? 3 : k === 'pickaxe' ? 1 : 0);
          const spd = it.speed != null ? +it.speed : (k === 'sword' ? -2.4 : k === 'pickaxe' ? -2.8 : -3.0);
          c.anew(cls).dup(); tier(c); c.iconst(dmg).fconst(spd); itemProps(c, it);
          c.invokespecial(cls, '<init>', '(' + L(C.Tier) + 'IF' + pdesc + ')V');
        } else if (k === 'axe' || k === 'shovel') {
          const cls = k === 'axe' ? C.Axe : C.Shovel;
          const dmg = it.damage != null ? +it.damage : (k === 'axe' ? 6 : 1.5);
          const spd = it.speed != null ? +it.speed : (k === 'axe' ? -3.1 : -3.0);
          c.anew(cls).dup(); tier(c); c.fconst(dmg).fconst(spd); itemProps(c, it);
          c.invokespecial(cls, '<init>', '(' + L(C.Tier) + 'FF' + pdesc + ')V');
        } else if (['helmet', 'chestplate', 'leggings', 'boots'].includes(k)) {
          c.anew(C.ArmorItem).dup();
          c.getstatic(C.ArmorMaterials, it.armorMaterial || 'IRON', L(C.ArmorMaterials));
          c.getstatic(C.ArmorType, k.toUpperCase(), L(C.ArmorType));
          itemProps(c, it);
          c.invokespecial(C.ArmorItem, '<init>', '(' + L(C.ArmorMaterial) + L(C.ArmorType) + pdesc + ')V');
        } else {
          c.anew(C.Item).dup(); itemProps(c, it); c.invokespecial(C.Item, '<init>', '(' + pdesc + ')V');
        }
      });
      fields.push('I' + i);
      regs.push((c) => { c.getstatic(main, 'ITEMS', DR).ldc(it.id); newInit(c, si); c.invokevirtual(C.DR, 'register', '(Ljava/lang/String;Ljava/util/function/Supplier;)' + RO).putstatic(main, 'I' + i, RO); });
    });

    // mobs (entidades, huevos, atributos, aparición, dibujo y programación)
    const tabItems = blocks.map((b, i) => 'BI' + i).concat(items.map((x, i) => 'I' + i));
    const extraRegisters = [], ctorHooks = [];
    if (MobGen) MobGen.build(p, { modid, pkg, main, classes, supplier, fields, regs, ctorHooks, tabItems, extraRegisters, roGet });

    // pestaña creativa propia con todo lo del mod
    const tab = p.tab && p.tab.enabled !== false && tabItems.length;
    if (tab) {
      let iconField = tabItems[0];
      const iconRef = p.tab.icon; if (iconRef && iconField) { const bi = blocks.findIndex(b => b.id === iconRef), ii = items.findIndex(x => x.id === iconRef); if (bi >= 0) iconField = 'BI' + bi; else if (ii >= 0) iconField = 'I' + ii; }
      const icon = supplier('IconoPestana', (c) => { c.anew(C.ItemStack).dup(); roGet(c, iconField, C.ItemLike); c.invokespecial(C.ItemStack, '<init>', '(' + L(C.ItemLike) + ')V'); });
      const gen = new ClassFile(pkg + 'ItemsPestana', null, [C.TabGen], PUB | ACC.SUPER | ACC.FINAL); gen.defaultInit();
      gen.method(PUB, T['TabGen.accept'], '(' + L(C.TabParams) + L(C.TabOut) + ')V', (c) => {
        tabItems.forEach(f => { c.aload(2); roGet(c, f, C.ItemLike); c.invokeinterface(C.TabOut, T['TabOut.accept'], '(' + L(C.ItemLike) + ')V'); });
        c.ret();
      });
      classes.push(gen);
      const tb = L(C.TabB);
      const tabSup = supplier('Pestana', (c) => {
        c.invokestatic(C.Tab, 'builder', '()' + tb);   // builder() lo agrega Forge (sin nombre SRG)
        c.ldc('itemGroup.' + modid + '.pestana').invokestatic(C.Component, T['Component.translatable'], '(Ljava/lang/String;)' + L(C.MutComp), true);
        c.invokevirtual(C.TabB, T['TabB.title'], '(' + L(C.Component) + ')' + tb);
        newInit(c, icon); c.invokevirtual(C.TabB, T['TabB.icon'], '(Ljava/util/function/Supplier;)' + tb);
        newInit(c, gen.name); c.invokevirtual(C.TabB, T['TabB.displayItems'], '(' + L(C.TabGen) + ')' + tb);
        c.invokevirtual(C.TabB, T['TabB.build'], '()' + L(C.Tab));
      });
      fields.push('PESTANA');
      regs.push((c) => { c.getstatic(main, 'TABS', DR).ldc('pestana'); newInit(c, tabSup); c.invokevirtual(C.DR, 'register', '(Ljava/lang/String;Ljava/util/function/Supplier;)' + RO).putstatic(main, 'PESTANA', RO); });
    }

    // clase principal con @Mod("modid")
    const mc = new ClassFile(main, null, [], PUB | ACC.SUPER);
    mc.annotate(C.ModAnn, { value: modid });
    mc.field(PSF, 'MODID', 'Ljava/lang/String;');
    mc.field(PSF, 'BLOCKS', DR).field(PSF, 'ITEMS', DR).field(PSF, 'TABS', DR);
    extraRegisters.forEach(([f]) => mc.field(PSF, f, DR));
    fields.forEach(f => mc.field(PS, f, RO));
    mc.method(ACC.STATIC, '<clinit>', '()V', (c) => {
      c.ldc(modid).putstatic(main, 'MODID', 'Ljava/lang/String;');
      c.getstatic(C.FR, 'BLOCKS', L(C.IFR)).ldc(modid).invokestatic(C.DR, 'create', '(' + L(C.IFR) + 'Ljava/lang/String;)' + DR).putstatic(main, 'BLOCKS', DR);
      c.getstatic(C.FR, 'ITEMS', L(C.IFR)).ldc(modid).invokestatic(C.DR, 'create', '(' + L(C.IFR) + 'Ljava/lang/String;)' + DR).putstatic(main, 'ITEMS', DR);
      c.getstatic(C.Registries, T['Registries.CREATIVE_MODE_TAB'], L(C.ResourceKey)).ldc(modid).invokestatic(C.DR, 'create', '(' + L(C.ResourceKey) + 'Ljava/lang/String;)' + DR).putstatic(main, 'TABS', DR);
      extraRegisters.forEach(([f, reg]) => c.getstatic(C.FR, reg, L(C.IFR)).ldc(modid).invokestatic(C.DR, 'create', '(' + L(C.IFR) + 'Ljava/lang/String;)' + DR).putstatic(main, f, DR));
      regs.forEach(r => r(c));
      c.ret();
    });
    mc.method(PUB, '<init>', '()V', (c) => {
      c.aload(0).invokespecial('java/lang/Object', '<init>', '()V');
      c.invokestatic(C.FMLCtx, 'get', '()' + L(C.FMLCtx)).invokevirtual(C.FMLCtx, 'getModEventBus', '()' + L(C.Bus)).astore(1);
      ['BLOCKS', 'ITEMS', 'TABS'].concat(extraRegisters.map(x => x[0])).forEach(f => { c.getstatic(main, f, DR).aload(1).invokevirtual(C.DR, 'register', '(' + L(C.Bus) + ')V'); });
      ctorHooks.forEach(h => h(c));
      c.ret();
    }, 2);
    classes.push(mc);
    return { classes, main };
  }
  function isTool(it) { return ['sword', 'pickaxe', 'axe', 'shovel', 'hoe', 'helmet', 'chestplate', 'leggings', 'boots'].includes(it.kind); }

  // ---------- recursos y datos ----------
  function buildResources(p, files) {
    const modid = p.mod.id, A = 'assets/' + modid + '/', D = 'data/' + modid + '/';
    const tex = p.textures || {};
    const lang = {};
    const texPath = (kind, id) => modid + ':' + kind + '/' + id;
    const putTex = (kind, id, texId) => { const b = dataUrlBytes(tex[texId]); if (b) files.push({ name: A + 'textures/' + kind + '/' + id + '.png', data: b }); return !!b; };
    const tags = { pickaxe: [], axe: [], shovel: [], hoe: [], stone: [], iron: [], diamond: [] };

    (p.blocks || []).forEach(b => {
      lang['block.' + modid + '.' + b.id] = b.name || b.id;
      const t = b.textures || { all: b.texture };
      let model;
      if (t.mode === 'sides' && (t.top || t.side)) {
        putTex('block', b.id + '_top', t.top); putTex('block', b.id + '_side', t.side); putTex('block', b.id + '_bottom', t.bottom || t.top);
        model = { parent: 'minecraft:block/cube_bottom_top', textures: { top: texPath('block', b.id + '_top'), side: texPath('block', b.id + '_side'), bottom: texPath('block', b.id + '_bottom') } };
      } else {
        putTex('block', b.id, t.all || b.texture);
        model = { parent: 'minecraft:block/cube_all', textures: { all: texPath('block', b.id) } };
      }
      if (b.transparent) model.render_type = 'minecraft:cutout';
      files.push({ name: A + 'models/block/' + b.id + '.json', data: json(model) });
      files.push({ name: A + 'blockstates/' + b.id + '.json', data: json({ variants: { '': { model: modid + ':block/' + b.id } } }) });
      files.push({ name: A + 'models/item/' + b.id + '.json', data: json({ parent: modid + ':block/' + b.id }) });
      // qué suelta al romperse
      const drop = b.drop && b.drop.item ? ref(modid, b.drop.item) : modid + ':' + b.id;
      const entry = { type: 'minecraft:item', name: drop };
      const fn = [];
      if (b.drop && b.drop.item && (b.drop.min > 1 || b.drop.max > 1)) fn.push({ function: 'minecraft:set_count', count: { type: 'minecraft:uniform', min: Math.max(1, b.drop.min | 0), max: Math.max(1, b.drop.max | 0, b.drop.min | 0) } });
      if (b.drop && b.drop.item && b.drop.fortune) fn.push({ function: 'minecraft:apply_bonus', enchantment: 'minecraft:fortune', formula: 'minecraft:ore_drops' });
      if (fn.length) entry.functions = fn;
      let lootEntry = entry;
      if (b.drop && b.drop.item && b.drop.silkTouchSelf) lootEntry = { type: 'minecraft:alternatives', children: [{ type: 'minecraft:item', name: modid + ':' + b.id, conditions: [{ condition: 'minecraft:match_tool', predicate: { enchantments: [{ enchantment: 'minecraft:silk_touch', levels: { min: 1 } }] } }] }, Object.assign(entry, { functions: (entry.functions || []).concat([{ function: 'minecraft:explosion_decay' }]) })] };
      if (b.drop && b.drop.none) { /* sin botín */ } else files.push({ name: D + 'loot_tables/blocks/' + b.id + '.json', data: json({ type: 'minecraft:block', pools: [{ rolls: 1, bonus_rolls: 0, entries: [lootEntry], conditions: [{ condition: 'minecraft:survives_explosion' }] }] }) });
      if (b.tool && tags[b.tool]) tags[b.tool].push(modid + ':' + b.id);
      if (b.toolLevel && tags[b.toolLevel]) tags[b.toolLevel].push(modid + ':' + b.id);
      // mineral: aparece al generar el mundo
      if (b.ore && b.ore.enabled) {
        const nether = b.ore.dimension === 'nether', end = b.ore.dimension === 'end';
        const targets = nether ? [{ target: { predicate_type: 'minecraft:block_match', block: 'minecraft:netherrack' }, state: { Name: modid + ':' + b.id } }]
          : end ? [{ target: { predicate_type: 'minecraft:block_match', block: 'minecraft:end_stone' }, state: { Name: modid + ':' + b.id } }]
          : [{ target: { predicate_type: 'minecraft:tag_match', tag: 'minecraft:stone_ore_replaceables' }, state: { Name: modid + ':' + b.id } }].concat(b.ore.deepslate ? [{ target: { predicate_type: 'minecraft:tag_match', tag: 'minecraft:deepslate_ore_replaceables' }, state: { Name: ref(modid, b.ore.deepslate) } }] : []);
        const fid = b.id + '_mena';
        files.push({ name: D + 'worldgen/configured_feature/' + fid + '.json', data: json({ type: 'minecraft:ore', config: { size: Math.max(1, Math.min(64, b.ore.size | 0 || 8)), discard_chance_on_air_exposure: 0, targets } }) });
        files.push({ name: D + 'worldgen/placed_feature/' + fid + '.json', data: json({ feature: modid + ':' + fid, placement: [
          { type: 'minecraft:count', count: Math.max(1, Math.min(256, b.ore.perChunk | 0 || 8)) }, { type: 'minecraft:in_square' },
          { type: 'minecraft:height_range', height: { type: b.ore.triangle ? 'minecraft:trapezoid' : 'minecraft:uniform', min_inclusive: { absolute: b.ore.minY | 0 }, max_inclusive: { absolute: b.ore.maxY == null ? 64 : b.ore.maxY | 0 } } },
          { type: 'minecraft:biome' }] }) });
        files.push({ name: D + 'forge/biome_modifier/' + fid + '.json', data: json({ type: 'forge:add_features', biomes: nether ? '#minecraft:is_nether' : end ? '#minecraft:is_end' : '#minecraft:is_overworld', features: modid + ':' + fid, step: 'underground_ores' }) });
      }
    });
    (p.items || []).forEach(it => {
      lang['item.' + modid + '.' + it.id] = it.name || it.id;
      putTex('item', it.id, it.texture);
      files.push({ name: A + 'models/item/' + it.id + '.json', data: json({ parent: ['sword', 'pickaxe', 'axe', 'shovel', 'hoe'].includes(it.kind) || it.handheld ? 'minecraft:item/handheld' : 'minecraft:item/generated', textures: { layer0: texPath('item', it.id) } }) });
    });
    if (p.tab && p.tab.enabled !== false) lang['itemGroup.' + modid + '.pestana'] = p.tab.name || p.mod.name;
    if (MobGen) MobGen.resources(p, files, dataUrlBytes, json, lang);
    // idiomas: el mismo texto en español e inglés (Minecraft usa en_us si no encuentra el tuyo)
    ['en_us', 'es_es', 'es_mx', 'es_ar', 'es_cl'].forEach(l => files.push({ name: A + 'lang/' + l + '.json', data: json(lang) }));
    // etiquetas: qué herramienta lo rompe y de qué nivel
    const tagFile = (path, vals) => { if (vals.length) files.push({ name: 'data/minecraft/tags/blocks/' + path + '.json', data: json({ replace: false, values: vals }) }); };
    tagFile('mineable/pickaxe', tags.pickaxe); tagFile('mineable/axe', tags.axe); tagFile('mineable/shovel', tags.shovel); tagFile('mineable/hoe', tags.hoe);
    tagFile('needs_stone_tool', tags.stone); tagFile('needs_iron_tool', tags.iron); tagFile('needs_diamond_tool', tags.diamond);
    // recetas
    (p.recipes || []).forEach((r, i) => {
      const name = (r.id || ('receta_' + i)).replace(/[^a-z0-9_]/g, '_');
      const res = ref(modid, r.result); if (!res) return;
      let data;
      if (r.type === 'shapeless') data = { type: 'minecraft:crafting_shapeless', ingredients: (r.grid || []).filter(Boolean).map(x => ({ item: ref(modid, x) })), result: { item: res, count: Math.max(1, r.count | 0 || 1) } };
      else if (['smelting', 'blasting', 'smoking', 'campfire_cooking'].includes(r.type)) data = { type: 'minecraft:' + r.type, ingredient: { item: ref(modid, r.input || (r.grid || []).find(Boolean)) }, result: res, experience: +r.xp || 0.1, cookingtime: r.time | 0 || (r.type === 'smelting' ? 200 : r.type === 'campfire_cooking' ? 600 : 100) };
      else if (r.type === 'stonecutting') data = { type: 'minecraft:stonecutting', ingredient: { item: ref(modid, r.input || (r.grid || []).find(Boolean)) }, result: res, count: Math.max(1, r.count | 0 || 1) };
      else {
        const g = (r.grid || []).slice(0, 9); while (g.length < 9) g.push('');
        let rows = [0, 1, 2].filter(y => g[y * 3] || g[y * 3 + 1] || g[y * 3 + 2]), cols = [0, 1, 2].filter(x => g[x] || g[3 + x] || g[6 + x]);
        if (!rows.length) return;
        const keys = {}, letters = 'ABCDEFGHI'; let li = 0; const key = {};
        const pattern = rows.map(y => cols.map(x => { const v = g[y * 3 + x]; if (!v) return ' '; if (!keys[v]) { keys[v] = letters[li++]; key[keys[v]] = { item: ref(modid, v) }; } return keys[v]; }).join(''));
        data = { type: 'minecraft:crafting_shaped', pattern, key, result: { item: res, count: Math.max(1, r.count | 0 || 1) } };
      }
      files.push({ name: D + 'recipes/' + name + '.json', data: json(data) });
    });
  }

  function modsToml(p, hasLogo) {
    const m = p.mod, mcv = p.target.mc, fv = (p.target.forge || '47').split('.')[0];
    const [maj, min] = mcv.split('.');
    const nextMc = maj + '.' + (+min + 1);
    return `modLoader="javafml"
loaderVersion="[${fv},)"
license=${TOML(m.license || 'Todos los derechos reservados')}

[[mods]]
modId=${TOML(m.id)}
version=${TOML(m.version || '1.0.0')}
displayName=${TOML(m.name)}
authors=${TOML(m.author || '')}
description=${TOML((m.description || '') + '\n\nHecho con Forja Mod Maker.')}
${hasLogo ? 'logoFile="logo.png"\n' : ''}
[[dependencies.${m.id}]]
modId="forge"
mandatory=true
versionRange="[${fv},)"
ordering="NONE"
side="BOTH"

[[dependencies.${m.id}]]
modId="minecraft"
mandatory=true
versionRange="[${mcv},${nextMc})"
ordering="NONE"
side="BOTH"
`;
  }

  // ---------- todo junto ----------
  async function buildMod(p) {
    const v = validate(p); if (v.errs.length) { const e = new Error(v.errs.join('\n')); e.list = v.errs; throw e; }
    const files = [];
    files.push({ name: 'META-INF/MANIFEST.MF', data: 'Manifest-Version: 1.0\r\nImplementation-Title: ' + p.mod.id + '\r\nImplementation-Version: ' + (p.mod.version || '1.0.0') + '\r\nCreated-By: Forja Mod Maker\r\n\r\n' });
    const logo = dataUrlBytes(p.mod.logo);
    files.push({ name: 'META-INF/mods.toml', data: modsToml(p, !!logo) });
    if (logo) files.push({ name: 'logo.png', data: logo });
    files.push({ name: 'pack.mcmeta', data: json({ pack: { description: p.mod.name + ' (Forja Mod Maker)', pack_format: 15 } }) });
    const { classes, main } = buildClasses(p);
    classes.forEach(cf => files.push({ name: cf.name + '.class', data: cf.bytes() }));
    buildResources(p, files);
    files.push({ name: 'forja/proyecto.forjamod', data: JSON.stringify(Object.assign({}, p, { textures: undefined, mod: Object.assign({}, p.mod, { logo: undefined }) })) });
    const jar = await Zip.writeZip(files);
    return { jar, files, main, warnings: v.warn };
  }

  const api = { buildMod, validate, buildClasses, modsToml, MODID_RE, ID_RE };
  if (node) module.exports = api; else root.ForjaModGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
