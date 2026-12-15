import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import type { Quality } from '../app/GameState';

export class Renderer {
  readonly scene = new THREE.Scene();
  readonly camera = new THREE.PerspectiveCamera(38, 16 / 9, 0.05, 50);
  private gl = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  private sun = new THREE.DirectionalLight('#fff1d8', 2);
  private quality: Quality = 'high';
  private ray = new THREE.Raycaster();
  readonly canvas = this.gl.domElement;
  constructor(private host: HTMLElement) {
    this.scene.background = new THREE.Color('#0a1020');
    this.gl.shadowMap.enabled = true; this.gl.shadowMap.type = THREE.PCFSoftShadowMap;
    this.gl.toneMapping = THREE.ACESFilmicToneMapping;
    const pmrem = new THREE.PMREMGenerator(this.gl), room = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(room, 0.04).texture; this.scene.environmentIntensity = 0.45;
    room.dispose(); pmrem.dispose();
    this.sun.position.set(-0.7, 2.5, 0.8); this.sun.castShadow = true;
    Object.assign(this.sun.shadow.camera, { left: -1.6, right: 1.6, top: 1, bottom: -1, near: 1, far: 4 });
    this.sun.shadow.bias = -0.0002; this.sun.shadow.normalBias = 0.004;
    this.scene.add(new THREE.AmbientLight('#b9c6e0', 0.45), this.sun);
    host.appendChild(this.canvas);
    new ResizeObserver(() => this.resize()).observe(host);
    this.canvas.addEventListener('webglcontextlost', (e) => e.preventDefault());
  }
  setQuality(q: Quality) {
    this.quality = q;
    const size = q === 'high' ? 2048 : 512;
    this.sun.shadow.mapSize.set(size, size); this.sun.shadow.map?.dispose(); this.sun.shadow.map = null;
    this.resize();
  }
  /** Backs the camera off until the whole table fits, leaving room for the HUD. */
  private resize() {
    const w = this.host.clientWidth || 1, h = this.host.clientHeight || 1;
    this.gl.setPixelRatio(Math.min(devicePixelRatio, this.quality === 'high' ? 2 : 1.25));
    this.gl.setSize(w, h);
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
    const portrait = h > w, v = new THREE.Vector3();
    for (let d = 1.5, fits = false; !fits && d < 15; d *= 1.03) {
      this.camera.position.set(portrait ? -d * 0.4 : 0, d * 0.92, portrait ? 0 : d * 0.4);
      this.camera.lookAt(0, 0, 0); this.camera.updateMatrixWorld();
      fits = [-1.45, 1.45].every((x) => [-0.815, 0.815].every((z) => {
        v.set(x, 0.05, z).project(this.camera); return Math.abs(v.x) < 0.96 && Math.abs(v.y) < 0.7;
      }));
    }
  }
  /** Screen point to table X/Z. */
  pick(e: PointerEvent) {
    const r = this.canvas.getBoundingClientRect();
    this.ray.setFromCamera(new THREE.Vector2((e.clientX - r.left) / r.width * 2 - 1, 1 - (e.clientY - r.top) / r.height * 2), this.camera);
    return this.ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), -0.0286), new THREE.Vector3());
  }
  render() { this.gl.render(this.scene, this.camera); }
}
