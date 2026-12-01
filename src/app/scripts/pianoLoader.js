import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {loadAudio} from "./audioLoader";
export const actuated = new Map();
import { toCreasedNormals } from 'three/addons/utils/BufferGeometryUtils.js';
import { platform } from 'os';

// Example: crease angle of 40 degrees
const creaseAngle = THREE.MathUtils.degToRad(50);

export async function loadPiano(scene, listener, pianoMat,blackKeyMat,whiteKeyMat, platformMat)
{
    const pianoObj = {"scene":null,"body":null,"keys":new Map(), "audioSrc":null}
    const gltfLoader = new GLTFLoader();
    await gltfLoader.load("/models/Piano.glb", (gltf) => {
    pianoObj.scene = gltf.scene;
    pianoObj.scene.traverse( function (child) {
      if (child.isMesh) 
      {
        if (child.name == "PianoBody"){
            child.geometry = toCreasedNormals(child.geometry, creaseAngle);
            child.material = pianoMat;
            pianoObj.body = child;
        } else if(child.name == "Platform") {
            child.geometry = toCreasedNormals(child.geometry, creaseAngle);
            child.material = platformMat;
            // child.rotation.y = Math.PI;
            // child.rotation.x = Math.PI/2;
            pianoObj.platform = child;
        } else{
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
    const box = new THREE.Box3().setFromObject(pianoObj.scene);
    const center = box.getCenter(new THREE.Vector3());
    pianoObj.scene.position.set(-center.x, -box.min.y, -center.z);
    scene.add( pianoObj.scene );
  });
    return pianoObj;
}

export function actuateKey(keyName, piano, source = 'keyboard'){
  if (actuated.has(keyName)&&actuated.get(keyName).active)
    return
  window.dispatchEvent(new CustomEvent('piano-key', { detail: { note: keyName, source } }));
  actuated.set(keyName,{mesh:piano.keys.get(keyName),threshold:-Math.PI/26, active:true});
  piano.audioSrc.stop(keyName);
  piano.audioSrc.start({ note: keyName, duration: 100, volume: 127, velocity:100});
}