/* Scrape "source" entity images (boulders, plants, trees) from dontstarve.wiki.gg.
 * Categories: Mineable Objects + Plants. Prefers /DST page. -> public/assets/sources/
 * Run:  node scripts/scrape-sources.cjs
 */
const fs = require('fs')
const path = require('path')

const API = 'https://dontstarve.wiki.gg/api.php'
const UA = { 'User-Agent': 'DSTRecipesScraper/1.0 (personal project)' }
const OUT = path.resolve(__dirname, '../public/assets/sources')
const MANIFEST = path.resolve(__dirname, 'sources-manifest.json')
const CATEGORIES = ['Category:Mineable Objects', 'Category:Plants']

const sleep = (ms) => new Promise((r) => setTimeout(r, ms))

async function api(params) {
  const u = new URL(API)
  u.search = new URLSearchParams({ format: 'json', ...params }).toString()
  for (let a = 0; a < 4; a++) {
    try {
      const r = await fetch(u, { headers: UA })
      if (r.status === 429) { await sleep(2000 * (a + 1)); continue }
      if (!r.ok) throw new Error('HTTP ' + r.status)
      return await r.json()
    } catch (e) { if (a === 3) throw e; await sleep(800 * (a + 1)) }
  }
  throw new Error('api: exhausted retries')
}

async function collectCategory(cat, seen = new Set(), pages = new Set()) {
  if (seen.has(cat)) return pages
  seen.add(cat)
  let cont = null
  do {
    const j = await api({ action: 'query', list: 'categorymembers', cmtitle: cat, cmlimit: '500', cmtype: 'page|subcat', ...(cont ? { cmcontinue: cont } : {}) })
    for (const m of j.query.categorymembers) {
      if (m.ns === 14) await collectCategory(m.title, seen, pages)
      else pages.add(m.title)
    }
    cont = j.continue?.cmcontinue
  } while (cont)
  return pages
}

const ICON_RE = /_icon|_meter|icon_|crock_pot|with_arrow|^infobox|stack|durability|fuel_value|emits_light|wears_out|repaired|sewing|rotting|^fire_|^health|^damage|^hunger|^sanity|^food_type|oar_speed|nutrient|inspiration|beaverness/i

function pickImage(images, name) {
  const norm = (s) => s.toLowerCase().replace(/[^a-z0-9]/g, '')
  const target = norm(name)
  let hit = images.find((i) => /\.png$/i.test(i) && norm(i.replace(/\.png$/i, '')) === target)
  if (hit) return hit
  hit = images.find((i) => /\.png$/i.test(i) && norm(i).startsWith(target) && !ICON_RE.test(i))
  if (hit) return hit
  return images.find((i) => /\.png$/i.test(i) && !ICON_RE.test(i)) || null
}

async function imageUrl(fileName) {
  const j = await api({ action: 'query', titles: 'File:' + fileName, prop: 'imageinfo', iiprop: 'url' })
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
  const all = new Set()
  for (const c of CATEGORIES) await collectCategory(c, new Set(), all)
  const titles = [...all]
  const bases = new Set(titles.map((t) => t.replace(/\/DST$/, '')))
  const dstSet = new Set(titles.filter((t) => /\/DST$/.test(t)))
  const jobs = [...bases]
    .filter((b) => !/^(Thread:|Guides\/|User:|Category:|File:|Template:)/.test(b) && !/@comment/.test(b))
    .sort()
    .map((name) => ({ name, page: dstSet.has(name + '/DST') ? name + '/DST' : name }))

  console.log('source entities:', jobs.length)
  const manifest = { saved: [], missing: [], generatedAt: new Date().toISOString() }

  for (let i = 0; i < jobs.length; i++) {
    const { name, page } = jobs[i]
    const safe = name.replace(/[^A-Za-z0-9._-]+/g, '_')
    const dest = path.join(OUT, safe + '.png')
    const tag = `[${i + 1}/${jobs.length}] ${name}`
    if (fs.existsSync(dest)) { manifest.saved.push(name); continue }
    try {
      const j = await api({ action: 'parse', prop: 'images', page })
      const imgs = j.parse?.images || []
      let pick = pickImage(imgs, name)
      let url = pick ? await imageUrl(pick) : null
      if (!url) {
        for (const cand of [name + '.png', name.replace(/[\/ ]/g, '') + '.png', safe + '.png']) {
          url = await imageUrl(cand); if (url) { pick = cand; break }
        }
      }
      if (!url) { console.log(tag, '· no image'); manifest.missing.push({ name, page, imgs: imgs.slice(0, 6) }); continue }
      const bytes = await download(url, dest)
      console.log(tag, '·', pick, `(${(bytes / 1024).toFixed(0)}kb)`)
      manifest.saved.push(name)
    } catch (e) { console.log(tag, '· ERROR', e.message); manifest.missing.push({ name, page, reason: e.message }) }
    await sleep(250)
  }

  fs.writeFileSync(MANIFEST, JSON.stringify(manifest, null, 2))
  console.log(`\nDone. saved=${manifest.saved.length} missing=${manifest.missing.length}`)
}

main().catch((e) => { console.error(e); process.exit(1) })
