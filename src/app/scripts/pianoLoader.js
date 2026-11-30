import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {loadAudio} from "./audioLoader";

export function loadPiano(scene, listener, pianoMat,blackKeyMat,whiteKeyMat)
{
    let keys = new Map();
    let piano;
    let body;
    const gltfLoader = new GLTFLoader();
    gltfLoader.load("/Piano.glb", (gltf) => {
    piano = gltf.scene;
    piano.traverse( function (child) {
      if (child.isMesh) 
      {
        if (child.name == "PianoBody"){
            child.material = pianoMat;
            body = child;
        } else {
          if(child.name.includes("#")){
            child.material = blackKeyMat;
          } else {
            child.material = whiteKeyMat;
          }
          let keySound = new THREE.Audio( listener );
          keys.set(child.name,[child,keySound]);
      }
    }
    });
    piano.rotateY(-Math.PI / 2);
    scene.add( piano );
  });
  loadAudio(keys);
  return {"scene":piano,"body":body,"keys":keys};
}

export function actuateKey(keyName, keys){
  keys.get(keyName)[0].rotateZ(-Math.PI/6)
  keys.get(keyName)[1].stop();
  keys.get(keyName)[1].play();
  console.log(keyName,keys.get(keyName)[1].detune);
}