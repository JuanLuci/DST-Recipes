/* Parser: scripts/scripts/{recipes.lua, recipes_filter.lua, strings.lua}
 * -> src/gameData.json  (recipes, filters, names, descriptions)
 * Run:  node scripts/parse-recipes.cjs
 */
const fs = require('fs')
const path = require('path')

const GAME = path.resolve(__dirname, '../../scripts/scripts')
const OUT = path.resolve(__dirname, '../src/gameData.json')

const read = (f) => fs.readFileSync(path.join(GAME, f), 'utf8')

// ---- balanced bracket extractor -------------------------------------------
function extractBalanced(str, openIdx, open, close) {
  let depth = 0, inStr = false, q = ''
  for (let i = openIdx; i < str.length; i++) {
    const c = str[i]
    if (inStr) {
      if (c === q && str[i - 1] !== '\\') inStr = false
      continue
    }
    if (c === '"' || c === "'") { inStr = true; q = c; continue }
    if (c === open) depth++
    else if (c === close) { depth--; if (depth === 0) return str.slice(openIdx, i + 1) }
  }
  return null
}

// split a top-level comma list (respects (), {}, "")
function splitArgs(s) {
  const out = []
  let depth = 0, inStr = false, q = '', cur = ''
  for (let i = 0; i < s.length; i++) {
    const c = s[i]
    if (inStr) { cur += c; if (c === q && s[i - 1] !== '\\') inStr = false; continue }
    if (c === '"' || c === "'") { inStr = true; q = c; cur += c; continue }
    if (c === '(' || c === '{' || c === '[') depth++
    if (c === ')' || c === '}' || c === ']') depth--
    if (c === ',' && depth === 0) { out.push(cur.trim()); cur = ''; continue }
    cur += c
  }
  if (cur.trim()) out.push(cur.trim())
  return out
}

// ---- parse STRINGS tables --------------------------------------------------
function parseStringTable(content, tableName) {
  // anchor so that NAMES doesn't match SYSTEM_NAMES / CHARACTER_NAMES etc.
  const re = new RegExp('(?<![A-Za-z0-9_])' + tableName + '\\s*=\\s*\\{')
  const m = re.exec(content)
  if (!m) return {}
  const open = content.indexOf('{', m.index)
  const block = extractBalanced(content, open, '{', '}')
  const map = {}
  // KEY = "value"  (value may contain escaped quotes)
  const entryRe = /([A-Za-z0-9_]+)\s*=\s*"((?:[^"\\]|\\.)*)"/g
  let e
  while ((e = entryRe.exec(block))) {
    map[e[1]] = e[2].replace(/\\"/g, '"').replace(/\\n/g, ' ')
  }
  return map
}

// strip Lua comments (-- line, --[[ ]] block) respecting string literals,
// so apostrophes inside comments don't break brace/string matching.
function stripLuaComments(src) {
  let out = '', i = 0, inStr = false, q = ''
  while (i < src.length) {
    const c = src[i], n = src[i + 1]
    if (inStr) {
      out += c
      if (c === q && src[i - 1] !== '\\') inStr = false
      i++; continue
    }
    if (c === '"' || c === "'") { inStr = true; q = c; out += c; i++; continue }
    if (c === '-' && n === '-') {
      if (src[i + 2] === '[' && src[i + 3] === '[') {
        const end = src.indexOf(']]', i + 4)
        i = end === -1 ? src.length : end + 2
      } else {
        const nl = src.indexOf('\n', i)
        i = nl === -1 ? src.length : nl
      }
      continue
    }
    out += c; i++
  }
  return out
}

const strings = stripLuaComments(read('strings.lua'))
const NAMES = parseStringTable(strings, 'NAMES')
const RECIPE_DESC = parseStringTable(strings, 'RECIPE_DESC')

