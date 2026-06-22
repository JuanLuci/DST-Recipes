import data from './gameData.json'
import { STATIONS, stationForReq } from './stations'
import { getSources, sourceImg, sourceLabel, sourcePage } from './sources-map'

export const RECIPES = data.recipes
export const FILTERS_DATA = data.filters
export const TECH_MAP = data.techMap
export const ITEM_NAMES = data.itemNames || {}

const ITEM = (n) => `/assets/items/${n}.png`
export const itemName = (type, lang) =>
  (RECIPES[type] ? recipeLabel(RECIPES[type], lang) : null) ||
  (ITEM_NAMES[type] ? (lang === 'en' ? ITEM_NAMES[type].en : ITEM_NAMES[type].pt) : type)

// ---- characters ------------------------------------------------------------
export const CHARACTERS = [
  'wilson', 'willow', 'wolfgang', 'wendy', 'wx78', 'wickerbottom', 'woodie',
  'wes', 'waxwell', 'wathgrithr', 'webber', 'winona', 'warly', 'wortox',
  'wormwood', 'wurt', 'walter', 'wanda',
]
export const CHAR_NAMES = {
  wilson: 'Wilson', willow: 'Willow', wolfgang: 'Wolfgang', wendy: 'Wendy',
  wx78: 'WX-78', wickerbottom: 'Wickerbottom', woodie: 'Woodie', wes: 'Wes',
  waxwell: 'Maxwell', wathgrithr: 'Wigfrid', webber: 'Webber', winona: 'Winona',
  warly: 'Warly', wortox: 'Wortox', wormwood: 'Wormwood', wurt: 'Wurt',
  walter: 'Walter', wanda: 'Wanda',
}

// ---- filter bar (order + icons), mirrors CRAFTING_FILTER_DEFS --------------
export const FILTER_DEFS = [
  // FAVORITES lives only as the top-left star button (not in this bar).
  { id: 'CHARACTER', icon: null, pt: 'Personagem', en: 'Character' }, // avatar, appears first
  { id: 'TOOLS', icon: 'filter_tool', pt: 'Ferramentas', en: 'Tools' },
  { id: 'LIGHT', icon: 'filter_fire', pt: 'Luz', en: 'Light' },
  { id: 'PROTOTYPERS', icon: 'filter_science', pt: 'Protótipos', en: 'Prototypers' },
  { id: 'REFINE', icon: 'filter_refine', pt: 'Refino', en: 'Refine' },
  { id: 'WEAPONS', icon: 'filter_weapon', pt: 'Armas', en: 'Weapons' },
  { id: 'ARMOUR', icon: 'filter_armour', pt: 'Armaduras', en: 'Armor' },
  { id: 'CLOTHING', icon: 'filter_warable', pt: 'Vestuário', en: 'Clothing' },
  { id: 'RESTORATION', icon: 'filter_health', pt: 'Restauração', en: 'Healing' },
  { id: 'MAGIC', icon: 'filter_skull', pt: 'Magia', en: 'Magic' },
  { id: 'DECOR', icon: 'filter_cosmetic', pt: 'Decoração', en: 'Decorations' },
  { id: 'STRUCTURES', icon: 'filter_structure', pt: 'Estruturas', en: 'Structures' },
  { id: 'CONTAINERS', icon: 'filter_containers', pt: 'Recipientes', en: 'Containers' },
  { id: 'COOKING', icon: 'filter_cooking', pt: 'Cozinha', en: 'Cooking' },
  { id: 'GARDENING', icon: 'filter_gardening', pt: 'Jardinagem', en: 'Gardening' },
  { id: 'FISHING', icon: 'filter_fishing', pt: 'Pesca', en: 'Fishing' },
  { id: 'SEAFARING', icon: 'filter_sailing', pt: 'Navegação', en: 'Seafaring' },
  { id: 'RIDING', icon: 'filter_riding', pt: 'Montaria', en: 'Riding' },
  { id: 'WINTER', icon: 'filter_winter', pt: 'Inverno', en: 'Winter' },
  { id: 'SUMMER', icon: 'filter_summer', pt: 'Verão', en: 'Summer' },
  { id: 'RAIN', icon: 'filter_rain', pt: 'Chuva', en: 'Rain' },
  { id: 'EVERYTHING', icon: 'filter_none', pt: 'Tudo', en: 'Everything' },
]

