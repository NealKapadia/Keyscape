'use client'

import * as THREE from 'three';
import { useEffect, useRef } from "react";
import {loadPiano} from "./pianoLoader";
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

    //three.js stuff
    var material1 = new THREE.MeshBasicMaterial({ color: 0x964B00 });
    var black = new THREE.MeshBasicMaterial({ color: 0x000000 });
    var white = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var piano;
    try {
      piano = loadPiano(scene,material1,black,white);
    } catch (error) {
      console.error('Error loading GLB:', error);
    }
    camera.position.z = 5;
    var animate = function () {
      requestAnimationFrame(animate);
      renderer.render(scene, camera);
    };

    var movement_speed = 2;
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