import { useEffect, useRef, useState } from 'react'
import { chime, pop, shutter, unlockAudio } from '../../audio/sound'
import { closeLetter, closeReward, missionSteps } from '../actions'
import { photoUrl, spiel } from '../story'
import { levelInfo, useGift } from '../store'
import { HeartIcon } from './Hud'

// ---------------------------------------------------------------- Start

export function StartScreen() {
  const phase = useGift((s) => s.phase)
  const fresh = useGift((s) => s.stage === 'intro')
  const [leaving, setLeaving] = useState(false)
  if (phase !== 'title') return null
  return (
    <div className={`start ${leaving ? 'leaving' : ''}`}>
      <div className="start-card">
        <div className="start-kicker">{spiel.untertitel}</div>
        <h1 className="start-title g-title">
          {spiel.titel.split('').map((c, i) => (
            <span key={i} style={{ animationDelay: `${i * 70}ms` }}>
              {c === ' ' ? '\u00a0' : c}
            </span>
          ))}
        </h1>
      </div>
      <button
        className="start-btn"
        onClick={() => {
          unlockAudio()
          pop()
          setLeaving(true)
          window.setTimeout(() => useGift.setState({ phase: 'play' }), 380)
        }}
      >
        {fresh ? 'Ankommen' : 'Weiter'}
      </button>
    </div>
  )
}

// ---------------------------------------------------------------- Post

