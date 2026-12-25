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

const out = path.join(process.env.RUNNER_TEMP || require('os').tmpdir(), 'forja-verificar');
fs.rmSync(out, { recursive: true, force: true });
const stubs = path.join(out, 'stubs'), modDir = path.join(out, 'mod');
fs.mkdirSync(stubs, { recursive: true }); fs.mkdirSync(modDir, { recursive: true });

function w(file, src) { const f = path.join(stubs, file); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, src); }
const m = T.m;
const fieldsOf = (cls, tbl) => Object.values(tbl).map(f => `  public static final ${cls} ${f} = new ${cls}();`).join('\n');

w('net/minecraftforge/fml/common/Mod.java', `package net.minecraftforge.fml.common; import java.lang.annotation.*; @Retention(RetentionPolicy.RUNTIME) @Target(ElementType.TYPE) public @interface Mod { String value(); }`);
w('net/minecraftforge/eventbus/api/IEventBus.java', `package net.minecraftforge.eventbus.api; public interface IEventBus {}`);
w('net/minecraftforge/fml/javafmlmod/FMLJavaModLoadingContext.java', `package net.minecraftforge.fml.javafmlmod; public class FMLJavaModLoadingContext { static final FMLJavaModLoadingContext I = new FMLJavaModLoadingContext(); public static FMLJavaModLoadingContext get() { return I; } public net.minecraftforge.eventbus.api.IEventBus getModEventBus() { return new net.minecraftforge.eventbus.api.IEventBus(){}; } }`);
w('net/minecraftforge/registries/IForgeRegistry.java', `package net.minecraftforge.registries; public interface IForgeRegistry<T> {}`);
w('net/minecraftforge/registries/ForgeRegistries.java', `package net.minecraftforge.registries; public class ForgeRegistries { public static final IForgeRegistry<Object> BLOCKS = new IForgeRegistry<Object>(){}; public static final IForgeRegistry<Object> ITEMS = new IForgeRegistry<Object>(){}; }`);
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
w('net/minecraft/network/chat/Component.java', `package net.minecraft.network.chat; public interface Component { static MutableComponent ${m['Component.translatable']}(String k) { return new MutableComponent(k); } }`);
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
w('Prueba.java', `import java.util.*; import net.minecraftforge.registries.*; import net.minecraft.world.item.*;
public class Prueba { public static void main(String[] a) throws Exception {
  Class<?> c = Class.forName(a[0]);
  if (!c.isAnnotationPresent(net.minecraftforge.fml.common.Mod.class)) throw new RuntimeException("falta @Mod");
  System.out.println("@Mod(\\"" + c.getAnnotation(net.minecraftforge.fml.common.Mod.class).value() + "\\")");
  c.getConstructor().newInstance();
  if (DeferredRegister.buses != 3) throw new RuntimeException("registros sin conectar: " + DeferredRegister.buses);
  for (RegistryObject<?> r : DeferredRegister.ALL) { Object v = r.get(); String extra = "";
    if (v instanceof net.minecraft.world.level.block.Block) extra = ((net.minecraft.world.level.block.Block) v).props.log.toString();
    else if (v instanceof Item) extra = ((Item) v).props.log.toString();
    else if (v instanceof CreativeModeTab) { CreativeModeTab t = (CreativeModeTab) v; ItemStack s = t.icon.get(); List<Object> got = new ArrayList<>(); t.gen.${m['TabGen.accept']}(new CreativeModeTab.ItemDisplayParameters(), got::add); extra = "titulo=" + ((net.minecraft.network.chat.MutableComponent) t.title).key + " icono=" + s.it.getClass().getSimpleName() + " items=" + got.size(); }
    System.out.println("  " + r.id + " -> " + v.getClass().getSimpleName() + " " + extra); }
  System.out.println("OK: " + DeferredRegister.ALL.size() + " registros funcionan");
} }`);

(async () => {
  const { jar, files, main } = await Gen.buildMod(ejemplo);
  fs.writeFileSync(path.join(out, ejemplo.mod.id + '.jar'), jar);
  // abre el jar con nuestro lector para probarlo también
  const z = Zip.readZip(jar);
  for (const n of z.names) { const b = await z.read(n); const f = path.join(modDir, n); fs.mkdirSync(path.dirname(f), { recursive: true }); fs.writeFileSync(f, b); }
  console.log('jar: ' + jar.length + ' bytes, ' + files.length + ' archivos');
  const srcs = []; (function walk(d) { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else if (p.endsWith('.java')) srcs.push(p); } })(stubs);
  cp.execFileSync('javac', ['-nowarn', '-d', path.join(out, 'stubcls')].concat(srcs), { stdio: 'inherit' });
  const cpth = [path.join(out, 'stubcls'), modDir].join(path.delimiter);
  const r = cp.spawnSync('java', ['-Xverify:all', '-cp', cpth, 'Prueba', main.replace(/\//g, '.')], { encoding: 'utf8' });
  process.stdout.write(r.stdout); process.stderr.write((r.stderr || '').split('\n').filter(l => !/Picked up/.test(l)).join('\n'));
  // JSON válido
  for (const f of files) if (f.name.endsWith('.json') || f.name.endsWith('.mcmeta')) JSON.parse(typeof f.data === 'string' ? f.data : new TextDecoder().decode(f.data));
  if (r.status !== 0 || !/OK:/.test(r.stdout)) { console.error('FALLÓ'); process.exit(1); }
  console.log('Todo bien. Jar de ejemplo en ' + path.join(out, ejemplo.mod.id + '.jar'));
})().catch(e => { console.error(e); process.exit(1); });
