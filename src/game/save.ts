import type { Circuit } from './circuit';

export interface SaveData {
  /** formato del salvataggio */
  v: number;
  stars: Record<string, number[]>;
  level: number;
  bench: Circuit;
  name: string;
  music: boolean;
  sound: boolean;
}

const KEY = 'officina-delle-invenzioni';
export const emptySave = (): SaveData => ({
  v: 2, stars: {}, level: 0, bench: { parts: [], wires: [] }, name: '', music: true, sound: true,
});

/** I progressi della prima versione: gli oggetti del livello 7 ora stanno in fondo ai livelli dei loro pezzi. */
export function migrate(d: Partial<SaveData>): Partial<SaveData> {
  if (d.v === 2) return d;
  const { manca = [], ...stars } = d.stars ?? {};
  ['not', 'and', 'or', 'nand'].forEach((id, i) => {
    if (manca[i]) stars[id] = [0, 1, 2].map((k) => stars[id]?.[k] ?? 0).concat(1);
  });
  // «Uno più uno» ha una prima tappa in più: chi ci era riuscito l'ha già fatta
  if (stars.somma) stars.somma = [stars.somma[0] ?? 0, ...stars.somma];
  return { ...d, v: 2, stars };
}

export function loadSave(): SaveData {
  const base = emptySave();
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!d || typeof d !== 'object') return base;
    const bench = Array.isArray(d.bench?.parts) && Array.isArray(d.bench?.wires) ? d.bench : base.bench;
    const stars = d.stars && typeof d.stars === 'object' ? d.stars : {};
    return { ...base, ...migrate({ ...d, stars }), bench };
  } catch {
    return base;
  }
}

export function writeSave(d: SaveData) {
  try {
    localStorage.setItem(KEY, JSON.stringify(d));
  } catch {
    // navigazione privata o memoria piena: si gioca lo stesso, senza salvataggio
  }
}
