import { useEffect, useRef, useState } from 'react'
import { blip, pop } from '../audio/sound'
import { useGame } from '../store/game'

/**
 * Cremefarbene Sprechblase mit schrägem Namensschild.
 * Tippen: Text sofort ganz zeigen – nochmal tippen: weiter.
 */
export function DialogBubble() {
  const dialog = useGame((s) => s.dialog)
  const slam = useGame((s) => s.slam)
  const advance = useGame((s) => s.advance)
  const page = dialog?.pages[dialog.index]
  const [shown, setShown] = useState(0)
  const bubble = useRef<HTMLDivElement>(null)
  const pageKey = dialog ? `${dialog.stationId}-${dialog.index}` : ''
  const firstPage = dialog?.index === 0

  // Schreibmaschine
  useEffect(() => {
    setShown(0)
    if (!page || slam) return
    const cps = page.quiet ? 22 : 38
    let raf = 0
    let start = 0
    let last = 0
    const delay = page.quiet ? 450 : 120
    const tick = (now: number) => {
      if (!start) start = now
      const n = Math.min(page.text.length, Math.floor(((now - start - delay) / 1000) * cps))
      if (n > last) {
        for (let i = last; i < n; i++) {
          const ch = page.text[i]
          if (!page.quiet && /[\p{L}]/u.test(ch) && i % 2 === 0) blip(ch)
        }
        last = n
        setShown(n)
      }
      if (n < page.text.length) raf = requestAnimationFrame(tick)
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [pageKey, slam]) // eslint-disable-line react-hooks/exhaustive-deps

  // kleines Hüpfen bei jeder neuen Seite
  useEffect(() => {
    if (!bubble.current || !page || slam) return
    bubble.current.animate(
      firstPage
        ? [{ transform: 'translateY(40px) scale(0.6)', opacity: 0 }, { transform: 'translateY(-6px) scale(1.04)', opacity: 1 }, { transform: 'none' }]
        : [{ transform: 'scale(0.97, 1.03)' }, { transform: 'scale(1.02, 0.98)' }, { transform: 'none' }],
      { duration: firstPage ? 380 : 220, easing: 'cubic-bezier(.3,1.5,.5,1)' },
    )
  }, [pageKey, slam]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!dialog || !page || slam) return null
  const complete = shown >= page.text.length
  const onTap = () => {
    if (!complete) setShown(page.text.length)
    else {
      if (!page.quiet) pop(0.8)
      advance()
    }
  }
  return (
    <div className="dialog-layer" onPointerUp={onTap} role="dialog" aria-live="polite">
      <div ref={bubble} className={`bubble ${page.quiet ? 'quiet' : ''}`}>
        <div className="nameplate">{page.nameplate}</div>
        <div className="date-tag">{page.date}</div>
        <p className={page.title ? 'bubble-title' : 'bubble-text'}>
          {page.text.slice(0, shown)}
          <span className="ghost">{page.text.slice(shown)}</span>
        </p>
        {complete && <div className="next-arrow" aria-hidden />}
      </div>
    </div>
  )
}
