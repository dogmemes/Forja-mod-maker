// Forja Mod Maker — mobs: entidad, atributos, aparición, huevo, textura y PROGRAMACIÓN con bloques
// Cada mob se basa en uno de Minecraft (hereda cómo camina, ataca y su modelo) y le cambiamos lo demás.
// Los bloques de programación se compilan a bytecode con saltos (if, repetir) y su StackMapTable.
'use strict';

(function (root) {
  const node = typeof module !== 'undefined' && module.exports;
  const { ClassFile, ACC } = node ? require('./classfile.js') : root.ForjaClass;
  const L = (c) => 'L' + c + ';';
  const PUB = ACC.PUBLIC, PSF = ACC.PUBLIC | ACC.STATIC | ACC.FINAL;

  // ---- nombres (Mojang para clases, SRG 1.20.1 para métodos; revisados contra joined.tsrg) ----
  const K = {
    Entity: 'net/minecraft/world/entity/Entity', Living: 'net/minecraft/world/entity/LivingEntity', Mob: 'net/minecraft/world/entity/Mob',
    EntityType: 'net/minecraft/world/entity/EntityType', ETBuilder: 'net/minecraft/world/entity/EntityType$Builder', ETFactory: 'net/minecraft/world/entity/EntityType$EntityFactory',
    MobCategory: 'net/minecraft/world/entity/MobCategory', Level: 'net/minecraft/world/level/Level', Explo: 'net/minecraft/world/level/Level$ExplosionInteraction', Explosion: 'net/minecraft/world/level/Explosion',
    AttrB: 'net/minecraft/world/entity/ai/attributes/AttributeSupplier$Builder', AttrS: 'net/minecraft/world/entity/ai/attributes/AttributeSupplier',
    Attribute: 'net/minecraft/world/entity/ai/attributes/Attribute', Attributes: 'net/minecraft/world/entity/ai/attributes/Attributes',
    Player: 'net/minecraft/world/entity/player/Player', Hand: 'net/minecraft/world/InteractionHand', IResult: 'net/minecraft/world/InteractionResult',
    DmgSrc: 'net/minecraft/world/damagesource/DamageSource', ServerLevel: 'net/minecraft/server/level/ServerLevel', Ageable: 'net/minecraft/world/entity/AgeableMob',
    RL: 'net/minecraft/resources/ResourceLocation', ItemLike: 'net/minecraft/world/level/ItemLike', ItemEntity: 'net/minecraft/world/entity/item/ItemEntity',
    SoundEvent: 'net/minecraft/sounds/SoundEvent', Effect: 'net/minecraft/world/effect/MobEffect', EffectI: 'net/minecraft/world/effect/MobEffectInstance',
    Component: 'net/minecraft/network/chat/Component', MutComp: 'net/minecraft/network/chat/MutableComponent',
    Monster: 'net/minecraft/world/entity/monster/Monster', Animal: 'net/minecraft/world/entity/animal/Animal',
    SpawnPred: 'net/minecraft/world/entity/SpawnPlacements$SpawnPredicate', SpawnType: 'net/minecraft/world/entity/SpawnPlacements$Type', Heightmap: 'net/minecraft/world/level/levelgen/Heightmap$Types',
    SLA: 'net/minecraft/world/level/ServerLevelAccessor', LA: 'net/minecraft/world/level/LevelAccessor', MST: 'net/minecraft/world/entity/MobSpawnType', BlockPos: 'net/minecraft/core/BlockPos', Rand: 'net/minecraft/util/RandomSource',
    Renderer: 'net/minecraft/client/renderer/entity/EntityRenderer', LRenderer: 'net/minecraft/client/renderer/entity/LivingEntityRenderer', RProvider: 'net/minecraft/client/renderer/entity/EntityRendererProvider',
    RCtx: 'net/minecraft/client/renderer/entity/EntityRendererProvider$Context', PoseStack: 'com/mojang/blaze3d/vertex/PoseStack',
    // Forge
    FR: 'net/minecraftforge/registries/ForgeRegistries', IFR: 'net/minecraftforge/registries/IForgeRegistry', RO: 'net/minecraftforge/registries/RegistryObject', DR: 'net/minecraftforge/registries/DeferredRegister',
    Bus: 'net/minecraftforge/eventbus/api/IEventBus', Prio: 'net/minecraftforge/eventbus/api/EventPriority', FMLCtx: 'net/minecraftforge/fml/javafmlmod/FMLJavaModLoadingContext',
    AttrEvent: 'net/minecraftforge/event/entity/EntityAttributeCreationEvent', SpawnEvent: 'net/minecraftforge/event/entity/SpawnPlacementRegisterEvent', SpawnOp: 'net/minecraftforge/event/entity/SpawnPlacementRegisterEvent$Operation',
    RendEvent: 'net/minecraftforge/client/event/EntityRenderersEvent$RegisterRenderers', DistExec: 'net/minecraftforge/fml/DistExecutor', Dist: 'net/minecraftforge/api/distmarker/Dist',
    Egg: 'net/minecraftforge/common/ForgeSpawnEggItem', ItemProps: 'net/minecraft/world/item/Item$Properties'
  };
  const S = {
    level: 'm_9236_', isClientSide: 'f_46443_', tickCount: 'f_19797_', getX: 'm_20185_', getY: 'm_20186_', getZ: 'm_20189_', isInWater: 'm_20069_', onGround: 'm_20096_', isOnFire: 'm_6060_',
    distanceTo: 'm_20270_', push: 'm_5997_', teleportTo: 'm_6021_', moveTo: 'm_6027_', spawnAtLocation: 'm_19998_', playSound: 'm_5496_', setSecondsOnFire: 'm_20254_', discard: 'm_146870_', kill: 'm_6074_', sendSystemMessage: 'm_213846_',
    hurt: 'm_6469_', die: 'm_6667_', heal: 'm_5634_', getHealth: 'm_21223_', getMaxHealth: 'm_21233_', addEffect: 'm_7292_', getLootTable: 'm_5743_',
    customServerAiStep: 'm_8024_', mobInteract: 'm_6071_', doHurtTarget: 'm_7327_', getTarget: 'm_5448_',
    isDay: 'm_46461_', isNight: 'm_46462_', explode: 'm_254849_', addFreshEntity: 'm_7967_', getNearestPlayer: 'm_45930_',
    etOf: 'm_20704_', etSized: 'm_20699_', etBuild: 'm_20712_', etCreate: 'm_20615_', factoryCreate: 'm_20721_',
    attrAdd: 'm_22268_', attrBuild: 'm_22265_', getBreedOffspring: 'm_142606_',
    spawnTest: 'm_217080_', monsterRules: 'm_219013_', animalRules: 'm_218104_',
    providerCreate: 'm_174009_', getTextureLocation: 'm_5478_', scale: 'm_7546_', poseScale: 'm_85841_', literal: 'm_237113_'
  };
  const ATTR = { health: 'f_22276_', follow: 'f_22277_', knockback: 'f_22278_', speed: 'f_22279_', damage: 'f_22281_', armor: 'f_22284_' };

  // mobs de Minecraft que sirven de base
  const BASES = {
    zombie: { name: 'Zombi', ent: 'net/minecraft/world/entity/monster/Zombie', attrOwner: 'net/minecraft/world/entity/monster/Zombie', attr: 'm_34328_', rend: 'net/minecraft/client/renderer/entity/ZombieRenderer', cat: 'MONSTER', w: 0.6, h: 1.95, tex: [64, 64], health: 20, speed: 0.23, damage: 3, loot: 'zombie' },
    skeleton: { name: 'Esqueleto', ent: 'net/minecraft/world/entity/monster/Skeleton', attrOwner: 'net/minecraft/world/entity/monster/AbstractSkeleton', attr: 'm_32166_', rend: 'net/minecraft/client/renderer/entity/SkeletonRenderer', cat: 'MONSTER', w: 0.6, h: 1.99, tex: [64, 32], health: 20, speed: 0.25, damage: 2, loot: 'skeleton' },
    creeper: { name: 'Creeper', ent: 'net/minecraft/world/entity/monster/Creeper', attrOwner: 'net/minecraft/world/entity/monster/Creeper', attr: 'm_32318_', rend: 'net/minecraft/client/renderer/entity/CreeperRenderer', cat: 'MONSTER', w: 0.6, h: 1.7, tex: [64, 32], health: 20, speed: 0.25, damage: 0, loot: 'creeper' },
    spider: { name: 'Araña', ent: 'net/minecraft/world/entity/monster/Spider', attrOwner: 'net/minecraft/world/entity/monster/Spider', attr: 'm_33815_', rend: 'net/minecraft/client/renderer/entity/SpiderRenderer', cat: 'MONSTER', w: 1.4, h: 0.9, tex: [64, 32], health: 16, speed: 0.3, damage: 2, loot: 'spider' },
    cow: { name: 'Vaca', ent: 'net/minecraft/world/entity/animal/Cow', attrOwner: 'net/minecraft/world/entity/animal/Cow', attr: 'm_28307_', rend: 'net/minecraft/client/renderer/entity/CowRenderer', cat: 'CREATURE', w: 0.9, h: 1.4, tex: [64, 32], health: 10, speed: 0.2, damage: 0, animal: true, loot: 'cow' },
    pig: { name: 'Cerdo', ent: 'net/minecraft/world/entity/animal/Pig', attrOwner: 'net/minecraft/world/entity/animal/Pig', attr: 'm_29503_', rend: 'net/minecraft/client/renderer/entity/PigRenderer', cat: 'CREATURE', w: 0.9, h: 0.9, tex: [64, 32], health: 10, speed: 0.25, damage: 0, animal: true, loot: 'pig' },
    chicken: { name: 'Pollo', ent: 'net/minecraft/world/entity/animal/Chicken', attrOwner: 'net/minecraft/world/entity/animal/Chicken', attr: 'm_28263_', rend: 'net/minecraft/client/renderer/entity/ChickenRenderer', cat: 'CREATURE', w: 0.4, h: 0.7, tex: [64, 32], health: 4, speed: 0.25, damage: 0, animal: true, loot: 'chicken' },
    sheep: { name: 'Oveja', ent: 'net/minecraft/world/entity/animal/Sheep', attrOwner: 'net/minecraft/world/entity/animal/Sheep', attr: 'm_29873_', rend: 'net/minecraft/client/renderer/entity/SheepRenderer', cat: 'CREATURE', w: 0.9, h: 1.3, tex: [64, 32], health: 8, speed: 0.23, damage: 0, animal: true, loot: 'sheep/white' }
  };

  // eventos que se pueden programar
  const EVENTS = {
    tick: { name: m => S.customServerAiStep, desc: '()V', params: [], ret: 'V', owner: K.Mob },
    hurt: { name: () => S.hurt, desc: '(' + L(K.DmgSrc) + 'F)Z', params: [{ obj: K.DmgSrc }, 'float'], ret: 'Z', owner: K.Living },
    death: { name: () => S.die, desc: '(' + L(K.DmgSrc) + ')V', params: [{ obj: K.DmgSrc }], ret: 'V', owner: K.Living },
    interact: { name: () => S.mobInteract, desc: '(' + L(K.Player) + L(K.Hand) + ')' + L(K.IResult), params: [{ obj: K.Player }, { obj: K.Hand }], ret: 'A', retType: K.IResult, owner: K.Mob, player: 1 },
    attack: { name: () => S.doHurtTarget, desc: '(' + L(K.Entity) + ')Z', params: [{ obj: K.Entity }], ret: 'Z', owner: K.Mob }
  };

  const safeVar = (n) => 'v_' + String(n).normalize('NFD').replace(/[^A-Za-z0-9_]/g, '_');

  // ================= compilador de bloques =================
  function countLoops(list) { let n = 0; (list || []).forEach(s => { if (s.t === 'repeat' || ((s.t === 'drop' || s.t === 'summon') && (s.count || 1) > 1)) n++; if (s.then) n += countLoops(s.then); if (s.else) n += countLoops(s.else); if (s.body) n += countLoops(s.body); }); return n; }
  function usesDist(x) { return JSON.stringify(x || '').includes('"dist"') || /\{dist\}/.test(JSON.stringify(x || '')); }

  function compileEvent(cf, entCls, base, evKey, lists, mob, ctx) {
    const ev = EVENTS[evKey];
    const params = ev.params;
    // variables locales: this, parámetros, resultado, jugador, objetivo, entidad, double temporal, contadores
    let slot = 1 + params.reduce((n, t) => n + (t === 'double' ? 2 : 1), 0);
    const frame = [{ obj: entCls }].concat(params);
    const R = ev.ret !== 'V' ? slot++ : -1; if (R >= 0) frame.push(ev.ret === 'A' ? { obj: ev.retType } : 'int');
    const P = slot++; frame.push({ obj: K.Player });
    const T = slot++; frame.push({ obj: K.Living });
    const E = slot++; frame.push({ obj: K.Entity });
    const D = slot; slot += 2; frame.push('double');
    const nLoops = lists.reduce((n, l) => n + countLoops(l.list), 0);
    const C0 = slot; for (let i = 0; i < nLoops; i++) frame.push('int');
    let loopI = 0;

    cf.method(PUB, ev.name(), ev.desc, (c) => {
      // 1) lo que hacía el mob original
      c.aload(0); let a = 1; params.forEach(t => { if (t === 'float') c.fload(a); else c.aload(a); a++; });
      c.invokespecial(base.ent, ev.name(), ev.desc);
      if (ev.ret === 'Z') c.istore(R); else if (ev.ret === 'A') c.astore(R);
      // 2) variables en cero
      c.aconstNull().astore(P); c.aconstNull().astore(T); c.aconstNull().astore(E); c.dconst(0).dstore(D);
      for (let i = 0; i < nLoops; i++) c.iconst(0).istore(C0 + i);
      const END = c.label();
      // solo en el servidor
      c.aload(0).invokevirtual(K.Entity, S.level, '()' + L(K.Level)).getfield(K.Level, S.isClientSide, 'Z').jump('ifne', END);
      const levelOf = () => c.aload(0).invokevirtual(K.Entity, S.level, '()' + L(K.Level));
      const nearest = (r) => { levelOf(); c.aload(0).dconst(r).invokevirtual(K.Level, S.getNearestPlayer, '(' + L(K.Entity) + 'D)' + L(K.Player)).astore(P); };
      const prepDist = () => { nearest(64); c.dconst(9999).dstore(D); const Lx = c.label(); c.aload(P).jump('ifnull', Lx); c.aload(0).aload(P).invokevirtual(K.Entity, S.distanceTo, '(' + L(K.Entity) + ')F').f2d().dstore(D); c.place(Lx); };
      const rl = (id) => { c.anew(K.RL).dup().ldc(id).invokespecial(K.RL, '<init>', '(Ljava/lang/String;)V'); };
      const reg = (field, id, cast) => { c.getstatic(K.FR, field, L(K.IFR)); rl(id); c.invokeinterface(K.IFR, 'getValue', '(' + L(K.RL) + ')Ljava/lang/Object;').checkcast(cast); };
      const fullId = (id) => id.includes(':') ? id : ctx.modid + ':' + id;

      // valores: dejan un double en la pila (sin saltos)
      function val(x) {
        if (x == null) { c.dconst(0); return; }
        if (typeof x === 'number') { c.dconst(x); return; }
        switch (x.k) {
          case 'num': c.dconst(+x.v || 0); return;
          case 'var': c.aload(0).getfield(entCls, safeVar(x.name), 'D'); return;
          case 'x': c.aload(0).invokevirtual(K.Entity, S.getX, '()D'); return;
          case 'y': c.aload(0).invokevirtual(K.Entity, S.getY, '()D'); return;
          case 'z': c.aload(0).invokevirtual(K.Entity, S.getZ, '()D'); return;
          case 'health': c.aload(0).invokevirtual(K.Living, S.getHealth, '()F').f2d(); return;
          case 'maxHealth': c.aload(0).invokevirtual(K.Living, S.getMaxHealth, '()F').f2d(); return;
          case 'dist': c.dload(D); return;
          case 'rand': c.invokestatic('java/lang/Math', 'random', '()D').dconst(100).darith('*'); return;
          case 'tick': c.aload(0).getfield(K.Entity, S.tickCount, 'I').i2d(); return;
          case 'op': val(x.a); val(x.b); c.darith(x.op || '+'); return;
        }
        c.dconst(0);
      }
      // condiciones: saltan a "dest" si (cond == siVerdad)
      function cond(x, dest, siVerdad) {
        const flag = (load, nullCheck) => { load(); c.jump(nullCheck ? (siVerdad ? 'ifnonnull' : 'ifnull') : (siVerdad ? 'ifne' : 'ifeq'), dest); };
        switch (x && x.k) {
          case 'cmp': {
            val(x.a); val(x.b);
            const op = x.op || '>';
            const g = op === '<' || op === '<=';
            g ? c.dcmpg() : c.dcmpl();
            const tbl = siVerdad ? { '<': 'iflt', '<=': 'ifle', '>': 'ifgt', '>=': 'ifge', '==': 'ifeq', '!=': 'ifne' } : { '<': 'ifge', '<=': 'ifgt', '>': 'ifle', '>=': 'iflt', '==': 'ifne', '!=': 'ifeq' };
            c.jump(tbl[op], dest); return;
          }
          case 'and': if (siVerdad) { const Lf = c.label(); cond(x.a, Lf, false); cond(x.b, dest, true); c.place(Lf); } else { cond(x.a, dest, false); cond(x.b, dest, false); } return;
          case 'or': if (siVerdad) { cond(x.a, dest, true); cond(x.b, dest, true); } else { const Lt = c.label(); cond(x.a, Lt, true); cond(x.b, dest, false); c.place(Lt); } return;
          case 'not': cond(x.a, dest, !siVerdad); return;
          case 'day': flag(() => levelOf().invokevirtual(K.Level, S.isDay, '()Z')); return;
          case 'night': flag(() => levelOf().invokevirtual(K.Level, S.isNight, '()Z')); return;
          case 'water': flag(() => c.aload(0).invokevirtual(K.Entity, S.isInWater, '()Z')); return;
          case 'ground': flag(() => c.aload(0).invokevirtual(K.Entity, S.onGround, '()Z')); return;
          case 'fire': flag(() => c.aload(0).invokevirtual(K.Entity, S.isOnFire, '()Z')); return;
          case 'hasTarget': flag(() => c.aload(0).invokevirtual(K.Mob, S.getTarget, '()' + L(K.Living)), true); return;
          case 'playerNear': flag(() => { levelOf(); c.aload(0).dconst(+x.r || 8).invokevirtual(K.Level, S.getNearestPlayer, '(' + L(K.Entity) + 'D)' + L(K.Player)); }, true); return;
          case 'chance': c.invokestatic('java/lang/Math', 'random', '()D').dconst(100).darith('*').dconst(+x.p || 50).dcmpg(); c.jump(siVerdad ? 'iflt' : 'ifge', dest); return;
          case 'every': c.aload(0).getfield(K.Entity, S.tickCount, 'I').iconst(Math.max(1, x.n | 0 || 20)).irem(); c.jump(siVerdad ? 'ifeq' : 'ifne', dest); return;
        }
        // condición vacía = siempre verdadera
        if (siVerdad) c.jump('goto', dest);
      }
      // a quién: 'self' | 'target' | 'player'  → deja el resultado en T (LivingEntity) y salta a skip si no hay
      function who(w, skip) {
        if (w === 'target') { c.aload(0).invokevirtual(K.Mob, S.getTarget, '()' + L(K.Living)).astore(T); }
        else if (w === 'player') { if (ev.player) c.aload(ev.player).astore(P); else nearest(32); c.aload(P).astore(T); }
        else { c.aload(0).astore(T); }
        c.aload(T).jump('ifnull', skip);
      }
      function loop(nVal, body) {
        const ci = C0 + loopI++;
        const top = c.label(), end = c.label();
        c.iconst(0).istore(ci); c.place(top);
        c.iload(ci); nVal(); c.d2i().iconst(1000).invokestatic('java/lang/Math', 'min', '(II)I'); c.jump('if_icmpge', end);
        body(); c.iinc(ci, 1).jump('goto', top); c.place(end);
      }
      function text(t) {
        const parts = String(t || '').split(/(\{[^}]+\})/).filter(Boolean);
        c.ldc('');
        parts.forEach(pt => {
          const m = /^\{([^}]+)\}$/.exec(pt);
          if (!m) { c.ldc(pt); }
          else {
            const k = m[1].toLowerCase();
            const map = { x: { k: 'x' }, y: { k: 'y' }, z: { k: 'z' }, vida: { k: 'health' }, vidamax: { k: 'maxHealth' }, dist: { k: 'dist' }, tick: { k: 'tick' } };
            const e = map[k] || ((mob.vars || []).includes(m[1]) ? { k: 'var', name: m[1] } : null);
            if (!e) c.ldc(pt); else { val(e); c.invokestatic('java/lang/Math', 'round', '(D)J').invokestatic('java/lang/String', 'valueOf', '(J)Ljava/lang/String;'); }
          }
          c.invokevirtual('java/lang/String', 'concat', '(Ljava/lang/String;)Ljava/lang/String;');
        });
      }
      function stmts(list) { (list || []).forEach(stmt); }
      function stmt(s) {
        const own = Object.assign({}, s); delete own.then; delete own.else; delete own.body;
        if (usesDist(own)) prepDist();
        const skip = c.label();
        switch (s.t) {
          case 'if': {
            const F = c.label(), Eend = c.label();
            cond(s.cond, F, false); stmts(s.then);
            if (s.else && s.else.length) { c.jump('goto', Eend); c.place(F); stmts(s.else); c.place(Eend); } else c.place(F);
            break;
          }
          case 'repeat': loop(() => val(s.n == null ? 3 : s.n), () => stmts(s.body)); break;
          case 'say': {
            if (s.to === 'player' && ev.player) c.aload(ev.player).astore(P); else nearest(+s.r || 32);
            c.aload(P).jump('ifnull', skip);
            c.aload(P); text(s.text); c.invokestatic(K.Component, S.literal, '(Ljava/lang/String;)' + L(K.MutComp), true);
            c.invokevirtual(K.Player, S.sendSystemMessage, '(' + L(K.Component) + ')V');
            break;
          }
          case 'heal': c.aload(0); val(s.v == null ? 4 : s.v); c.d2f().invokevirtual(K.Living, S.heal, '(F)V'); break;
          case 'jump': c.aload(0).dconst(0); val(s.v == null ? 0.6 : s.v); c.dconst(0).invokevirtual(K.Entity, S.push, '(DDD)V'); break;
          case 'push': c.aload(0); val(s.x || 0); val(s.y || 0); val(s.z || 0); c.invokevirtual(K.Entity, S.push, '(DDD)V'); break;
          case 'tp': {
            c.aload(0);
            [['x', S.getX], ['y', S.getY], ['z', S.getZ]].forEach(([k, g]) => { if (s.rel !== false) { c.aload(0).invokevirtual(K.Entity, g, '()D'); val(s[k] || 0); c.darith('+'); } else val(s[k] || 0); });
            c.invokevirtual(K.Entity, S.teleportTo, '(DDD)V'); break;
          }
          case 'effect': {
            who(s.who || 'self', skip);
            c.aload(T).anew(K.EffectI).dup(); reg('MOB_EFFECTS', s.effect || 'minecraft:speed', K.Effect);
            val(s.secs == null ? 10 : s.secs); c.dconst(20).darith('*').d2i(); c.iconst(Math.max(0, (s.level | 0 || 1) - 1));
            c.invokespecial(K.EffectI, '<init>', '(' + L(K.Effect) + 'II)V').invokevirtual(K.Living, S.addEffect, '(' + L(K.EffectI) + ')Z').popv();
            break;
          }
          case 'explode': {
            levelOf(); c.aload(0); c.aload(0).invokevirtual(K.Entity, S.getX, '()D').aload(0).invokevirtual(K.Entity, S.getY, '()D').aload(0).invokevirtual(K.Entity, S.getZ, '()D');
            val(s.power == null ? 3 : s.power); c.d2f().getstatic(K.Explo, s.blocks ? 'MOB' : 'NONE', L(K.Explo));
            c.invokevirtual(K.Level, S.explode, '(' + L(K.Entity) + 'DDDF' + L(K.Explo) + ')' + L(K.Explosion)).popv();
            break;
          }
          case 'lightning': case 'summon': {
            const n = s.t === 'summon' ? Math.max(1, s.count | 0 || 1) : 1;
            const one = () => {
              const sk = c.label();
              if (s.at === 'target') { c.aload(0).invokevirtual(K.Mob, S.getTarget, '()' + L(K.Living)).astore(T); } else c.aload(0).astore(T);
              c.aload(T).jump('ifnull', sk);
              reg('ENTITY_TYPES', s.t === 'lightning' ? 'minecraft:lightning_bolt' : fullId(s.entity || 'minecraft:zombie'), K.EntityType);
              levelOf(); c.invokevirtual(K.EntityType, S.etCreate, '(' + L(K.Level) + ')' + L(K.Entity)).astore(E);
              c.aload(E).jump('ifnull', sk);
              c.aload(E).aload(T).invokevirtual(K.Entity, S.getX, '()D').aload(T).invokevirtual(K.Entity, S.getY, '()D').aload(T).invokevirtual(K.Entity, S.getZ, '()D').invokevirtual(K.Entity, S.moveTo, '(DDD)V');
              levelOf(); c.aload(E).invokevirtual(K.Level, S.addFreshEntity, '(' + L(K.Entity) + ')Z').popv();
              c.place(sk);
            };
            if (n > 1) loop(() => c.dconst(n), one); else one();
            break;
          }
          case 'drop': {
            const n = Math.max(1, s.count | 0 || 1);
            const one = () => { c.aload(0); reg('ITEMS', fullId(s.item || 'minecraft:diamond'), K.ItemLike); c.invokevirtual(K.Entity, S.spawnAtLocation, '(' + L(K.ItemLike) + ')' + L(K.ItemEntity)).popv(); };
            if (n > 1) loop(() => c.dconst(n), one); else one();
            break;
          }
          case 'sound': c.aload(0); reg('SOUND_EVENTS', s.sound || 'minecraft:entity.generic.explode', K.SoundEvent); c.fconst(+(s.vol == null ? 1 : s.vol)).fconst(+(s.pitch == null ? 1 : s.pitch)).invokevirtual(K.Entity, S.playSound, '(' + L(K.SoundEvent) + 'FF)V'); break;
          case 'fire': who(s.who || 'self', skip); c.aload(T).iconst(Math.max(1, s.secs | 0 || 5)).invokevirtual(K.Entity, S.setSecondsOnFire, '(I)V'); break;
          case 'set': {
            const f = safeVar(s.var || 'x');
            c.aload(0); if (s.op === '+=' || s.op === '-=') { c.aload(0).getfield(entCls, f, 'D'); val(s.v); c.darith(s.op === '+=' ? '+' : '-'); } else val(s.v);
            c.putfield(entCls, f, 'D'); break;
          }
          case 'remove': c.aload(0).invokevirtual(K.Entity, S.discard, '()V'); break;
          case 'kill': c.aload(0).invokevirtual(K.Entity, S.kill, '()V'); break;
        }
        c.place(skip);
      }
      lists.forEach(l => {
        if (l.cond) { const F = c.label(); cond(l.cond, F, false); stmts(l.list); c.place(F); }
        else stmts(l.list);
      });
      c.place(END);
      // 3) devolver lo mismo que el original
      if (ev.ret === 'Z') { c.iload(R).ireturn(); } else if (ev.ret === 'A') { c.aload(R).areturn(); } else c.ret();
    }, null, frame);
  }

  // ================= clases de un mob =================
  // ctx: { modid, pkg, main, classes, supplier(name, build), fields, regs, ctorHooks, tabItems, roGet(c, field, cast) }
  function build(p, ctx) {
    const mobs = p.mobs || []; if (!mobs.length) return;
    const { pkg, main, classes } = ctx;
    const RO = L(K.RO), DR = L(K.DR);
    const newInit = (c, cls) => c.anew(cls).dup().invokespecial(cls, '<init>', '()V');
    const roType = (c, i) => c.getstatic(main, 'M' + i, RO).invokevirtual(K.RO, 'get', '()Ljava/lang/Object;').checkcast(K.EntityType);
    ctx.extraRegisters.push(['ENTITIES', 'ENTITY_TYPES']);

    mobs.forEach((m, i) => {
      const base = BASES[m.base] || BASES.zombie;
      const ent = pkg + 'Mob' + i;
      // ---- la entidad ----
      const cf = new ClassFile(ent, base.ent, [], PUB | ACC.SUPER);
      (m.vars || []).forEach(v => cf.field(PUB, safeVar(v), 'D'));
      cf.method(PUB, '<init>', '(' + L(K.EntityType) + L(K.Level) + ')V', (c) => { c.aload(0).aload(1).aload(2).invokespecial(base.ent, '<init>', '(' + L(K.EntityType) + L(K.Level) + ')V').ret(); });
      // crías del mismo tipo
      if (base.animal) cf.method(PUB, S.getBreedOffspring, '(' + L(K.ServerLevel) + L(K.Ageable) + ')' + L(K.Ageable), (c) => { roType(c, i); c.aload(1).invokevirtual(K.EntityType, S.etCreate, '(' + L(K.Level) + ')' + L(K.Entity)).checkcast(K.Ageable).areturn(); });
      // botín del mob original
      if (m.drops && m.drops.mode === 'base') cf.method(PUB, S.getLootTable, '()' + L(K.RL), (c) => { c.anew(K.RL).dup().ldc('minecraft:entities/' + base.loot).invokespecial(K.RL, '<init>', '(Ljava/lang/String;)V').areturn(); });
      // programación
      const evs = m.events || {};
      const tickLists = [];
      if (evs.tick && evs.tick.length) tickLists.push({ list: evs.tick });
      (evs.every || []).forEach(e => { if (e.list && e.list.length) tickLists.push({ cond: { k: 'every', n: e.n || 20 }, list: e.list }); });
      if (tickLists.length) compileEvent(cf, ent, base, 'tick', tickLists, m, ctx);
      ['hurt', 'death', 'interact', 'attack'].forEach(k => { if (evs[k] && evs[k].length) compileEvent(cf, ent, base, k, [{ list: evs[k] }], m, ctx); });
      classes.push(cf);

      // ---- fábrica ----
      const fac = new ClassFile(pkg + 'FabricaMob' + i, null, [K.ETFactory], PUB | ACC.SUPER | ACC.FINAL); fac.defaultInit();
      fac.method(PUB, S.factoryCreate, '(' + L(K.EntityType) + L(K.Level) + ')' + L(K.Entity), (c) => { c.anew(ent).dup().aload(1).aload(2).invokespecial(ent, '<init>', '(' + L(K.EntityType) + L(K.Level) + ')V').areturn(); });
      classes.push(fac);
      // ---- tipo de entidad ----
      const sc = Math.max(0.2, Math.min(8, +m.scale || 1));
      const typeSup = ctx.supplier('TipoMob' + i, (c) => {
        newInit(c, fac.name); c.getstatic(K.MobCategory, base.cat, L(K.MobCategory));
        c.invokestatic(K.ETBuilder, S.etOf, '(' + L(K.ETFactory) + L(K.MobCategory) + ')' + L(K.ETBuilder));
        c.fconst(+(base.w * sc).toFixed(3)).fconst(+(base.h * sc).toFixed(3)).invokevirtual(K.ETBuilder, S.etSized, '(FF)' + L(K.ETBuilder));
        c.ldc(ctx.modid + ':' + m.id).invokevirtual(K.ETBuilder, S.etBuild, '(Ljava/lang/String;)' + L(K.EntityType));
      });
      ctx.fields.push('M' + i);
      ctx.regs.push((c) => { c.getstatic(main, 'ENTITIES', DR).ldc(m.id); newInit(c, typeSup); c.invokevirtual(K.DR, 'register', '(Ljava/lang/String;Ljava/util/function/Supplier;)' + RO).putstatic(main, 'M' + i, RO); });
      // ---- huevo ----
      if (!m.egg || m.egg.enabled !== false) {
        const col = (h, d) => parseInt(String(h || d).replace('#', ''), 16) || 0;
        const eggSup = ctx.supplier('HuevoMob' + i, (c) => {
          c.anew(K.Egg).dup().getstatic(main, 'M' + i, RO).iconst(col(m.egg && m.egg.c1, '#3d7bff')).iconst(col(m.egg && m.egg.c2, '#ffd23d'));
          newInit(c, K.ItemProps); c.invokespecial(K.Egg, '<init>', '(Ljava/util/function/Supplier;II' + L(K.ItemProps) + ')V');
        });
        ctx.fields.push('ME' + i); ctx.tabItems.push('ME' + i);
        ctx.regs.push((c) => { c.getstatic(main, 'ITEMS', DR).ldc(m.id + '_spawn_egg'); newInit(c, eggSup); c.invokevirtual(K.DR, 'register', '(Ljava/lang/String;Ljava/util/function/Supplier;)' + RO).putstatic(main, 'ME' + i, RO); });
      }
    });

    // ---- atributos (vida, daño, velocidad...) ----
    const attrL = new ClassFile(pkg + 'AtributosMobs', null, ['java/util/function/Consumer'], PUB | ACC.SUPER | ACC.FINAL); attrL.defaultInit();
    attrL.method(PUB, 'accept', '(Ljava/lang/Object;)V', (c) => {
      mobs.forEach((m, i) => {
        const base = BASES[m.base] || BASES.zombie;
        c.aload(1).checkcast(K.AttrEvent); roType(c, i);
        c.invokestatic(base.attrOwner, base.attr, '()' + L(K.AttrB));
        const add = (k, v) => { if (v == null || v === '' || isNaN(+v)) return; c.getstatic(K.Attributes, ATTR[k], L(K.Attribute)).dconst(+v).invokevirtual(K.AttrB, S.attrAdd, '(' + L(K.Attribute) + 'D)' + L(K.AttrB)); };
        add('health', m.health); add('speed', m.speed); add('damage', m.damage); add('armor', m.armor); add('follow', m.follow); add('knockback', m.knockback);
        c.invokevirtual(K.AttrB, S.attrBuild, '()' + L(K.AttrS));
        c.invokevirtual(K.AttrEvent, 'put', '(' + L(K.EntityType) + L(K.AttrS) + ')V');
      });
      c.ret();
    });
    classes.push(attrL);
    // ---- reglas de aparición (de noche en lo oscuro para monstruos, en pasto para animales) ----
    const spawning = mobs.map((m, i) => [m, i]).filter(([m]) => m.spawn && m.spawn.enabled);
    let spawnL = null;
    if (spawning.length) {
      const preds = {};
      const pred = (animal) => {
        const nm = animal ? 'ReglaAnimal' : 'ReglaMonstruo'; if (preds[nm]) return preds[nm];
        const cf = new ClassFile(pkg + nm, null, [K.SpawnPred], PUB | ACC.SUPER | ACC.FINAL); cf.defaultInit();
        const d = '(' + L(K.EntityType) + L(K.SLA) + L(K.MST) + L(K.BlockPos) + L(K.Rand) + ')Z';
        cf.method(PUB, S.spawnTest, d, (c) => {
          c.aload(1).aload(2).aload(3).aload(4).aload(5);
          if (animal) c.invokestatic(K.Animal, S.animalRules, '(' + L(K.EntityType) + L(K.LA) + L(K.MST) + L(K.BlockPos) + L(K.Rand) + ')Z');
          else c.invokestatic(K.Monster, S.monsterRules, d);
          c.ireturn();
        });
        classes.push(cf); return (preds[nm] = cf.name);
      };
      spawnL = new ClassFile(pkg + 'AparicionMobs', null, ['java/util/function/Consumer'], PUB | ACC.SUPER | ACC.FINAL); spawnL.defaultInit();
      spawnL.method(PUB, 'accept', '(Ljava/lang/Object;)V', (c) => {
        spawning.forEach(([m, i]) => {
          const base = BASES[m.base] || BASES.zombie;
          c.aload(1).checkcast(K.SpawnEvent); roType(c, i);
          c.getstatic(K.SpawnType, 'ON_GROUND', L(K.SpawnType)).getstatic(K.Heightmap, 'MOTION_BLOCKING_NO_LEAVES', L(K.Heightmap));
          newInit(c, pred(!!base.animal));
          c.getstatic(K.SpawnOp, 'REPLACE', L(K.SpawnOp));
          c.invokevirtual(K.SpawnEvent, 'register', '(' + L(K.EntityType) + L(K.SpawnType) + L(K.Heightmap) + L(K.SpawnPred) + L(K.SpawnOp) + ')V');
        });
        c.ret();
      });
      classes.push(spawnL);
    }
    // ---- dibujar (solo en el cliente) ----
    const rendL = new ClassFile(pkg + 'DibujoMobs', null, ['java/util/function/Consumer'], PUB | ACC.SUPER | ACC.FINAL); rendL.defaultInit();
    const providers = mobs.map((m, i) => {
      const base = BASES[m.base] || BASES.zombie;
      const sc = Math.max(0.2, Math.min(8, +m.scale || 1));
      let rcls = base.rend;
      if (m.texture || sc !== 1) {
        const rc = new ClassFile(pkg + 'DibujoMob' + i, base.rend, [], PUB | ACC.SUPER);
        rc.method(PUB, '<init>', '(' + L(K.RCtx) + ')V', (c) => { c.aload(0).aload(1).invokespecial(base.rend, '<init>', '(' + L(K.RCtx) + ')V').ret(); });
        if (m.texture) {
          rc.field(PSF, 'TEXTURA', L(K.RL));
          rc.method(ACC.STATIC, '<clinit>', '()V', (c) => { c.anew(K.RL).dup().ldc(ctx.modid + ':textures/entity/' + m.id + '.png').invokespecial(K.RL, '<init>', '(Ljava/lang/String;)V').putstatic(rc.name, 'TEXTURA', L(K.RL)).ret(); });
          rc.method(PUB, S.getTextureLocation, '(' + L(K.Entity) + ')' + L(K.RL), (c) => { c.getstatic(rc.name, 'TEXTURA', L(K.RL)).areturn(); });
        }
        if (sc !== 1) rc.method(ACC.PROTECTED || 4, S.scale, '(' + L(K.Living) + L(K.PoseStack) + 'F)V', (c) => { c.aload(2).fconst(sc).fconst(sc).fconst(sc).invokevirtual(K.PoseStack, S.poseScale, '(FFF)V').ret(); });
        classes.push(rc); rcls = rc.name;
      }
      const pv = new ClassFile(pkg + 'ProveedorDibujo' + i, null, [K.RProvider], PUB | ACC.SUPER | ACC.FINAL); pv.defaultInit();
      pv.method(PUB, S.providerCreate, '(' + L(K.RCtx) + ')' + L(K.Renderer), (c) => { c.anew(rcls).dup().aload(1).invokespecial(rcls, '<init>', '(' + L(K.RCtx) + ')V').areturn(); });
      classes.push(pv); return pv.name;
    });
    rendL.method(PUB, 'accept', '(Ljava/lang/Object;)V', (c) => {
      providers.forEach((pv, i) => { c.aload(1).checkcast(K.RendEvent); roType(c, i); newInit(c, pv); c.invokevirtual(K.RendEvent, 'registerEntityRenderer', '(' + L(K.EntityType) + L(K.RProvider) + ')V'); });
      c.ret();
    });
    classes.push(rendL);
    const addL = (c, evCls, lis) => { c.aload(1).getstatic(K.Prio, 'NORMAL', L(K.Prio)).iconst(0).ldcClass(evCls); newInit(c, lis); c.invokeinterface(K.Bus, 'addListener', '(' + L(K.Prio) + 'ZLjava/lang/Class;Ljava/util/function/Consumer;)V'); };
    const runC = new ClassFile(pkg + 'ClienteMobs', null, ['java/lang/Runnable'], PUB | ACC.SUPER | ACC.FINAL); runC.defaultInit();
    runC.method(PUB, 'run', '()V', (c) => {
      c.invokestatic(K.FMLCtx, 'get', '()' + L(K.FMLCtx)).invokevirtual(K.FMLCtx, 'getModEventBus', '()' + L(K.Bus)).astore(1);
      addL(c, K.RendEvent, rendL.name); c.ret();
    }, 2);
    classes.push(runC);
    const supC = ctx.supplier('ClienteMobsSup', (c) => newInit(c, runC.name));
    ctx.ctorHooks.push((c) => {
      addL(c, K.AttrEvent, attrL.name);
      if (spawnL) addL(c, K.SpawnEvent, spawnL.name);
      c.getstatic(K.Dist, 'CLIENT', L(K.Dist)); newInit(c, supC); c.invokestatic(K.DistExec, 'unsafeRunWhenOn', '(' + L(K.Dist) + 'Ljava/util/function/Supplier;)V');
    });
  }

  // ================= archivos de datos =================
  function resources(p, files, dataUrlBytes, json, lang) {
    const modid = p.mod.id, A = 'assets/' + modid + '/', D = 'data/' + modid + '/';
    (p.mobs || []).forEach(m => {
      lang['entity.' + modid + '.' + m.id] = m.name || m.id;
      if (!m.egg || m.egg.enabled !== false) {
        lang['item.' + modid + '.' + m.id + '_spawn_egg'] = 'Huevo de ' + (m.name || m.id);
        files.push({ name: A + 'models/item/' + m.id + '_spawn_egg.json', data: json({ parent: 'minecraft:item/template_spawn_egg' }) });
      }
      if (m.texture) { const b = dataUrlBytes((p.textures || {})[m.texture]); if (b) files.push({ name: A + 'textures/entity/' + m.id + '.png', data: b }); }
      const dr = m.drops || {};
      if (dr.mode !== 'base') {
        const pools = (dr.list || []).filter(x => x.item).map(x => {
          const e = { type: 'minecraft:item', name: x.item.includes(':') ? x.item : modid + ':' + x.item, functions: [{ function: 'minecraft:set_count', count: { type: 'minecraft:uniform', min: Math.max(0, x.min | 0), max: Math.max(1, x.max | 0, x.min | 0) } }, { function: 'minecraft:looting_enchant', count: { type: 'minecraft:uniform', min: 0, max: 1 } }] };
          const pool = { rolls: 1, bonus_rolls: 0, entries: [e] };
          if (x.chance != null && +x.chance < 100) pool.conditions = [{ condition: 'minecraft:random_chance', chance: Math.max(0, +x.chance) / 100 }];
          return pool;
        });
        files.push({ name: D + 'loot_tables/entities/' + m.id + '.json', data: json({ type: 'minecraft:entity', pools }) });
      }
      if (m.spawn && m.spawn.enabled) {
        const dim = m.spawn.dimension || 'overworld';
        files.push({ name: D + 'forge/biome_modifier/aparece_' + m.id + '.json', data: json({ type: 'forge:add_spawns', biomes: '#minecraft:is_' + dim,
          spawners: { type: modid + ':' + m.id, weight: Math.max(1, m.spawn.weight | 0 || 20), minCount: Math.max(1, m.spawn.min | 0 || 1), maxCount: Math.max(1, m.spawn.max | 0 || 3, m.spawn.min | 0) } }) });
      }
    });
  }

  const api = { build, resources, BASES, EVENTS, safeVar, S, K, ATTR };
  if (node) module.exports = api; else root.ForjaMobGen = api;
})(typeof window !== 'undefined' ? window : globalThis);
