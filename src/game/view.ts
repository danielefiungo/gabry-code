import type { Bit, Gate, Piece } from './circuit';
import type { ExploreLevel, ObjectKind } from './levels';

/** Il pezzo di confronto, sotto la macchina, e la sua lampada. */
export const TWIN = 'p0';
export const TWIN_LAMP = 'LG';

/** Tutto quello che la scena 3D deve sapere per disegnare il banco. */
export interface View {
  /** livello/giro/volta: se cambiano i primi due arriva un altro banco, se cambia il terzo ricadono solo i pezzi */
  key: string;
  scene: 'bridges' | 'bench';
  gate: ExploreLevel['gate'] | null;
  levers: { on: Bit; label: string[] }[];
  lamps: { id: string; kind: ObjectKind; value: Bit | null; label: string; at?: number; size?: number }[];
  parts: {
    id: string; type: Piece | null; box: boolean; x: number; y: number; inputs: (Bit | null)[]; out: Bit | null; active: boolean; selected: boolean;
    /** freccia al contrario */
    turned: boolean;
    /** ponte del transistor; null = non è un transistor, o non si deve vedere */
    closed: Bit | null;
    /** la corrente lo attraversa e arriva a una lampada */
    lit: boolean;
    /** cambia quando il pezzo viene sostituito */
    rev: number;
  }[];
  /** back: la corrente percorre il filo al contrario */
  wires: { from: string; to: string; value: Bit | null; back: boolean; travel: boolean; selected: boolean }[];
  probes: { id: string; letter: string; value: Bit | null; on: boolean }[];
  digits: boolean;
  /** corrente staccata: la lampada non dice ancora se è accesa */
  hidden: boolean;
  editable: boolean;
  /** i fili di mezzo si toccano per rispondere */
  touch: boolean;
  /** i pezzi si toccano, per girarli o per indicare il guasto */
  tap: boolean;
  battery: boolean;
  /** la scatola aperta, disegnata intorno ai pezzi */
  frame: Gate | null;
  /** il banco di «Uno più uno», con le leve in alto per far posto ai cartellini */
  free: boolean;
  /** i pezzi si spostano */
  loose: boolean;
  /** tanti fili: sul telefono leve e lampade stanno in alto (vedi `band` in scene/layout.ts) */
  wide: boolean;
  /** le leve le muove chi gioca, non la prova */
  hand: boolean;
  pending: string | null;
  plates: { up: number; says: number | null } | null;
}
