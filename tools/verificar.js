// Prueba del generador sin abrir Minecraft:
// 1) arma un mod de ejemplo con TODAS las opciones
// 2) escribe "clases de mentira" de Minecraft/Forge con los mismos nombres (Mojang + SRG 1.20.1)
// 3) las compila con javac y carga el mod en la JVM con el verificador de bytecode activado,
//    ejecutando cada bloque, ítem y la pestaña creativa.
// Uso: node tools/verificar.js   (necesita java y javac)
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process');
const Gen = require('../app/core/modgen.js');
const Zip = require('../app/core/zip.js');
const Map_ = require('../app/core/mappings.js');
const T = Map_.tableFor('1.20.1');
const ejemplo = require('./ejemplo.js');
const MG = require('../app/core/mobgen.js'); const MS = MG.S;

const out = path.join(process.env.RUNNER_TEMP || require('os').tmpdir(), 'forja-verificar');
fs.rmSync(out, { recursive: true, force: true });
const stubs = path.join(out, 'stubs'), modDir = path.join(out, 'mod');
fs.mkdirSync(stubs, { recursive: true }); fs.mkdirSync(modDir, { recursive: true });

function w(file, src) { const f = path.join(stubs, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, src); }
const m = T.m;
const fieldsOf = (cls, tbl) => Object.values(tbl).map(f => `  public static final ${cls} ${f} = new ${cls}();`).join('\n');

w('net/minecraftforge/fml/common/Mod.java', `package net.minecraftforge.fml.common; import java.lang.annotation.*; @Retention(RetentionPolicy.RUNTIME) @Target(ElementType.TYPE) public @interface Mod { String value(); }`);
w('net/minecraftforge/eventbus/api/EventPriority.java', `package net.minecraftforge.eventbus.api; public enum EventPriority { HIGHEST, HIGH, NORMAL, LOW, LOWEST }`);
w('net/minecraftforge/eventbus/api/IEventBus.java', `package net.minecraftforge.eventbus.api; import java.util.*; import java.util.function.Consumer;
public interface IEventBus { Map<Class<?>, List<Consumer<Object>>> L = new HashMap<>();
  @SuppressWarnings("unchecked") default <T> void addListener(EventPriority p, boolean c, Class<T> t, Consumer<T> f) { L.computeIfAbsent(t, k -> new ArrayList<>()).add((Consumer<Object>) f); }
  static void fire(Object e) { for (Consumer<Object> f : L.getOrDefault(e.getClass(), List.of())) f.accept(e); } }`);
w('net/minecraftforge/fml/javafmlmod/FMLJavaModLoadingContext.java', `package net.minecraftforge.fml.javafmlmod; public class FMLJavaModLoadingContext { static final FMLJavaModLoadingContext I = new FMLJavaModLoadingContext(); public static FMLJavaModLoadingContext get() { return I; } public net.minecraftforge.eventbus.api.IEventBus getModEventBus() { return new net.minecraftforge.eventbus.api.IEventBus(){}; } }`);
w('net/minecraftforge/api/distmarker/Dist.java', `package net.minecraftforge.api.distmarker; public enum Dist { CLIENT, DEDICATED_SERVER }`);
w('net/minecraftforge/fml/DistExecutor.java', `package net.minecraftforge.fml; import java.util.function.Supplier; public class DistExecutor { public static void unsafeRunWhenOn(net.minecraftforge.api.distmarker.Dist d, Supplier<Runnable> r) { if (d == net.minecraftforge.api.distmarker.Dist.CLIENT) r.get().run(); } }`);
w('net/minecraftforge/common/ForgeSpawnEggItem.java', `package net.minecraftforge.common; import java.util.function.Supplier; public class ForgeSpawnEggItem extends net.minecraft.world.item.Item { public final Supplier<?> type; public ForgeSpawnEggItem(Supplier<? extends net.minecraft.world.entity.EntityType<? extends net.minecraft.world.entity.Mob>> t, int a, int b, Properties p) { super(p); type = t; props.log.add("huevo " + Integer.toHexString(a) + "/" + Integer.toHexString(b)); } }`);
w('net/minecraftforge/event/entity/EntityAttributeCreationEvent.java', `package net.minecraftforge.event.entity; public class EntityAttributeCreationEvent { public final java.util.Map<Object, Object> M = new java.util.LinkedHashMap<>(); public void put(net.minecraft.world.entity.EntityType<? extends net.minecraft.world.entity.LivingEntity> t, net.minecraft.world.entity.ai.attributes.AttributeSupplier s) { M.put(t, s); } }`);
w('net/minecraftforge/event/entity/SpawnPlacementRegisterEvent.java', `package net.minecraftforge.event.entity; import net.minecraft.world.entity.*; public class SpawnPlacementRegisterEvent { public enum Operation { OR, AND, REPLACE } public final java.util.List<Object> R = new java.util.ArrayList<>();
  public <T extends Entity> void register(EntityType<T> t, SpawnPlacements.Type p, net.minecraft.world.level.levelgen.Heightmap.Types h, SpawnPlacements.SpawnPredicate<T> pr, Operation o) { R.add(pr); } }`);
