'use client'

import * as THREE from 'three';

import { useEffect, useRef } from "react";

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
    var geometry = new THREE.BoxGeometry(1, 1, 1);
    var material = new THREE.MeshBasicMaterial({ color: 0x00ff00 });
    var cube = new THREE.Mesh(geometry, material);
    scene.add(cube);
    camera.position.z = 5;
    var animate = function () {
      requestAnimationFrame(animate);
      cube.rotation.x += 0.01;
      cube.rotation.y += 0.01;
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