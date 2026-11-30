import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {loadAudio} from "./audioLoader";
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));


export async function loadPiano(scene, listener, pianoMat,blackKeyMat,whiteKeyMat)
{
    const pianoObj = {"scene":null,"body":null,"keys":new Map(), "audioSrc":null}
    const gltfLoader = new GLTFLoader();
    await gltfLoader.load("/Piano.glb", (gltf) => {
    pianoObj.scene = gltf.scene;
    pianoObj.scene.traverse( function (child) {
      if (child.isMesh) 
      {
        if (child.name == "PianoBody"){
            child.material = pianoMat;
            pianoObj.body = child;
        } else {
          if(child.name.includes("#")){
            child.material = blackKeyMat;
          } else {
            child.material = whiteKeyMat;
          }
          pianoObj.keys.set(child.name,child);
      }
    }
    });
    loadAudio(pianoObj,listener);
    pianoObj.scene.rotateY(-Math.PI / 2);
    // Stand the piano on the ground at the origin, in front of the city
    const box = new THREE.Box3().setFromObject(pianoObj.scene);
    const center = box.getCenter(new THREE.Vector3());
    pianoObj.scene.position.set(-center.x, -box.min.y, -center.z);
    scene.add( pianoObj.scene );
  });
    return pianoObj;
}

export function actuateKey(keyName, piano, listener){
  console.log(piano);
  window.dispatchEvent(new CustomEvent('piano-key', { detail: { note: keyName } })); // effects.js listens for this
  piano.keys.get(keyName).rotateZ(-Math.PI/26)
  realign(piano.keys.get(keyName));
  piano.audioSrc.stop(keyName);
  piano.audioSrc.start({ note: keyName, duration: 0.4, volume: 127, velocity:100});
}

async function realign(key){
  await wait(500); 
  key.rotateZ(Math.PI/26)
}