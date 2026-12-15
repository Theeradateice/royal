import * as THREE from 'three';
import { POCKETS } from '../app/GameConfig';
import type { Match } from '../game/Match';
export class DebugOverlay {
  private group = new THREE.Group(); private lines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: '#ffdd00', depthTest: false }));
  constructor(scene: THREE.Scene) {
    for (const p of POCKETS) {
      const ring = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints(new THREE.EllipseCurve(0, 0, p.r, p.r).getPoints(32)), this.lines.material);
      ring.rotation.x = -Math.PI / 2; ring.position.set(p.x, 0.05, p.z); this.group.add(ring);
    }
    this.group.add(this.lines); this.group.visible = false; scene.add(this.group);
  }
  update(on: boolean, m: Match) {
    this.group.visible = on; if (!on) return '';
    const pts: THREE.Vector3[] = [], line = (x: number, z: number, dx: number, dz: number) =>
      pts.push(new THREE.Vector3(x, 0.06, z), new THREE.Vector3(x + dx, 0.06, z + dz));
    for (const b of m.balls) if (!b.pocketed) line(b.position.x, b.position.z, b.velocity.x * 0.2, b.velocity.z * 0.2);
    for (const n of m.world.normals) line(n.x, n.z, n.nx * 0.08, n.nz * 0.08);
    this.lines.geometry.dispose(); this.lines.geometry = new THREE.BufferGeometry().setFromPoints(pts);
    const c = m.balls[0];
    return `tick ${m.world.tick}\n${m.state}\nplayer ${m.rules.player + 1}\ncue ${c.position.x.toFixed(3)}, ${c.position.z.toFixed(3)}\nspeed ${Math.hypot(c.velocity.x, c.velocity.z).toFixed(2)}`;
  }
}
