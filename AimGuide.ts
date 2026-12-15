import * as THREE from 'three';
import { BALL } from '../../app/GameConfig';
import { raycast } from '../physics/Prediction';
import type { PhysicsBall } from '../physics/PhysicsBall';
const R = BALL.radius;
export class AimGuide {
  private group = new THREE.Group();
  private white = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#f4f1e6' }));
  private gold = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ffcf5a' }));
  private ghost: THREE.LineLoop; private pocket: THREE.LineLoop;
  constructor(scene: THREE.Scene) {
    const ring = (r: number, m: THREE.Material) => new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(0, 0, r, r).getPoints(32)).rotateX(Math.PI / 2), m);
    this.ghost = ring(R, this.white.material); this.pocket = ring(0.075, this.gold.material);
    this.group.add(this.white, this.gold, this.ghost, this.pocket); scene.add(this.group);
  }
  update(balls: PhysicsBall[], angle: number) {
    const c = balls[0].position, dx = Math.cos(angle), dz = Math.sin(angle), white: THREE.Vector3[] = [], gold: THREE.Vector3[] = [];
    const seg = (to: THREE.Vector3[], x: number, z: number, x2: number, z2: number) => to.push(new THREE.Vector3(x, R, z), new THREE.Vector3(x2, R, z2));
    const hit = raycast(balls, c.x, c.z, dx, dz, [0]);
    seg(white, c.x, c.z, hit.x, hit.z); this.ghost.position.set(hit.x, R, hit.z); this.pocket.visible = false;
    if (hit.ball) {
      const o = hit.ball.position, nx = (o.x - hit.x) / (2 * R), nz = (o.z - hit.z) / (2 * R), dot = dx * nx + dz * nz;
      seg(white, hit.x, hit.z, hit.x + (dx - nx * dot) * 0.25, hit.z + (dz - nz * dot) * 0.25); // cue ball leaves on the tangent
      const path = raycast(balls, o.x, o.z, nx, nz, [0, hit.ball.number]);
      seg(gold, o.x, o.z, path.x, path.z);
      if (path.pocket) { this.pocket.visible = true; this.pocket.position.set(path.pocket.x, 0.05, path.pocket.z); }
    } else if (!hit.pocket) { // one cushion reflection
      const fx = Math.abs(hit.x) > 1.23 ? -dx : dx, fz = Math.abs(hit.z) > 0.6 ? -dz : dz, next = raycast(balls, hit.x, hit.z, fx, fz, [0]);
      seg(white, hit.x, hit.z, hit.x + (next.x - hit.x) * 0.5, hit.z + (next.z - hit.z) * 0.5);
    }
    for (const [line, pts] of [[this.white, white], [this.gold, gold]] as const) { line.geometry.dispose(); line.geometry = new THREE.BufferGeometry().setFromPoints(pts); }
  }
  setVisible(v: boolean) { this.group.visible = v; }
}
