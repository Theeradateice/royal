export interface PhysicsBall {
  readonly number: number;
  position: { x: number; z: number }; velocity: { x: number; z: number };
  /** x,z: top/back spin as rolling-equivalent speed (m/s). y: side spin. */
  angularVelocity: { x: number; y: number; z: number };
  pocketed: boolean; sink: number;
}