w('net/minecraftforge/client/event/EntityRenderersEvent.java', `package net.minecraftforge.client.event; import net.minecraft.client.renderer.entity.*; import net.minecraft.world.entity.*; public class EntityRenderersEvent { public static class RegisterRenderers { public final java.util.List<Object> R = new java.util.ArrayList<>();
  public <T extends Entity> void registerEntityRenderer(EntityType<? extends T> t, EntityRendererProvider<T> p) { R.add(p.${MS.providerCreate}(new EntityRendererProvider.Context())); } } }`);
w('net/minecraftforge/registries/IForgeRegistry.java', `package net.minecraftforge.registries; public interface IForgeRegistry<T> { T getValue(net.minecraft.resources.ResourceLocation k); }`);
w('net/minecraftforge/registries/ForgeRegistries.java', `package net.minecraftforge.registries; import net.minecraft.resources.ResourceLocation;
public class ForgeRegistries {
  public static final IForgeRegistry<Object> BLOCKS = k -> null;
  public static final IForgeRegistry<Object> ITEMS = k -> { Log.add("item " + k); return new net.minecraft.world.item.Item(new net.minecraft.world.item.Item.Properties()); };
  public static final IForgeRegistry<Object> ENTITY_TYPES = k -> { Log.add("tipo " + k); return net.minecraft.world.entity.EntityType.generico(); };
  public static final IForgeRegistry<Object> MOB_EFFECTS = k -> { Log.add("efecto " + k); return new net.minecraft.world.effect.MobEffect(); };
  public static final IForgeRegistry<Object> SOUND_EVENTS = k -> { Log.add("sonido " + k); return new net.minecraft.sounds.SoundEvent(); };
}`);
w('net/minecraftforge/registries/Log.java', `package net.minecraftforge.registries; public class Log { public static final java.util.List<String> L = new java.util.ArrayList<>(); public static void add(String s) { L.add(s); } }`);
w('net/minecraftforge/registries/RegistryObject.java', `package net.minecraftforge.registries; import java.util.function.Supplier; public class RegistryObject<T> implements Supplier<T> { final Supplier<? extends T> s; T v; public final String id; RegistryObject(String id, Supplier<? extends T> s) { this.id = id; this.s = s; } public T get() { if (v == null) { v = s.get(); if (v == null) throw new RuntimeException("null en " + id); } return v; } }`);
w('net/minecraftforge/registries/DeferredRegister.java', `package net.minecraftforge.registries; import java.util.*; import java.util.function.Supplier;
public class DeferredRegister<T> { public static final List<RegistryObject<?>> ALL = new ArrayList<>(); public static int buses = 0; final String modid;
  DeferredRegister(String m) { modid = m; }
  public static <B> DeferredRegister<B> create(IForgeRegistry<B> r, String m) { return new DeferredRegister<>(m); }
  public static <B> DeferredRegister<B> create(net.minecraft.resources.ResourceKey<?> k, String m) { if (k == null) throw new RuntimeException("clave nula"); return new DeferredRegister<>(m); }
  public <I extends T> RegistryObject<I> register(String name, Supplier<? extends I> s) { RegistryObject<I> r = new RegistryObject<>(modid + ":" + name, s); ALL.add(r); return r; }
  public void register(net.minecraftforge.eventbus.api.IEventBus b) { buses++; } }`);
w('net/minecraft/resources/ResourceKey.java', `package net.minecraft.resources; public class ResourceKey<T> {}`);
w('net/minecraft/core/registries/Registries.java', `package net.minecraft.core.registries; public class Registries { public static final net.minecraft.resources.ResourceKey<Object> ${m['Registries.CREATIVE_MODE_TAB']} = new net.minecraft.resources.ResourceKey<>(); }`);
w('net/minecraft/world/level/ItemLike.java', `package net.minecraft.world.level; public interface ItemLike {}`);
w('net/minecraft/world/level/block/SoundType.java', `package net.minecraft.world.level.block; public class SoundType {\n${fieldsOf('SoundType', T.sound)}\n}`);
w('net/minecraft/world/level/material/MapColor.java', `package net.minecraft.world.level.material; public class MapColor {\n${fieldsOf('MapColor', T.mapColor)}\n}`);
const pr = (n, args) => `    public Properties ${m['Props.' + n]}(${args || ''}) { log.add("${n}"); return this; }`;
w('net/minecraft/world/level/block/state/BlockBehaviour.java', `package net.minecraft.world.level.block.state; import java.util.*; import java.util.function.ToIntFunction;
public abstract class BlockBehaviour { public final Properties props; protected BlockBehaviour(Properties p) { props = p; }
  public static class Properties { public final List<String> log = new ArrayList<>(); public int light = -1; private Properties() {}
    public static Properties ${m['Props.of']}() { return new Properties(); }
${pr('strength2', 'float a, float b')}
${pr('strength', 'float a')}
    public Properties ${m['Props.sound']}(net.minecraft.world.level.block.SoundType s) { if (s == null) throw new RuntimeException("sonido nulo"); log.add("sound"); return this; }
    public Properties ${m['Props.mapColor']}(net.minecraft.world.level.material.MapColor c) { if (c == null) throw new RuntimeException("color nulo"); log.add("mapColor"); return this; }
    public Properties ${m['Props.lightLevel']}(ToIntFunction<Object> f) { light = f.applyAsInt(null); log.add("light=" + light); return this; }
${pr('requiresCorrectToolForDrops')}
${pr('noOcclusion')}
${pr('friction', 'float f')}
${pr('noCollission')}
${pr('randomTicks')}
${pr('speedFactor', 'float f')}
${pr('jumpFactor', 'float f')}
${pr('instabreak')}
${pr('ignitedByLava')}
  } }`);
