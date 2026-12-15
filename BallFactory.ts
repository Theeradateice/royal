import * as THREE from 'three';
import { BALL } from '../../app/GameConfig';
import { Ball } from './Ball';
import { rackPositions } from './rack';
const COLORS = ['#e8b415', '#1746a2', '#b71c1c', '#4b2178', '#df6512', '#126b3a', '#711d24', '#101010'];
function texture(n: number) {
  const c = document.createElement('canvas'); c.width = 512; c.height = 256;
  const g = c.getContext('2d')!, color = n ? COLORS[n === 8 ? 7 : (n - 1) % 8] : '#f4f1e6';
  g.fillStyle = n > 8 ? '#f4f1e6' : color; g.fillRect(0, 0, 512, 256);
  if (n > 8) { g.fillStyle = color; g.fillRect(0, 62, 512, 132); }
  if (n) for (const x of [128, 384]) {
    g.fillStyle = '#f8f6ee'; g.beginPath(); g.arc(x, 128, 44, 0, 7); g.fill();
    g.fillStyle = '#111'; g.font = 'bold 56px Arial'; g.textAlign = 'center'; g.textBaseline = 'middle';
    g.fillText(String(n), x, 131);
  }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; return t;
}
export function createBalls(scene: THREE.Scene): Ball[] {
  const geometry = new THREE.SphereGeometry(BALL.radius, 40, 28);
  return rackPositions().map(({ n, x, z }) => {
    const mesh = new THREE.Mesh(geometry, new THREE.MeshPhysicalMaterial({ map: texture(n), roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.05 }));
    mesh.castShadow = true; mesh.rotation.x = -Math.PI / 2 + 0.35; scene.add(mesh);
    return new Ball(n, { x, z }, mesh);
  });
}
