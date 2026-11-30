'use client'
import * as THREE from 'three';
import { act, useEffect, useRef } from "react";
import {loadPiano, actuateKey} from "./pianoLoader";

function Three() {
  const refContainer = useRef(null);
  useEffect(() => {
    // === THREE.JS CODE START ===
    var scene = new THREE.Scene();
    var camera = new THREE.PerspectiveCamera(75, window.innerWidth / window.innerHeight, 0.1, 1000);
    var renderer = new THREE.WebGLRenderer();
    renderer.setSize(window.innerWidth, window.innerHeight);
    // document.body.appendChild( renderer.domElement );
    // use ref as a mount point of the Three.js scene instead of the document.body
    refContainer.current && refContainer.current.appendChild( renderer.domElement );
    const listener = new THREE.AudioListener();
    camera.add( listener );
    //three.js stuff
    var material1 = new THREE.MeshBasicMaterial({ color: 0x964B00 });
    var black = new THREE.MeshBasicMaterial({ color: 0x000000 });
    var white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var piano;
    try {
      piano = loadPiano(scene,listener,material1,black,white);
    } catch (error) {
      console.error('Error loading GLB:', error);
    }
    camera.position.z = 5;
    var animate = function () {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };

    var movement_speed = 0.1;
    document.addEventListener('keydown', function(event) {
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
        actuateKey("A4",piano.keys)
      }else
      if (event.key == 'w'){
        actuateKey("A#4",piano.keys) 
      }else
      if (event.key == 's'){
        actuateKey("B4",piano.keys)
      }else
      if (event.key == 'd'){
        actuateKey("C5",piano.keys)
      }else
      if (event.key == 'r'){
        actuateKey("C#5",piano.keys) 
      }else
      if (event.key == 'f'){
        actuateKey("D5",piano.keys)
      }else
      if (event.key == 't'){
        actuateKey("D#5",piano.keys) 
      }else
      if (event.key == 'g'){
        actuateKey("E5",piano.keys) 
      }else
      if (event.key == 'h'){
        actuateKey("F5",piano.keys) 
      }else
      if (event.key == 'u'){
        actuateKey("F#5",piano.keys) 
      }else
      if (event.key == 'j'){
        actuateKey("G5",piano.keys) 
      }else
      if (event.key == 'i'){
        actuateKey("G#5",piano.keys) 
      }else
      if (event.key == 'k'){
        actuateKey("A5",piano.keys) 
      }else
      if (event.key == 'o'){
        actuateKey("A#5",piano.keys) 
      }else
      if (event.key == 'l'){
        actuateKey("B5",piano.keys) 
      }
    });
    //start animation loop
    animate();

  }, []);
  return (
    <div ref={refContainer}></div>

  );
}

export default Three

//thanks https://dev.to/omher/how-to-start-using-react-and-threejs-in-a-few-minutes-2h6g