import { useMemo, useState, useEffect } from 'react'
import {
  RECIPES, CHARACTERS, CHAR_NAMES, FILTER_DEFS, SORT_MODES, MOCK_INVENTORY, UI,
  recipeStatus, hasIngredients, getRecipesForFilter, sortRecipes,
  recipeLabel, recipeDesc, buildSourceTree,
} from './logic'
import { SIDEBAR, STATIONS, stationName } from './stations'
import { SOURCE_KIND_LABEL } from './sources-map'

const ITEM = (n) => `/assets/items/${n}.png`
const ICON = (n) => `/assets/icons/${n}.png`
const AVATAR = (c) => `/assets/avatars/avatar_${c}.png`

// --- small inline sort icons -------------------------------------------------
const SortIcon = ({ mode }) => {
  const c = 'currentColor'
  if (mode === 'default') return <svg viewBox="0 0 16 16" width="16" height="16"><rect x="2" y="3" width="12" height="2" fill={c}/><rect x="2" y="7" width="9" height="2" fill={c}/><rect x="2" y="11" width="6" height="2" fill={c}/></svg>
  if (mode === 'craftable') return <svg viewBox="0 0 16 16" width="16" height="16"><path d="M8 1l2 4 4 .5-3 3 .8 4L8 14l-3.8 2.5.8-4-3-3 4-.5z" fill={c}/></svg>
  if (mode === 'favorite') return <svg viewBox="0 0 16 16" width="16" height="16"><path d="M8 14s-5-3.3-5-7a3 3 0 015-1 3 3 0 015 1c0 3.7-5 7-5 7z" fill={c}/></svg>
  return <svg viewBox="0 0 16 16" width="16" height="16"><text x="1" y="13" fontSize="13" fontFamily="serif" fill={c}>Az</text></svg>
}

// recursive node in the material-sourcing tree
function TreeNode({ node, lang, root, onInfo }) {
  const hasKids = node.children && node.children.length > 0
  return (
    <li className="tnode">
      <div className={'tchip' + (root ? ' root' : '') + (node.source ? ' raw' : '')}
        onClick={() => onInfo({ title: node.wiki, label: node.name, img: node.img })}
        title={lang === 'en' ? 'Click for wiki info' : 'Clique para info do wiki'}>
        {node.img && <img className="titem" src={node.img} alt={node.name}
          onError={(e) => { e.currentTarget.style.visibility = 'hidden' }} />}
        <span className="tname">{node.name}</span>
        {node.amount > 1 && <span className="tamt">×{node.amount}</span>}
        {node.source && (
          <span className={'tsource k-' + node.source.kind} title={node.source.label}
            onClick={(e) => { e.stopPropagation(); onInfo({ title: node.source.wiki, label: node.source.label, img: node.source.img }) }}>
            <span className="tarrow">←</span>
            <img src={node.source.img} alt={node.source.label}
              onError={(e) => { e.currentTarget.style.display = 'none' }} />
            <span className="tsrc-label">{node.source.label}</span>
          </span>
        )}
      </div>
      {hasKids && (
        <ul className="tkids">
          {node.children.map((c) => <TreeNode key={c.key} node={c} lang={lang} onInfo={onInfo} />)}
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
        doc.querySelectorAll('sup, table, style, .reference, .navbox, figure').forEach((e) => e.remove())
        const paras = [...doc.querySelectorAll('p')]
          .map((p) => p.textContent.replace(/\[\d+\]/g, '').trim())
          .filter((tx) => tx.length > 25)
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
        <div className="info-body">
          {data.loading && <p className="info-dim">{lang === 'en' ? 'Loading…' : 'Carregando…'}</p>}
          {!data.loading && data.error && <p className="info-dim">{lang === 'en' ? 'Could not load.' : 'Não foi possível carregar.'}</p>}
          {!data.loading && data.missing && <p className="info-dim">{lang === 'en' ? 'No description found — open the wiki below.' : 'Sem descrição — abra o wiki abaixo.'}</p>}
          {!data.loading && data.paras?.map((tx, i) => <p key={i}>{tx}</p>)}
        </div>
        <a className="info-link" href={wikiUrl} target="_blank" rel="noreferrer">
          {lang === 'en' ? 'Open on wiki.gg ↗' : 'Abrir no wiki.gg ↗'}
        </a>
      </div>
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
  const t = UI[lang]

  useEffect(() => { localStorage.setItem('dst_fav', JSON.stringify([...favorites])) }, [favorites])
  useEffect(() => { localStorage.setItem('dst_lang', lang) }, [lang])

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
    return sortRecipes(list, sortMode, { activeIds, selectedChar: character, favorites })
  }, [filter, query, sortMode, character, favorites, activeIds])

  const selected = RECIPES[selectedId]
  const tree = useMemo(() => (selected ? buildSourceTree(selected.name, lang) : null), [selectedId, lang])
  const status = selected ? recipeStatus(selected, activeIds, character) : null
  const canBuild = selected && status.state === 'craftable' && hasIngredients(selected)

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

        <div className="grid-wrap">
          <div className="grid">
            {visible.map((r) => {
              const st = recipeStatus(r, activeIds, character)
              const craftable = st.state === 'craftable'
              const locked = !craftable // missing station or character
              const noMats = craftable && !hasIngredients(r)
              return (
                <div key={r.name}
                  className={'slot' + (r.name === selectedId ? ' selected' : '') +
                    (noMats ? ' translucent' : '') + (locked ? ' locked' : '')}
                  onClick={() => setSelectedId(r.name)}
                  title={recipeLabel(r, lang)}>
                  {r.image
                    ? <img className="item" src={ITEM(r.image)} alt={recipeLabel(r, lang)}
                        onError={(e) => { e.currentTarget.style.opacity = 0 }} />
                    : <span className="noimg">?</span>}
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
        </div>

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
                    const have = MOCK_INVENTORY[ing.type] || 0
                    const ok = have >= ing.amount
                    return (
                      <div className={'ing' + (ok ? '' : ' missing')} key={i} title={ing.type}>
                        <div className="ing-ico">
                          <img src={ITEM(ing.img || ing.type)} alt={ing.type}
                               onError={(e) => { e.currentTarget.style.display = 'none' }} />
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
        <div className="tree-scroll">
          {tree && <ul className="troot"><TreeNode node={tree} lang={lang} root onInfo={setInfo} /></ul>}
        </div>
      </div>

      {info && <InfoPanel entity={info} lang={lang} onClose={() => setInfo(null)} />}
    </div>
  )
}
