import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import {loadAudio} from "./audioLoader";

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
    scene.add( pianoObj.scene );
  });
    return pianoObj;
}

export function actuateKey(keyName, piano, listener){
  console.log(piano);
  piano.keys.get(keyName).rotateZ(-Math.PI/6)
  piano.audioSrc.stop(keyName);
  piano.audioSrc.start({ note: keyName, duration: 0.4, velocity:80});
}