w('net/minecraft/world/level/block/Block.java', `package net.minecraft.world.level.block; public class Block extends net.minecraft.world.level.block.state.BlockBehaviour implements net.minecraft.world.level.ItemLike { public Block(Properties p) { super(p); } }`);
w('net/minecraft/world/food/FoodProperties.java', `package net.minecraft.world.food; public class FoodProperties { public int n; public float s; FoodProperties(int n, float s) { this.n = n; this.s = s; }
  public static class Builder { int n; float s; public Builder() {}
    public Builder ${m['FoodB.nutrition']}(int v) { n = v; return this; } public Builder ${m['FoodB.saturationMod']}(float v) { s = v; return this; }
    public Builder ${m['FoodB.meat']}() { return this; } public Builder ${m['FoodB.alwaysEat']}() { return this; } public Builder ${m['FoodB.fast']}() { return this; }
    public FoodProperties ${m['FoodB.build']}() { return new FoodProperties(n, s); } } }`);
w('net/minecraft/world/item/Rarity.java', `package net.minecraft.world.item; public enum Rarity { COMMON, UNCOMMON, RARE, EPIC }`);
w('net/minecraft/world/item/Item.java', `package net.minecraft.world.item; import java.util.*; public class Item implements net.minecraft.world.level.ItemLike { public final Properties props; public Item(Properties p) { props = p; }
  public static class Properties { public final List<String> log = new ArrayList<>(); public Properties() {}
    public Properties ${m['ItemProps.stacksTo']}(int n) { log.add("stack=" + n); return this; }
    public Properties ${m['ItemProps.food']}(net.minecraft.world.food.FoodProperties f) { log.add("food=" + f.n + "/" + f.s); return this; }
    public Properties ${m['ItemProps.fireResistant']}() { log.add("fire"); return this; }
    public Properties ${m['ItemProps.rarity']}(Rarity r) { log.add("rarity=" + r); return this; }
    public Properties ${m['ItemProps.durability']}(int d) { log.add("durability=" + d); return this; } } }`);
w('net/minecraft/world/item/BlockItem.java', `package net.minecraft.world.item; public class BlockItem extends Item { public BlockItem(net.minecraft.world.level.block.Block b, Properties p) { super(p); if (b == null) throw new RuntimeException("bloque nulo"); } }`);
w('net/minecraft/world/item/Tier.java', `package net.minecraft.world.item; public interface Tier {}`);
w('net/minecraft/world/item/Tiers.java', `package net.minecraft.world.item; public enum Tiers implements Tier { WOOD, STONE, IRON, DIAMOND, GOLD, NETHERITE }`);
w('net/minecraft/world/item/ArmorMaterial.java', `package net.minecraft.world.item; public interface ArmorMaterial {}`);
w('net/minecraft/world/item/ArmorMaterials.java', `package net.minecraft.world.item; public enum ArmorMaterials implements ArmorMaterial { LEATHER, CHAIN, IRON, GOLD, DIAMOND, TURTLE, NETHERITE }`);
w('net/minecraft/world/item/ArmorItem.java', `package net.minecraft.world.item; public class ArmorItem extends Item { public enum Type { HELMET, CHESTPLATE, LEGGINGS, BOOTS } public ArmorItem(ArmorMaterial m, Type t, Properties p) { super(p); if (m == null || t == null) throw new RuntimeException("armadura"); } }`);
for (const [n, sig] of [['SwordItem', 'Tier t, int a, float b'], ['PickaxeItem', 'Tier t, int a, float b'], ['HoeItem', 'Tier t, int a, float b'], ['AxeItem', 'Tier t, float a, float b'], ['ShovelItem', 'Tier t, float a, float b']])
  w(`net/minecraft/world/item/${n}.java`, `package net.minecraft.world.item; public class ${n} extends Item { public ${n}(${sig}, Properties p) { super(p); if (t == null) throw new RuntimeException("tier"); } }`);