export function Letter() {
  const letter = useGift((s) => s.letter)
  if (!letter) return null
  return (
    <div className="overlay">
      <div className="letter">
        <div className="letter-flap" aria-hidden>
          <HeartIcon size={30} />
        </div>
        <div className="letter-kicker">Post von {spiel.anna.name}</div>
        <p className="letter-text">{letter.brief}</p>
        <button className="sheet-close" onClick={closeLetter}>
          Ich komme!
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Foto

/** Polaroid: ploppt auf und entwickelt sich; Annas Satz steht darunter. Ein Tipp zeigt das nächste Bild. */
export function PhotoPop() {
  const photos = useGift((s) => s.photos)
  const [missing, setMissing] = useState(false)
  const photo = photos?.list[photos.index]
  // ein Tipp, der noch zum Dialog davor gehörte, soll kein Bild überspringen
  const shownAt = useRef(0)
  useEffect(() => {
    setMissing(false)
    shownAt.current = performance.now()
    if (photo) shutter()
  }, [photo])
  if (!photos || !photo) return null
  const last = photos.index >= photos.list.length - 1
  const next = () => {
    if (performance.now() - shownAt.current < 420) return
    pop(0.9)
    if (!last) useGift.setState({ photos: { ...photos, index: photos.index + 1 } })
    else {
      useGift.setState({ photos: null })
      photos.onEnd?.()
    }
  }
  return (
    <div className="overlay photo-layer" onPointerUp={next}>
      <div className="polaroid" key={photo.datei}>
        <div className="polaroid-face polaroid-front">
          <div className="polaroid-img">
            {missing ? (
              <div className="polaroid-missing">
                <HeartIcon size={54} color="#ff9db0" />
                <span>Foto folgt</span>
              </div>
            ) : (
              <img src={photoUrl(photo.datei)} alt="" draggable={false} onError={() => setMissing(true)} />
            )}
            <div className="develop" />
          </div>
          <div className="polaroid-caption">{photo.notiz || 'Weißt du noch?'}</div>
        </div>
      </div>
      <div className="tap-hint">
        {last ? 'Tippen: weiter' : 'Tippen: nächstes Bild'}
        {photos.list.length > 1 && ` · ${photos.index + 1}/${photos.list.length}`}
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Belohnung

export function Reward() {
  const reward = useGift((s) => s.reward)
  const done = useGift((s) => s.done.length)
  const hearts = useGift((s) => s.hearts.length)
  useEffect(() => {
    if (reward?.levelUp) {
      const id = window.setTimeout(() => chime([523.3, 659.3, 784, 1046.5, 1318.5], 0.1, 0.12, 'triangle'), 500)
      return () => window.clearTimeout(id)
    }
  }, [reward])
  if (!reward) return null
  const lv = levelInfo(done, hearts)
  return (
    <div className="overlay reward-layer" onPointerUp={closeReward}>
      <div className={`reward ${reward.levelUp ? 'level-up' : ''}`}>
        {reward.levelUp && <div className="reward-rays" aria-hidden />}
        <div className="reward-heart">
          <HeartIcon size={120} />
          <span>+1</span>
        </div>
        <div className="reward-title">{reward.text}</div>
        {reward.sub && <div className="reward-sub">{reward.sub}</div>}
        <div className="reward-bar">
          <i style={{ width: `${Math.round(lv.progress * 100)}%` }} />
        </div>
        <div className="reward-level">
          {reward.levelUp ? (
            <>
              Neues Level: <b>{reward.levelUp}</b>
            </>
          ) : (
            <>
              Level {lv.level + 1}: <b>{spiel.levels[lv.level]}</b>
            </>
          )}
        </div>
        {reward.levelUp && reward.neu && reward.neu.length > 0 && (
          <div className="reward-new">
            <small>Neu mit {spiel.anna.name}</small>
            <b>{reward.neu.join(' · ')}</b>
          </div>
        )}
        {!reward.levelUp && lv.toNext > 0 && (
          <div className="reward-next">
            Noch {lv.toNext} {lv.toNext === 1 ? 'Herz' : 'Herzen'} bis „{spiel.levels[lv.level + 1]}“
          </div>
        )}
      </div>
      <div className="tap-hint">Tippen: weiter</div>
    </div>
  )
}

// ---------------------------------------------------------------- Blende & Einstellungen

export function Fade() {
  const fade = useGift((s) => s.fade)
  return <div className={`fade ${fade ? 'on' : ''}`} aria-hidden />
}

function Toggle({ label, value, onChange }: { label: string; value: boolean; onChange: (v: boolean) => void }) {
  return (
    <button
      className={`toggle ${value ? 'on' : ''}`}
      role="switch"
      aria-checked={value}
      onClick={() => {
        onChange(!value)
        pop(value ? 0.8 : 1.2)
      }}
    >
      <span>{label}</span>
      <span className="knob" />
    </button>
  )
}

export function Settings() {
  const open = useGift((s) => s.settingsOpen)
  const settings = useGift((s) => s.settings)
  const setSetting = useGift((s) => s.setSetting)
  const [sure, setSure] = useState(false)
  if (!open) return null
  const close = () => {
    setSure(false)
    useGift.setState({ settingsOpen: false })
  }
  return (
    <div className="sheet-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet">
        <div className="nameplate">Einstellungen</div>
        <Toggle label="Ton" value={settings.sound} onChange={(v) => setSetting('sound', v)} />
        <Toggle label="Musik" value={settings.music} onChange={(v) => setSetting('music', v)} />
        <Toggle label="Kamera dreht von selbst mit" value={settings.autoCam} onChange={(v) => setSetting('autoCam', v)} />
        <Toggle label="Bewegung reduzieren" value={settings.reducedMotion} onChange={(v) => setSetting('reducedMotion', v)} />
        <button
          className="reset-btn"
          onClick={() => {
            if (!sure) return setSure(true)
            useGift.getState().reset()
            window.location.reload()
          }}
        >
          {sure ? 'Wirklich alles zurücksetzen? Nochmal tippen' : 'Von vorn beginnen'}
        </button>
        <button className="sheet-close" onClick={close}>
          Fertig
        </button>
      </div>
    </div>
  )
}

// ---------------------------------------------------------------- Mission

/** Die laufende Mission als Liste: was ist geschafft, was ist dran, was kommt danach */
export function MissionSheet() {
  const open = useGift((s) => s.missionOpen)
  // neu rechnen, sobald sich am Spielstand etwas ändert
  useGift((s) => s.stage + s.done.length + ':' + s.hearts.length)
  if (!open) return null
  const m = missionSteps()
  const close = () => {
    pop(0.9)
    useGift.setState({ missionOpen: false })
  }
  return (
    <div className="sheet-layer" onPointerUp={(e) => e.target === e.currentTarget && close()}>
      <div className="sheet mission-sheet">
        <div className="nameplate">Mission: {m.title}</div>
        <ol className="steps">
          {m.steps.map((st, i) => (
            <li key={i} className={st.done ? 'done' : st.now ? 'now' : ''}>
              <span className="step-mark">{st.done ? '✓' : i + 1}</span>
              <div>
                <div className="step-text">{st.text}</div>
                {st.items && (
                  <ul className="step-items">
                    {st.items.map((it, j) => (
                      <li key={j} className={it.done ? 'done' : ''}>
                        <i>{it.done ? '✓' : '○'}</i> {it.text}
                        {it.tag && !it.done && <em>{it.tag}</em>}
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </li>
          ))}
        </ol>
        {m.finished.length > 0 && (
          <div className="steps-done">
            <b>Schon geschafft</b>
            {m.finished.map((f) => (
              <span key={f.ort}>
                ✓ {f.ort} · {f.info}
              </span>
            ))}
          </div>
        )}
        <button className="sheet-close" onClick={close}>
          Weiter
        </button>
      </div>
    </div>
  )
}
