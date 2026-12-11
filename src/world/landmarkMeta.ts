/**
 * Maße der Wahrzeichen (Ort-ID aus der JSON → Höhe/Radius).
 * Höhe: für Stern, Funkeln und Antippen. Radius: Kollision und Abstand.
 */
export const landmarkMeta: Record<string, { height: number; radius: number }> = {
  berlin: { height: 8.6, radius: 1.5 },
  stuttgart: { height: 3.6, radius: 1.4 },
  karlsruhe: { height: 3.2, radius: 2.6 },
  muenchen: { height: 4.2, radius: 1.5 },
  nl: { height: 6.6, radius: 1.8 },
  chemnitz: { height: 2.6, radius: 2.5 },
  bcn: { height: 6.4, radius: 2.2 },
  dbv: { height: 5.6, radius: 2.4 },
  gva: { height: 3.4, radius: 2.0 },
  zrh: { height: 6.5, radius: 3.0 },
  fr: { height: 3.0, radius: 1.6 },
}

/** kleine Objekte ums Haus bzw. Markierungen unterwegs */
export const markerMeta = { height: 1.5, radius: 0.6 }
/** Wegweiser bei späteren Besuchen */
export const revisitMeta = { height: 2.3, radius: 0.5 }