w('net/minecraft/world/item/ItemStack.java', `package net.minecraft.world.item; public class ItemStack { public final net.minecraft.world.level.ItemLike it; public ItemStack(net.minecraft.world.level.ItemLike i) { it = i; } }`);
w('net/minecraft/network/chat/Component.java', `package net.minecraft.network.chat; public interface Component { static MutableComponent ${m['Component.translatable']}(String k) { return new MutableComponent(k); } static MutableComponent ${m['Component.literal']}(String k) { return new MutableComponent(k); } }`);
w('net/minecraft/network/chat/MutableComponent.java', `package net.minecraft.network.chat; public class MutableComponent implements Component { public final String key; MutableComponent(String k) { key = k; } }`);
w('net/minecraft/world/item/CreativeModeTab.java', `package net.minecraft.world.item; import java.util.*; import java.util.function.Supplier; import net.minecraft.network.chat.Component;
public class CreativeModeTab { public Component title; public Supplier<ItemStack> icon; public DisplayItemsGenerator gen;
  public static Builder builder() { return new Builder(); }
  public static class Builder { CreativeModeTab t = new CreativeModeTab();
    public Builder ${m['TabB.title']}(Component c) { t.title = c; return this; } public Builder ${m['TabB.icon']}(Supplier<ItemStack> s) { t.icon = s; return this; }
    public Builder ${m['TabB.displayItems']}(DisplayItemsGenerator g) { t.gen = g; return this; } public CreativeModeTab ${m['TabB.build']}() { return t; } }
  public static class ItemDisplayParameters {}
  public interface DisplayItemsGenerator { void ${m['TabGen.accept']}(ItemDisplayParameters p, Output o); }
  public interface Output { void real(Object o); default void ${m['TabOut.accept']}(net.minecraft.world.level.ItemLike i) { if (i == null) throw new RuntimeException("item nulo"); real(i); } } }`);

// ---- entidades (mobs) ----
const ms = MS;
w('net/minecraft/resources/ResourceLocation.java', `package net.minecraft.resources; public class ResourceLocation { public final String s; public ResourceLocation(String s) { if (!s.matches("[a-z0-9_.-]+:[a-z0-9_./-]+")) throw new RuntimeException("id malo " + s); this.s = s; } public String toString() { return s; } }`);
w('net/minecraft/sounds/SoundEvent.java', `package net.minecraft.sounds; public class SoundEvent {}`);
w('net/minecraft/world/effect/MobEffect.java', `package net.minecraft.world.effect; public class MobEffect {}`);
w('net/minecraft/world/effect/MobEffectInstance.java', `package net.minecraft.world.effect; public class MobEffectInstance { public final int d, a; public MobEffectInstance(MobEffect e, int d, int a) { if (e == null) throw new RuntimeException("efecto nulo"); this.d = d; this.a = a; } }`);
w('net/minecraft/world/damagesource/DamageSource.java', `package net.minecraft.world.damagesource; public class DamageSource {}`);
w('net/minecraft/world/InteractionHand.java', `package net.minecraft.world; public enum InteractionHand { MAIN_HAND, OFF_HAND }`);
w('net/minecraft/world/InteractionResult.java', `package net.minecraft.world; public enum InteractionResult { SUCCESS, PASS }`);
w('net/minecraft/core/BlockPos.java', `package net.minecraft.core; public class BlockPos {}`);
w('net/minecraft/util/RandomSource.java', `package net.minecraft.util; public interface RandomSource {}`);
w('net/minecraft/world/entity/MobSpawnType.java', `package net.minecraft.world.entity; public enum MobSpawnType { NATURAL }`);
w('net/minecraft/world/entity/MobCategory.java', `package net.minecraft.world.entity; public enum MobCategory { MONSTER, CREATURE, AMBIENT, MISC }`);
w('net/minecraft/world/level/LevelAccessor.java', `package net.minecraft.world.level; public interface LevelAccessor {}`);
w('net/minecraft/world/level/ServerLevelAccessor.java', `package net.minecraft.world.level; public interface ServerLevelAccessor extends LevelAccessor {}`);
w('net/minecraft/world/level/levelgen/Heightmap.java', `package net.minecraft.world.level.levelgen; public class Heightmap { public enum Types { MOTION_BLOCKING_NO_LEAVES, WORLD_SURFACE } }`);
w('net/minecraft/world/level/Explosion.java', `package net.minecraft.world.level; public class Explosion {}`);
w('net/minecraft/world/entity/SpawnPlacements.java', `package net.minecraft.world.entity; public class SpawnPlacements { public enum Type { ON_GROUND, IN_WATER, NO_RESTRICTIONS }
  public interface SpawnPredicate<T extends Entity> { boolean ${ms.spawnTest}(EntityType<T> t, net.minecraft.world.level.ServerLevelAccessor l, MobSpawnType s, net.minecraft.core.BlockPos p, net.minecraft.util.RandomSource r); } }`);
