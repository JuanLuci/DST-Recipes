// Crafting stations (bancadas). Each grants a tech TREE at a given LEVEL.
// Effective level for a tree = max level among ACTIVE stations of that tree,
// so a higher tier auto-includes the lower (Alchemy >= Science Machine,
// Shadow Manipulator >= Prestihatitator).

// tree -> tiers (ascending). `level` = the tech level this station grants.
// `item` = inventory image of the building itself (preferred over the filter icon)
export const TREE_STATIONS = {
  SCIENCE: [
    { id: 'researchlab',  level: 1, name: 'Science Machine',    name_pt: 'Máquina de ciência',  icon: 'station_science', item: 'researchlab' },
    { id: 'researchlab2', level: 2, name: 'Alchemy Engine',     name_pt: 'Motor de alquimia',   icon: 'station_science', item: 'researchlab2' },
  ],
  MAGIC: [
    // NOTE: researchlab4 = Prestihatitator (Magic 2); researchlab3 = Shadow Manipulator (Magic 3)
    { id: 'researchlab4', level: 2, name: 'Prestihatitator',    name_pt: 'Prestichapelador',     icon: 'station_arcane', item: 'researchlab4' },
    { id: 'researchlab3', level: 3, name: 'Shadow Manipulator', name_pt: 'Manipulador de sombras',icon: 'station_arcane', item: 'researchlab3' },
  ],
  ANCIENT:     [{ id: 'ancient_altar', level: 4, name: 'Ancient Pseudoscience Station', name_pt: 'Estação de pseudociência ancestral', icon: 'station_crafting_table' }],
  CELESTIAL:   [{ id: 'moon_altar',    level: 3, name: 'Celestial Altar',   name_pt: 'Altar Celestial',     icon: 'station_celestial', item: 'moon_altar_icon' }],
  SHADOW:      [{ id: 'waxwelljournal',level: 3, name: 'Codex Umbra',       name_pt: 'Codex Umbra',         icon: 'station_shadow', item: 'waxwelljournal' }],
  SEAFARING:   [{ id: 'seafaring',     level: 2, name: 'Think Tank',        name_pt: 'Laboratório de Ideias',icon: 'station_seafaring', item: 'seafaring_prototyper' }],
  CARTOGRAPHY: [{ id: 'cartographydesk', level: 2, name: "Cartographer's Desk", name_pt: 'Escrivaninha de cartógrafo', icon: 'station_cartography', item: 'cartographydesk' }],
  FISHING:     [{ id: 'tacklestation', level: 2, name: 'Tackle Receptacle', name_pt: 'Receptáculo de Aparatos de Pesca', icon: 'station_fishing', item: 'tacklestation' }],
  SCULPTING:   [{ id: 'sculptingtable',level: 2, name: "Potter's Wheel",    name_pt: 'Roda de ceramista',   icon: 'station_sculpt', item: 'sculptingtable' }],
  FOODPROCESSING: [{ id: 'portableblender', level: 1, name: 'Portable Grinding Mill', name_pt: 'Moedor Portátil', icon: 'station_foodprocessing', item: 'portableblender_item' }],
  TURFCRAFTING:[{ id: 'turfcraftingstation', level: 2, name: 'Terra Firma Tamper', name_pt: 'Manipulador de Terra Firme', icon: 'station_turfcrafting', item: 'turfcraftingstation' }],
  MASHTURFCRAFTING: [{ id: 'turfcraftingstation2', level: 2, name: 'Terra Firma Tamper', name_pt: 'Manipulador de Terra Firme', icon: 'station_turfcrafting', item: 'turfcraftingstation' }],
  CARPENTRY:   [{ id: 'carpentry_station', level: 3, name: 'Sawhorse', name_pt: 'Cavalete de Carpinteiro', icon: 'station_carpentry', item: 'carpentry_station' }],
  LUNARFORGING:[{ id: 'lunar_forge',   level: 2, name: 'Brightsmithy',      name_pt: 'Ferreiroclaro',       icon: 'station_lunar_forge', item: 'lunar_forge_kit' }],
  SHADOWFORGING:[{ id: 'shadow_forge', level: 2, name: 'Shadowcraft Plinth',name_pt: 'Plinto de Sombrarte', icon: 'station_shadow_forge', item: 'shadow_forge_kit' }],
  WAGPUNK_WORKSTATION: [{ id: 'wagpunk_workstation', level: 2, name: 'Notional Fabricator', name_pt: 'Fabricante Conceitual', icon: 'station_wagpunk_workstation' }],
  MADSCIENCE:  [{ id: 'madscience_lab',level: 1, name: 'Mad Scientist Lab',  name_pt: 'Laboratório de Cientista Louco', icon: 'station_madscience_lab', item: 'madscience_lab' }],
  BOOKCRAFT:   [{ id: 'bookstation',   level: 1, name: 'Bookcase',           name_pt: 'Estante de Livros',   icon: 'station_books', item: 'bookstation' }],
  WINTERSFEASTCOOKING: [{ id: 'wintersfeastoven', level: 1, name: 'Masonry Oven', name_pt: 'Forno de Alvenaria', icon: 'station_feast_oven', item: 'wintersfeastoven' }],
}

