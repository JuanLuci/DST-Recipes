// Where each raw material comes from in the world.
// entity = image base name in `dir` (/assets/<dir>/<entity>.png)
// kind   = mine | tree | plant | mob | craft | other  (drives the badge colour)
// Craftable intermediates (boards, rope, cutstone, ...) are NOT here — the tree
// expands those recursively from the recipe data instead.

const S = (entity, dir, kind, en, pt) => ({ entity, dir, kind, en, pt })

export const SOURCES = {
  // --- minerals / boulders (mined) ---
  rocks:           S('Boulder', 'sources', 'mine', 'Mining Boulders', 'Minerar pedregulhos'),
  flint:           S('Boulder', 'sources', 'mine', 'Boulders & ground', 'Pedregulhos e chão'),
  goldnugget:      S('Boulder', 'sources', 'mine', 'Rocky Boulders / Graves', 'Pedregulhos / Túmulos'),
  lucky_goldnugget:S('Grave', 'mobs', 'mine', 'Graves', 'Túmulos'),
  nitre:           S('Nitre_Formation', 'sources', 'mine', 'Mining Boulders', 'Minerar pedregulhos'),
  saltrock:        S('Salt_Formation', 'sources', 'mine', 'Salt Formation', 'Formação de sal'),
  marble:          S('Marble_Pillar', 'sources', 'mine', 'Marble', 'Mármore'),
  moonrocknugget:  S('Suspicious_Moonrock', 'sources', 'mine', 'Moon Rock', 'Pedra lunar'),
  moonglass:       S('Moon_Glass', 'sources', 'mine', 'Moonglass', 'Vidro lunar'),
  moon_altar_idol: S('Moon_Stone', 'sources', 'mine', 'Moonstone', 'Pedra lunar'),

  // --- trees (chopped) ---
  log:             S('Evergreen', 'sources', 'tree', 'Chopping Trees', 'Cortar árvores'),
  livinglog:       S('Totally_Normal_Tree', 'mobs', 'tree', 'Totally Normal Tree / Treeguard', 'Árvore / Guardião'),
  charcoal:        S('Evergreen', 'sources', 'tree', 'Burnt Trees', 'Árvores queimadas'),
  driftwood_log:   S('Driftwood', 'sources', 'other', 'Driftwood', 'Madeira à deriva'),
  twiggy_nut:      S('Twiggy_Tree', 'sources', 'tree', 'Twiggy Tree', 'Árvore Galhuda'),

  // --- plants (picked / harvested) ---
  twigs:           S('Sapling', 'sources', 'plant', 'Saplings', 'Mudas'),
  cutgrass:        S('Grass', 'sources', 'plant', 'Grass Tufts', 'Tufos de grama'),
  cutreeds:        S('Reeds', 'sources', 'plant', 'Reeds', 'Juncos'),
  petals:          S('Flower', 'sources', 'plant', 'Flowers', 'Flores'),
  petals_evil:     S('Evil_Flower', 'sources', 'plant', 'Evil Flowers', 'Flores malignas'),
  ghostflower:     S('Ghost_Flower', 'sources', 'plant', 'Ghost Flowers', 'Flores fantasma'),
  berries:         S('Berry_Bush', 'sources', 'plant', 'Berry Bush', 'Arbusto de frutas'),
  cactus_flower:   S('Cactus', 'sources', 'plant', 'Cactus', 'Cacto'),
  kelp:            S('Bull_Kelp_Plant', 'sources', 'plant', 'Bull Kelp', 'Algas'),
  seeds:           S('Bird', 'mobs', 'mob', 'Birds', 'Pássaros'),
  carrot:          S('Rabbit', 'mobs', 'plant', 'Ground / Rabbits', 'Chão / Coelhos'),
  red_cap:         S('Red_Mushroom', 'sources', 'plant', 'Red Mushroom', 'Cogumelo vermelho'),
  foliage:         S('Fern', 'sources', 'plant', 'Ferns', 'Samambaias'),
  stone_fruit:     S('Stone_Fruit_Bush', 'sources', 'plant', 'Stone Fruit Bush', 'Arbusto de frutas-pedra'),

  // --- mob drops ---
  silk:            S('Spider', 'mobs', 'mob', 'Spiders', 'Aranhas'),
  spidergland:     S('Spider', 'mobs', 'mob', 'Spiders', 'Aranhas'),
  monstermeat:     S('Spider', 'mobs', 'mob', 'Spiders / Hounds', 'Aranhas / Cães'),
  beefalowool:     S('Beefalo', 'mobs', 'mob', 'Beefalo (shaved)', 'Beefalo (tosado)'),
  poop:            S('Beefalo', 'mobs', 'mob', 'Beefalo & animals', 'Beefalo e animais'),
  pigskin:         S('Pig', 'mobs', 'mob', 'Pigs / Werepigs', 'Porcos'),
  stinger:         S('Bee', 'mobs', 'mob', 'Bees', 'Abelhas'),
  honey:           S('Bee', 'mobs', 'mob', 'Beehive / Bee Box', 'Colmeia'),
  honeycomb:       S('Bee', 'mobs', 'mob', 'Beehive', 'Colmeia'),
  houndstooth:     S('Hound', 'mobs', 'mob', 'Hounds', 'Cães'),
  mosquitosack:    S('Mosquito', 'mobs', 'mob', 'Mosquitoes', 'Mosquitos'),
  beardhair:       S('Krampus', 'mobs', 'mob', 'Beardlings / Krampus', 'Krampus'),
  nightmarefuel:   S('Shadow_Creature', 'mobs', 'mob', 'Shadow Creatures', 'Criaturas das sombras'),
  horrorfuel:      S('Shadow_Creature', 'mobs', 'mob', 'Shadow Creatures (Lunar)', 'Criaturas das sombras'),
  gears:           S('Clockwork_Knight', 'mobs', 'mob', 'Clockworks', 'Autômatos'),
  transistor:      S('Clockwork_Knight', 'mobs', 'craft', 'Clockworks / craft', 'Autômatos / craft'),
  slurtle_shellpieces: S('Slurtle', 'mobs', 'mob', 'Slurtles / Snurtles', 'Slurtles'),
  tentaclespots:   S('Tentacle', 'mobs', 'mob', 'Tentacles', 'Tentáculos'),
  bluegem:         S('Deerclops', 'mobs', 'mob', 'Bosses / Tumbleweed', 'Chefes / Tumbleweed'),
  redgem:          S('Red_Hound', 'mobs', 'mob', 'Red mobs / Tumbleweed', 'Tumbleweed'),
  boneshard:       S('Grave', 'mobs', 'mine', 'Skeletons / Graves', 'Esqueletos'),
  feather_crow:    S('Crow', 'mobs', 'mob', 'Crows', 'Corvos'),
  goose_feather:   S('Moose_Goose', 'mobs', 'mob', 'Moose/Goose', 'Alce/Ganso'),
  coontail:        S('Catcoon', 'mobs', 'mob', 'Catcoons', 'Catcoons'),
  mitegland:       S('Saladmander', 'mobs', 'mob', 'Saladmanders', 'Saladmanders'),
  cookiecuttershell: S('Cookie_Cutter', 'mobs', 'mob', 'Cookie Cutters', 'Cookie Cutters'),

  // --- expanded set ---
  ice:             S('Mini_Glacier', 'sources', 'mine', 'Mini Glaciers', 'Mini-geleiras'),
  rabbit:          S('Rabbit', 'mobs', 'mob', 'Rabbits', 'Coelhos'),
  smallmeat:       S('Rabbit', 'mobs', 'mob', 'Small creatures', 'Animais pequenos'),
  meat:            S('Koalefant', 'mobs', 'mob', 'Large creatures', 'Animais grandes'),
  butterflywings:  S('Butterfly', 'mobs', 'mob', 'Butterflies', 'Borboletas'),
  moonbutterflywings: S('Moon_Moth', 'mobs', 'mob', 'Moon Moths', 'Mariposas lunares'),
  dragon_scales:   S('Dragonfly', 'mobs', 'mob', 'Dragonfly', 'Dragonfly'),
  orangegem:       S('Antlion', 'mobs', 'mob', 'Antlion', 'Antlion'),
  yellowgem:       S('Ancient_Statue', 'mobs', 'mine', 'Ancient Statues', 'Estátuas ancestrais'),
  greengem:        S('Splumonkey', 'mobs', 'mob', 'Splumonkeys / Ruins', 'Splumonkeys / Ruínas'),
  walrus_tusk:     S('Walrus_Camp', 'mobs', 'mob', 'MacTusk', 'MacTusk'),
  pinecone:        S('Evergreen', 'sources', 'tree', 'Evergreen', 'Pinheiro'),
  mole:            S('Moleworm', 'mobs', 'mob', 'Moleworms', 'Toupeiras'),
  batwing:         S('Batilisk', 'mobs', 'mob', 'Batilisks', 'Batiliscos'),
  green_cap:       S('Mushtree', 'mobs', 'plant', 'Green Mushrooms', 'Cogumelos verdes'),
  blue_cap:        S('Mushtree', 'mobs', 'plant', 'Blue Mushrooms', 'Cogumelos azuis'),
  lightninggoathorn: S('Volt_Goat', 'mobs', 'mob', 'Volt Goats', 'Cabras-elétricas'),
  manrabbit_tail:  S('Bunnyman', 'mobs', 'mob', 'Bunnymen', 'Coelhos-humanos'),
  fireflies:       S('Fireflies', 'mobs', 'mob', 'Fireflies', 'Vaga-lumes'),
  glommerfuel:     S('Glommer', 'mobs', 'mob', 'Glommer', 'Glommer'),
  shroom_skin:     S('Mushtree', 'mobs', 'plant', 'Toadstool', 'Cogumelo gigante'),
  barnacle:        S('Crab_King', 'mobs', 'mob', 'Ocean / Crab King', 'Oceano'),
  steelwool:       S('Werepig', 'mobs', 'mob', 'Scrappy Werepig', 'Werepig'),
  marblebean:      S('Marble_Tree', 'sources', 'tree', 'Marble Trees', 'Árvores de mármore'),
  twiggy_nut_legacy: S('Twiggy_Tree', 'sources', 'tree', 'Twiggy Tree', 'Árvore Galhuda'),
}

export const SOURCE_KIND_LABEL = {
  pt: { mine: 'Minério', tree: 'Árvore', plant: 'Planta', mob: 'Drop de mob', craft: 'Fabricado', other: 'Objeto' },
  en: { mine: 'Mineral', tree: 'Tree', plant: 'Plant', mob: 'Mob drop', craft: 'Crafted', other: 'Object' },
}

export const getSource = (type) => SOURCES[type] || null
export const sourceImg = (s) => `/assets/${s.dir}/${s.entity}.png`
export const sourceLabel = (s, lang) => (lang === 'en' ? s.en : s.pt)
// wiki page title for a source entity (image base name -> page title)
export const sourcePage = (s) => s.entity.replace(/_/g, ' ')