w('net/minecraft/world/level/Level.java', `package net.minecraft.world.level; import net.minecraft.world.entity.*; import net.minecraftforge.registries.Log;
public class Level implements ServerLevelAccessor { public final boolean ${ms.isClientSide} = false; public boolean dia = true;
  public boolean ${ms.isDay}() { return dia; } public boolean ${ms.isNight}() { return !dia; }
  public net.minecraft.world.entity.player.Player jugador = new net.minecraft.world.entity.player.Player(this);
  public net.minecraft.world.entity.player.Player ${ms.getNearestPlayer}(Entity e, double r) { return jugador; }
  public Explosion ${ms.explode}(Entity e, double x, double y, double z, float p, ExplosionInteraction i) { Log.add("explota " + p + " " + i); return new Explosion(); }
  public boolean ${ms.addFreshEntity}(Entity e) { Log.add("aparece " + e.getClass().getSimpleName()); return true; }
  public enum ExplosionInteraction { NONE, BLOCK, MOB, TNT } }`);
w('net/minecraft/server/level/ServerLevel.java', `package net.minecraft.server.level; public class ServerLevel extends net.minecraft.world.level.Level {}`);
w('net/minecraft/world/entity/Entity.java', `package net.minecraft.world.entity; import net.minecraftforge.registries.Log; import net.minecraft.world.level.Level;
public class Entity { public int ${ms.tickCount}; public final Level lvl; public final EntityType<?> tipo; public double px = 1, py = 64, pz = 3;
  public Entity(EntityType<?> t, Level l) { tipo = t; lvl = l; }
  public Level ${ms.level}() { return lvl; }
  public double ${ms.getX}() { return px; } public double ${ms.getY}() { return py; } public double ${ms.getZ}() { return pz; }
  public boolean ${ms.isInWater}() { return false; } public boolean ${ms.onGround}() { return true; } public boolean ${ms.isOnFire}() { return false; }
  public float ${ms.distanceTo}(Entity e) { return 5f; }
  public void ${ms.push}(double x, double y, double z) { Log.add("empuja " + x + "," + y + "," + z); }
  public void ${ms.teleportTo}(double x, double y, double z) { Log.add("tp " + x + "," + y + "," + z); }
  public void ${ms.moveTo}(double x, double y, double z) {}
  public net.minecraft.world.entity.item.ItemEntity ${ms.spawnAtLocation}(net.minecraft.world.level.ItemLike i) { Log.add("suelta"); return null; }
  public void ${ms.playSound}(net.minecraft.sounds.SoundEvent s, float a, float b) { Log.add("suena " + a + "/" + b); }
  public void ${ms.setSecondsOnFire}(int s) { Log.add("fuego " + s); }
  public void ${ms.discard}() { Log.add("quitar"); } public void ${ms.kill}() { Log.add("matar"); }
  public void ${ms.sendSystemMessage}(net.minecraft.network.chat.Component c) {} }`);
w('net/minecraft/world/entity/item/ItemEntity.java', `package net.minecraft.world.entity.item; public class ItemEntity {}`);
w('net/minecraft/world/entity/LivingEntity.java', `package net.minecraft.world.entity; import net.minecraftforge.registries.Log; import net.minecraft.world.level.Level;
public class LivingEntity extends Entity { public float vida = 10; public LivingEntity(EntityType<?> t, Level l) { super(t, l); }
  public boolean ${ms.hurt}(net.minecraft.world.damagesource.DamageSource s, float a) { vida -= a; return true; }
  public void ${ms.die}(net.minecraft.world.damagesource.DamageSource s) {}
  public void ${ms.heal}(float a) { vida += a; Log.add("cura " + a); }
  public float ${ms.getHealth}() { return vida; } public float ${ms.getMaxHealth}() { return 20; }
  public boolean ${ms.addEffect}(net.minecraft.world.effect.MobEffectInstance e) { Log.add("efecto " + e.d + "t nivel " + e.a); return true; }
  public net.minecraft.resources.ResourceLocation ${ms.getLootTable}() { return null; } }`);
w('net/minecraft/world/entity/player/Player.java', `package net.minecraft.world.entity.player; import net.minecraftforge.registries.Log;
public class Player extends net.minecraft.world.entity.LivingEntity { public Player(net.minecraft.world.level.Level l) { super(null, l); }
  public void ${ms.sendSystemMessage}(net.minecraft.network.chat.Component c) { Log.add("dice: " + ((net.minecraft.network.chat.MutableComponent) c).key); } }`);
