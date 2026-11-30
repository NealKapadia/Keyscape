import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const SKY_RADIUS = 400;
const FOREST_MAX_ZOOM_OUT = 18;
const LEAVES_PER_NOTE = 6;
const AMBIENT_LEAF_EVERY = 0.4;
const MAX_LEAVES = 500;
const LEAF_COLORS = [0xd9541e, 0xe8a33d, 0xb8321f, 0xf2c14e, 0x8c4a1c].map((c) => new THREE.Color(c));

const MODES = {
  forest: {
    hemiSky: new THREE.Color(0xfff1dd), hemiGround: new THREE.Color(0x4a3b2a), hemiIntensity: 1.2,
    fogColor: new THREE.Color(0x8a7a66), fogDensity: 0.004, background: new THREE.Color(0x8a7a66),
  },
  city: {
    hemiSky: null, hemiGround: null, hemiIntensity: null, fogColor: null, fogDensity: null, background: null,
  },
};

function canvasTexture(draw) {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  draw(c.getContext('2d'));
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

export function createEnvironments(scene, renderer, camera, controls) {
  let disposed = false;
  let mode = 'forest';
  let city = null;
  let sky = null;
  let skyEnvMap = null;
  let skyLoading = null;
  let hemiFlash = 0;

  let hemi = null;
  scene.traverse((o) => { if (o.isHemisphereLight && !hemi) hemi = o; });
  const c = MODES.city;
  if (hemi) { c.hemiSky = hemi.color.clone(); c.hemiGround = hemi.groundColor.clone(); c.hemiIntensity = hemi.intensity; }
  if (scene.fog) { c.fogColor = scene.fog.color.clone(); c.fogDensity = scene.fog.density; }
  if (scene.background && scene.background.isColor) c.background = scene.background.clone();

  const hint = document.createElement('div');
  Object.assign(hint.style, {
    position: 'fixed', top: '12px', right: '12px', padding: '6px 10px',
    color: '#fff', background: 'rgba(0,0,0,0.5)', borderRadius: '6px',
    font: '13px monospace', pointerEvents: 'none', zIndex: 10,
  });
  document.body.appendChild(hint);
  const showHint = (loading = false) => {
    const item = (key, name, id) => (mode === id ? `<b>[${key}] ${name}${loading ? '…' : ''}</b>` : `[${key}] ${name}`);
    hint.innerHTML = `${item(1, 'Forest', 'forest')} &nbsp; ${item(2, 'City', 'city')}`;
  };

  const leafTex = canvasTexture((g) => {
    g.fillStyle = '#fff';
    g.beginPath(); g.ellipse(32, 32, 14, 28, 0, 0, Math.PI * 2); g.fill();
    g.strokeStyle = 'rgba(0,0,0,0.35)'; g.lineWidth = 2;
    g.beginPath(); g.moveTo(32, 6); g.lineTo(32, 58); g.stroke();
  });
  const leafMesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.12, 0.12),
    new THREE.MeshStandardMaterial({ map: leafTex, alphaTest: 0.5, side: THREE.DoubleSide }),
    MAX_LEAVES
  );
  leafMesh.frustumCulled = false;
  leafMesh.visible = false;
  scene.add(leafMesh);

  const leaves = Array.from({ length: MAX_LEAVES }, () => ({
    alive: false, age: 0, phase: 0,
    pos: new THREE.Vector3(), vel: new THREE.Vector3(), rot: new THREE.Euler(), spin: new THREE.Vector3(),
  }));
  const dummy = new THREE.Object3D();
  const hidden = new THREE.Matrix4().makeScale(0, 0, 0);
  for (let i = 0; i < MAX_LEAVES; i++) { leafMesh.setMatrixAt(i, hidden); leafMesh.setColorAt(i, LEAF_COLORS[0]); }
  let nextLeaf = 0;
  const rand = (a, b) => a + Math.random() * (b - a);

  function spawnLeaf(spread, tint) {
    const i = nextLeaf; nextLeaf = (nextLeaf + 1) % MAX_LEAVES;
    const L = leaves[i];
    L.alive = true; L.age = 0; L.phase = rand(0, 6.28);
    L.pos.set(rand(-spread, spread), rand(3.5, 6), rand(-spread, spread));
    L.vel.set(rand(-0.3, 0.3), -rand(0.2, 0.5), rand(-0.3, 0.3));
    L.rot.set(rand(0, 6.28), rand(0, 6.28), rand(0, 6.28));
    L.spin.set(rand(-3, 3), rand(-3, 3), rand(-3, 3));
    const color = LEAF_COLORS[Math.floor(Math.random() * LEAF_COLORS.length)].clone();
    if (tint) color.lerp(tint, 0.4);
    leafMesh.setColorAt(i, color);
    leafMesh.instanceColor.needsUpdate = true;
  }

  function onPianoKey(e) {
    if (mode !== 'forest') return;
    const midi = noteMidi(e.detail.note);
    const tint = midi >= 0 ? new THREE.Color().setHSL(((midi - 21) / 87) * 0.8, 1, 0.55) : null;
    for (let n = 0; n < LEAVES_PER_NOTE; n++) spawnLeaf(3, tint);
    hemiFlash = 1;
  }
  window.addEventListener('piano-key', onPianoKey);

  let last = performance.now();
  let ambientTimer = 0;
  leafMesh.onBeforeRender = () => {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;
    if (dt <= 0) return;

    ambientTimer += dt;
    while (ambientTimer > AMBIENT_LEAF_EVERY) { ambientTimer -= AMBIENT_LEAF_EVERY; spawnLeaf(10, null); }

    hemiFlash *= Math.exp(-dt * 3);
    if (hemi) hemi.intensity = MODES.forest.hemiIntensity + 0.5 * hemiFlash;

    for (let i = 0; i < MAX_LEAVES; i++) {
      const L = leaves[i];
      if (!L.alive) continue;
      L.age += dt;
      let scale = 1;
      L.pos.addScaledVector(L.vel, dt);
      L.pos.x += Math.sin(L.age * 3 + L.phase) * 0.4 * dt;
      L.rot.x += L.spin.x * dt; L.rot.y += L.spin.y * dt; L.rot.z += L.spin.z * dt;
      if (L.pos.y < 0) scale = Math.max(0, 1 + L.pos.y);
      if (scale === 0) { L.alive = false; leafMesh.setMatrixAt(i, hidden); continue; }
      dummy.position.copy(L.pos);
      dummy.rotation.copy(L.rot);
      dummy.scale.setScalar(scale);
      dummy.updateMatrix();
      leafMesh.setMatrixAt(i, dummy.matrix);
    }
    leafMesh.instanceMatrix.needsUpdate = true;
  };

  function loadSky() {
    if (skyLoading) return skyLoading;
    const loader = new GLTFLoader();
    loader.register(() => ({ name: 'KHR_materials_pbrSpecularGlossiness' }));
    skyLoading = loader.loadAsync('/models/skybox_autumn_forest.glb').then((gltf) => {
      let src = null;
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        src = o.material.emissiveMap || o.material.map;
        o.material = new THREE.MeshBasicMaterial({
          map: src, side: THREE.DoubleSide, fog: false, depthWrite: false, toneMapped: false,
        });
        o.renderOrder = -1;
        o.frustumCulled = false;
        o.onBeforeRender = (r, s, cam) => {
          sky.position.copy(cam.position);
          sky.updateMatrixWorld(true);
        };
      });
      if (!src) throw new Error('No panorama image found in skybox_autumn_forest.glb');

      sky = new THREE.Group();
      sky.add(gltf.scene);
      const radius = new THREE.Box3().setFromObject(gltf.scene).getSize(new THREE.Vector3()).x / 2;
      sky.scale.setScalar(SKY_RADIUS / radius);
      sky.visible = false;
      scene.add(sky);

      const pano = src.clone();
      pano.flipY = true;
      pano.mapping = THREE.EquirectangularReflectionMapping;
      pano.needsUpdate = true;

      const pmrem = new THREE.PMREMGenerator(renderer);
      skyEnvMap = pmrem.fromEquirectangular(pano).texture;
      pmrem.dispose();
    });
    return skyLoading;
  }

  function apply() {
    const m = MODES[mode];
    const forest = mode === 'forest';
    if (city) {
      city.city.visible = !forest;
      if (city.ground) city.ground.visible = !forest;
    }
    if (sky) sky.visible = forest;
      leafMesh.visible = forest;
    scene.environment = forest ? skyEnvMap : null;
    if (hemi && m.hemiSky) {
      hemi.color.copy(m.hemiSky); hemi.groundColor.copy(m.hemiGround); hemi.intensity = m.hemiIntensity;
    }
    if (scene.fog && m.fogColor) { scene.fog.color.copy(m.fogColor); scene.fog.density = m.fogDensity; }
    if (m.background) scene.background = m.background.clone();
    if (controls) controls.maxDistance = forest ? FOREST_MAX_ZOOM_OUT : Infinity;
    showHint();
  }

  function set(next) {
    if (!MODES[next] || disposed) return;
    mode = next;
    if (next === 'forest' && !sky) {
      showHint(true);
      loadSky()
        .then(() => { if (!disposed && mode === 'forest') apply(); })
        .catch((e) => { console.error('Error loading skybox:', e); mode = 'city'; apply(); });
      return;
    }
    apply();
  }

  const onKeyDown = (event) => {
    if (event.repeat) return;
    if (event.key === '1') set('forest');
    if (event.key === '2') set('city');
  };
  window.addEventListener('keydown', onKeyDown);

  set(mode);

  return {
    set,
    setCity(v) { if (disposed) return; city = v; apply(); },
    dispose() {
      disposed = true;
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('piano-key', onPianoKey);
      hint.remove();
      if (skyEnvMap) skyEnvMap.dispose();
      leafTex.dispose();
    },
  };
}

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
function noteMidi(name) {
  const m = /^([A-G]#?)(\d)$/.exec(name || '');
  return m ? NOTE_NAMES.indexOf(m[1]) + 12 * (Number(m[2]) + 1) : -1;
}
