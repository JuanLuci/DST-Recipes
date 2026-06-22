import { useMemo, useState, useEffect, useRef, Fragment } from 'react'
import {
  RECIPES, CHARACTERS, CHAR_NAMES, FILTER_DEFS, SORT_MODES, STARTER_INVENTORY, UI,
  recipeStatus, hasIngredients, getRecipesForFilter, sortRecipes,
  recipeLabel, recipeDesc, buildSourceTree, itemName, ITEM_NAMES,
} from './logic'
import { SIDEBAR, SIDEBAR_SPECIAL, STATIONS, stationName } from './stations'
import { SOURCE_KIND_LABEL } from './sources-map'
import ScrollArea from './components/ScrollArea'

const ITEM = (n) => `/assets/items/${n}.png`
const ICON = (n) => `/assets/icons/${n}.png`
const AVATAR = (c) => `/assets/avatars/avatar_${c}.png`

// every addable item type (raw materials + craftable products), for the inventory search
const ALL_TYPES = [...new Set([...Object.keys(ITEM_NAMES), ...Object.keys(RECIPES)])]

// --- small inline sort icons -------------------------------------------------
const SortIcon = ({ mode }) => {
  const c = 'currentColor'
  if (mode === 'default') return <svg viewBox="0 0 16 16" width="16" height="16"><rect x="2" y="3" width="12" height="2" fill={c}/><rect x="2" y="7" width="9" height="2" fill={c}/><rect x="2" y="11" width="6" height="2" fill={c}/></svg>
  if (mode === 'craftable') return <svg viewBox="0 0 16 16" width="16" height="16"><path d="M8 1l2 4 4 .5-3 3 .8 4L8 14l-3.8 2.5.8-4-3-3 4-.5z" fill={c}/></svg>
  if (mode === 'favorite') return <svg viewBox="0 0 16 16" width="16" height="16"><path d="M8 14s-5-3.3-5-7a3 3 0 015-1 3 3 0 015 1c0 3.7-5 7-5 7z" fill={c}/></svg>
  return <svg viewBox="0 0 16 16" width="16" height="16"><text x="1" y="13" fontSize="13" fontFamily="serif" fill={c}>Az</text></svg>
}

// recursive node in the material-sourcing tree
function TreeNode({ node, lang, root, onInfo, onAdd }) {
  const hasKids = node.children && node.children.length > 0
  return (
    <li className="tnode">
      <div className={'tchip' + (root ? ' root' : '') + (node.sources ? ' raw' : '')}
        onClick={() => onInfo({ title: node.wiki, label: node.name, img: node.img })}
        title={lang === 'en' ? 'Click for wiki info' : 'Clique para info do wiki'}>
        {node.img && <img className="titem" src={node.img} alt={node.name}
          onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />}
        <span className="tname">{node.name}</span>
        {node.amount > 1 && <span className="tamt">×{node.amount}</span>}
        <button className="tadd" title={lang === 'en' ? 'Add to inventory' : 'Adicionar ao inventário'}
          onClick={(e) => { e.stopPropagation(); onAdd(node.type) }}>+</button>
        {node.sources && (
          <span className="tsources">
            <span className={'tarrow' + (node.sources.length > 1 ? ' multi' : ' k-' + node.sources[0].kind)}>←</span>
            {node.sources.map((s, i) => (
              <Fragment key={i}>
                <span className={'tsource k-' + s.kind} title={s.label}
                  onClick={(e) => { e.stopPropagation(); onInfo({ title: s.wiki, label: s.label, img: s.img }) }}>
                  <img src={s.img} alt={s.label}
                    onError={(e) => { e.currentTarget.style.display = 'none' }} />
                  <span className="tsrc-label">{s.label}</span>
                </span>
                {i < node.sources.length - 1 && <span className="tsep">,</span>}
              </Fragment>
            ))}
          </span>
        )}
      </div>
      {hasKids && (
        <ul className="tkids">
          {node.children.map((c) => <TreeNode key={c.key} node={c} lang={lang} onInfo={onInfo} onAdd={onAdd} />)}
        </ul>
      )}
    </li>
  )
}

