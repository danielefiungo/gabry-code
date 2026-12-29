import type { Circuit } from './circuit';

export interface SaveData {
  stars: Record<string, number[]>;
  level: number;
  bench: Circuit;
  name: string;
  music: boolean;
  sound: boolean;
}

const KEY = 'officina-delle-invenzioni';
export const emptySave = (): SaveData => ({
  stars: {}, level: 0, bench: { parts: [], wires: [] }, name: '', music: true, sound: true,
});

export function loadSave(): SaveData {
  const base = emptySave();
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!d || typeof d !== 'object') return base;
    const bench = Array.isArray(d.bench?.parts) && Array.isArray(d.bench?.wires) ? d.bench : base.bench;
    return { ...base, ...d, stars: d.stars && typeof d.stars === 'object' ? d.stars : {}, bench };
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
