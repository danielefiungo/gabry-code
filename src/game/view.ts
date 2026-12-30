import type { Bit, Gate } from './circuit';
import type { ObjectKind } from './levels';

/** Il pezzo di confronto, sotto la macchina, e la sua lampada. */
export const TWIN = 'p0';
export const TWIN_LAMP = 'LG';

/** Tutto quello che la scena 3D deve sapere per disegnare il banco. */
export interface View {
  /** livello/giro/volta: se cambiano i primi due arriva un altro banco, se cambia il terzo ricadono solo i pezzi */
  key: string;
  scene: 'bridges' | 'bench';
  gate: Gate | 'FILO' | null;
  levers: { on: Bit; label: string[] }[];
  lamps: { id: string; kind: ObjectKind; value: Bit | null; label: string }[];
  parts: { id: string; type: Gate | null; box: boolean; x: number; y: number; inputs: (Bit | null)[]; out: Bit | null; active: boolean; selected: boolean }[];
  wires: { from: string; to: string; value: Bit | null; travel: boolean; selected: boolean }[];
  probes: { id: string; letter: string; value: Bit | null; on: boolean }[];
  badges: Record<string, string>;
  digits: boolean;
  /** corrente staccata: la lampada non dice ancora se è accesa */
  hidden: boolean;
  editable: boolean;
  /** i fili di mezzo si toccano per rispondere */
  touch: boolean;
  free: boolean;
  pending: string | null;
  plates: { up: number; says: number | null } | null;
}