// ---- parse a .po file -> { suffix: translation } for a given context prefix
function parsePo(file, prefix) {
  const content = fs.readFileSync(path.join(GAME, 'languages', file), 'utf8')
  const map = {}
  const lines = content.split('\n')
  let ctx = null, mode = null, buf = ''
  const flush = () => {
    if (ctx && ctx.startsWith(prefix) && buf) {
      map[ctx.slice(prefix.length)] = buf.replace(/\\"/g, '"').replace(/\\n/g, ' ')
    }
  }
  for (let raw of lines) {
    const line = raw.replace(/\r$/, '')
    const cm = /^msgctxt\s+"(.*)"$/.exec(line)
    if (cm) { flush(); ctx = cm[1]; mode = null; buf = ''; continue }
    const sm = /^msgstr\s+"((?:[^"\\]|\\.)*)"$/.exec(line)
    if (sm) { mode = 'str'; buf = sm[1]; continue }
    if (/^msgid\s/.test(line)) { mode = 'id'; continue }
    // continuation line: "..."
    const cont = /^"((?:[^"\\]|\\.)*)"$/.exec(line)
    if (cont && mode === 'str') { buf += cont[1]; continue }
    if (line.trim() === '') { /* keep ctx until next msgctxt */ }
  }
  flush()
  return map
}

const PO = 'portuguese_br.po'
const NAMES_PT = parsePo(PO, 'STRINGS.NAMES.')
const DESC_PT = parsePo(PO, 'STRINGS.RECIPE_DESC.')

