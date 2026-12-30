// Renderer, camera, lights, studio environment, floor. The canvas is transparent: the colour field is CSS.
import * as THREE from 'three';

export const PALETTE = {
  ink: 0x14103a,
  cream: 0xffe9cf,
  floorFront: 0x1a1445,
};

export function createStage(canvas) {
  const _v = new THREE.Vector3();
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: 'high-performance' });
  renderer.setClearColor(0x000000, 0);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.0;

  const scene = new THREE.Scene();
  scene.environment = buildStudioEnv(renderer);
  scene.environmentIntensity = 0.55;

  const camera = new THREE.PerspectiveCamera(24, 1, 1, 80);

  // Lighting: warm key from front-left, magenta-orange bounce from below, cool rim from behind-right.
  const hemi = new THREE.HemisphereLight(0xffd9c2, 0xd0482a, 0.75);
  scene.add(hemi);
  const key = new THREE.DirectionalLight(0xfff1e0, 3.0);
  key.castShadow = true;
  key.shadow.mapSize.set(2048, 2048);
  key.shadow.bias = -0.0004;
  key.shadow.normalBias = 0.02;
  key.shadow.radius = 5;
  scene.add(key, key.target);
  const rim = new THREE.DirectionalLight(0x86b6ff, 2.2);
  rim.position.set(6, 4, -7);
  scene.add(rim);
  const fill = new THREE.DirectionalLight(0xffa98a, 0.7);
  fill.position.set(5, 1, 8);
  scene.add(fill);

  // Floor slab: cream top, ink front. Sized to the viewport on fit().
  const floorMats = [PALETTE.floorFront, PALETTE.floorFront, PALETTE.cream, PALETTE.floorFront, PALETTE.floorFront, PALETTE.floorFront]
    .map((c, i) => new THREE.MeshStandardMaterial({ color: c, roughness: i === 2 ? 0.92 : 0.6, metalness: 0, envMapIntensity: i === 2 ? 0.25 : 0.6, emissive: i === 2 ? 0xffd9b0 : 0x000000, emissiveIntensity: 0.28 }));
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), floorMats);
  floor.receiveShadow = true;
  scene.add(floor);

  // Back wall that only catches shadows (the field colour is CSS behind the transparent canvas).
  const wall = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShadowMaterial({ color: 0x6b1604, opacity: 0.2 }));
  wall.receiveShadow = true;
  scene.add(wall);

  const world = { W: 10, H: 6, floorY: -2, ppu: 100, cy: 0, wpx: 1, hpx: 1 };
  const WALL_Z = -1.35, FLOOR_BACK = -1.35, FLOOR_FRONT = 0.9;
  const FRONT_PX = 54; // height of the ink front face of the floor = the strip the HUD lives in

  function fit(wpx, hpx) {
    // visible world rectangle at z = 0
    const aspect = wpx / hpx;
    const W = Math.max(5.5, 6.5 * aspect); // 5.5 on phones: the second hat needs room beside the bust
    const H = W / aspect;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    renderer.setPixelRatio(dpr);
    renderer.setSize(wpx, hpx, false);
    const fov = 24;
    const D = (H / 2) / Math.tan((fov / 2) * Math.PI / 180);
    const cy = H * 0.34; // camera sits above the floor; lens shift keeps z=0 mapped exactly to the viewport
    camera.fov = fov;
    camera.aspect = aspect;
    camera.position.set(0, cy, D);
    camera.far = D + 30;
    camera.setViewOffset(wpx, hpx, 0, (cy / H) * hpx, wpx, hpx);
    camera.updateProjectionMatrix();
    camera.lookAt(0, cy, 0);
    camera.updateMatrixWorld(true);

    // choose floorY so the floor's front-top edge lands FRONT_PX above the bottom of the viewport
    const edgePx = (fy) => { _v.set(0, fy, FLOOR_FRONT).project(camera); return (-_v.y * 0.5 + 0.5) * hpx; };
    const e0 = edgePx(0), e1 = edgePx(1);
    const floorY = (hpx - FRONT_PX - e0) / (e1 - e0);
    Object.assign(world, { W, H, floorY, ppu: hpx / H, cy, wpx, hpx, frontPx: FRONT_PX });

    const fw = W + 12, ft = 4, fd = FLOOR_FRONT - FLOOR_BACK;
    floor.scale.set(fw, ft, fd);
    floor.position.set(0, floorY - ft / 2, (FLOOR_FRONT + FLOOR_BACK) / 2);
    wall.scale.set(W + 12, H + 10, 1);
    wall.position.set(0, 0, WALL_Z);

    const R = Math.max(W, H) / 2 + 3;
    key.position.set(-3.2, 6.2, 9.5);
    key.target.position.set(0, -0.5, 0);
    const sc = key.shadow.camera;
    sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 40;
    sc.updateProjectionMatrix();
    return world;
  }

  function project(x, y, z = 0) {
    _v.set(x, y, z).project(camera);
    return { x: (_v.x * 0.5 + 0.5) * world.wpx, y: (-_v.y * 0.5 + 0.5) * world.hpx };
  }

  return { renderer, scene, camera, world, fit, project, key, rim };
}

// A small procedural "photo studio": warm dome with a few bright soft-boxes. Gives glossy parts something to reflect.
function buildStudioEnv(renderer) {
  const env = new THREE.Scene();
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(30, 32, 16),
    new THREE.ShaderMaterial({
      side: THREE.BackSide,
      vertexShader: 'varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }',
      fragmentShader: 'varying vec3 vP; void main(){ vec3 top = vec3(1.0,0.62,0.45); vec3 mid = vec3(0.75,0.28,0.2); vec3 bot = vec3(0.22,0.07,0.2); float t = vP.y; vec3 c = t>0.0 ? mix(mid, top, t) : mix(mid, bot, -t); gl_FragColor = vec4(c,1.0); }',
    }));
  env.add(dome);
  const box = (w, h, color, x, y, z, k) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
    m.position.set(x, y, z);
    m.lookAt(0, 0, 0);
    env.add(m);
  };
  box(14, 9, 0xfff3e6, -12, 12, 14, 9);   // key softbox
  box(5, 14, 0xffd0b8, 16, 3, 8, 4);      // warm strip right
  box(10, 3, 0x9cc4ff, 6, 8, -16, 6);     // cool rim strip behind
  const pm = new THREE.PMREMGenerator(renderer);
  const tex = pm.fromScene(env, 0.03).texture;
  pm.dispose();
  return tex;
}
