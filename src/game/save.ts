import { isGate, type Circuit } from './circuit';

export interface SaveData {
  /** formato del salvataggio */
  v: number;
  stars: Record<string, number[]>;
  level: number;
  bench: Circuit;
  name: string;
  music: boolean;
  sound: boolean;
  /** la musica scritta nei cassetti del carillon */
  tune?: number[];
  /** le pagine degli Appunti già aperte, tra quelle che arrivano con un premio */
  read?: string[];
}

const KEY = 'officina-delle-invenzioni';
export const emptySave = (): SaveData => ({
  v: 3, stars: {}, level: 0, bench: { parts: [], wires: [] }, name: '', music: true, sound: true,
});

/** I progressi delle versioni di prima: nessuna stella si perde quando i livelli cambiano. */
export function migrate(d: Partial<SaveData>): Partial<SaveData> {
  if (d.v === 3) return d;
  const { inventa, ...stars } = (d.v === 2 ? d : first(d)).stars ?? {};
  // «Le due uguali» era la terza macchina di «Inventa la macchina»
  if (inventa) stars.inventa = inventa.slice(0, 2);
  if (inventa?.[2]) stars.uguali = [1];
  return { ...d, v: 3, stars };
}
/** Dalla prima alla seconda: gli oggetti del livello 7 ora stanno in fondo ai livelli dei loro pezzi. */
function first(d: Partial<SaveData>): Partial<SaveData> {
  const { manca = [], ...stars } = d.stars ?? {};
  ['not', 'and', 'or', 'nand'].forEach((id, i) => {
    if (manca[i]) stars[id] = [0, 1, 2].map((k) => stars[id]?.[k] ?? 0).concat(1);
  });
  // «Uno più uno» ha una prima tappa in più: chi ci era riuscito l'ha già fatta
  if (stars.somma) stars.somma = [stars.somma[0] ?? 0, ...stars.somma];
  return { ...d, v: 2, stars };
}

/** Una macchina salvata si può ancora montare? */
const sound = (b: unknown): b is Circuit => {
  const { parts, wires } = (b ?? {}) as Partial<Circuit>;
  return Array.isArray(parts) && Array.isArray(wires)
    && parts.every((p) => p && typeof p.id === 'string' && isGate(p.type) && Number.isFinite(p.x) && Number.isFinite(p.y))
    && wires.every((w) => w && typeof w.from === 'string' && typeof w.to === 'string');
};

export function loadSave(): SaveData {
  const base = emptySave();
  try {
    const d = JSON.parse(localStorage.getItem(KEY) ?? 'null');
    if (!d || typeof d !== 'object') return base;
    const bench = sound(d.bench) ? d.bench : base.bench;
    const stars = d.stars && typeof d.stars === 'object' ? d.stars : {};
    const tune = Array.isArray(d.tune) && d.tune.length === 8 && d.tune.every((n: unknown) => Number.isInteger(n) && (n as number) >= 0 && (n as number) < 8) ? d.tune : undefined;
    const read = Array.isArray(d.read) ? d.read.filter((x: unknown) => typeof x === 'string') : undefined;
    return { ...base, ...migrate({ ...d, stars }), bench, tune, read };
  } catch {
    return base;
  }
}

export const allStars = (a: SaveData['stars'], b: SaveData['stars']): SaveData['stars'] =>
  Object.fromEntries([...new Set([...Object.keys(a), ...Object.keys(b)])].map((id) => {
    const x = a[id] ?? [], y = b[id] ?? [];
    return [id, Array.from({ length: Math.max(x.length, y.length) }, (_, i) => (x[i] || y[i] ? 1 : 0))];
  }));

export function writeSave(d: SaveData) {
  try {
    // con il gioco aperto in due schede le stelle prese nell'altra non si perdono
    localStorage.setItem(KEY, JSON.stringify({ ...d, stars: allStars(loadSave().stars, d.stars) }));
  } catch {
    // navigazione privata o memoria piena: si gioca lo stesso, senza salvataggio
  }
}
