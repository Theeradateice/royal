import * as THREE from 'three';
import { BALL } from '../../app/GameConfig';
import { AimGuide } from './AimGuide';
import type { Ball } from '../balls/Ball';

export class Cue {
  angle = 0; power = 0.25;
  private group = new THREE.Group(); private stick = new THREE.Group();
  private guide: AimGuide; private anim: { t: number; hit: (() => void) | null } | null = null;
  constructor(scene: THREE.Scene, private balls: Ball[]) {
    let x = 0;
    const parts: [number, number, number, string][] = [ // length, radius near tip, radius far, colour
      [0.012, 0.0062, 0.0062, '#2b66a8'], [0.025, 0.0063, 0.0065, '#eee9da'], [0.72, 0.0065, 0.011, '#d6ad72'],
      [0.02, 0.0112, 0.0114, '#c3a05a'], [0.45, 0.0114, 0.014, '#35170c'], [0.22, 0.0145, 0.015, '#0e0e12'], [0.02, 0.015, 0.015, '#c3a05a']];
    for (const [len, near, far, color] of parts) {
      const m = new THREE.Mesh(new THREE.CylinderGeometry(near, far, len, 16).rotateZ(-Math.PI / 2),
        new THREE.MeshStandardMaterial({ color, roughness: 0.3 }));
      m.position.x = x - len / 2; m.castShadow = true; x -= len; this.stick.add(m);
    }
    this.stick.rotation.z = -0.1; this.group.add(this.stick); scene.add(this.group); this.guide = new AimGuide(scene); this.update();
  }
  aimAt(px: number, pz: number) {
    const c = this.balls[0].position; this.angle = Math.atan2(pz - c.z, px - c.x); this.update();
  }
  update() {
    this.place(this.power * 0.18); this.guide.update(this.balls, this.angle);
  }
  private place(pull: number) {
    const c = this.balls[0].position, back = BALL.radius + 0.012 + pull;
    this.group.position.set(c.x - Math.cos(this.angle) * back, BALL.radius + 0.004, c.z - Math.sin(this.angle) * back);
    this.group.rotation.y = -this.angle;
  }
  get busy() { return !!this.anim; }
  strike(hit: () => void) { if (!this.anim) this.anim = { t: 0, hit }; }
  cancel() { this.anim = null; }
  /** pull back (0.3 s), drive through, hold the follow-through. */
  animate(dt: number) {
    const a = this.anim; if (!a) return;
    a.t += dt; const rest = this.power * 0.18;
    if (a.t < 0.3) this.place(rest + a.t / 0.3 * (0.04 + this.power * 0.1));
    else if (a.hit) {
      const k = Math.min(1, (a.t - 0.3) / 0.08); this.place((rest + 0.04 + this.power * 0.1) * (1 - k) - 0.012 * k);
      if (k === 1) { a.hit(); a.hit = null; this.guide.setVisible(false); }
    } else if (a.t > 0.65) this.anim = null;
  }
  setVisible(stick: boolean, guide = stick) { this.group.visible = stick; this.guide.setVisible(guide); }
}
