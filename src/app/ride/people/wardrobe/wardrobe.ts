import type { BufferGeometry } from 'three';
import type { Garment } from '../figure/look';
import { belongings } from './belongings';
import { shirt, skirt, trousers } from './clothes';
import { bob, cap, crop, long, sweep, tied } from './hair';

/** Every shape there is. Each of them is drawn in one go for everybody who wears it. */
export type Wardrobe = Readonly<Record<Garment, BufferGeometry>>;

let shapes: Wardrobe | undefined;

/** The shapes are made once, when they are asked for the first time. */
export function wardrobe(): Wardrobe {
  shapes ??= {
    man: shirt('man'),
    woman: shirt('woman'),
    trousers: trousers(),
    skirt: skirt(),
    belongings: belongings(),
    crop: crop(),
    sweep: sweep(),
    long: long(),
    bob: bob(),
    tied: tied(),
    cap: cap(),
  };
  return shapes;
}
