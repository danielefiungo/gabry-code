import type { Bit, Gate } from './circuit';
import type { ObjectKind } from './levels';

/** Tutto quello che la scena 3D deve sapere per disegnare il banco. */
export interface View {
  /** cambia quando si passa a un altro banco: la scena riparte da zero */
  key: string;
  scene: 'bridges' | 'bench';
  gate: Gate | 'FILO' | null;
  levers: { on: Bit; label: string[] }[];
  lamps: { id: string; kind: ObjectKind; value: Bit | null; covered: boolean; label: string }[];
  parts: { id: string; type: Gate | null; box: boolean; x: number; y: number; inputs: (Bit | null)[]; out: Bit | null; active: boolean; selected: boolean }[];
  wires: { from: string; to: string; value: Bit | null; travel: boolean; selected: boolean }[];
  probes: { id: string; letter: string; value: Bit | null; on: boolean }[];
  badges: Record<string, string>;
  digits: boolean;
  editable: boolean;
  free: boolean;
  pending: string | null;
  plates: { up: number; says: number | null } | null;
}
