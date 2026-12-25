// Forja Mod Maker — nombres "SRG" que usa Minecraft con Forge 1.20.1 al jugar.
// En el juego real los métodos de Minecraft no se llaman "strength" o "sound" sino m_60913_, m_60918_...
// Esta tabla está revisada contra el joined.tsrg oficial de MCPConfig 1.20.1 (20230612.114412).
// Las clases sí usan los nombres de Mojang, y las constantes de los enum (Tiers.IRON, Rarity.EPIC...) también.
'use strict';

(function (root) {
  const C = {
    Props: 'net/minecraft/world/level/block/state/BlockBehaviour$Properties',
    Block: 'net/minecraft/world/level/block/Block',
    SoundType: 'net/minecraft/world/level/block/SoundType',
    MapColor: 'net/minecraft/world/level/material/MapColor',
    Item: 'net/minecraft/world/item/Item',
    ItemProps: 'net/minecraft/world/item/Item$Properties',
    BlockItem: 'net/minecraft/world/item/BlockItem',
    Food: 'net/minecraft/world/food/FoodProperties',
    FoodB: 'net/minecraft/world/food/FoodProperties$Builder',
    Rarity: 'net/minecraft/world/item/Rarity',
    Tab: 'net/minecraft/world/item/CreativeModeTab',
    TabB: 'net/minecraft/world/item/CreativeModeTab$Builder',
    TabGen: 'net/minecraft/world/item/CreativeModeTab$DisplayItemsGenerator',
    TabParams: 'net/minecraft/world/item/CreativeModeTab$ItemDisplayParameters',
    TabOut: 'net/minecraft/world/item/CreativeModeTab$Output',
    Component: 'net/minecraft/network/chat/Component',
    MutComp: 'net/minecraft/network/chat/MutableComponent',
    ItemLike: 'net/minecraft/world/level/ItemLike',
    ItemStack: 'net/minecraft/world/item/ItemStack',
    Registries: 'net/minecraft/core/registries/Registries',
    ResourceKey: 'net/minecraft/resources/ResourceKey',
    Tier: 'net/minecraft/world/item/Tier',
    Tiers: 'net/minecraft/world/item/Tiers',
    ArmorMaterial: 'net/minecraft/world/item/ArmorMaterial',
    ArmorMaterials: 'net/minecraft/world/item/ArmorMaterials',
    ArmorItem: 'net/minecraft/world/item/ArmorItem',
    ArmorType: 'net/minecraft/world/item/ArmorItem$Type',
    Sword: 'net/minecraft/world/item/SwordItem',
    Pickaxe: 'net/minecraft/world/item/PickaxeItem',
    Axe: 'net/minecraft/world/item/AxeItem',
    Shovel: 'net/minecraft/world/item/ShovelItem',
    Hoe: 'net/minecraft/world/item/HoeItem',
    // Forge (estos nombres no cambian)
    DR: 'net/minecraftforge/registries/DeferredRegister',
    RO: 'net/minecraftforge/registries/RegistryObject',
    FR: 'net/minecraftforge/registries/ForgeRegistries',
    IFR: 'net/minecraftforge/registries/IForgeRegistry',
    Bus: 'net/minecraftforge/eventbus/api/IEventBus',
    FMLCtx: 'net/minecraftforge/fml/javafmlmod/FMLJavaModLoadingContext',
    ModAnn: 'Lnet/minecraftforge/fml/common/Mod;'
  };
  const L = (c) => 'L' + c + ';';

  const M_1_20_1 = {
    // BlockBehaviour.Properties
    'Props.of': 'm_284310_', 'Props.strength2': 'm_60913_', 'Props.strength': 'm_60978_', 'Props.sound': 'm_60918_',
    'Props.requiresCorrectToolForDrops': 'm_60999_', 'Props.lightLevel': 'm_60953_', 'Props.noOcclusion': 'm_60955_',
    'Props.friction': 'm_60911_', 'Props.mapColor': 'm_284180_', 'Props.noCollission': 'm_60910_', 'Props.randomTicks': 'm_60977_',
    'Props.speedFactor': 'm_60956_', 'Props.jumpFactor': 'm_60967_', 'Props.instabreak': 'm_60966_', 'Props.ignitedByLava': 'm_278183_',
    // Item.Properties
    'ItemProps.stacksTo': 'm_41487_', 'ItemProps.food': 'm_41489_', 'ItemProps.fireResistant': 'm_41486_', 'ItemProps.rarity': 'm_41497_', 'ItemProps.durability': 'm_41503_',
    // FoodProperties.Builder
    'FoodB.nutrition': 'm_38760_', 'FoodB.saturationMod': 'm_38758_', 'FoodB.meat': 'm_38757_', 'FoodB.alwaysEat': 'm_38765_', 'FoodB.fast': 'm_38766_', 'FoodB.build': 'm_38767_',
    // CreativeModeTab
    'TabB.title': 'm_257941_', 'TabB.icon': 'm_257737_', 'TabB.displayItems': 'm_257501_', 'TabB.build': 'm_257652_',
    'TabGen.accept': 'm_257865_', 'TabOut.accept': 'm_246326_',
    'Component.translatable': 'm_237115_', 'Component.literal': 'm_237113_',
    'Registries.CREATIVE_MODE_TAB': 'f_279569_'
  };
  const SOUND_1_20_1 = { WOOD: 'f_56736_', GRAVEL: 'f_56739_', GRASS: 'f_56740_', STONE: 'f_56742_', METAL: 'f_56743_', GLASS: 'f_56744_', WOOL: 'f_56745_', SAND: 'f_56746_', SNOW: 'f_56747_', LADDER: 'f_56748_', ANVIL: 'f_56749_', SLIME_BLOCK: 'f_56750_', HONEY_BLOCK: 'f_56751_', CORAL_BLOCK: 'f_56753_', BAMBOO: 'f_56754_', CROP: 'f_56758_', LANTERN: 'f_56762_', NETHERRACK: 'f_56720_', NETHER_BRICKS: 'f_56721_', NETHER_ORE: 'f_56723_', BONE_BLOCK: 'f_56724_', NETHERITE_BLOCK: 'f_56725_', ANCIENT_DEBRIS: 'f_56726_', CHAIN: 'f_56728_', AMETHYST: 'f_154654_', COPPER: 'f_154663_', MOSS: 'f_154669_', DEEPSLATE: 'f_154677_', DEEPSLATE_BRICKS: 'f_154678_', SCULK: 'f_222473_', MUD: 'f_222469_', CHERRY_WOOD: 'f_271497_', TUFF: 'f_154659_', CALCITE: 'f_154660_', BASALT: 'f_56718_', SOUL_SAND: 'f_56716_' };
  const MAPCOLOR_1_20_1 = { NONE: 'f_283808_', GRASS: 'f_283824_', SAND: 'f_283761_', WOOL: 'f_283930_', FIRE: 'f_283816_', ICE: 'f_283828_', METAL: 'f_283906_', PLANT: 'f_283915_', SNOW: 'f_283811_', CLAY: 'f_283744_', DIRT: 'f_283762_', STONE: 'f_283947_', WATER: 'f_283864_', WOOD: 'f_283825_', QUARTZ: 'f_283942_', COLOR_ORANGE: 'f_283750_', COLOR_MAGENTA: 'f_283931_', COLOR_LIGHT_BLUE: 'f_283869_', COLOR_YELLOW: 'f_283832_', COLOR_LIGHT_GREEN: 'f_283916_', COLOR_PINK: 'f_283765_', COLOR_GRAY: 'f_283818_', COLOR_LIGHT_GRAY: 'f_283779_', COLOR_CYAN: 'f_283772_', COLOR_PURPLE: 'f_283889_', COLOR_BLUE: 'f_283743_', COLOR_BROWN: 'f_283748_', COLOR_GREEN: 'f_283784_', COLOR_RED: 'f_283913_', COLOR_BLACK: 'f_283927_', GOLD: 'f_283757_', DIAMOND: 'f_283821_', LAPIS: 'f_283933_', EMERALD: 'f_283812_', NETHER: 'f_283820_', DEEPSLATE: 'f_283875_' };

  const TABLES = { '1.20.1': { m: M_1_20_1, sound: SOUND_1_20_1, mapColor: MAPCOLOR_1_20_1 } };
  function tableFor(mc) { return TABLES[mc] || null; }
  const SUPPORTED = Object.keys(TABLES);

  const api = { C, L, tableFor, SUPPORTED, SOUNDS: Object.keys(SOUND_1_20_1), MAPCOLORS: Object.keys(MAPCOLOR_1_20_1) };
  if (typeof module !== 'undefined' && module.exports) module.exports = api; else root.ForjaMappings = api;
})(typeof window !== 'undefined' ? window : globalThis);
