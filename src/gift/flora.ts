import * as THREE from 'three'
import { ball, cone, fuse, lathe, place, tint, tube, type Geo } from './geo'

/**
 * Pflanzen der Insel. Farben stecken in den Eckpunkten; wo „weiß“ steht,
 * färbt die Insel jede einzelne Pflanze selbst ein (Kronen, Blütenblätter).
 */
const ico = (r: number, d = 1) => new THREE.IcosahedronGeometry(r, d)

/** Laubkrone aus vielen Polstern, unten dunkler */
export function crownGeo(): Geo {
  const blobs: [number, number, number, number][] = [
    [0, 2.1, 0, 1.0],
    [0.68, 1.75, 0.25, 0.7],
    [-0.6, 1.8, -0.2, 0.7],
    [0.1, 1.72, -0.66, 0.64],
    [-0.15, 1.7, 0.68, 0.62],
    [0.08, 2.78, -0.05, 0.62],
    [-0.45, 2.5, 0.3, 0.5],
    [0.5, 2.45, -0.3, 0.5],
  ]
  const g = fuse(blobs.map(([x, y, z, r]) => place(ico(r, 1), { p: [x, y, z], s: [1, 0.92, 1] })))
  return tint(g, '#ffffff', 0.34)
}

/** Stamm mit breitem Fuß und einem Aststummel */
export function trunkGeo(h = 1.5): Geo {
  return fuse([
    tint(
      lathe(
        [
          [0.34, 0],
          [0.25, 0.12],
          [0.19, 0.4],
          [0.16, h * 0.7],
          [0.19, h],
        ],
        8,
      ),
      '#a8713f',
      0.25,
    ),
    tint(place(tube(0.05, 0.08, 0.5, 6), { p: [0.2, h * 0.72, 0.05], r: [0, 0, -0.9] }), '#9a6638'),
  ])
}

/** Tanne: vier Etagen, jede unten dunkler */
export function pineGeo(): Geo {
  const tiers: [number, number, number][] = [
    [1.2, 1.25, 1.2],
    [0.98, 1.15, 1.95],
    [0.74, 1.05, 2.65],
    [0.48, 0.95, 3.3],
  ]
  return fuse(tiers.map(([r, h, y]) => tint(place(cone(r, h, 10), { p: [0, y, 0] }), '#4e9b6c', 0.3)))
}

export function rockGeo(): Geo {
  return fuse([
    tint(place(new THREE.DodecahedronGeometry(0.7, 0), { p: [0, 0.2, 0], s: [1, 0.62, 1] }), '#ffffff', 0.2),
    tint(place(new THREE.DodecahedronGeometry(0.34, 0), { p: [0.62, 0.08, 0.3], s: [1, 0.7, 1], r: [0.4, 1, 0] }), '#e9e4dc', 0.2),
    // Moospolster
    tint(place(ico(0.3, 1), { p: [-0.12, 0.56, 0.05], s: [1.3, 0.3, 1.1] }), '#8fbf6a'),
  ])
}

export function bushGeo(): Geo {
  return tint(
    fuse([
      place(ico(0.62, 1), { p: [0, 0.38, 0], s: [1, 0.8, 1] }),
      place(ico(0.46, 1), { p: [0.52, 0.28, 0.15], s: [1, 0.8, 1] }),
      place(ico(0.4, 1), { p: [-0.42, 0.25, -0.2], s: [1, 0.8, 1] }),
    ]),
    '#ffffff',
    0.3,
  )
}

/** Blütenblätter (weiß – wird je Blume eingefärbt) */
export function petalsGeo(kind: 'stern' | 'kelch' = 'stern'): Geo {
  const parts: Geo[] = []
  if (kind === 'stern') {
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2
      parts.push(place(ico(0.075, 0), { p: [Math.sin(a) * 0.088, 0.37, Math.cos(a) * 0.088], r: [-0.3, a, 0], s: [0.8, 0.32, 1.25] }))
    }
  } else {
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2
      parts.push(place(ico(0.075, 0), { p: [Math.sin(a) * 0.04, 0.41, Math.cos(a) * 0.04], r: [0.25, a, 0], s: [0.85, 1.4, 0.5] }))
    }
  }
  return tint(fuse(parts), '#ffffff')
}

/** Stiel, zwei Blätter und die gelbe Mitte */
export function flowerBaseGeo(center = true): Geo {
  const parts: Geo[] = [
    tint(place(tube(0.016, 0.022, 0.36, 5), { p: [0, 0.18, 0] }), '#5aa83c'),
    tint(place(ico(0.07, 0), { p: [0.075, 0.13, 0], r: [0, 0, -0.7], s: [1.5, 0.22, 0.6] }), '#62b344'),
    tint(place(ico(0.06, 0), { p: [-0.065, 0.2, 0.02], r: [0, 0.4, 0.8], s: [1.4, 0.22, 0.6] }), '#62b344'),
  ]
  if (center) parts.push(tint(place(ico(0.05, 0), { p: [0, 0.385, 0], s: [1, 0.7, 1] }), '#ffd23f'))
  return fuse(parts)
}

/** Keimling für den Garten */
export function sproutGeo(): Geo {
  return fuse([
    tint(place(tube(0.014, 0.018, 0.14, 5), { p: [0, 0.07, 0] }), '#5aa83c'),
    tint(place(ico(0.06, 0), { p: [0.05, 0.15, 0], r: [0, 0, 0.5], s: [1.3, 0.25, 0.7] }), '#7fcf63'),
    tint(place(ico(0.06, 0), { p: [-0.05, 0.15, 0], r: [0, 0, -0.5], s: [1.3, 0.25, 0.7] }), '#7fcf63'),
  ])
}

export function appleGeo(): Geo {
  return fuse([tint(place(ball(0.13, 10, 8), { s: [1, 0.9, 1] }), '#e8473f'), tint(place(tube(0.012, 0.012, 0.08, 4), { p: [0, 0.13, 0] }), '#7d5a3c'), tint(place(ico(0.04, 0), { p: [0.04, 0.16, 0], s: [1.4, 0.25, 0.8] }), '#62b344')])
}

/** Muschel: drei Formen */
export function shellGeo(): Geo {
  const fan: Geo[] = []
  for (let i = 0; i < 5; i++) {
    const a = ((i - 2) / 2) * 0.75
    fan.push(tint(place(ico(0.07, 0), { p: [Math.sin(a) * 0.09, 0.03, Math.cos(a) * 0.09], r: [0, a, 0], s: [0.5, 0.3, 1.3] }), i % 2 ? '#ffd9c7' : '#fff3ea'))
  }
  return fuse(fan)
}
