'use client'
import * as THREE from 'three';
import { act, useEffect, useRef } from "react";
import {loadPiano, actuateKey} from "./pianoLoader";
import { loadScene } from "./sceneLoader";
import { createEffects } from "./effects";
import { createEnvironments } from "./environments";
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

function Three() {
  const refContainer = useRef(null);
  useEffect(() => {
    // === THREE.JS CODE START ===
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x05010a);
    scene.add(new THREE.HemisphereLight(0x8899ff, 0x220022, 0.8));
    const moon = new THREE.DirectionalLight(0xffffff, 1.0);
    moon.position.set(5, 10, 5);
    scene.add(moon);
    let city;
    loadScene(scene)
      .then((v) => { city = v; effects.setCity(v); env.setCity(v); })
      .catch((e) => console.error('Error loading city:', e));
    var camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    var renderer = new THREE.WebGLRenderer();
    renderer.setSize(window.innerWidth, window.innerHeight);
    // document.body.appendChild( renderer.domElement );
    // use ref as a mount point of the Three.js scene instead of the document.body
    refContainer.current && refContainer.current.appendChild( renderer.domElement );
    const listener = new THREE.AudioListener();
    camera.add( listener );
    //three.js stuff
    var material1 = new THREE.MeshStandardMaterial({ color: 0x3a1d0a, roughness: 0.3, metalness: 0.1 });
    var black = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 });
    var white = new THREE.MeshStandardMaterial({ color: 0xf5f5f0, roughness: 0.5 });
    var piano;
    try {
      loadPiano(scene,listener,material1,black,white).then((value) => {piano = value;});
    } catch (error) {
      console.error('Error loading GLB:', error);
    }
    camera.position.set(0, 1.6, 3.5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.8, 0);
    controls.enableDamping = true;
    // Volumetric lights, key glow, note trails, octave graying, bloom (see effects.js)
    var effects = createEffects(scene, camera, renderer, () => piano);
    // Scene switcher: 1 = autumn forest (default), 2 = city (see environments.js)
    var env = createEnvironments(scene, renderer, camera, controls);
    var animationId;
    var animate = function () {
      animationId = requestAnimationFrame(animate);
      controls.update();
      effects.render();
    };

    var movement_speed = 0.1;
    var octave = 5
    var onKeyDown = function(event) {
      if (event.repeat && !['W', 'A', 'S', 'D'].includes(event.key)) return; // holding a key shouldn't retrigger it
      console.log('Key pressed: ' + event.key);
      if (event.key == 'W') {
        camera.position.z -= movement_speed;
      }
      else if (event.key == 'A') {
        camera.position.x -= movement_speed;
      }
      else if (event.key == 'S') {
        camera.position.z += movement_speed;
      }
      else if (event.key == 'D') {
        camera.position.x += movement_speed;
      }else
      if (event.key == 'a'){
        actuateKey("A"+(octave-1),piano,listener)
      }else
      if (event.key == 'w'){
        actuateKey("A#"+(octave-1),piano,listener) 
      }else
      if (event.key == 's'){
        actuateKey("B"+(octave-1),piano,listener)
      }else
      if (event.key == 'd'){
        actuateKey("C"+(octave),piano,listener)
      }else
      if (event.key == 'r'){
        actuateKey("C#"+(octave),piano,listener) 
      }else
      if (event.key == 'f'){
        actuateKey("D"+(octave),piano,listener)
      }else
      if (event.key == 't'){
        actuateKey("D#"+(octave),piano,listener) 
      }else
      if (event.key == 'g'){
        actuateKey("E"+(octave),piano,listener) 
      }else
      if (event.key == 'h'){
        actuateKey("F"+(octave),piano,listener) 
      }else
      if (event.key == 'u'){
        actuateKey("F#"+(octave),piano,listener) 
      }else
      if (event.key == 'j'){
        actuateKey("G"+(octave),piano,listener) 
      }else
      if (event.key == 'i'){
        actuateKey("G#"+(octave),piano,listener) 
      }else
      if (event.key == 'k'){
        actuateKey("A"+(octave),piano,listener) 
      }else
      if (event.key == 'o'){
        actuateKey("A#"+(octave),piano,listener) 
      }else
      if (event.key == 'l'){
        actuateKey("B"+(octave),piano,listener) 
      }
      if (event.key == ';'){
        actuateKey("C"+(octave+1),piano,listener) 
      }
      if (event.key == "ArrowRight"){
        octave++;
        octave = octave>7? 7:octave;
        console.log(octave);
        effects.setOctave(octave);
      }
      if (event.key == "ArrowLeft"){
        octave--;
        octave = octave<1? 1:octave;
        console.log(octave);
        effects.setOctave(octave);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    //start animation loop
    animate();

    // Cleanup: React runs this effect twice in dev mode, so undo everything
    return () => {
      cancelAnimationFrame(animationId);
      document.removeEventListener('keydown', onKeyDown);
      controls.dispose();
      effects.dispose();
      env.dispose();
      renderer.dispose();
      renderer.domElement.remove();
    };

  }, []);
  return (
    <div ref={refContainer}></div>

  );
}

export default Three

//thanks https://dev.to/omher/how-to-start-using-react-and-threejs-in-a-few-minutes-2h6g