w('net/minecraft/world/entity/Mob.java', `package net.minecraft.world.entity; import net.minecraft.world.level.Level;
public class Mob extends LivingEntity { public LivingEntity objetivo; public Mob(EntityType<?> t, Level l) { super(t, l); }
  protected void ${ms.customServerAiStep}() {}
  protected net.minecraft.world.InteractionResult ${ms.mobInteract}(net.minecraft.world.entity.player.Player p, net.minecraft.world.InteractionHand h) { return net.minecraft.world.InteractionResult.PASS; }
  public boolean ${ms.doHurtTarget}(Entity e) { return true; }
  public LivingEntity ${ms.getTarget}() { return objetivo; } }`);
w('net/minecraft/world/entity/AgeableMob.java', `package net.minecraft.world.entity; public abstract class AgeableMob extends Mob { public AgeableMob(EntityType<?> t, net.minecraft.world.level.Level l) { super(t, l); } public abstract AgeableMob ${ms.getBreedOffspring}(net.minecraft.server.level.ServerLevel s, AgeableMob o); }`);
w('net/minecraft/world/entity/monster/Monster.java', `package net.minecraft.world.entity.monster; import net.minecraft.world.entity.*;
public class Monster extends Mob { public Monster(EntityType<? extends Monster> t, net.minecraft.world.level.Level l) { super(t, l); }
  public static boolean ${ms.monsterRules}(EntityType<? extends Monster> t, net.minecraft.world.level.ServerLevelAccessor l, MobSpawnType s, net.minecraft.core.BlockPos p, net.minecraft.util.RandomSource r) { return true; } }`);
w('net/minecraft/world/entity/animal/Animal.java', `package net.minecraft.world.entity.animal; import net.minecraft.world.entity.*;
public abstract class Animal extends AgeableMob { public Animal(EntityType<? extends Animal> t, net.minecraft.world.level.Level l) { super(t, l); }
  public static boolean ${ms.animalRules}(EntityType<? extends Animal> t, net.minecraft.world.level.LevelAccessor l, MobSpawnType s, net.minecraft.core.BlockPos p, net.minecraft.util.RandomSource r) { return true; } }`);
w('net/minecraft/world/entity/ai/attributes/Attribute.java', `package net.minecraft.world.entity.ai.attributes; public class Attribute {}`);
w('net/minecraft/world/entity/ai/attributes/Attributes.java', `package net.minecraft.world.entity.ai.attributes; public class Attributes {\n${Object.values(MG.ATTR).map(f => `  public static final Attribute ${f} = new Attribute();`).join('\n')}\n}`);
w('net/minecraft/world/entity/ai/attributes/AttributeSupplier.java', `package net.minecraft.world.entity.ai.attributes; import java.util.*; public class AttributeSupplier { public final Map<Attribute, Double> m; AttributeSupplier(Map<Attribute, Double> m) { this.m = m; }
  public static class Builder { final Map<Attribute, Double> m = new LinkedHashMap<>(); public Builder ${ms.attrAdd}(Attribute a, double v) { if (a == null) throw new RuntimeException("atributo nulo"); m.put(a, v); return this; } public AttributeSupplier ${ms.attrBuild}() { return new AttributeSupplier(m); } } }`);
w('net/minecraft/world/entity/EntityType.java', `package net.minecraft.world.entity; import net.minecraft.world.level.Level;
public class EntityType<T extends Entity> { final EntityFactory<T> f; public final String id; public float w, h; public MobCategory cat;
  EntityType(EntityFactory<T> f, String id) { this.f = f; this.id = id; }
  public static EntityType<Entity> generico() { return new EntityType<>((t, l) -> new Entity(t, l), "generico"); }
  public T ${ms.etCreate}(Level l) { return f.${ms.factoryCreate}(this, l); }
  public interface EntityFactory<T extends Entity> { T ${ms.factoryCreate}(EntityType<T> t, Level l); }
  public static class Builder<T extends Entity> { final EntityFactory<T> f; final MobCategory c; float w, h;
    Builder(EntityFactory<T> f, MobCategory c) { this.f = f; this.c = c; }
    public static <T extends Entity> Builder<T> ${ms.etOf}(EntityFactory<T> f, MobCategory c) { return new Builder<>(f, c); }
    public Builder<T> ${ms.etSized}(float w, float h) { this.w = w; this.h = h; return this; }
    public EntityType<T> ${ms.etBuild}(String id) { EntityType<T> t = new EntityType<>(f, id); t.w = w; t.h = h; t.cat = c; return t; } } }`);
