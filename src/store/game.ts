import { create } from 'zustand'
import { createJSONStorage, persist } from 'zustand/middleware'
import { pagesFor, type Page } from '../data/dialog'
import { journal } from '../data/journal'
import { safeStorage } from '../lib/storage'
import { stationById } from '../world/layout'

const prefersReducedMotion = (() => {
  try {
    return window.matchMedia('(prefers-reduced-motion: reduce)').matches
  } catch {
    return false
  }
})()

export interface Dialog {
  stationId: string
  pages: Page[]
  index: number
}

export interface Slam {
  itemId: number
  key: number
}

interface GameState {
  phase: 'title' | 'play'
  stamps: number[]
  settings: { sound: boolean; reducedMotion: boolean }
  hintSeen: boolean
  nearStationId: string | null
  currentMonth: number | null
  dialog: Dialog | null
  slam: Slam | null
  counterBump: number
  settingsOpen: boolean

  start: () => void
  setNear: (id: string | null) => void
  setMonth: (m: number | null) => void
  openStation: (id: string) => void
  advance: () => void
  endSlam: () => void
  bumpCounter: () => void
  setSetting: <K extends keyof GameState['settings']>(k: K, v: GameState['settings'][K]) => void
  setSettingsOpen: (open: boolean) => void
  markHintSeen: () => void
  resetProgress: () => void
}

export const useGame = create<GameState>()(
  persist(
    (set, get) => ({
      phase: 'title',
      stamps: [],
      settings: { sound: true, reducedMotion: prefersReducedMotion },
      hintSeen: false,
      nearStationId: null,
      currentMonth: null,
      dialog: null,
      slam: null,
      counterBump: 0,
      settingsOpen: false,

      start: () => set({ phase: 'play' }),
      setNear: (id) => get().nearStationId !== id && set({ nearStationId: id }),
      setMonth: (m) => get().currentMonth !== m && set({ currentMonth: m }),

      openStation: (id) => {
        const st = stationById.get(id)
        if (!st || get().dialog) return
        const pages = pagesFor(st, new Set(get().stamps))
        if (pages.length) set({ dialog: { stationId: id, pages, index: 0 } })
      },

      advance: () => {
        const { dialog, stamps } = get()
        if (!dialog || get().slam) return
        const page = dialog.pages[dialog.index]
        const next = dialog.index + 1
        const nextDialog = next < dialog.pages.length ? { ...dialog, index: next } : null
        if (page.stamp && !stamps.includes(page.itemId)) {
          set({ stamps: [...stamps, page.itemId], slam: { itemId: page.itemId, key: Date.now() }, dialog: nextDialog })
        } else {
          set({ dialog: nextDialog })
        }
      },

      endSlam: () => set({ slam: null }),
      bumpCounter: () => set((s) => ({ counterBump: s.counterBump + 1 })),
      setSetting: (k, v) => set((s) => ({ settings: { ...s.settings, [k]: v } })),
      setSettingsOpen: (open) => set({ settingsOpen: open }),
      markHintSeen: () => !get().hintSeen && set({ hintSeen: true }),
      resetProgress: () => set({ stamps: [], hintSeen: false }),
    }),
    {
      name: `insel-${journal.items[0]?.year ?? 2026}`,
      version: 1,
      storage: createJSONStorage(() => safeStorage),
      partialize: (s) => ({ stamps: s.stamps, settings: s.settings, hintSeen: s.hintSeen }),
    },
  ),
)

/** Monate (0–11), in denen schon mindestens ein Stempel gesammelt ist */
export function stampedMonths(stamps: number[]): Set<number> {
  const set = new Set<number>()
  for (const id of stamps) {
    const it = journal.items.find((i) => i.id === id)
    if (it) set.add(Number(it.start.slice(5, 7)) - 1)
  }
  return set
}
