import * as THREE from 'three';
import { actuateKey, actuated } from './pianoLoader';

export function createMouse(renderer, camera, controls, getPiano, listener, effects) {
  const el = renderer.domElement;
  const raycaster = new THREE.Raycaster();
  const ndc = new THREE.Vector2();
  const active = new Map();
  let targets = null;

  function keyAt(e) {
    const piano = getPiano();
    if (!piano || !piano.body || piano.keys.size === 0) return null;
    if (!targets) targets = [piano.body, ...piano.keys.values()];
    const r = el.getBoundingClientRect();
    ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hit = raycaster.intersectObjects(targets, false)[0];
    return hit && hit.object !== piano.body && hit.object !== piano.platform ? hit.object.name : null;
  }

  function play(name) {
    const piano = getPiano();
    if (!piano || !piano.audioSrc) return;
    actuateKey(name, piano, 'mouse');
  }

  function release(name) {
    if (actuated.has(name)) actuated.get(name).active = false;
  }

  function hover(name) {
    effects.setHover(name);
    el.style.cursor = name ? 'pointer' : '';
  }

  function onDown(e) {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    const name = keyAt(e);
    if (!name) return;
    if (listener.context.state !== 'running') listener.context.resume();
    controls.enabled = false;
    el.setPointerCapture(e.pointerId);
    active.set(e.pointerId, name);
    play(name);
    e.preventDefault();
  }

  function onMove(e) {
    const name = keyAt(e);
    if (active.has(e.pointerId) && name && name !== active.get(e.pointerId)) {
      release(active.get(e.pointerId));
      active.set(e.pointerId, name);
      play(name);
    }
    if (e.pointerType === 'mouse') hover(name);
  }

  function onUp(e) {
    if (!active.has(e.pointerId)) return;
    release(active.get(e.pointerId));
    active.delete(e.pointerId);
    if (el.hasPointerCapture(e.pointerId)) el.releasePointerCapture(e.pointerId);
    if (active.size === 0) controls.enabled = true;
    if (e.pointerType !== 'mouse') hover(null);
  }

  function onLeave(e) {
    if (e.pointerType === 'mouse' && !active.has(e.pointerId)) hover(null);
  }

  el.addEventListener('pointerdown', onDown, { capture: true });
  el.addEventListener('pointermove', onMove);
  el.addEventListener('pointerup', onUp);
  el.addEventListener('pointercancel', onUp);
  el.addEventListener('pointerleave', onLeave);

  return {
    dispose() {
      el.removeEventListener('pointerdown', onDown, { capture: true });
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerup', onUp);
      el.removeEventListener('pointercancel', onUp);
      el.removeEventListener('pointerleave', onLeave);
    },
  };
}
