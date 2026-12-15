import * as THREE from 'three';
import { POCKETS, TABLE as T } from '../../app/GameConfig';
import { CUSHIONS } from './CushionGeometry';

function noise(base: string, grain: boolean, repeat: number) {
  const c = document.createElement('canvas'); c.width = c.height = 256;
  const g = c.getContext('2d')!; g.fillStyle = base; g.fillRect(0, 0, 256, 256);
  for (let i = 0; i < (grain ? 500 : 9000); i++) {
    g.fillStyle = i % 2 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.09)';
    g.fillRect(Math.random() * 256, Math.random() * 256, grain ? 90 : 2, grain ? 1.5 : 2);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(repeat, repeat); return t;
}
const mat = (color: THREE.ColorRepresentation, roughness = 0.8, metalness = 0, map?: THREE.Texture) =>
  new THREE.MeshStandardMaterial({ color, roughness, metalness, ...(map && { map }) });
/** Flat shape in table X/Z (pass y = -z), extruded upward. */
function slab(shape: THREE.Shape, y: number, height: number, m: THREE.Material) {
  const geo = height ? new THREE.ExtrudeGeometry(shape, { depth: height, bevelEnabled: false }) : new THREE.ShapeGeometry(shape, 32);
  const mesh = new THREE.Mesh(geo.rotateX(-Math.PI / 2), m);
  mesh.position.y = y; mesh.receiveShadow = true; return mesh;
}
const poly = (p: number[][]) => new THREE.Shape(p.map(([x, z]) => new THREE.Vector2(x, -z)));
const rect = (x: number, z: number) => poly([[-x, -z], [x, -z], [x, z], [-x, z]]);

export function createTable(scene: THREE.Scene) {
  const { halfX: hx, halfZ: hz, cushion: c } = T;
  const wood = mat('#ffffff', 0.35, 0, noise('#54280f', true, 1.5));
  const gold = mat('#b89452', 0.35, 0.85), dark = mat('#050505', 1);
  const add = (...o: THREE.Object3D[]) => scene.add(...o);
  const box = (w: number, h: number, d: number, x: number, y: number, z: number, m: THREE.Material) => {
    const b = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); b.position.set(x, y, z); b.receiveShadow = true; add(b);
  };

  const cloth = rect(hx + 0.1, hz + 0.12);
  for (const p of POCKETS) cloth.holes.push(new THREE.Path().absarc(p.x, -p.z, p.r, 0, Math.PI * 2, true));
  add(slab(cloth, 0, 0, mat('#ffffff', 0.95, 0, noise('#0b5a3c', false, 2))));

  // Wood frame: inner edge = union of the cushion rectangle and the pocket circles
  const inner = Array.from({ length: 720 }, (_, i) => {
    const a = i / 720 * Math.PI * 2, dx = Math.cos(a), dz = Math.sin(a);
    let r = Math.min((hx + c) / Math.abs(dx), (hz + c) / Math.abs(dz));
    for (const p of POCKETS) {
      const along = p.x * dx + p.z * dz, d2 = p.x ** 2 + p.z ** 2 - along ** 2, R = p.r + 0.008;
      if (along > 0 && d2 < R * R) r = Math.max(r, along + Math.sqrt(R * R - d2));
    }
    return new THREE.Vector2(dx * r, -dz * r);
  });
  const frame = rect(hx + 0.18, hz + 0.18); frame.holes.push(new THREE.Path(inner));
  add(slab(frame, -0.06, 0.105, wood));

  // Six cushions with angled jaws
  const rubber = mat('#073b29', 0.9);
  for (const points of CUSHIONS) add(slab(poly(points), 0, 0.038, rubber));

  for (const p of POCKETS) {
    const wall = new THREE.Mesh(new THREE.CylinderGeometry(p.r, p.r * 0.85, 0.14, 32, 1, true), mat('#17100c', 1));
    (wall.material as THREE.Material).side = THREE.BackSide; wall.position.set(p.x, -0.07, p.z);
    const floor = new THREE.Mesh(new THREE.CircleGeometry(p.r * 0.85, 32).rotateX(-Math.PI / 2), dark);
    floor.position.set(p.x, -0.139, p.z);
    const lip = new THREE.Mesh(new THREE.TorusGeometry(p.r, 0.006, 8, 40).rotateX(Math.PI / 2), mat('#2a1b12', 0.6));
    lip.position.set(p.x, 0.002, p.z); add(wall, floor, lip);
  }
  // Sight diamonds
  for (const s of [-1, 1]) {
    for (const i of [-3, -2, -1, 1, 2, 3]) box(0.016, 0.003, 0.016, i * hx / 4, 0.046, s * (hz + 0.13), gold);
    for (const i of [-1, 0, 1]) box(0.016, 0.003, 0.016, s * (hx + 0.135), 0.046, i * hz / 2, gold);
  }
  // Legs and room
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) box(0.16, 0.7, 0.16, sx * 1.22, -0.45, sz * 0.62, wood);
  box(9, 0.05, 7, 0, -0.83, 0, mat('#ffffff', 0.7, 0, noise('#1c120d', true, 6)));
  box(4.4, 0.02, 2.8, 0, -0.795, 0, mat('#111c33', 1));
  box(9, 2.6, 0.1, 0, 0.45, -2.8, mat('#101a2e'));
  box(1.5, 0.06, 0.08, 0, 0.55, -2.7, wood); box(1.5, 0.06, 0.08, 0, -0.35, -2.7, wood);
  for (let i = -3; i <= 3; i++) box(0.025, 1.25, 0.025, i * 0.2, 0.12, -2.68, wood);
  for (const x of [-2, 2]) box(0.3, 0.12, 0.08, x, 0.75, -2.72, gold);
}
