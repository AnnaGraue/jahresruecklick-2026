import { useEffect, useRef } from 'react'
import { stampThud } from '../audio/sound'
import { journal } from '../data/journal'
import { useGame } from '../store/game'
import { Stamp } from './Stamp'

/** Der Stempel klatscht aufs Papier, dann fliegt er zum Zähler oben rechts. */
export function StampSlam() {
  const slam = useGame((s) => s.slam)
  const endSlam = useGame((s) => s.endSlam)
  const bumpCounter = useGame((s) => s.bumpCounter)
  const reduced = useGame((s) => s.settings.reducedMotion)
  const stampRef = useRef<HTMLDivElement>(null)
  const dotsRef = useRef<HTMLDivElement>(null)
  const cardRef = useRef<HTMLDivElement>(null)
  const item = slam ? journal.items.find((i) => i.id === slam.itemId) : null

  useEffect(() => {
    if (!slam || !stampRef.current) return
    const el = stampRef.current
    const timers: number[] = []
    const paper = cardRef.current?.querySelector('.slam-paper') as HTMLElement | null
    paper?.animate(
      [{ transform: 'translateY(60px) rotate(6deg) scale(0.7)', opacity: 0 }, { transform: 'rotate(-2deg) scale(1.03)', opacity: 1, offset: 0.7 }, { transform: 'rotate(-2deg)', opacity: 1 }],
      { duration: 300, easing: 'cubic-bezier(.3,1.5,.5,1)', fill: 'forwards' },
    )
    const slamIn = el.animate(
      reduced
        ? [{ opacity: 0 }, { opacity: 1 }]
        : [
            { transform: 'scale(2.6) rotate(-28deg)', opacity: 0 },
            { transform: 'scale(2.2) rotate(-24deg)', opacity: 0.6, offset: 0.55 },
            { transform: 'scale(0.86) rotate(-6deg)', opacity: 1, offset: 0.82 },
            { transform: 'scale(1) rotate(-8deg)', opacity: 1 },
          ],
      { duration: reduced ? 200 : 420, delay: 220, easing: 'cubic-bezier(.55,0,.75,.4)', fill: 'forwards' },
    )
    timers.push(
      window.setTimeout(() => {
        stampThud()
        dotsRef.current?.classList.add('burst')
      }, reduced ? 320 : 560),
    )
    slamIn.finished
      .then(() => new Promise((r) => timers.push(window.setTimeout(r, 750))))
      .then(() => {
        paper?.animate([{ opacity: 1 }, { transform: 'translateY(30px) rotate(-6deg) scale(0.9)', opacity: 0 }], { duration: 300, fill: 'forwards' })
        const target = document.getElementById('stamp-counter')?.getBoundingClientRect()
        const me = el.getBoundingClientRect()
        const dx = target ? target.left + target.width / 2 - (me.left + me.width / 2) : 0
        const dy = target ? target.top + target.height / 2 - (me.top + me.height / 2) : -300
        return el.animate(
          [
            { transform: 'scale(1) rotate(-8deg)', opacity: 1 },
            { transform: `translate(${dx * 0.5}px, ${dy * 0.5 - 40}px) scale(0.6) rotate(10deg)`, opacity: 1, offset: 0.5 },
            { transform: `translate(${dx}px, ${dy}px) scale(0.14) rotate(20deg)`, opacity: 0.4 },
          ],
          { duration: 520, easing: 'cubic-bezier(.5,0,.4,1)', fill: 'forwards' },
        ).finished
      })
      .then(() => {
        bumpCounter()
        endSlam()
      })
      .catch(() => endSlam())
    return () => timers.forEach(clearTimeout)
  }, [slam?.key]) // eslint-disable-line react-hooks/exhaustive-deps

  if (!slam || !item) return null
  return (
    <div className="slam-layer" key={slam.key}>
      <div className="slam-card" ref={cardRef}>
        <div className="slam-paper">
          <span className="slam-paper-title">{item.title}</span>
        </div>
        <div className="slam-dots" ref={dotsRef}>
          {Array.from({ length: 8 }, (_, i) => (
            <span key={i} style={{ ['--a' as string]: `${i * 45}deg` }} />
          ))}
        </div>
        <div ref={stampRef} className="slam-stamp">
          <Stamp item={item} size={170} />
        </div>
      </div>
    </div>
  )
}
