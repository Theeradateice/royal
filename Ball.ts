import { Vector3, type Mesh } from 'three';
import { BALL } from '../../app/GameConfig';
export type BallType = 'cue' | 'solid' | 'eight' | 'stripe';
/** position/velocity are the source of truth (table X/Z); the mesh only mirrors them. */
export class Ball {
  readonly radius = BALL.radius; readonly mass = BALL.mass;
  velocity = { x: 0, z: 0 }; angularVelocity = { x: 0, y: 0, z: 0 }; pocketed = false; sink = 0;
  readonly type: BallType;
  constructor(readonly number: number, public position: { x: number; z: number }, readonly mesh: Mesh) {
    this.type = number === 0 ? 'cue' : number === 8 ? 'eight' : number < 8 ? 'solid' : 'stripe';
    this.sync();
  }
  /** Mirrors physics state; dt only drives the visual rolling. */
  sync(dt = 0) {
    const { x, z } = this.velocity, speed = Math.hypot(x, z);
    if (speed && dt) this.mesh.rotateOnWorldAxis(new Vector3(z / speed, 0, -x / speed), speed * dt / this.radius);
    this.mesh.position.set(this.position.x, this.radius - (this.pocketed ? this.sink * 0.1 : 0), this.position.z);
    this.mesh.scale.setScalar(this.pocketed ? 1 - this.sink * 0.4 : 1);
    this.mesh.visible = !this.pocketed || this.sink < 1;
  }
}