// ---- sort modes ------------------------------------------------------------
export const SORT_MODES = [
  { id: 'default', pt: 'Padrão', en: 'Default' },
  { id: 'craftable', pt: 'Craftáveis', en: 'Craftable' },
  { id: 'favorite', pt: 'Favoritos', en: 'Favorites' },
  { id: 'alpha', pt: 'Alfabético', en: 'Name' },
]

// ---- UI chrome strings -----------------------------------------------------
export const UI = {
  pt: { searchPlaceholder: 'Tudo', build: 'Construir', noMats: 'Faltam materiais',
    requires: 'Requer:', stations: 'Bancadas', classic: 'Clássico', favorites: 'Favoritos',
    searchTitle: 'Busca', clickActivate: 'clique p/ ativar', paused: 'O jogo está pausado.',
    changeChar: 'Trocar personagem', empty: 'Nada aqui ainda.', health: 'Vida', sanity: 'Sanidade', special: 'Especiais' },
  en: { searchPlaceholder: 'All', build: 'Build', noMats: 'Not enough materials',
    requires: 'Requires:', stations: 'Stations', classic: 'Classic', favorites: 'Favorites',
    searchTitle: 'Search', clickActivate: 'click to activate', paused: 'The game is paused.',
    changeChar: 'Change character', empty: 'Nothing here yet.', health: 'Health', sanity: 'Sanity', special: 'Special' },
}

export const recipeLabel = (r, lang) => (lang === 'en' ? r.label : r.label_pt) || r.label
export const recipeDesc = (r, lang) => (lang === 'en' ? r.desc : r.desc_pt) || r.desc

// ---- material sourcing tree ------------------------------------------------
// Root = recipe. Craftable ingredients expand recursively; raw materials become
// leaves tagged with their world source (mob / tree / boulder / plant).
const MAX_DEPTH = 4
export function buildSourceTree(recipeName, lang, depth = 0, seen = new Set()) {
  const r = RECIPES[recipeName]
  if (!r) return null
  const node = {
    key: `${recipeName}@${depth}`,
    type: recipeName,
    name: recipeLabel(r, lang),
    wiki: r.label, // EN name = wiki page title
    img: r.image ? ITEM(r.image) : null,
    kind: 'craft',
    children: [],
  }
  if (seen.has(recipeName) || depth >= MAX_DEPTH) return node
  const seen2 = new Set(seen); seen2.add(recipeName)

  for (const ing of r.ingredients) {
    if (ing.type.startsWith('CHARACTER_INGREDIENT')) continue
    const sub = RECIPES[ing.type]
    if (sub && !seen2.has(ing.type) && depth + 1 < MAX_DEPTH) {
      const child = buildSourceTree(ing.type, lang, depth + 1, seen2)
      child.amount = ing.amount
      node.children.push(child)
    } else {
      const srcs = getSources(ing.type)
      node.children.push({
        key: `${ing.type}@${depth}#${node.children.length}`,
        type: ing.type,
        amount: ing.amount,
        name: itemName(ing.type, lang),
        wiki: ITEM_NAMES[ing.type]?.en || ing.type,
        img: ITEM(ing.img || ing.type),
        sources: srcs
          ? srcs.map((s) => ({ img: sourceImg(s), label: sourceLabel(s, lang), kind: s.kind, wiki: sourcePage(s) }))
          : null,
        children: [],
      })
    }
  }
  return node
}