// ---- parse ingredients -----------------------------------------------------
function parseIngredients(tbl) {
  const ings = []
  const re = /Ingredient\(/g
  let m
  while ((m = re.exec(tbl))) {
    const inner = extractBalanced(tbl, tbl.indexOf('(', m.index), '(', ')')
    if (!inner) continue
    const args = splitArgs(inner.slice(1, -1))
    let type = args[0]
    let amount = args[1]
    // string type
    const qs = /^["']([^"']+)["']$/.exec(type || '')
    if (qs) type = qs[1]
    else if (/CHARACTER_INGREDIENT\./.test(type || '')) {
      type = type.trim() // health/sanity cost
    } else continue // skip TECH_INGREDIENT / weird
    // numeric amount
    let amt = null
    if (amount != null) {
      const n = Number(amount)
      if (!Number.isNaN(n)) amt = n
    }
    // image override (5th arg) e.g. "quagmire_garlic.tex"
    let img = null
    for (let i = 2; i < args.length; i++) {
      const im = /^["']([a-z0-9_]+)\.tex["']$/.exec(args[i])
      if (im) { img = im[1]; break }
    }
    ings.push({ type, amount: amt == null ? 1 : amt, img })
  }
  return ings
}

// ---- parse config table ----------------------------------------------------
function parseConfig(cfg) {
  if (!cfg) return {}
  const o = {}
  const grab = (key) => {
    const r = new RegExp(key + '\\s*=\\s*"([^"]+)"')
    const m = r.exec(cfg); return m ? m[1] : null
  }
  const grabNum = (key) => {
    const r = new RegExp(key + '\\s*=\\s*(%?[0-9]+)')
    const m = r.exec(cfg); return m ? Number(m[1]) : null
  }
  o.builder_tag = grab('builder_tag')
  o.builder_skill = grab('builder_skill')
  o.product = grab('product')
  o.nameoverride = grab('nameoverride')
  o.station_tag = grab('station_tag')
  o.numtogive = grabNum('numtogive')
  if (/nounlock\s*=\s*true/.test(cfg)) o.nounlock = true
  if (/placer\s*=/.test(cfg)) o.hasplacer = true
  return o
}

// ---- parse recipes.lua -----------------------------------------------------
const recipesLua = read('recipes.lua')
const recipes = {}

function handleCall(fnName, argsStr) {
  const args = splitArgs(argsStr)
  if (args.length < 2) return
  const nameM = /^["']([a-z0-9_]+)["']$/i.exec(args[0])
  if (!nameM) return
  const name = nameM[1]
  const ingredients = parseIngredients(args[1])

  let tech = 'NONE'
  let cfg = {}
  if (fnName === 'Recipe2') {
    // (name, ings, tech, config)
    const t = /TECH\.([A-Z_0-9]+)/.exec(args[2] || '')
    if (t) tech = t[1]
    if (args[3] && args[3].startsWith('{')) cfg = parseConfig(args[3])
  } else {
    // old Recipe(name, ings, tab, level, placer, min_spacing, nounlock, numtogive, builder_tag)
    const t = /TECH\.([A-Z_0-9]+)/.exec(args[3] || '')
    if (t) tech = t[1]
    const bt = /^["']([a-z0-9_]+)["']$/.exec(args[8] || '')
    if (bt) cfg.builder_tag = bt[1]
    if (/^true$/.test(args[6] || '')) cfg.nounlock = true
  }

  // skip deconstruction-only entries (none here) and dupes (keep first)
  if (recipes[name]) return
  recipes[name] = {
    name,
    product: cfg.product || name,
    ingredients,
    tech,
    builder_tag: cfg.builder_tag || null,
    builder_skill: cfg.builder_skill || null,
    station_tag: cfg.station_tag || null,
    numtogive: cfg.numtogive || 1,
    nounlock: !!cfg.nounlock,
    placer: !!cfg.hasplacer,
  }
}

for (const fn of ['Recipe2', 'Recipe']) {
  const re = new RegExp('(^|[^A-Za-z_])' + fn + '\\(', 'g')
  let m
  while ((m = re.exec(recipesLua))) {
    const openParen = recipesLua.indexOf('(', m.index + m[0].length - 1)
    const call = extractBalanced(recipesLua, openParen, '(', ')')
    if (!call) continue
    handleCall(fn, call.slice(1, -1))
  }
}

// ---- parse recipes_filter.lua ---------------------------------------------
const filterLua = read('recipes_filter.lua')
const filters = {} // filterName -> [recipe names in order]

const filterAssignRe = /CRAFTING_FILTERS\.([A-Z_]+)\.recipes\s*=\s*\{/g
let fm
while ((fm = filterAssignRe.exec(filterLua))) {
  const open = filterLua.indexOf('{', fm.index)
  const block = extractBalanced(filterLua, open, '{', '}')
  const list = []
  const sre = /"([a-z0-9_]+)"/g
  let s
  while ((s = sre.exec(block))) list.push(s[1])
  filters[fm[1]] = list
}

// CHARACTER filter: also capture which character each recipe belongs to via
// the "-- Name" comment groupings inside the CHARACTER block.
const charBlockM = /CRAFTING_FILTERS\.CHARACTER\.recipes\s*=\s*\{/.exec(filterLua)
const charOwner = {} // recipe -> character prefab (lowercase)
if (charBlockM) {
  const open = filterLua.indexOf('{', charBlockM.index)
  const block = extractBalanced(filterLua, open, '{', '}')
  const lines = block.split('\n')
  // map comment label -> prefab
  const labelToPrefab = {
    wilson: 'wilson', willow: 'willow', warly: 'warly', wurt: 'wurt',
    wendy: 'wendy', woodie: 'woodie', 'wathgrithr / wigfrid': 'wathgrithr',
    wigfrid: 'wathgrithr', walter: 'walter', wolfgang: 'wolfgang',
    wickerbottom: 'wickerbottom', winona: 'winona', webber: 'webber',
    wortox: 'wortox', wormwood: 'wormwood', wx78: 'wx78', 'wx-78': 'wx78',
    maxwell: 'waxwell', waxwell: 'waxwell', wanda: 'wanda', wes: 'wes',
  }
  let cur = null
  for (const ln of lines) {
    const cm = /^\s*--\s*(.+?)\s*$/.exec(ln)
    if (cm) {
      const key = cm[1].toLowerCase().trim()
      if (labelToPrefab[key]) cur = labelToPrefab[key]
      continue
    }
    const rm = /"([a-z0-9_]+)"/.exec(ln)
    if (rm && cur) charOwner[rm[1]] = cur
  }
}

// builder_tag -> character prefab
const TAG_TO_CHAR = {
  pyromaniac: 'willow', masterchef: 'warly', professionalchef: 'warly',
  merm_builder: 'wurt', ghostlyfriend: 'wendy', elixirbrewer: 'wendy',
  werehuman: 'woodie', cancarveboards: 'woodie', valkyrie: 'wathgrithr',
  battlesinger: 'wathgrithr', pinetreepioneer: 'walter', strongman: 'wolfgang',
  bookbuilder: 'wickerbottom', handyperson: 'winona', portableengineer: 'winona',
  spiderwhisperer: 'webber', clockmaker: 'wanda', plantkin: 'wormwood',
  shadowmagic: 'waxwell', balloonomancer: 'wes', upgrademoduleowner: 'wx78',
  pebblemaker: 'wx78',
}

// resolve owner character for every recipe
for (const [name, r] of Object.entries(recipes)) {
  let owner = null
  if (r.builder_skill) owner = r.builder_skill.split('_')[0]
  else if (r.builder_tag && TAG_TO_CHAR[r.builder_tag]) owner = TAG_TO_CHAR[r.builder_tag]
  else if (charOwner[name]) owner = charOwner[name]
  r.character = owner
}

// assign filter to each recipe (first non-character filter wins for display)
const SKIP_FILTERS = new Set(['FAVORITES', 'CRAFTING_STATION', 'EVERYTHING', 'CHARACTER', 'SPECIAL_EVENT', 'MODS'])
const recipeFilter = {}
for (const [fname, list] of Object.entries(filters)) {
  if (SKIP_FILTERS.has(fname)) continue
  for (const rn of list) if (!recipeFilter[rn]) recipeFilter[rn] = fname
}
for (const [name, r] of Object.entries(recipes)) {
  r.filter = recipeFilter[name] || null
}

// ---- resolve best inventory image per recipe -------------------------------
const ITEM_DIR = path.resolve(__dirname, '../public/assets/items')
const imgSet = new Set(
  fs.existsSync(ITEM_DIR) ? fs.readdirSync(ITEM_DIR).map((f) => f.replace(/\.png$/, '')) : []
)
function resolveImage(r) {
  const strip = (s) => s
    .replace(/_builder$/, '').replace(/_item$/, '').replace(/_blueprint$/, '')
    .replace(/^wintercooking_/, '').replace(/^halloween_/, '')
  const cands = [
    r.product, strip(r.product),
    r.name, strip(r.name),
  ]
  for (const c of cands) if (c && imgSet.has(c)) return c
  return null
}
for (const r of Object.values(recipes)) r.image = resolveImage(r)

// ---- attach display name + description -------------------------------------
for (const [name, r] of Object.entries(recipes)) {
  const upName = name.toUpperCase()
  const upProd = r.product.toUpperCase()
  r.label = NAMES[upName] || NAMES[upProd] || name
  r.desc = RECIPE_DESC[upName] || RECIPE_DESC[upProd] || ''
  r.label_pt = NAMES_PT[upName] || NAMES_PT[upProd] || r.label
  r.desc_pt = DESC_PT[upName] || DESC_PT[upProd] || r.desc
}

// ---- item display names for every ingredient type (raw materials too) ------
const itemNames = {}
const ingTypes = new Set()
for (const r of Object.values(recipes)) {
  for (const i of r.ingredients) {
    if (!i.type.startsWith('CHARACTER_INGREDIENT')) ingTypes.add(i.type)
  }
}
for (const type of ingTypes) {
  const up = type.toUpperCase()
  itemNames[type] = { en: NAMES[up] || type, pt: NAMES_PT[up] || NAMES[up] || type }
}

// ---- parse TECH table from constants.lua -----------------------------------
const constants = stripLuaComments(read('constants.lua'))
const techMap = {}
{
  const m = /(?<![A-Za-z0-9_])TECH\s*=\s*\{/.exec(constants)
  if (m) {
    const block = extractBalanced(constants, constants.indexOf('{', m.index), '{', '}')
    // entries: NAME = { TREE = n, ... }  OR  NAME = TechTree.Create()
    const entryRe = /([A-Z_0-9]+)\s*=\s*(\{[^{}]*\}|TechTree\.Create\(\))/g
    let e
    while ((e = entryRe.exec(block))) {
      const key = e[1], val = e[2]
      const obj = {}
      if (val.startsWith('{')) {
        const pairRe = /([A-Z_]+)\s*=\s*(\d+)/g
        let p
        while ((p = pairRe.exec(val))) obj[p[1]] = Number(p[2])
      }
      techMap[key] = obj // NONE / Create() -> {}
    }
  }
}

// ---- write -----------------------------------------------------------------
const data = {
  recipes,
  filters,         // filterName -> ordered recipe list (for sort order)
  techMap,         // TECH name -> { TREE: level }
  itemNames,       // ingredient type -> { en, pt }
  generatedAt: new Date().toISOString(),
  counts: {
    recipes: Object.keys(recipes).length,
    withCharacter: Object.values(recipes).filter((r) => r.character).length,
  },
}
fs.writeFileSync(OUT, JSON.stringify(data))
console.log('Wrote', OUT)
console.log('recipes:', data.counts.recipes, '| character-locked:', data.counts.withCharacter)
const techCount = {}
for (const r of Object.values(recipes)) techCount[r.tech] = (techCount[r.tech] || 0) + 1
console.log('top tech:', Object.entries(techCount).sort((a,b)=>b[1]-a[1]).slice(0,8))
