'use client'
import * as THREE from 'three';
import { act, useEffect, useRef } from "react";
import {loadPiano, actuateKey, actuated} from "./pianoLoader";
import { loadScene } from "./sceneLoader";
import { createEffects } from "./effects";
import { createEnvironments } from "./environments";
import { createMouse } from "./mouse";
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
export const sustain = {setting:"inactiveDuration", activeDuration:100, inactiveDuration:100}


const keybind = new Map();
keybind.set("KeyA",["A",-1]);
keybind.set("KeyW",["A#",-1]);
keybind.set("KeyS",["B",-1]);
keybind.set("KeyD",["C",0]);
keybind.set("KeyR",["C#",0]);
keybind.set("KeyF",["D",0]);
keybind.set("KeyT",["D#",0]);
keybind.set("KeyG",["E",0]);
keybind.set("KeyH",["F",0]);
keybind.set("KeyU",["F#",0]);
keybind.set("KeyJ",["G",0]);
keybind.set("KeyI",["G#",0]);
keybind.set("KeyK",["A",0]);
keybind.set("KeyO",["A#",0]);
keybind.set("KeyL",["B",0]);
keybind.set("Semicolon",["C",+1]);

const timer = new THREE.Timer();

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
    var bodyMat = new THREE.MeshStandardMaterial({ color: 0x3a1d0a, roughness: 0.3, metalness: 0.1 });
    var platformMat = new THREE.MeshStandardMaterial({ color: 0x8c8c8c, roughness: 1 });
    var blackMat = new THREE.MeshStandardMaterial({ color: 0x111111, roughness: 0.4 });
    var whiteMat = new THREE.MeshStandardMaterial({ color: 0xf5f5f0, roughness: 0.5 });
    var piano;
    try {
      loadPiano(scene,listener,bodyMat,blackMat,whiteMat,platformMat).then((value) => {piano = value;});
    } catch (error) {
      console.error('Error loading GLB:', error);
    }
    camera.position.set(0, 1.6, 3.5);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(0, 0.8, 0);
    controls.enableDamping = true;
    var effects = createEffects(scene, camera, renderer, () => piano);
    var env = createEnvironments(scene, renderer, camera, controls);
    var mouse = createMouse(renderer, camera, controls, () => piano, listener, effects);
    var animationId;

    var animate = function (timestamp) {
      animationId = requestAnimationFrame(animate);
      timer.update(timestamp);
      controls.update();
      effects.render();
      actuated.forEach((key,keyName) => {
        if (key.active){
          key.mesh.rotateZ(-timer.getDelta()*2);
          if (key.mesh.rotation.z<key.threshold){
            key.mesh.rotation.z = key.threshold;
          }
        }else{
          if (sustain.setting == "inactiveDuration"){
            piano.audioSrc.stop(keyName);
          }
          key.mesh.rotateZ(timer.getDelta());
          if (key.mesh.rotation.z>0){
            key.mesh.rotation.z = 0;
            actuated.delete(keyName);
          }
        }
      });
    };

    var octave = 5
    var onKeyDown = (e) => {
      if (e.key == " "){
        sustain.setting="activeDuration";
      } 
      if(e.key == "ArrowRight"){
        octave++;
        octave = octave>7? 7:octave;
        effects.setOctave(octave);
        actuated.forEach((key, keyName) => {
          key.active=false
        });
      } 
      if (e.key == "ArrowLeft"){
        octave--;
        octave = octave<1? 1:octave;
        effects.setOctave(octave);
        actuated.forEach((key, keyName) => {
          key.active=false
        });
      }
      if (keybind.has(e.code) && piano && piano.audioSrc)
        actuateKey(keybind.get(e.code)[0]+(octave+keybind.get(e.code)[1]),piano)
    };
    window.addEventListener('keydown', onKeyDown);

    var onKeyUp = (e) => {
      if (e.key == " " && piano && piano.audioSrc){
        sustain.setting="inactiveDuration";
        piano.keys.forEach((key, keyName) => {
          if(!(actuated.has(keyName) && actuated.get(keyName).active))
            piano.audioSrc.stop(keyName);
      });
      } 
      if (keybind.has(e.code) && actuated.has(keybind.get(e.code)[0]+(octave+keybind.get(e.code)[1])))
        actuated.get(keybind.get(e.code)[0]+(octave+keybind.get(e.code)[1])).active=false;
    };
    window.addEventListener('keyup', onKeyUp);

    //start animation loop
    animate();

    return () => {
      cancelAnimationFrame(animationId);
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
      controls.dispose();
      effects.dispose();
      env.dispose();
      mouse.dispose();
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