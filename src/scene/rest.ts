// Il riposo della scena: si disegna solo quando sul banco è cambiato qualcosa, e più di rado quando nessuno tocca niente.
import * as THREE from 'three';

/** Secondi: senza movimento; senza che nessuno tocchi; senza nessuno davanti, di sicuro. */
export const STILL = 4, ALONE = 30, GONE = 300;

/** Che cosa è cambiato: niente, solo luci e corrente, oppure qualcosa che ha un'ombra. */
export type Change = 0 | 1 | 2;

export interface Mood {
  /** un'animazione, la camera, un dito che trascina, i coriandoli */
  moving: boolean;
  /** il titolo: la scena fa da sfondo */
  backdrop: boolean;
  /** la scena è coperta da un'altra schermata */
  covered: boolean;
  /** secondi passati senza movimento */
  quiet: number;
  /** secondi passati dall'ultimo tocco */
  alone: number;
  /** l'ultima cosa che si è vista cambiare */
  seen: Change;
}
/** Quanti millisecondi lasciare tra un disegno e l'altro: 0 a ogni fotogramma, Infinity mai. */
export function pace(m: Mood): number {
  if (m.moving) return m.backdrop || m.covered ? 33 : 0;
  if (m.covered || m.alone > GONE) return Infinity;
  if (m.alone > ALONE && m.seen < 2) return 50; // una ventola che gira a scatti si nota, la corrente no
  return m.backdrop || m.quiet > STILL ? 33 : 0;
}

/** Sotto questa differenza non si vede niente: è meno di un decimo di pixel. */
const TINY = 0.0005;

/** Guarda gli oggetti in scena e dice che cosa è cambiato dall'ultima volta. Gli oggetti animati non devono sapere che esiste. */
export class Watch {
  private was: number[] = [];
  private n = 0;
  private found: Change = 0;

  /** `skip` è la parte che non si muove mai da sola. */
  look(root: THREE.Object3D, skip?: THREE.Object3D): Change {
    const before = this.was.length;
    this.n = 0;
    this.found = 0;
    this.visit(root, skip);
    this.was.length = this.n;
    return this.n === before ? this.found : 2; // qualcosa è comparso o sparito
  }
  private note(v: number, weight: Change) {
    const i = this.n++;
    // il valore vecchio resta finché la differenza è piccola: così anche un movimento lentissimo, sommato, si vede
    if (Math.abs(v - this.was[i]) < TINY) return;
    this.was[i] = v;
    if (weight > this.found) this.found = weight;
  }
  private visit(o: THREE.Object3D, skip?: THREE.Object3D) {
    if (!o.visible || o === skip) return;
    const { position: p, quaternion: q, scale: s } = o, m = o as THREE.Mesh, light = o as THREE.Light, sprite = (o as THREE.Sprite).isSprite;
    // un gruppo muove quello che contiene, e di solito qualcosa ha un'ombra
    const w: Change = (m.isMesh && !m.castShadow) || sprite || light.isLight ? 1 : 2;
    this.note(o.id, w);
    for (const v of [p.x, p.y, p.z, q.x, q.y, q.z, q.w, s.x, s.y, s.z]) this.note(v, w);
    if (light.isLight) this.note(light.intensity, 1);
    if (m.isMesh || sprite) {
      const k = m.material as THREE.MeshStandardMaterial;
      this.note(k.id, 1);
      this.note(k.version, 1);
      this.note(k.opacity, 1);
      for (const c of [k.color, k.emissive]) if (c) for (const v of [c.r, c.g, c.b]) this.note(v, 1);
      if (k.emissive) this.note(k.emissiveIntensity, 1);
    }
    if (m.isMesh) {
      this.note(m.geometry.id, w);
      this.note(Math.min(m.geometry.drawRange.count, 1e9), w);
      const many = o as THREE.InstancedMesh;
      if (many.isInstancedMesh) {
        this.note(many.count, w);
        this.note(many.count ? many.instanceMatrix.version : -1, w); // senza copie in vista non importa
      }
    }
    for (const c of o.children) this.visit(c, skip);
  }
}
