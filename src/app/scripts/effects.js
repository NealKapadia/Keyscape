import * as THREE from 'three';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { ShaderPass } from 'three/addons/postprocessing/ShaderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';
import { actuated } from './pianoLoader';

const FOG_DENSITY = 0.018;
const BLOOM = { strength: 0.7, radius: 0.4, threshold: 1.0 };
const HOVER_GLOW = 0.35;
const HOVER_COLOR = new THREE.Color(0x9fd8ff);
const KEY_GLOW = 4;
const NEON_BASE = 2, NEON_FLASH = 4;
const TRAIL_SPEED = 1.2;
const TRAIL_LIFE = 2.5;
const TRAIL_DECAY = 0.9;
const GRAY_WHITE = new THREE.Color(0x5a5a5a);
const GRAY_BLACK = new THREE.Color(0x3a3a3a);

const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
export function noteToMidi(name) {
  const m = /^([A-G]#?)(\d)$/.exec(name);
  return m ? NOTE_NAMES.indexOf(m[1]) + 12 * (Number(m[2]) + 1) : -1;
}
function noteColor(midi) {
  return new THREE.Color().setHSL(((midi - 21) / 87) * 0.8, 1, 0.55);
}

async function loadShader(file) {
  const res = await fetch(`/glsl/${file}`);
  if (!res.ok) throw new Error(`Could not load /glsl/${file}`);
  return res.text();
}

export function createEffects(scene, camera, renderer, getPiano) {
  let disposed = false;
  let ready = false;
  let octave = 5;
  let showAll = false;
  let hovered = null;
  let last = performance.now();

  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  scene.fog = new THREE.FogExp2(0x05010a, FOG_DENSITY);

  let keysReady = false;
  const keyFx = new Map();

  function initKeys(piano) {
    for (const [name, mesh] of piano.keys) {
      mesh.material = mesh.material.clone();
      keyFx.set(name, {
        mesh, base: mesh.material.color.clone(), black: name.includes('#'),
        midi: noteToMidi(name), glow: 0, color: new THREE.Color(),
      });
    }
    keysReady = true;
    applyOctave();
  }

  function applyOctave() {
    const lo = noteToMidi('A' + (octave - 1));
    const hi = noteToMidi('C' + (octave + 1));
    for (const k of keyFx.values()) {
      const inRange = showAll || (k.midi >= lo && k.midi <= hi);
      k.mesh.material.color.copy(inRange ? k.base : (k.black ? GRAY_BLACK : GRAY_WHITE));
    }
  }

  let neon = [];
  let neonFlash = 0;
  const neonColor = new THREE.Color();

  const trailScene = new THREE.Scene();
  const trailGeo = new THREE.BoxGeometry(1, 1, 1);
  trailGeo.translate(0, 0.5, 0);
  const trails = [];

  function spawnTrail(k, color, note) {
    const box = new THREE.Box3().setFromObject(k.mesh);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const mat = new THREE.MeshBasicMaterial({
      color: color.clone().multiplyScalar(3), transparent: true,
      blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const mesh = new THREE.Mesh(trailGeo, mat);
    const w = size.x * 0.8;
    mesh.position.set(center.x, box.max.y, center.z);
    mesh.scale.set(w, 0.001, w);
    trailScene.add(mesh);
    trails.push({ mesh, note, held: true, height: 0, rise: 0, fade: 0, baseY: box.max.y });
  }

  function onPianoKey(e) {
    const note = e.detail.note;
    const midi = noteToMidi(note);
    if (midi < 0) return;
    const fromMouse = e.detail.source === 'mouse';
    if (fromMouse !== showAll) { showAll = fromMouse; if (keysReady) applyOctave(); }
    const color = noteColor(midi);
    const k = keyFx.get(note);
    if (k) { k.glow = 1; k.color.copy(color); spawnTrail(k, color, note); }
    neonFlash = 1; neonColor.copy(color);
  }
  window.addEventListener('piano-key', onPianoKey);

  const buf = renderer.getDrawingBufferSize(new THREE.Vector2());
  const rtOpts = { type: THREE.HalfFloatType };
  const trailRT = new THREE.WebGLRenderTarget(buf.x, buf.y, rtOpts);
  let accumA = new THREE.WebGLRenderTarget(buf.x, buf.y, rtOpts);
  let accumB = new THREE.WebGLRenderTarget(buf.x, buf.y, rtOpts);
  let feedback = null, composer = null, compositePass = null;

  Promise.all([
    'fullscreen.vs.glsl', 'trail_feedback.fs.glsl', 'trail_composite.fs.glsl',
  ].map(loadShader))
    .then(([quadVS, feedbackFS, compositeFS]) => {
      if (disposed) return;

      feedback = new FullScreenQuad(new THREE.ShaderMaterial({
        uniforms: { tPrev: { value: null }, tCurrent: { value: null }, decay: { value: TRAIL_DECAY } },
        vertexShader: quadVS, fragmentShader: feedbackFS, depthTest: false, depthWrite: false,
      }));

      composer = new EffectComposer(renderer);
      composer.addPass(new RenderPass(scene, camera));
      compositePass = new ShaderPass({
        uniforms: { tDiffuse: { value: null }, tTrails: { value: null }, strength: { value: 1.0 } },
        vertexShader: quadVS, fragmentShader: compositeFS,
      });
      composer.addPass(new UnrealBloomPass(
        new THREE.Vector2(window.innerWidth, window.innerHeight), BLOOM.strength, BLOOM.radius, BLOOM.threshold));
      composer.addPass(compositePass);
      composer.addPass(new OutputPass());
      ready = true;
    })
    .catch((e) => console.error('Effects failed to load, using plain rendering:', e));

  function update(dt) {
    for (const k of keyFx.values()) {
      k.glow = k.glow > 0.001 ? k.glow * Math.exp(-dt * 4) : 0;
      const m = k.mesh.material;
      const hover = k === hovered ? HOVER_GLOW : 0;
      if (k.glow > 0) {
        m.emissive.copy(k.color);
        m.emissiveIntensity = KEY_GLOW * k.glow + hover;
      } else if (hover) {
        m.emissive.copy(HOVER_COLOR);
        m.emissiveIntensity = hover;
      } else {
        m.emissive.setRGB(0, 0, 0);
      }
    }

    neonFlash *= Math.exp(-dt * 3);
    for (const m of neon) {
      m.emissive.copy(m.userData.baseEmissive).lerp(neonColor, neonFlash * 0.6);
      m.emissiveIntensity = NEON_BASE + NEON_FLASH * neonFlash;
    }

    for (let i = trails.length - 1; i >= 0; i--) {
      const t = trails[i];
      if (t.held && !(actuated.has(t.note) && actuated.get(t.note).active)) t.held = false;
      if (t.held) {
        t.height += TRAIL_SPEED * dt;
      } else {
        t.rise += TRAIL_SPEED * dt;
        t.fade += dt;
      }
      t.mesh.scale.y = Math.max(t.height, 0.001);
      t.mesh.position.y = t.baseY + t.rise;
      t.mesh.material.opacity = 1 - t.fade / TRAIL_LIFE;
      if (t.fade >= TRAIL_LIFE) {
        trailScene.remove(t.mesh);
        t.mesh.material.dispose();
        trails.splice(i, 1);
      }
    }
  }

  function render() {
    const now = performance.now();
    const dt = Math.min((now - last) / 1000, 0.1);
    last = now;

    const piano = getPiano();
    if (!keysReady && piano && piano.keys.size > 0) initKeys(piano);
    update(dt);

    if (!ready) { renderer.render(scene, camera); return; }

    renderer.setRenderTarget(trailRT);
    renderer.setClearColor(0x000000, 0);
    renderer.clear();
    renderer.render(trailScene, camera);

    feedback.material.uniforms.tPrev.value = accumA.texture;
    feedback.material.uniforms.tCurrent.value = trailRT.texture;
    renderer.setRenderTarget(accumB);
    feedback.render(renderer);
    [accumA, accumB] = [accumB, accumA];
    renderer.setRenderTarget(null);

    compositePass.uniforms.tTrails.value = accumA.texture;
    composer.render(dt);
  }

  function onResize() {
    const w = window.innerWidth, h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h);
    const b = renderer.getDrawingBufferSize(new THREE.Vector2());
    trailRT.setSize(b.x, b.y);
    accumA.setSize(b.x, b.y);
    accumB.setSize(b.x, b.y);
    if (composer) composer.setSize(w, h);
  }
  window.addEventListener('resize', onResize);

  return {
    render,
    setOctave(o) { octave = o; showAll = false; if (keysReady) applyOctave(); },
    setHover(name) { hovered = name ? keyFx.get(name) || null : null; },
    setCity(city) {
      if (disposed || !city) return;
      neon = city.neonMats;
    },
    dispose() {
      disposed = true;
      window.removeEventListener('piano-key', onPianoKey);
      window.removeEventListener('resize', onResize);
      trailRT.dispose(); accumA.dispose(); accumB.dispose();
      if (feedback) feedback.dispose();
      if (composer) composer.dispose();
      trailGeo.dispose();
    },
  };
}
