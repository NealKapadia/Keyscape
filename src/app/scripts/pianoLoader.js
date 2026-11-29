import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
export function loadPiano(scene, pianoMat,blackKeyMat,whiteKeyMat)
{
    let piano;
    const gltfLoader = new GLTFLoader();
    gltfLoader.load("/Piano.glb", (gltf) => {
    piano = gltf.scene;
    let body;
    let keys = [];
    piano.traverse( function (child) {
      if (child.isMesh) 
      {
        if (child.name == "PianoBody"){
            child.material = pianoMat;
            body = child;
        } else if(child.name.includes("#")){
            child.material = blackKeyMat;
            keys.push(child);
        } else {
            child.material = whiteKeyMat;
            keys.push(child);
      }
    }
    });
    piano.rotateY(-Math.PI / 2);
    scene.add( piano );
  });
  return [piano,body,keys];
}
