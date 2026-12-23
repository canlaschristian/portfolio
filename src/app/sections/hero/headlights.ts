import type { ParkingPlace } from '../../shared/parking-place';

/**
 * Where two headlights shine far down the road while the ride is loading: exactly where the
 * jeepney will start its drive (`driveIn(ARRIVE)` in `ride/route.ts`), seen by the camera of the
 * first screen. In pixels; `scale` is how many of them make a metre at that distance.
 */
export function farHeadlights(at: ParkingPlace): { x: number; y: number; scale: number } {
  // The camera: its angle and its tilt in radians, how far away it stands, and how far in front of
  // the middle of the jeepney the point is that it looks at.
  const [yaw, tilt, distance, ahead] = at.wide
    ? [0.663, 0.035, 11.2, 0.1]
    : [0.471, 0.105, at.height / (0.3707 * at.scale), 0.16];
  const cosYaw = Math.cos(yaw);
  const sinYaw = Math.sin(yaw);
  const cosTilt = Math.cos(tilt);
  const sinTilt = Math.sin(tilt);

  // The headlights, in metres from the camera.
  const x = -19.32 - ahead - cosYaw * cosTilt * distance;
  const y = -0.17 - sinTilt * distance;
  const z = -12.2 - sinYaw * cosTilt * distance;

  const away = -(x * cosYaw * cosTilt + y * sinTilt + z * sinYaw * cosTilt);
  const scale = (at.scale * distance) / away;
  return {
    x: at.x + (x * sinYaw - z * cosYaw) * scale,
    y: at.y - (y * cosTilt - (x * cosYaw + z * sinYaw) * sinTilt) * scale,
    scale,
  };
}
