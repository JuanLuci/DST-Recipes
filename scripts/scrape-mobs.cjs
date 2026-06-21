/* Scrape mob images from dontstarve.wiki.gg (DST pages only).
 *
 *  - lists Category:Mobs members (+ subcategories, recursive)
 *  - keeps only "<Mob>/DST" pages
 *  - finds the mob portrait image on each page
 *  - downloads it to public/assets/mobs/<Mob>.png
 *  - writes scripts/mobs-manifest.json (saved + missing) for the checklist
 *
 * Run:  node scripts/scrape-mobs.cjs
 */
const fs = require('fs')
const path = require('path')

const API = 'https://dontstarve.wiki.gg/api.php'
const UA = { 'User-Agent': 'DSTRecipesScraper/1.0 (personal project)' }
const OUT = path.resolve(__dirname, '../public/assets/mobs')
const MANIFEST = path.resolve(__dirname, 'mobs-manifest.json')

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function api(params) {
  const u = new URL(API)
  u.search = new URLSearchParams({ format: 'json', ...params }).toString()
  for (let attempt = 0; attempt < 4; attempt++) {
    try {
      const r = await fetch(u, { headers: UA })
      if (r.status === 429) { await sleep(2000 * (attempt + 1)); continue }
      if (!r.ok) throw new Error('HTTP ' + r.status)
      return await r.json()
    } catch (e) {
      if (attempt === 3) throw e
      await sleep(800 * (attempt + 1))
    }
  }
  throw new Error('api: exhausted retries')
}

// pages in Category:Mobs that are lists/overviews, not actual creatures
const NOT_A_MOB = new Set(['Animals', 'Critters', 'Birds', 'Spiders', 'Mobs', 'Monster'])

// mobs whose portrait file isn't named after them (infobox uses a variant)
const OVERRIDES = {
  'Fire Hound': 'Red_Hound.png',
  'Ice Hound': 'Blue_Hound.png',
  'Eye of Terror': 'Eye_of_Terror_Phase_1.png',
  'Moose/Goose': 'Moose.png',
  'Reanimated Skeleton': 'Reanimated_Skeleton_Forest.png',
  'Ghost': 'Ghost_Build.png',
}

// recursively collect category members (pages + subcats)
async function collectCategory(cat, seenCats = new Set(), pages = new Set()) {
  if (seenCats.has(cat)) return pages
  seenCats.add(cat)
  let cont = null
  do {
    const j = await api({
      action: 'query', list: 'categorymembers', cmtitle: cat,
      cmlimit: '500', cmtype: 'page|subcat', ...(cont ? { cmcontinue: cont } : {}),
    })
    for (const m of j.query.categorymembers) {
      if (m.ns === 14) await collectCategory(m.title, seenCats, pages) // subcategory
      else pages.add(m.title)
    }
    cont = j.continue?.cmcontinue
  } while (cont)
  return pages
}

const ICON_RE = /_icon|_meter|icon_|crock_pot|with_arrow|^infobox|stack|durability|fuel_value|emits_light|wears_out|repaired|sewing|rotting|^fire_|^health|^damage|^hunger|^sanity|^food_type|oar_speed|nutrient|inspiration|beaverness/i

function pickImage(images, mobName) {
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const target = norm(mobName)
  // 1) exact-ish match to mob name
  let hit = images.find((i) => /\.png$/i.test(i) && norm(i.replace(/\.png$/i, '')) === target)
  if (hit) return hit
  // 2) starts with mob name
  hit = images.find((i) => /\.png$/i.test(i) && norm(i).startsWith(target) && !ICON_RE.test(i))
  if (hit) return hit
  // 3) first non-icon png
  hit = images.find((i) => /\.png$/i.test(i) && !ICON_RE.test(i))
  return hit || null
}

async function imageUrl(fileName) {
  const j = await api({
    action: 'query', titles: 'File:' + fileName,
    prop: 'imageinfo', iiprop: 'url',
  })
  const p = Object.values(j.query.pages)[0]
  return p?.imageinfo?.[0]?.url || null
}

async function download(url, dest) {
  const r = await fetch(url, { headers: UA })
  if (!r.ok) throw new Error('HTTP ' + r.status)
  const buf = Buffer.from(await r.arrayBuffer())
  fs.writeFileSync(dest, buf)
  return buf.length
}

async function main() {
  fs.mkdirSync(OUT, { recursive: true })
  const onlyOne = process.argv[2] // optional: test a single "Mob/DST"

  console.log('Collecting Category:Mobs ...')
  let jobs // [{ mob, page }]
  if (onlyOne) {
    jobs = [{ mob: onlyOne.replace(/\/DST$/, ''), page: onlyOne }]
  } else {
    const all = await collectCategory('Category:Mobs')
    const titles = [...all]
    const dstSet = new Set(titles.filter((t) => /\/DST$/.test(t)))
    // base mob names (no "/DST"); for ones that ARE only "/DST", include their base too
    const bases = new Set()
    for (const t of titles) bases.add(t.replace(/\/DST$/, ''))
    // every base mob -> prefer its /DST page, else the base page
    const isJunk = (b) => NOT_A_MOB.has(b) ||
      /^(Thread:|Guides\/|User:|Category:|File:|Template:)/.test(b) || /@comment/.test(b)
    jobs = [...bases]
      .filter((b) => !isJunk(b))
      .sort()
      .map((mob) => ({ mob, page: dstSet.has(mob + '/DST') ? mob + '/DST' : mob }))
  }
  console.log('mobs to fetch:', jobs.length)

  const manifest = { saved: [], missing: [], generatedAt: new Date().toISOString() }

  for (let i = 0; i < jobs.length; i++) {
    const { mob, page: title } = jobs[i]
    const safe = mob.replace(/[^A-Za-z0-9._-]+/g, '_')
    const dest = path.join(OUT, safe + '.png')
    const tag = `[${i + 1}/${jobs.length}] ${mob}`

    if (fs.existsSync(dest)) { console.log(tag, '· already have'); manifest.saved.push(mob); continue }

    try {
      let pick, url, imgs = []
      if (OVERRIDES[mob]) {
        pick = OVERRIDES[mob]
        url = await imageUrl(pick)
      } else {
        const j = await api({ action: 'parse', prop: 'images', page: title })
        imgs = j.parse?.images || []
        pick = pickImage(imgs, mob)
        url = pick ? await imageUrl(pick) : null
      }
      // fallback: try a file named after the mob directly (handles odd infoboxes)
      if (!url) {
        for (const cand of [mob + '.png', mob.replace(/[\/ ]/g, '') + '.png', safe + '.png']) {
          url = await imageUrl(cand)
          if (url) { pick = cand; break }
        }
      }
      if (!url) { console.log(tag, '· no image'); manifest.missing.push({ mob, page: title, reason: 'no image', imgs: imgs.slice(0, 6) }); continue }
      const bytes = await download(url, dest)
      console.log(tag, '·', pick, `(${(bytes / 1024).toFixed(0)}kb)`)
      manifest.saved.push(mob)
    } catch (e) {
      console.log(tag, '· ERROR', e.message)
      manifest.missing.push({ mob, page: title, reason: e.message })
    }
    await sleep(250) // be polite
  }

  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2))
  console.log(`\nDone. saved=${manifest.saved.length} missing=${manifest.missing.length}`)
  console.log('Manifest:', MANIFEST)
}

main().catch((e) => { console.error(e); process.exit(1) })
