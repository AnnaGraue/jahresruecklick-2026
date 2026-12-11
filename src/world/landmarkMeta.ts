/**
 * Maße der Wahrzeichen, die schon gebaut sind (Ort-ID aus der JSON → Höhe/Radius).
 * Orte ohne Eintrag erscheinen noch nicht (kommen in M2).
 */
export const landmarkMeta: Record<string, { height: number; radius: number }> = {
  berlin: { height: 8.6, radius: 1.5 },
  stuttgart: { height: 3.6, radius: 1.4 },
}

/** kleine Objekte ums Haus bzw. Markierungen unterwegs */
export const markerMeta = { height: 1.5, radius: 0.6 }
