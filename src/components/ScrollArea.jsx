import { useRef, useState, useEffect, useCallback } from 'react'

const ARROW = 18 // px height reserved for each arrow button

// Custom DST-style scrollbar: dark track + wooden diamond handle + wood arrows.
// Native scrollbar is hidden (see .sa-viewport in index.css). Pointer-based so it
// is ready for touch later.
export default function ScrollArea({ className = '', children, viewportClass = '' }) {
  const vpRef = useRef(null)
  const dragRef = useRef(null)
  const [bar, setBar] = useState({ show: false, h: 0, top: 0 })

  const recalc = useCallback(() => {
    const vp = vpRef.current
    if (!vp) return
    const { scrollHeight, clientHeight, scrollTop } = vp
    if (scrollHeight <= clientHeight + 1) { setBar((b) => (b.show ? { ...b, show: false } : b)); return }
    const trackH = clientHeight - ARROW * 2
    const h = Math.max(26, (trackH * clientHeight) / scrollHeight)
    const top = (trackH - h) * (scrollTop / (scrollHeight - clientHeight))
    setBar({ show: true, h, top })
  }, [])

  useEffect(() => {
    const vp = vpRef.current
    if (!vp) return
    recalc()
    const ro = new ResizeObserver(recalc)
    ro.observe(vp)
    const mo = new MutationObserver(recalc)
    mo.observe(vp, { childList: true, subtree: true, characterData: true })
    return () => { ro.disconnect(); mo.disconnect() }
  }, [recalc])

  const onHandleDown = (e) => {
    const vp = vpRef.current
    dragRef.current = { y: e.clientY, top: vp.scrollTop }
    const move = (ev) => {
      const { scrollHeight, clientHeight } = vp
      const trackH = clientHeight - ARROW * 2
      const handleH = Math.max(26, (trackH * clientHeight) / scrollHeight)
      const ratio = (scrollHeight - clientHeight) / (trackH - handleH)
      vp.scrollTop = dragRef.current.top + (ev.clientY - dragRef.current.y) * ratio
    }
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

  const step = (dir) => () => vpRef.current?.scrollBy({ top: dir * 60, behavior: 'auto' })

  return (
    <div className={'sa ' + className}>
      <div ref={vpRef} className={'sa-viewport ' + viewportClass} onScroll={recalc}>
        {children}
      </div>
      {bar.show && (
        <div className="sa-bar">
          <button className="sa-arrow up" onClick={step(-1)} aria-label="scroll up" />
          <div className="sa-track">
            <div className="sa-handle" style={{ height: bar.h, top: bar.top }} onPointerDown={onHandleDown} />
          </div>
          <button className="sa-arrow down" onClick={step(1)} aria-label="scroll down" />
        </div>
      )}
    </div>
  )
}