// fetches a wiki page summary (CORS via origin=*) for the clicked entity
function InfoPanel({ entity, lang, onClose }) {
  const [data, setData] = useState({ loading: true })
  useEffect(() => {
    let alive = true
    setData({ loading: true })
    // extracts is disabled on wiki.gg; parse the lead section HTML instead
    const u = 'https://dontstarve.wiki.gg/api.php?' + new URLSearchParams({
      action: 'parse', format: 'json', origin: '*', redirects: '1',
      prop: 'text', section: '0', page: entity.title,
    })
    fetch(u)
      .then((r) => r.json())
      .then((j) => {
        if (!alive) return
        if (j.error || !j.parse?.text) { setData({ loading: false, missing: true }); return }
        const doc = new DOMParser().parseFromString(j.parse.text['*'], 'text/html')
        doc.querySelectorAll('sup, table, style, .reference, .navbox, figure, aside, dl, blockquote, .noprint, .mw-editsection')
          .forEach((e) => e.remove())
        // keep only real prose paragraphs — skip character quotes ("–Wilson…")
        // and infobox stat fragments (start with ":" / mostly symbols & numbers)
        const isProse = (tx) => {
          if (tx.length < 40) return false
          if (/^[–—:•·]/.test(tx)) return false
          if (!/^[A-Z0-9"'(]/.test(tx)) return false
          const letters = (tx.match(/[a-zA-Z]/g) || []).length
          if (letters / tx.length < 0.6) return false
          if (tx.split(/\s+/).length < 6) return false
          return true
        }
        const paras = [...doc.querySelectorAll('p')]
          .map((p) => p.textContent.replace(/\[\d+\]/g, '').replace(/\s+/g, ' ').trim())
          .filter(isProse)
          .slice(0, 3)
        setData({ loading: false, paras, missing: paras.length === 0 })
      })
      .catch(() => alive && setData({ loading: false, error: true }))
    return () => { alive = false }
  }, [entity.title])

  const wikiUrl = 'https://dontstarve.wiki.gg/wiki/' + encodeURIComponent(entity.title.replace(/ /g, '_'))
  return (
    <div className="info-overlay" onClick={onClose}>
      <div className="info-card" onClick={(e) => e.stopPropagation()}>
        <button className="info-close" onClick={onClose}>×</button>
        <div className="info-head">
          {entity.img && <img src={entity.img} alt={entity.label}
            onError={(e) => { e.currentTarget.style.display = 'none' }} />}
          <h3>{entity.label}</h3>
        </div>
        <ScrollArea className="info-body" viewportClass="info-vp">
          {data.loading && <p className="info-dim">{lang === 'en' ? 'Loading…' : 'Carregando…'}</p>}
          {!data.loading && data.error && <p className="info-dim">{lang === 'en' ? 'Could not load.' : 'Não foi possível carregar.'}</p>}
          {!data.loading && data.missing && <p className="info-dim">{lang === 'en' ? 'No description found — open the wiki below.' : 'Sem descrição — abra o wiki abaixo.'}</p>}
          {!data.loading && data.paras?.map((tx, i) => <p key={i}>{tx}</p>)}
        </ScrollArea>
        <a className="info-link" href={wikiUrl} target="_blank" rel="noreferrer">
          {lang === 'en' ? 'Open on wiki.gg ↗' : 'Abrir no wiki.gg ↗'}
        </a>
      </div>
    </div>
  )
}

// a draggable tree card on the canvas (used for the selection tree and dropped ones)
function TreeCard({ id, node, title, x, y, onMove, onClose, onInfo, onAdd, lang, badge }) {
  const startDrag = (e) => {
    if (e.target.closest('.tcard-close')) return
    const o = { px: e.clientX, py: e.clientY, x, y }
    const move = (ev) => onMove(id, o.x + (ev.clientX - o.px), o.y + (ev.clientY - o.py))
    const up = () => {
      window.removeEventListener('pointermove', move)
      window.removeEventListener('pointerup', up)
      document.body.style.userSelect = ''
    }
    window.addEventListener('pointermove', move)
    window.addEventListener('pointerup', up)
    document.body.style.userSelect = 'none'
    e.preventDefault()
  }
  return (
    <div className="tcard" style={{ left: x, top: y }}>
      <div className="tcard-head" onPointerDown={startDrag}>
        {badge && <span className="tcard-badge">{badge}</span>}
        <span className="tcard-title">{title}</span>
        {onClose && <button className="tcard-close" onClick={onClose} title="×">×</button>}
      </div>
      <ScrollArea className="tcard-body" viewportClass="tcard-vp">
        {node && <ul className="troot"><TreeNode node={node} lang={lang} root onInfo={onInfo} onAdd={onAdd} /></ul>}
      </ScrollArea>
    </div>
  )
}

export default function App() {
  const [filter, setFilter] = useState('CHARACTER')
  const [selectedId, setSelectedId] = useState('axe')
  const [character, setCharacter] = useState('wilson')
  const [charOpen, setCharOpen] = useState(false)
  const [query, setQuery] = useState('')
  const [sortMode, setSortMode] = useState('default')
  const [favorites, setFavorites] = useState(() => {
    try { return new Set(JSON.parse(localStorage.getItem('dst_fav') || '[]')) } catch { return new Set() }
  })
  const [activeStations, setActiveStations] = useState(() => new Set())
  const [lang, setLang] = useState(() => localStorage.getItem('dst_lang') || 'pt')
  const [info, setInfo] = useState(null) // wiki info panel: { title, label, img }
  const [inventory, setInventory] = useState(() => {
    try { return JSON.parse(localStorage.getItem('dst_inv')) || { ...STARTER_INVENTORY } }
    catch { return { ...STARTER_INVENTORY } }
  })
  const [invOpen, setInvOpen] = useState(false)
  const [invQuery, setInvQuery] = useState('')
  const [cards, setCards] = useState([])        // dropped tree cards: {id, recipe, x, y}
  const [selPos, setSelPos] = useState({ x: 14, y: 10 }) // selection tree card position
  const canvasRef = useRef(null)
  const t = UI[lang]

  useEffect(() => { localStorage.setItem('dst_fav', JSON.stringify([...favorites])) }, [favorites])
  useEffect(() => { localStorage.setItem('dst_lang', lang) }, [lang])
  useEffect(() => { localStorage.setItem('dst_inv', JSON.stringify(inventory)) }, [inventory])

  const addItem = (type, n = 1) => setInventory((inv) => {
    const next = Math.max(0, (inv[type] || 0) + n)
    const out = { ...inv }
    if (next === 0) delete out[type]; else out[type] = next
    return out
  })
  const removeItem = (type) => setInventory((inv) => { const o = { ...inv }; delete o[type]; return o })

  const invEntries = Object.entries(inventory).filter(([, n]) => n > 0)
    .sort((a, b) => itemName(a[0], lang).localeCompare(itemName(b[0], lang)))
  const invResults = useMemo(() => {
    const q = invQuery.trim().toLowerCase()
    if (!q) return []
    return ALL_TYPES.filter((tp) => itemName(tp, lang).toLowerCase().includes(q)).slice(0, 40)
  }, [invQuery, lang])

  // ---- canvas of trees ----
  const clamp = (x, y) => {
    const c = canvasRef.current
    const w = c ? c.clientWidth : 600, h = c ? c.clientHeight : 400
    return { x: Math.max(0, Math.min(x, w - 120)), y: Math.max(0, Math.min(y, h - 40)) }
  }
  const moveCard = (id, x, y) => {
    const p = clamp(x, y)
    if (id === '__sel__') setSelPos(p)
    else setCards((cs) => cs.map((c) => (c.id === id ? { ...c, ...p } : c)))
  }
  const onCanvasDrop = (e) => {
    e.preventDefault()
    const recipe = e.dataTransfer.getData('text/recipe')
    if (!recipe || !RECIPES[recipe]) return
    const r = canvasRef.current.getBoundingClientRect()
    const p = clamp(e.clientX - r.left - 24, e.clientY - r.top - 12)
    setCards((cs) => [...cs, { id: 'c' + Date.now(), recipe, ...p }])
  }
  const closeCard = (id) => setCards((cs) => cs.filter((c) => c.id !== id))

  const activeIds = useMemo(() => [...activeStations], [activeStations])

  const visible = useMemo(() => {
    let list
    if (query.trim()) {
      const q = query.toLowerCase()
      list = Object.values(RECIPES).filter((r) =>
        (r.label || '').toLowerCase().includes(q) || (r.label_pt || '').toLowerCase().includes(q))
    } else {
      list = getRecipesForFilter(filter, character, favorites)
    }
    return sortRecipes(list, sortMode, { activeIds, selectedChar: character, favorites, inventory })
  }, [filter, query, sortMode, character, favorites, activeIds, inventory])

  const selected = RECIPES[selectedId]
  const tree = useMemo(() => (selected ? buildSourceTree(selected.name, lang) : null), [selectedId, lang])
  const status = selected ? recipeStatus(selected, activeIds, character) : null
  const canBuild = selected && status.state === 'craftable' && hasIngredients(selected, inventory)

  const toggleFav = (id) => setFavorites((p) => {
    const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n
  })
  const toggleStation = (id) => setActiveStations((p) => {
    const n = new Set(p); n.has(id) ? n.delete(id) : n.add(id); return n
  })

  const curFilterDef = FILTER_DEFS.find((f) => f.id === filter)
  const title = query.trim()
    ? `${t.searchTitle}: "${query}"`
    : filter === 'CHARACTER' ? CHAR_NAMES[character]
    : filter === 'FAVORITES' ? t.favorites
    : curFilterDef?.[lang]

  return (
    <div className="stage">
      {/* ===== MAIN PANEL ===== */}
      <div className="panel">
        <div className="panel-cap top" />

        <div className="header">
          <div className={'tab-btn' + (filter === 'FAVORITES' ? ' on' : '')}
               onClick={() => { setFilter('FAVORITES'); setQuery('') }} title="Favoritos">
            <img src={ICON('filter_favorites')} alt="fav" />
          </div>
          <div className="search">
            <input value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t.searchPlaceholder} />
            <span className="mag">⚲</span>
          </div>
          <button className="sort-btn single active"
            onClick={() => {
              const i = SORT_MODES.findIndex((m) => m.id === sortMode)
              setSortMode(SORT_MODES[(i + 1) % SORT_MODES.length].id)
            }}
            title={`${lang === 'en' ? 'Sort' : 'Ordenar'}: ${SORT_MODES.find((m) => m.id === sortMode)[lang]}`}>
            <SortIcon mode={sortMode} />
          </button>
          <button className="lang-btn" onClick={() => setLang((l) => (l === 'pt' ? 'en' : 'pt'))}
                  title="PT / EN">{lang.toUpperCase()}</button>
        </div>

        <div className="cat-title">{title}
          <span className="count">{visible.length}</span>
        </div>

        <div className="filters">
          {FILTER_DEFS.map((f) => (
            <div key={f.id}
              className={'filter-slot' + (f.id === filter && !query ? ' active' : '')}
              onClick={() => { setFilter(f.id); setQuery('') }}
              title={f[lang]}>
              {f.id === 'CHARACTER'
                ? <img className="avatar-ico" src={AVATAR(character)} alt="char" />
                : <img src={ICON(f.icon)} alt={f.id} />}
            </div>
          ))}
        </div>

        <ScrollArea className="grid-wrap" viewportClass="grid-vp">
          <div className="grid">
            {visible.map((r) => {
              const st = recipeStatus(r, activeIds, character)
              const craftable = st.state === 'craftable'
              const locked = !craftable // missing station or character
              const noMats = craftable && !hasIngredients(r, inventory)
              return (
                <div key={r.name}
                  className={'slot' + (r.name === selectedId ? ' selected' : '') +
                    (noMats ? ' translucent' : '') + (locked ? ' locked' : '')}
                  onClick={() => setSelectedId(r.name)}
                  draggable
                  onDragStart={(e) => e.dataTransfer.setData('text/recipe', r.name)}
                  title={recipeLabel(r, lang)}>
                  {r.image
                    ? <img className="item" src={ITEM(r.image)} alt={recipeLabel(r, lang)}
                        onError={(e) => { e.currentTarget.style.opacity = 0 }} />
                    : <span className="noimg">?</span>}
                  <button className="slot-add" title={lang === 'en' ? 'Add to inventory' : 'Adicionar ao inventário'}
                    onClick={(e) => { e.stopPropagation(); addItem(r.name, 1) }}>+</button>
                  {locked && <span className="lock" />}
                  {st.state === 'needs_character' &&
                    <span className="badge char-badge"><img src={AVATAR(st.character)} alt={st.character} /></span>}
                  {st.state === 'needs_station' &&
                    <span className="badge stat-badge">
                      <img src={st.station.item ? ITEM(st.station.item) : ICON(st.station.icon)}
                           alt={st.station.name}
                           onError={(e) => { e.currentTarget.src = ICON(st.station.icon) }} /></span>}
                </div>
              )
            })}
            {Array.from({ length: Math.max(0, 24 - visible.length) }).map((_, i) => (
              <div className="slot empty" key={'e' + i} />
            ))}
            {visible.length === 0 && (
              <div className="empty-msg">{t.empty}</div>
            )}
          </div>
        </ScrollArea>

        {selected && (
          <div className="detail">
            <div className={'fav' + (favorites.has(selected.name) ? ' on' : '')}
                 onClick={() => toggleFav(selected.name)} title="Favoritar" />
            <div className="detail-name">{recipeLabel(selected, lang)}
              {selected.numtogive > 1 && <span className="qty">×{selected.numtogive}</span>}
            </div>
            <div className="detail-desc">{recipeDesc(selected, lang) || ' '}</div>

            <div className="detail-body">
              <div className="skin-col">
                <div className="skin-slot">
                  {selected.image && <img src={ITEM(selected.image)} alt={selected.label} />}
                </div>
                <div className="skin-label">{t.classic}</div>
              </div>

              <div className="ings-col">
                <div className="ings">
                  {selected.ingredients.map((ing, i) => {
                    if (ing.type.startsWith('CHARACTER_INGREDIENT')) {
                      const isSanity = /SANITY/.test(ing.type)
                      return (
                        <div className="ing" key={i} title={isSanity ? t.sanity : t.health}>
                          <div className={'ing-ico char-cost ' + (isSanity ? 'san' : 'hp')}>
                            {isSanity ? '🧠' : '❤'}
                          </div>
                          <span className="ing-name">{Math.abs(ing.amount)}</span>
                        </div>
                      )
                    }
                    const have = inventory[ing.type] || 0
                    const ok = have >= ing.amount
                    return (
                      <div className={'ing' + (ok ? '' : ' missing')} key={i} title={itemName(ing.type, lang)}>
                        <div className="ing-ico">
                          <img src={ITEM(ing.img || ing.type)} alt={ing.type}
                               onError={(e) => { e.currentTarget.style.display = 'none' }} />
                          <button className="ing-step minus" title="-1"
                            onClick={() => addItem(ing.type, -1)}>−</button>
                          <button className="ing-step plus" title="+1"
                            onClick={() => addItem(ing.type, 1)}>+</button>
                        </div>
                        <span className={'ing-have ' + (ok ? 'ok' : 'no')}>{have}/{ing.amount}</span>
                      </div>
                    )
                  })}
                </div>

                {status.state === 'needs_character' ? (
                  <div className="req req-char">
                    <img src={AVATAR(status.character)} alt={status.character} />
                    <span>{t.requires} <b>{CHAR_NAMES[status.character] || status.character}</b></span>
                  </div>
                ) : status.state === 'needs_station' ? (
                  <button className="req req-station"
                          onClick={() => STATIONS[status.station.id] && toggleStation(status.station.id)}
                          title={t.clickActivate}>
                    <img src={status.station.item ? ITEM(status.station.item) : ICON(status.station.icon)}
                         alt={status.station.name}
                         onError={(e) => { e.currentTarget.src = ICON(status.station.icon) }} />
                    <span>{t.requires} <b>{stationName(status.station, lang)}</b>
                      {STATIONS[status.station.id] && <em> — {t.clickActivate}</em>}</span>
                  </button>
                ) : (
                  <button className={'build-btn' + (canBuild ? '' : ' nomats')}>
                    {canBuild ? t.build : t.noMats}
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        <div className="panel-cap bottom" />
      </div>

      {/* ===== STATION SIDEBAR ===== */}
      <div className="rail">
        <div className="rail-avatar" onClick={() => setCharOpen((o) => !o)} title={t.changeChar}>
          <img src={AVATAR(character)} alt={character} />
        </div>
        <div className="rail-divider" />
        <div className="rail-label">{t.stations}</div>
        <div className="rail-scroll">
          {SIDEBAR.map((s) => (
            <div key={s.id}
              className={'station' + (activeStations.has(s.id) ? ' on' : '')}
              onClick={() => toggleStation(s.id)}
              title={`${stationName(s, lang)}${activeStations.has(s.id) ? (lang === 'en' ? ' (active)' : ' (ativa)') : ''}`}>
              <img src={s.item ? ITEM(s.item) : ICON(s.icon)} alt={stationName(s, lang)}
                   onError={(e) => { e.currentTarget.src = ICON(s.icon) }} />
            </div>
          ))}
          <div className="rail-sub">{t.special}</div>
          {SIDEBAR_SPECIAL.map((s) => (
            <div key={s.id}
              className={'station' + (activeStations.has(s.id) ? ' on' : '')}
              onClick={() => toggleStation(s.id)}
              title={`${stationName(s, lang)}${activeStations.has(s.id) ? (lang === 'en' ? ' (active)' : ' (ativa)') : ''}`}>
              <img src={s.item ? ITEM(s.item) : ICON(s.icon)} alt={stationName(s, lang)}
                   onError={(e) => { e.currentTarget.src = ICON(s.icon) }} />
            </div>
          ))}
        </div>

        {charOpen && (
          <div className="char-pop">
            {CHARACTERS.map((c) => (
              <div key={c} className={'c' + (c === character ? ' sel' : '')}
                   onClick={() => { setCharacter(c); setCharOpen(false) }} title={CHAR_NAMES[c]}>
                <img src={AVATAR(c)} alt={c} />
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ===== MATERIAL SOURCING TREE ===== */}
      <div className="treeview">
        <div className="tree-head">
          {lang === 'en' ? 'Material sources' : 'Origem dos materiais'}
        </div>
        <div className="tree-legend">
          {Object.entries(SOURCE_KIND_LABEL[lang]).map(([k, lbl]) => (
            <span className={'lg k-' + k} key={k}><i /> {lbl}</span>
          ))}
        </div>
        <div className="tree-canvas" ref={canvasRef}
          onDragOver={(e) => { e.preventDefault(); e.currentTarget.classList.add('drag-over') }}
          onDragLeave={(e) => e.currentTarget.classList.remove('drag-over')}
          onDrop={(e) => { e.currentTarget.classList.remove('drag-over'); onCanvasDrop(e) }}>
          <div className="canvas-hint">{lang === 'en' ? 'Drag recipes here to pin their trees' : 'Arraste receitas aqui para fixar as árvores'}</div>
          {selected && (
            <TreeCard id="__sel__" node={tree} title={recipeLabel(selected, lang)}
              badge={lang === 'en' ? 'Selected' : 'Seleção'} x={selPos.x} y={selPos.y}
              onMove={moveCard} onInfo={setInfo} onAdd={(type) => addItem(type, 1)} lang={lang} />
          )}
          {cards.map((c) => (
            <TreeCard key={c.id} id={c.id} node={buildSourceTree(c.recipe, lang)}
              title={recipeLabel(RECIPES[c.recipe], lang)} x={c.x} y={c.y}
              onMove={moveCard} onClose={() => closeCard(c.id)}
              onInfo={setInfo} onAdd={(type) => addItem(type, 1)} lang={lang} />
          ))}
        </div>

        {/* inventory dock */}
        <div className={'invbar' + (invOpen ? ' open' : '')}>
          <div className="invbar-head" onClick={() => setInvOpen((o) => !o)}>
            <span className="invchev">{invOpen ? '▾' : '▸'}</span>
            <span>{lang === 'en' ? 'Inventory' : 'Inventário'}</span>
            <span className="invcount">{invEntries.length}</span>
          </div>
          {invOpen && (
            <div className="invbody">
              <div className="invsearch">
                <input value={invQuery} onChange={(e) => setInvQuery(e.target.value)}
                  placeholder={lang === 'en' ? 'Add item…' : 'Adicionar item…'} />
                {invQuery && <button className="invclear" onClick={() => setInvQuery('')}>×</button>}
              </div>
              {invQuery.trim() ? (
                <div className="invresults">
                  {invResults.map((type) => (
                    <button className="invres" key={type} title={itemName(type, lang)}
                      onClick={() => addItem(type, 1)}>
                      <img src={ITEM(type)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
                      <span>{itemName(type, lang)}</span>
                    </button>
                  ))}
                  {invResults.length === 0 && <div className="info-dim">{lang === 'en' ? 'No match' : 'Nada encontrado'}</div>}
                </div>
              ) : (
                <div className="invitems">
                  {invEntries.length === 0 && <div className="info-dim">{lang === 'en' ? 'Empty — add items above or with the + buttons.' : 'Vazio — adicione acima ou pelos botões +.'}</div>}
                  {invEntries.map(([type, n]) => (
                    <div className="invitem" key={type} title={itemName(type, lang)}>
                      <img src={ITEM(type)} alt="" onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />
                      <span className="invname">{itemName(type, lang)}</span>
                      <button onClick={() => addItem(type, -1)}>−</button>
                      <span className="invn">{n}</span>
                      <button onClick={() => addItem(type, 1)}>+</button>
                      <button className="invdel" title={lang === 'en' ? 'Remove' : 'Remover'} onClick={() => removeItem(type)}>×</button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {info && <InfoPanel entity={info} lang={lang} onClose={() => setInfo(null)} />}
    </div>
  )
}
