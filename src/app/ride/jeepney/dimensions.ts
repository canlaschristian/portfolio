/** Measures of the jeepney that other parts of the ride need, in metres. */

/** From the middle to the side of the body. */
export const HALF_WIDTH = 0.94;

export const WHEEL_RADIUS = 0.385;

/** Where the axles are along the jeepney. */
export const FRONT_AXLE = 2.2;
export const REAR_AXLE = -1.12;

/** How far the middle of a wheel is from the middle of the jeepney. */
export const WHEEL_Z = 0.79;

/** The rack on the roof: how high its deck lies, and where the rails run. */
export const DECK = 2.325;
export const RAIL = { y: 2.39, z: 0.7 } as const;
