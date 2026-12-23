import { BoxGeometry, BufferGeometry } from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { bump, smoothstep } from '../../maths';
import { JOINTS, Point, SIDES, SIGN } from '../figure/body';
import { FULL_TURN, Ring, band, skin, tube } from './modelling';
import { bind, spine } from './rigging';

/**
 * Things that only some people have. They are one shape, so that they are drawn in one go; each of
 * them appears when somebody has a colour for it.
 */
export function belongings(): BufferGeometry {
  return mergeGeometries([collar(), ...officeCard(), ...towel(), ...rucksack(), phone()]);
}

/** How far an angle is from the front, on either side. */
function fromFront(angle: number): number {
  return Math.min(angle, FULL_TURN - angle);
}

/** The collar of a polo shirt: open in front, folded over, with two points. */
function collar(): BufferGeometry {
  /** From the inside over the fold to the outside: height and radius. */
  const rings = [
    [0.442, 0.044],
    [0.472, 0.0445],
    [0.476, 0.0485],
    [0.45, 0.06],
    [0.444, 0.055],
  ];
  const shape = skin(16, rings.length, (angle, ring) => {
    const aside = fromFront(angle);
    const [height, radius] = rings[ring];
    const isFoldedOver = ring > 2;
    const point = bump(aside - 0.5, 0.24);
    const open = 1 - smoothstep(0.1, 0.6, aside);
    return [
      radius * Math.sin(angle),
      height + 0.005 * aside - (isFoldedOver ? 0.024 * point : 0.03 * open),
      (radius + (isFoldedOver ? 0.008 : 0)) * Math.cos(angle) + 0.004,
    ];
  });
  return bind(shape, 'collar', 'nape');
}

/** An office ID on a lace. */
function officeCard(): BufferGeometry[] {
  const card: Ring[] = [
    [0.25, 0.024, 0.126, -0.115],
    [0.19, 0.024, 0.126, -0.115],
  ];
  /** From the neck over a shoulder to the card. */
  const lace = (sign: number): Point[] => [
    [sign * 0.02, 0.462, -0.062],
    [sign * 0.05, 0.461, -0.03],
    [sign * 0.058, 0.456, 0.012],
    [sign * 0.05, 0.428, 0.064],
    [sign * 0.034, 0.36, 0.104],
    [sign * 0.015, 0.29, 0.118],
    [sign * 0.003, 0.245, 0.12],
  ];
  return [
    ...SIDES.map((side) => bind(band(lace(SIGN[side]), 0.011), 'lace', spine)),
    bind(tube(card, 4, 8), 'card', spine),
  ];
}

/** The towel of a driver: round the neck, with the ends on the chest. */
function towel(): BufferGeometry[] {
  /** Height and radius. */
  const rings = [
    [0.462, 0.046],
    [0.484, 0.056],
    [0.466, 0.073],
    [0.445, 0.066],
  ];
  const roll = skin(12, rings.length, (angle, ring) => {
    const [height, radius] = rings[ring];
    const open = bump(fromFront(angle), 0.5);
    return [
      radius * Math.sin(angle),
      height - 0.03 * open,
      (radius + 0.01 * open) * Math.cos(angle) - 0.002,
    ];
  });
  const end: Ring[] = [
    [0.45, 0.02, 0.066, -0.03],
    [0.42, 0.025, 0.084, -0.045],
    [0.34, 0.026, 0.116, -0.09],
    [0.27, 0.026, 0.124, -0.1],
  ];
  return [
    bind(roll, 'towel', 'nape'),
    ...SIDES.map((side) =>
      bind(tube(end, 6, 4).translate(SIGN[side] * 0.05, 0, 0), 'towel', spine),
    ),
  ];
}

/** A rucksack, worn in front, as people do on public transport. */
function rucksack(): BufferGeometry[] {
  const bag: Ring[] = [
    [0.335, 0, 0.17, -0.13],
    [0.32, 0.08, 0.215, -0.1],
    [0.21, 0.098, 0.24, -0.1],
    [0.09, 0.1, 0.25, -0.1],
    [0.055, 0.082, 0.225, -0.105],
    [0.05, 0, 0.19, -0.13],
  ];
  const pocket: Ring[] = [
    [0.195, 0, 0.24, -0.2],
    [0.185, 0.066, 0.262, -0.2],
    [0.1, 0.072, 0.272, -0.2],
    [0.085, 0, 0.25, -0.2],
  ];
  /** From under an arm up the back, and over the shoulder to the bag. */
  const strap = (sign: number): Point[] => [
    [sign * 0.15, 0.1, -0.03],
    [sign * 0.138, 0.16, -0.085],
    [sign * 0.112, 0.28, -0.106],
    [sign * 0.092, 0.38, -0.099],
    [sign * 0.086, 0.438, -0.066],
    [sign * 0.084, 0.458, -0.015],
    [sign * 0.083, 0.445, 0.04],
    [sign * 0.079, 0.39, 0.096],
    [sign * 0.07, 0.29, 0.125],
  ];
  return [
    bind(tube(bag, 12, 3.4), 'bag', spine),
    bind(tube(pocket, 8, 3.4), 'pocket', spine),
    ...SIDES.map((side) => bind(band(strap(SIGN[side]), 0.03), 'bag', spine)),
  ];
}

/** In the right hand. */
function phone(): BufferGeometry {
  const [x, y, z] = JOINTS.man['right hand'];
  const shape = new BoxGeometry(0.007, 0.1, 0.048).translate(0.021 + x, y - 0.07, z);
  shape.deleteAttribute('uv'); // Shapes can only be merged when all have the same attributes.
  return bind(shape, 'phone', 'right hand');
}