w('com/mojang/blaze3d/vertex/PoseStack.java', `package com.mojang.blaze3d.vertex; public class PoseStack { public float s = 1; public void ${ms.poseScale}(float a, float b, float c) { s *= a; } }`);
w('net/minecraft/client/renderer/entity/EntityRendererProvider.java', `package net.minecraft.client.renderer.entity; public interface EntityRendererProvider<T extends net.minecraft.world.entity.Entity> { EntityRenderer<T> ${ms.providerCreate}(Context c); class Context {} }`);
w('net/minecraft/client/renderer/entity/EntityRenderer.java', `package net.minecraft.client.renderer.entity; public abstract class EntityRenderer<T extends net.minecraft.world.entity.Entity> { protected EntityRenderer(EntityRendererProvider.Context c) {} public abstract net.minecraft.resources.ResourceLocation ${ms.getTextureLocation}(T e); }`);
w('net/minecraft/client/renderer/entity/LivingEntityRenderer.java', `package net.minecraft.client.renderer.entity; public abstract class LivingEntityRenderer<T extends net.minecraft.world.entity.LivingEntity> extends EntityRenderer<T> { protected LivingEntityRenderer(EntityRendererProvider.Context c) { super(c); } protected void ${ms.scale}(T e, com.mojang.blaze3d.vertex.PoseStack p, float f) {} }`);
for (const [k, b] of Object.entries(MG.BASES)) {
  const simple = b.ent.split('/').pop(), pk = b.ent.split('/').slice(0, -1).join('.'), parent = b.animal ? 'net.minecraft.world.entity.animal.Animal' : (b.attrOwner !== b.ent ? b.attrOwner.replace(/\//g, '.') : 'net.minecraft.world.entity.monster.Monster');
  const st = `public static net.minecraft.world.entity.ai.attributes.AttributeSupplier.Builder ${b.attr}() { return new net.minecraft.world.entity.ai.attributes.AttributeSupplier.Builder(); }`;
  if (b.attrOwner !== b.ent) w(b.attrOwner + '.java', `package ${pk}; public abstract class ${b.attrOwner.split('/').pop()} extends net.minecraft.world.entity.monster.Monster { public ${b.attrOwner.split('/').pop()}(net.minecraft.world.entity.EntityType<? extends net.minecraft.world.entity.monster.Monster> t, net.minecraft.world.level.Level l) { super(t, l); } ${st} }`);
  w(b.ent + '.java', `package ${pk}; public class ${simple} extends ${parent} { public ${simple}(net.minecraft.world.entity.EntityType<? extends ${simple}> t, net.minecraft.world.level.Level l) { super((net.minecraft.world.entity.EntityType) t, l); } ${b.attrOwner === b.ent ? st : ''} ${b.animal ? `public net.minecraft.world.entity.AgeableMob ${ms.getBreedOffspring}(net.minecraft.server.level.ServerLevel s, net.minecraft.world.entity.AgeableMob o) { return null; }` : ''} }`);
  const rs = b.rend.split('/').pop();
  w(b.rend + '.java', `package net.minecraft.client.renderer.entity; public class ${rs} extends LivingEntityRenderer<${b.ent.replace(/\//g, '.')}> { public ${rs}(EntityRendererProvider.Context c) { super(c); } public net.minecraft.resources.ResourceLocation ${ms.getTextureLocation}(${b.ent.replace(/\//g, '.')} e) { return new net.minecraft.resources.ResourceLocation("minecraft:textures/entity/${k}.png"); } }`);
}

w('Prueba.java', `import java.util.*; import net.minecraftforge.registries.*; import net.minecraft.world.item.*;
public class Prueba {
  static java.lang.reflect.Method buscar(Class<?> c, String n) { for (; c != null; c = c.getSuperclass()) for (var m : c.getDeclaredMethods()) if (m.getName().equals(n) && !m.isBridge()) { m.setAccessible(true); return m; } throw new RuntimeException("no está " + n); }
  public static void main(String[] a) throws Exception {
  Class<?> c = Class.forName(a[0]);
  if (!c.isAnnotationPresent(net.minecraftforge.fml.common.Mod.class)) throw new RuntimeException("falta @Mod");
  System.out.println("@Mod(\\"" + c.getAnnotation(net.minecraftforge.fml.common.Mod.class).value() + "\\")");
  c.getConstructor().newInstance();
  if (DeferredRegister.buses < 3) throw new RuntimeException("registros sin conectar: " + DeferredRegister.buses);
  for (RegistryObject<?> r : DeferredRegister.ALL) { Object v = r.get(); String extra = "";
    if (v instanceof net.minecraft.world.level.block.Block) extra = ((net.minecraft.world.level.block.Block) v).props.log.toString();
    else if (v instanceof Item) extra = ((Item) v).props.log.toString();
    else if (v instanceof CreativeModeTab) { CreativeModeTab t = (CreativeModeTab) v; ItemStack s = t.icon.get(); List<Object> got = new ArrayList<>(); t.gen.${m['TabGen.accept']}(new CreativeModeTab.ItemDisplayParameters(), got::add); extra = "titulo=" + ((net.minecraft.network.chat.MutableComponent) t.title).key + " icono=" + s.it.getClass().getSimpleName() + " items=" + got.size(); }
    System.out.println("  " + r.id + " -> " + v.getClass().getSimpleName() + " " + extra); }
  // ---- mobs: eventos de Forge y comportamiento ----
  var ae = new net.minecraftforge.event.entity.EntityAttributeCreationEvent(); net.minecraftforge.eventbus.api.IEventBus.fire(ae);
  for (var en : ae.M.entrySet()) System.out.println("  atributos " + ((net.minecraft.world.entity.EntityType<?>) en.getKey()).id + " -> " + ((net.minecraft.world.entity.ai.attributes.AttributeSupplier) en.getValue()).m.size());
  var se = new net.minecraftforge.event.entity.SpawnPlacementRegisterEvent(); net.minecraftforge.eventbus.api.IEventBus.fire(se);
  for (Object pr : se.R) System.out.println("  regla de aparición " + pr.getClass().getSimpleName() + " = " + ((net.minecraft.world.entity.SpawnPlacements.SpawnPredicate) pr).${MS.spawnTest}(null, null, null, null, null));
  var re = new net.minecraftforge.client.event.EntityRenderersEvent.RegisterRenderers(); net.minecraftforge.eventbus.api.IEventBus.fire(re);
  for (Object r : re.R) { var ps = new com.mojang.blaze3d.vertex.PoseStack(); var sc = buscar(r.getClass(), "${MS.scale}"); sc.invoke(r, null, ps, 0f);
    System.out.println("  dibujo " + r.getClass().getSimpleName() + " textura=" + ((net.minecraft.client.renderer.entity.EntityRenderer) r).${MS.getTextureLocation}(null) + " escala=" + ps.s); }
  int mobs = 0;
  for (RegistryObject<?> r : DeferredRegister.ALL) { if (!(r.get() instanceof net.minecraft.world.entity.EntityType)) continue; mobs++;
    var t = (net.minecraft.world.entity.EntityType<?>) r.get(); var lvl = new net.minecraft.server.level.ServerLevel();
    var e = (net.minecraft.world.entity.Mob) t.${MS.etCreate}(lvl); e.objetivo = lvl.jugador; Log.L.clear();
    for (int i = 0; i <= 40; i++) { e.${MS.tickCount} = i; buscar(e.getClass(), "${MS.customServerAiStep}").invoke(e); }
    buscar(e.getClass(), "${MS.hurt}").invoke(e, new net.minecraft.world.damagesource.DamageSource(), 2f);
    buscar(e.getClass(), "${MS.mobInteract}").invoke(e, lvl.jugador, net.minecraft.world.InteractionHand.MAIN_HAND);
    buscar(e.getClass(), "${MS.doHurtTarget}").invoke(e, lvl.jugador);
    buscar(e.getClass(), "${MS.die}").invoke(e, new net.minecraft.world.damagesource.DamageSource());
    String hijo = ""; if (e instanceof net.minecraft.world.entity.AgeableMob) hijo = " cría=" + ((net.minecraft.world.entity.AgeableMob) e).${MS.getBreedOffspring}(lvl, null).getClass().getSimpleName();
    System.out.println("  mob " + t.id + " (" + e.getClass().getSuperclass().getSimpleName() + ", " + t.w + "x" + t.h + ", " + t.cat + ")" + hijo + "\\n     hizo: " + new LinkedHashSet<>(Log.L)); }
  System.out.println("OK: " + DeferredRegister.ALL.size() + " registros funcionan, " + mobs + " mobs");
} }`);

(async () => {
  const { jar, files, main } = await Gen.buildMod(ejemplo);
  fs.writeFileSync(path.join(out, ejemplo.mod.id + '.jar'), jar);
  // abre el jar con nuestro lector para probarlo también
  const z = Zip.readZip(jar);
  for (const n of z.names) { const b = await z.read(n); const f = path.join(modDir, n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); }
  console.log('jar: ' + jar.length + ' bytes, ' + files.length + ' archivos');
  const srcs = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.java')) srcs.push(p); } })(stubs);
  cp.execFileSync('javac', ['-nowarn', '-Xlint:none', '-d', path.join(out, 'stubcls')].concat(srcs), { stdio: ["ignore", "ignore", "inherit"] });
  const cpth = [path.join(out, 'stubcls'), modDir].join(path.delimiter);
  const r = cp.spawnSync('java', ['-Xverify:all', '-Dstdout.encoding=UTF-8', '-cp', cpth, 'Prueba', main.replace(/\//g, '.')], { encoding: 'utf8' });
  process.stdout.write(r.stdout); process.stderr.write((r.stderr || '').split('\n').filter(l => !/Picked up/.test(l)).join('\n'));
  // JSON válido
  for (const f of files) if (f.name.endsWith('.json') || f.name.endsWith('.mcmeta')) JSON.parse(typeof f.data === 'string' ? f.data : new TextDecoder().decode(f.data));
  if (r.status !== 0 || !/OK:/.test(r.stdout)) { console.error('FALLÓ'); process.exit(1); }
  console.log('Todo bien. Jar de ejemplo en ' + path.join(out, ejemplo.mod.id + '.jar'));
})().catch(e => { console.error(e); process.exit(1); });
