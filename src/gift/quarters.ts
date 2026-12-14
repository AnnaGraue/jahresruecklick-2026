/**
 * Die Viertel der Insel. Jedes Kapitel (eine Station) bekommt ein Viertel mit eigenem Haus,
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
  /** Pflanzen zum Anschauen: Kennung (siehe spiel.json) → [x, z] */
  plants?: Record<string, [number, number]>
  /** Stellen, an denen er einen Baum pflanzen kann */
  holes?: [number, number][]
  /** Hügel im Viertel: [x, z, Radius am Fuß, Höhe]; oben ist er flach */
  berg?: [number, number, number, number]
}

/** Halbinsel für Orte ohne eigene Form */
export const DEFAULT_LAND: [number, number, number][] = [[0, 10.2, 17]]
/** Richtungen für weitere Orte, die noch keinen festen Platz haben */
export const SPARE_PHI = [300, 132, 20, 340, 76, 176]

const SIGN: PieceDef = { kind: 'schild', x: -2.9, z: 5.1, r: 0.3 }

export const QUARTERS: Record<string, QuarterDef> = {
  zuerich: {
    phi: 44,
    land: [
      [0, 10.2, 17.6],
      [17.5, 0, 13.5],
      [-9, 5, 10],
    ],
    // der Zürichberg: oben die Terrasse mit dem Blick über Stadt und See
    berg: [19, -2, 8.6, 5],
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
      // oben auf dem Berg: Holzterrasse mit Bank, Lichterkette und Fernrohr
      { kind: 'terrasse', x: 19, z: -2.3, r: 0, clear: 3.4 },
      { kind: 'fernrohr', x: 17.3, z: -3.5, r: 0.3, clear: 0.6 },
      { kind: 'wegweiser', x: 12.4, z: 2.4, rot: -0.5, r: 0.3, clear: 1 },
      // Seepromenade: Bank und Geländer am Wasser, Laternen am Uferweg, Segelboote und Fontäne draußen
      { kind: 'promenade', x: 0.6, z: -6.6, r: 0, clear: 3 },
      { kind: 'laterne', x: -6.6, z: -5.0, r: 0.3, clear: 1 },
      { kind: 'segelboot', x: -5.5, z: -15.5, rot: 0.6, r: 1.7, h: 5 },
      { kind: 'segelboot2', x: 6.5, z: -17.5, rot: -0.4, r: 1.7, h: 5 },
      { kind: 'fontaene', x: -14, z: -21, r: 1.1, h: 6 },
    ],
    spots: {
      markt: [-7.4, 3.9],
      freunde: [-6.9, 7.6],
      valle: [-5.4, 8.6],
      gasse: [7.2, 2.6],
      // der Uferweg: drei Erinnerungen am See entlang
      see1: [-8.4, -3.2],
      see2: [-1.6, -5.2],
      see3: [5.2, -5.2],
      aussicht: [19.5, -1.5],
      telefon: [1.2, -0.6],
    },
    paving: [
      { x: -7.6, z: 4.4, rx: 5.2, rz: 3.6 },
      { x: 8.6, z: 2.2, rx: 5.4, rz: 1.9 },
      { x: -6.6, z: -3.5, rx: 3.6, rz: 1.2 },
      { x: 0.6, z: -5.4, rx: 4.6, rz: 1.5 },
      { x: 5.6, z: -4.9, rx: 2.8, rz: 1.2 },
      { x: 13.2, z: 1.0, rx: 2.6, rz: 1.0 },
    ],
  },
  /** Kollersee: Ufer mit Badesteg, Fahrrädern, Picknickdecke und Gitarre */
  see: {
    phi: 270,
    land: [
      [0, 10.2, 16.5],
      [-9.5, 3, 9.2],
      [9.5, 3.5, 8.8],
    ],
    hut: 'cottage',
    wall: '#c98b4a',
    roof: '#3f8f8a',
    accent: '#ffd23f',
    height: 4.4,
    room: 'bootshaus',
    pieces: [
      SIGN,
      { kind: 'fahrraeder', x: -4.6, z: 5.2, rot: 0.4, r: 1.0, clear: 2 },
      { kind: 'picknick', x: 5.4, z: -2.8, rot: -0.3, r: 0, clear: 2.6 },
      { kind: 'badesteg', x: -3.2, z: -8.6, r: 0, clear: 2.4 },
      { kind: 'schilf', x: -9.5, z: -5.6, r: 0, clear: 1.6 },
      { kind: 'schilf', x: 10.5, z: -4.6, rot: 1.3, r: 0, clear: 1.6 },
      { kind: 'ruderboot', x: 4.2, z: -13.2, rot: 0.7, r: 1.2, h: 1 },
    ],
    spots: {
      rad: [-4.4, 7.0],
      gitarre: [4.4, -1.8],
    },
    paving: [],
  },
  /** Botanischer Garten: Tropenhaus, Koi-Teich, Beete mit Schildern, Rosenbogen */
  garten: {
    phi: 234,
    land: [
      [0, 10.2, 17],
      [9.5, 4, 9.6],
      [-9.5, 4, 9.2],
    ],
    hut: 'glashaus',
    wall: '#e3f1ea',
    roof: '#8fcfc0',
    accent: '#ffffff',
    height: 5.4,
    room: 'tropenhaus',
    pieces: [
      SIGN,
      { kind: 'rosenbogen', x: 0, z: 8.4, r: 0, clear: 3 },
      { kind: 'koiteich', x: 8.2, z: 3.4, r: 2.5, h: 1, clear: 3.6 },
      { kind: 'hibiskus', x: -6.8, z: 2.0, r: 0.8, clear: 1.6 },
      { kind: 'banane', x: -10.4, z: 5.6, r: 0.6, h: 3, clear: 1.6 },
      { kind: 'farnbeet', x: -4.8, z: 8.2, r: 0.7, clear: 1.5 },
      { kind: 'lavendelbeet', x: 4.6, z: 9.0, r: 0.7, clear: 1.5 },
      { kind: 'pavillon', x: 13.2, z: -2.6, r: 2.1, h: 4.2, clear: 3.2 },
    ],
    spots: {
      bluete: [-6.2, 3.9],
      koi: [6.4, 6.4],
      tropen: [-1.6, -0.9],
    },
    plants: {
      hibiskus: [-6.8, 2.0],
      banane: [-10.4, 5.6],
      farn: [-4.8, 8.2],
      lavendel: [4.6, 9.0],
      seerose: [8.2, 3.4],
    },
    holes: [
      [11.6, 7.6],
      [-13.2, -0.8],
      [3.4, -3.8],
    ],
    paving: [{ x: 7.6, z: 4.4, rx: 4.4, rz: 3.6 }],
  },
  mannheim: {
    phi: 198,
    land: [
      [0, 10.2, 16],
      [-8.5, 4, 9.4],
    ],
    hut: 'ziegelhaus',
    wall: '#d98f6c',
    roof: '#5f4a43',
    accent: '#fff3da',
    height: 5.8,
    room: 'lokal',
    pieces: [
      SIGN,
      { kind: 'wasserturm', x: -6.3, z: 1.6, r: 1.9, h: 9, clear: 3 },
      // der Tisch draußen beim Peruaner
      { kind: 'lokaltisch', x: 6.2, z: 3.2, rot: -0.2, r: 1.1, clear: 2.4 },
      { kind: 'laterne', x: 8.6, z: 5.2, r: 0.3, clear: 1 },
    ],
    spots: { peru: [5.2, 5.0] },
    paving: [{ x: 6.0, z: 3.8, rx: 3.6, rz: 2.6 }],
  },
  muenchen: {
    phi: 322,
    land: [
      [0, 10.2, 17],
      [-9, 3, 9.5],
      [7.5, 5, 8.5],
    ],
    hut: 'gruenderzeit',
    wall: '#f3e4c8',
    roof: '#6b5a7a',
    accent: '#b5483f',
    height: 7.4,
    room: 'hotel',
    pieces: [
      SIGN,
      { kind: 'maibaum', x: -4.4, z: 8.6, r: 0.4, h: 9, clear: 1.4 },
      // Kakaozeremonie: Kissen im Kreis, Kanne und Kerzen
      { kind: 'zeremonie', x: 6.8, z: 3.6, r: 0, clear: 3.2 },
      // Tanzfläche mit Lichtern
      { kind: 'tanzboden', x: -7.8, z: 3.6, r: 0, clear: 3.4 },
      // Bahnhofsuhr mit Koffer
      { kind: 'bahnhof', x: 3.6, z: 10.6, r: 0.4, h: 4, clear: 1.6 },
      // Spazierweg: Bank und Kinderwagen
      { kind: 'parkbank', x: -15.4, z: -0.4, rot: 1.0, r: 0.9, clear: 1.8 },
    ],
    spots: {
      zug: [2.6, 9.4],
      kakao: [6.8, 3.6],
      tanz: [-7.8, 3.6],
      joscha: [-13.2, 1.2],
      beijoscha: [-14.4, 0.5],
      hotel: [-1.9, -0.3],
      daniel: [8.3, 2.5],
      richard: [-9.4, 2.6],
      lara: [-6.4, 2.2],
    },
    paving: [{ x: -7.8, z: 3.6, rx: 3.2, rz: 3.2 }],
  },
  /** Marktplatz: hier kommt der Besuch an, bevor es zum Bagelfrühstück nach Hause geht */
  markt: {
    phi: 106,
    land: [
      [0, 10.2, 15],
      [8, 4.5, 8.5],
    ],
    hut: 'altbau',
    wall: '#f4d9a8',
    roof: '#b5654a',
    accent: '#5f8f7a',
    height: 7,
    room: 'cafe',
    pieces: [
      SIGN,
      { kind: 'wimpelkette', x: 0, z: 8.4, r: 0, clear: 3 },
      { kind: 'obststand', x: -6.6, z: 3.2, rot: 0.5, r: 1.5, h: 3, clear: 2.4 },
      { kind: 'blumenstand', x: 6.6, z: 3.6, rot: -0.5, r: 1.5, h: 3, clear: 2.4 },
      { kind: 'brotwagen', x: -9.6, z: 7.2, rot: 1.1, r: 1.2, h: 2, clear: 2 },
      { kind: 'brunnen', x: 5.0, z: 8.8, r: 1.2, h: 2, clear: 2 },
      { kind: 'stehtisch', x: 3.4, z: 5.4, r: 0.5, clear: 1.3 },
      { kind: 'laterne', x: 9.2, z: 6.6, r: 0.3, clear: 1 },
      // Straßenmusik: der Hut auf dem bunten Teppich (ohne Abstand, damit kein Baum umzieht)
      { kind: 'strassenhut', x: 7.3, z: 7.1, rot: -0.5, r: 0.3, clear: 0 },
    ],
    spots: {
      besuch: [-2.8, 6.9],
      nick: [-1.5, 8.2],
      anni: [-4.2, 8.2],
    },
    paving: [{ x: 0, z: 5.8, rx: 9, rz: 4 }],
  },
  /** Neckarufer in Mannheim: das erste Date. Der Fluss der Insel fließt hier am Viertel vorbei ins Meer. */
  neckar: {
    phi: 140,
    land: [
      [0, 10.2, 14],
      [16.5, 11, 7],
    ],
    hut: 'cottage',
    wall: '#fff3da',
    roof: '#d9534a',
    accent: '#3b8fe3',
    height: 4.4,
    room: 'zimmer',
    pieces: [
      SIGN,
      // die Bank am Ufer schaut aufs Wasser
      { kind: 'uferbank', x: 8.9, z: 8.2, rot: Math.PI / 2, r: 0.9, clear: 1.8 },
      { kind: 'ufersteine', x: 5.7, z: 13.6, rot: 0.4, r: 0, clear: 1.2 },
      { kind: 'laterne', x: 7.4, z: 5.4, r: 0.3, clear: 1 },
      { kind: 'laterne', x: -4.4, z: 8.6, r: 0.3, clear: 1 },
      { kind: 'schilf', x: 10.0, z: 5.6, r: 0, clear: 1.2 },
      { kind: 'schilf', x: 7.2, z: 17.6, rot: 1.1, r: 0, clear: 1.2 },
    ],
    spots: {
      bank: [7.1, 8.6],
      ufer: [3.9, 12.9],
    },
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
