/**
 * Die Stadtviertel der Insel. Jedes Kapitel (ein Ort) bekommt ein Viertel mit eigenem Haus,
 * Wahrzeichen und Plätzen, an denen Erinnerungen liegen können.
 *
 * Koordinaten sind „vor Ort“: Ursprung = Haus, +z zeigt zur Inselmitte (dort ist die Tür),
 * −z zum Meer, x quer dazu. `world.ts` rechnet sie in Inselkoordinaten um.
 */

export interface PieceDef {
  /** was dort steht (gebaut in Quarters.tsx) */
  kind: string
  x: number
  z: number
  rot?: number
  /** Platzbedarf / Hindernis-Radius; 0 = man kann durchlaufen */
  r?: number
  /** Höhe für die Kamera (hohe Hindernisse) */
  h?: number
  /** Bäume und Büsche halten diesen Abstand */
  clear?: number
}

export interface QuarterDef {
  /** Form des Hauses (siehe Hut.tsx) */
  hut: string
  wall: string
  roof: string
  accent: string
  /** Höhe des Hauses für die Kamera */
  height: number
  /** Einrichtung innen (siehe Rooms.tsx) */
  room: string
  pieces: PieceDef[]
  /** Plätze für Erinnerungen: Name → [x, z] */
  spots: Record<string, [number, number]>
  /** gepflasterte Flächen im Bodenbild */
  paving: { x: number; z: number; rx: number; rz: number }[]
  /** Himmelsrichtung auf der Insel in Grad: 0 = Süden (Steg), 90 = Westen, 180 = Norden, 270 = Osten */
  phi?: number
  /** Form der Halbinsel: Kreise [x, z, Radius] in Viertel-Koordinaten */
  land?: [number, number, number][]
}

/** Halbinsel für Orte ohne eigene Form */
export const DEFAULT_LAND: [number, number, number][] = [[0, 10.2, 17]]
/** Richtungen für weitere Orte, die noch keinen festen Platz haben */
export const SPARE_PHI = [156, 232, 292, 74, 20, 340]

const SIGN: PieceDef = { kind: 'schild', x: -2.9, z: 5.1, r: 0.3 }

export const QUARTERS: Record<string, QuarterDef> = {
  zuerich: {
    phi: 44,
    land: [
      [0, 10.2, 17.6],
      [12.5, 2.5, 9.6],
      [-9, 5, 10],
    ],
    hut: 'stadthaus',
    wall: '#f6ecd4',
    roof: '#a4533f',
    accent: '#4f8a63',
    height: 7.2,
    room: 'cafe',
    pieces: [
      SIGN,
      // Lichterbogen über dem Weg zum Haus
      { kind: 'lichterbogen', x: 0, z: 8.4, r: 0, clear: 3 },
      // Weihnachtsmarkt
      { kind: 'marktstand', x: -6.4, z: 2.4, rot: 0.5, r: 1.5, h: 3, clear: 2.4 },
      { kind: 'marktstand2', x: -10.2, z: 4.6, rot: 1.25, r: 1.5, h: 3, clear: 2.4 },
      { kind: 'stehtisch', x: -6.9, z: 6.3, r: 0.5, clear: 1.3 },
      { kind: 'tannenbaum', x: 4.3, z: 6.6, r: 0.9, h: 4.4, clear: 1.8 },
      { kind: 'lichterkette', x: -8.2, z: 4.4, r: 0, clear: 0 },
      // Altstadt: drei schmale Häuser und eine Laterne
      { kind: 'stadtzeile', x: 8.7, z: -0.9, r: 0, clear: 5.2 },
      { kind: 'laterne', x: 6.4, z: 2.0, r: 0.3, clear: 1 },
      // Aussicht: Holzterrasse mit Lichterkette
      { kind: 'terrasse', x: 15.2, z: -3.4, rot: -0.36, r: 0, clear: 3.6 },
      // Seepromenade: Bank und Geländer am Wasser, Segelboote und Fontäne draußen
      { kind: 'promenade', x: 0.6, z: -6.6, r: 0, clear: 3 },
      { kind: 'segelboot', x: -5.5, z: -15.5, rot: 0.6, r: 1.7, h: 5 },
      { kind: 'segelboot2', x: 6.5, z: -17.5, rot: -0.4, r: 1.7, h: 5 },
      { kind: 'fontaene', x: -14, z: -21, r: 1.1, h: 6 },
    ],
    spots: {
      markt: [-7.4, 3.9],
      freunde: [-6.9, 7.6],
      gasse: [7.2, 2.6],
      aussicht: [15.0, -2.9],
      see: [0.6, -5.2],
      telefon: [1.2, -0.6],
    },
    paving: [
      { x: -7.6, z: 4.4, rx: 5.2, rz: 3.6 },
      { x: 8.6, z: 2.2, rx: 5.4, rz: 1.9 },
      { x: 0.6, z: -5.4, rx: 4.6, rz: 1.5 },
    ],
  },
  berlin: {
    phi: 204,
    land: [
      [0, 10.2, 16.5],
      [9, 3, 9],
    ],
    hut: 'altbau',
    wall: '#efe3c0',
    roof: '#5b6470',
    accent: '#d9534a',
    height: 7,
    room: 'loft',
    pieces: [SIGN, { kind: 'fernsehturm', x: 5.6, z: 1.8, r: 1.1, h: 13, clear: 2.2 }],
    spots: {},
    paving: [],
  },
  mannheim: {
    phi: 104,
    land: [
      [0, 10.2, 16],
      [-8.5, 4, 9.4],
    ],
    hut: 'ziegelhaus',
    wall: '#d98f6c',
    roof: '#5f4a43',
    accent: '#fff3da',
    height: 5.8,
    room: 'kueche',
    pieces: [SIGN, { kind: 'wasserturm', x: -6.3, z: 1.6, r: 1.9, h: 9, clear: 3 }],
    spots: {},
    paving: [],
  },
  leipzig: {
    phi: 264,
    land: [
      [0, 10.2, 16.5],
      [8.5, 5, 9.5],
      [-7, 2, 8],
    ],
    hut: 'gruenderzeit',
    wall: '#f2d9a0',
    roof: '#7a4b3a',
    accent: '#6c5bd6',
    height: 7.4,
    room: 'musik',
    pieces: [SIGN, { kind: 'pavillon', x: 6.4, z: 2.2, r: 2.1, h: 4.2, clear: 3.2 }],
    spots: {},
    paving: [],
  },
  muenchen: {
    phi: 322,
    land: [
      [0, 10.2, 17],
      [-9, 3, 9.5],
      [7.5, 5, 8.5],
    ],
    hut: 'chalet',
    wall: '#fffaf0',
    roof: '#8a5a3a',
    accent: '#4d8fd1',
    height: 5.6,
    room: 'stube',
    pieces: [SIGN, { kind: 'maibaum', x: -4.9, z: 3.3, r: 0.4, h: 9, clear: 1.4 }, { kind: 'biertisch', x: 5.6, z: 2.6, rot: 0.3, r: 1.2, clear: 2 }],
    spots: {},
    paving: [],
  },
  default: {
    hut: 'cottage',
    wall: '#fbeed3',
    roof: '#3b8fe3',
    accent: '#ff4f6d',
    height: 4.4,
    room: 'zimmer',
    pieces: [SIGN],
    spots: {},
    paving: [],
  },
}

export const quarterOf = (haus: string) => QUARTERS[haus] ?? QUARTERS.default