// localized station name
export const stationName = (s, lang) => (lang === 'en' ? s.name : (s.name_pt || s.name))

// Niche / shop / offering trees: shown as requirement text but not toggle tiles.
export const TREE_INFO_EXTRA = {
  ORPHANAGE:   { name: 'Critter Nursery',  icon: 'station_orphanage' },
  HERMITCRABSHOP:   { name: 'Hermit Crab',  icon: 'station_hermitcrab_shop' },
  HERMITCRAB_TEASHOP:{ name: 'Hermit Tea Shop', icon: 'station_hermitcrab_teashop' },
  SHELLWEAVER: { name: 'Shell Weaver',     icon: 'station_shellweaver' },
  RABBITKINGSHOP: { name: 'Rabbit King',   icon: 'station_rabbitking' },
  WANDERINGTRADERSHOP: { name: 'Wandering Trader', icon: 'station_wanderingtrader' },
  CARNIVAL_HOSTSHOP: { name: 'Carnival Host', icon: 'station_host' },
  CARNIVAL_PRIZESHOP: { name: 'Prize Booth', icon: 'station_prizebooth' },
  SPIDERCRAFT: { name: 'Spider Craft',     icon: 'filter_skull' },
  ROBOTMODULECRAFT: { name: 'Scrap Module Crafting', icon: 'station_science' },
  PERDOFFERING: { name: 'Offering Shrine', icon: 'station_perd_offering' },
  WARGOFFERING: { name: 'Year of the Gobbler', icon: 'station_perd_offering' },
  PIGOFFERING:  { name: 'Offering Shrine', icon: 'station_perd_offering' },
  CARRATOFFERING: { name: 'Offering Shrine', icon: 'station_perd_offering' },
  BEEFOFFERING: { name: 'Offering Shrine', icon: 'station_perd_offering' },
  CATCOONOFFERING: { name: 'Offering Shrine', icon: 'station_perd_offering' },
  RABBITOFFERING: { name: 'Offering Shrine', icon: 'station_perd_offering' },
  DRAGONOFFERING: { name: 'Offering Shrine', icon: 'station_perd_offering' },
  WORMOFFERING: { name: 'Offering Shrine', icon: 'station_perd_offering' },
  KNIGHTOFFERING: { name: 'Offering Shrine', icon: 'station_perd_offering' },
  VAULT_REFINE: { name: 'Refinery Pedestal', icon: 'vault_refiner_pedestal' },
}

// Flatten into a station registry keyed by id.
export const STATIONS = {}
for (const [tree, tiers] of Object.entries(TREE_STATIONS)) {
  for (const t of tiers) STATIONS[t.id] = { ...t, tree }
}

// Main = buildable world tech stations. Special = event / character-bound ones.
const MAIN_IDS = [
  'researchlab', 'researchlab2', 'researchlab4', 'researchlab3',
  'ancient_altar', 'moon_altar', 'seafaring', 'cartographydesk',
  'tacklestation', 'sculptingtable', 'turfcraftingstation', 'carpentry_station',
  'lunar_forge', 'shadow_forge', 'wagpunk_workstation',
]
const SPECIAL_IDS = [
  'waxwelljournal',   // Codex Umbra (Maxwell)
  'bookstation',      // Bookcase (Wickerbottom)
  'portableblender',  // Portable Grinding Mill (Warly)
  'madscience_lab',   // Mad Scientist Lab (Hallowed Nights)
  'wintersfeastoven', // Masonry Oven (Winter's Feast)
]
const pick = (ids) => ids.map((id) => STATIONS[id]).filter(Boolean)
export const SIDEBAR = pick(MAIN_IDS)
export const SIDEBAR_SPECIAL = pick(SPECIAL_IDS)

// Given a tree + required level, find the station that would unlock it.
export function stationForReq(tree, level) {
  const tiers = TREE_STATIONS[tree]
  if (tiers) {
    // smallest tier whose level >= required (the one that actually unlocks it)
    const ok = tiers.filter((t) => t.level >= level).sort((a, b) => a.level - b.level)[0]
    return ok ? { ...ok, tree } : { ...tiers[tiers.length - 1], tree }
  }
  const ex = TREE_INFO_EXTRA[tree]
  if (ex) return { id: tree, level, name: ex.name, icon: ex.icon, tree }
  return { id: tree, level, name: tree, icon: 'station_none', tree }
}
