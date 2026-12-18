// three.js rendering of a cube state, with animated layer turns.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { HOMES, homeStickers, moveRotation, affectedCubies } from './cube.js';
import { FACE_COLORS, HIDDEN_COLOR, BODY_COLOR } from './colors.js';

const AXIS_VECTORS = {
  x: new THREE.Vector3(1, 0, 0),
  y: new THREE.Vector3(0, 1, 0),
  z: new THREE.Vector3(0, 0, 1),
};

const BODY_SIZE = 0.975;
const STICKER_SIZE = 0.83;
const CUBE_RADIUS = 2.75;
const FOV = 30;

function roundedSquare(size, radius) {
  const h = size / 2;
  const s = new THREE.Shape();
  s.moveTo(-h + radius, -h);
  s.lineTo(h - radius, -h);
  s.quadraticCurveTo(h, -h, h, -h + radius);
  s.lineTo(h, h - radius);
  s.quadraticCurveTo(h, h, h - radius, h);
  s.lineTo(-h + radius, h);
  s.quadraticCurveTo(-h, h, -h, h - radius);
  s.lineTo(-h, -h + radius);
  s.quadraticCurveTo(-h, -h, -h + radius, -h);
  return new THREE.ShapeGeometry(s, 6);
}

const ease = (t) => (t < 0.5 ? 2 * t * t : 1 - (-2 * t + 2) ** 2 / 2);

export class CubeViewer {
  constructor(container) {
    this.container = container;
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(FOV, 1, 0.1, 100);
    this.scene.add(this.camera);
    this.scene.add(new THREE.AmbientLight(0xffffff, 2.5));
    const key = new THREE.DirectionalLight(0xffffff, 1.5);
    key.position.set(-3, 5, 6);
    this.camera.add(key);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enablePan = false;
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.12;
    this.controls.rotateSpeed = 0.9;

    const bodyGeometry = new THREE.BoxGeometry(BODY_SIZE, BODY_SIZE, BODY_SIZE);
    const bodyMaterial = new THREE.MeshLambertMaterial({ color: BODY_COLOR });
    const stickerGeometry = roundedSquare(STICKER_SIZE, 0.11);
    const forward = new THREE.Vector3(0, 0, 1);

    this.cubies = HOMES.map((home, index) => {
      const group = new THREE.Group();
      group.matrixAutoUpdate = false;
      const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
      body.position.set(...home);
      group.add(body);
      const stickers = homeStickers(index).map((s) => {
        const material = new THREE.MeshLambertMaterial({ color: FACE_COLORS[s.face] });
        const mesh = new THREE.Mesh(stickerGeometry, material);
        const n = new THREE.Vector3(...s.normal);
        mesh.position.set(...home).addScaledVector(n, BODY_SIZE / 2 + 0.004);
        mesh.quaternion.setFromUnitVectors(forward, n);
        group.add(mesh);
        return { material, normal: s.normal, face: s.face };
      });
      this.scene.add(group);
      return { group, stickers, home, base: new THREE.Matrix4() };
    });

    this.state = null;
    this.anim = null;
    this.fit = 10;
    this.view = { yaw: 30, pitch: 26 };
    this.turn = new THREE.Matrix4();

    this.resize();
    this.resetView();
    new ResizeObserver(() => this.resize()).observe(container);
    this.renderer.setAnimationLoop(() => this.frame());
  }

  resize() {
    const w = Math.max(1, this.container.clientWidth);
    const h = Math.max(1, this.container.clientHeight);
    this.renderer.setSize(w, h);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    const halfV = THREE.MathUtils.degToRad(FOV / 2);
    const halfH = Math.atan(Math.tan(halfV) * this.camera.aspect);
    const fit = CUBE_RADIUS / Math.sin(Math.min(halfV, halfH));
    const zoom = this.camera.position.length() / this.fit || 1;
    this.fit = fit;
    this.controls.minDistance = fit * 0.6;
    this.controls.maxDistance = fit * 2;
    if (this.camera.position.lengthSq() > 0) this.camera.position.setLength(fit * zoom);
  }

  /** Put the camera back at the default angle: top, front and right visible. */
  resetView(view = this.view) {
    this.view = view;
    const yaw = THREE.MathUtils.degToRad(view.yaw);
    const pitch = THREE.MathUtils.degToRad(view.pitch);
    this.camera.position
      .set(Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), Math.cos(yaw) * Math.cos(pitch))
      .multiplyScalar(this.fit);
    this.controls.target.set(0, 0, 0);
    this.controls.update();
  }

  /** Grey out stickers: mask(cubie home, sticker home normal) => hidden. */
  setMask(mask) {
    for (const cubie of this.cubies) {
      for (const s of cubie.stickers) {
        s.material.color.set(mask(cubie.home, s.normal) ? HIDDEN_COLOR : FACE_COLORS[s.face]);
      }
    }
  }

  /** Show a state immediately, dropping any running animation. */
  setState(state) {
    this.anim = null;
    this.state = state;
    state.forEach((m, i) => {
      const cubie = this.cubies[i];
      cubie.base.set(m[0], m[1], m[2], 0, m[3], m[4], m[5], 0, m[6], m[7], m[8], 0, 0, 0, 0, 1);
      cubie.group.matrix.copy(cubie.base);
      cubie.group.matrixWorldNeedsUpdate = true;
    });
  }

  /**
   * Animate `move` starting from `state`. direction 1 plays it forwards,
   * -1 undoes it. The caller sets the resulting state in onDone.
   */
  animate(state, move, direction, duration, onDone) {
    this.setState(state);
    const { axis, quarters } = moveRotation(move);
    this.anim = {
      ids: affectedCubies(state, move),
      axis: AXIS_VECTORS[axis],
      angle: (quarters * direction * Math.PI) / 2,
      start: performance.now(),
      duration,
      onDone,
    };
  }

  frame() {
    const a = this.anim;
    if (a) {
      const t = Math.min(1, (performance.now() - a.start) / a.duration);
      this.turn.makeRotationAxis(a.axis, a.angle * ease(t));
      for (const id of a.ids) {
        const cubie = this.cubies[id];
        cubie.group.matrix.multiplyMatrices(this.turn, cubie.base);
        cubie.group.matrixWorldNeedsUpdate = true;
      }
      if (t >= 1) {
        this.anim = null;
        a.onDone();
      }
    }
    this.controls.update();
    this.renderer.render(this.scene, this.camera);
  }
}