// ---- starter inventory (initial state; the player edits it from the UI) -----
export const STARTER_INVENTORY = {
  twigs: 20, flint: 20, cutgrass: 30, log: 20, rocks: 20, goldnugget: 12,
  boards: 8, cutstone: 6, rope: 6, nitre: 8, charcoal: 10, petals: 12,
  silk: 6, beardhair: 3, beefalowool: 4, papyrus: 6, honey: 6, ash: 6,
  spidergland: 4, livinglog: 2, nightmarefuel: 8, gears: 2, transistor: 4,
  pigskin: 4, houndstooth: 6, walrus_tusk: 1, marble: 6,
  bluegem: 2, redgem: 2, purplegem: 1, thulecite: 4, moonrocknugget: 6,
  seeds: 10, carrot: 6, berries: 6, kelp: 6, bonus: 0,
}

// ---- tech helpers ----------------------------------------------------------
export function effectiveLevels(activeIds) {
  const eff = {}
  for (const id of activeIds) {
    const st = STATIONS[id]
    if (st) eff[st.tree] = Math.max(eff[st.tree] || 0, st.level)
  }
  return eff
}

// status: { state, station?, character?, missingTree? }
export function recipeStatus(recipe, activeIds, selectedChar) {
  // character gate first
  if (recipe.character && recipe.character !== selectedChar) {
    return { state: 'needs_character', character: recipe.character }
  }
  const req = TECH_MAP[recipe.tech] || {}
  const trees = Object.keys(req)
  if (trees.length === 0) return { state: 'craftable' }

  // LOST = ancient knowledge (skin-locked); surface the ancient station
  if (recipe.tech === 'LOST') {
    const eff = effectiveLevels(activeIds)
    if ((eff.ANCIENT || 0) >= 4) return { state: 'craftable' }
    return { state: 'needs_station', station: stationForReq('ANCIENT', 4) }
  }

  const eff = effectiveLevels(activeIds)
  for (const tree of trees) {
    if ((eff[tree] || 0) < req[tree]) {
      return { state: 'needs_station', station: stationForReq(tree, req[tree]), missingTree: tree }
    }
  }
  return { state: 'craftable' }
}

export function hasIngredients(recipe, inventory = STARTER_INVENTORY) {
  return recipe.ingredients.every((i) => {
    if (i.type.startsWith('CHARACTER_INGREDIENT')) return true
    return (inventory[i.type] || 0) >= i.amount
  })
}

// ---- build the displayed recipe list for a filter --------------------------
export function getRecipesForFilter(filterId, selectedChar, favorites) {
  let names
  if (filterId === 'EVERYTHING') {
    names = Object.keys(RECIPES)
  } else if (filterId === 'FAVORITES') {
    names = [...favorites]
  } else if (filterId === 'CHARACTER') {
    names = Object.values(RECIPES).filter((r) => r.character === selectedChar).map((r) => r.name)
  } else {
    names = FILTERS_DATA[filterId] || []
  }
  // de-dupe + keep only known recipes that have an image
  const seen = new Set()
  const out = []
  for (const n of names) {
    if (seen.has(n)) continue
    seen.add(n)
    const r = RECIPES[n]
    if (r) out.push(r)
  }
  return out
}

export function sortRecipes(list, mode, ctx) {
  const { activeIds, selectedChar, favorites, inventory } = ctx
  if (mode === 'alpha') {
    return [...list].sort((a, b) => a.label.localeCompare(b.label))
  }
  if (mode === 'favorite') {
    return [...list].sort((a, b) => (favorites.has(b.name) ? 1 : 0) - (favorites.has(a.name) ? 1 : 0))
  }
  if (mode === 'craftable') {
    const rank = (r) => {
      const s = recipeStatus(r, activeIds, selectedChar)
      if (s.state === 'craftable') return hasIngredients(r, inventory) ? 0 : 1
      if (s.state === 'needs_station') return 2
      return 3
    }
    return [...list].sort((a, b) => rank(a) - rank(b))
  }
  return list // default = source order
}
