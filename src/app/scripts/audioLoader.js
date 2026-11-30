import * as THREE from 'three';
import { Soundfont, CacheStorage } from "smplr";

function onLoadProgress(dat){
    console.log(dat)
}

export async function loadAudio(pianoObj,listener){   
    const storage = CacheStorage();
    const context = listener.context;
    const audioSrc = Soundfont(context,{
        instrument:"acoustic_grand_piano",
        storage,
        // onLoadProgress
    });
    audioSrc.ready.then(() => {
        pianoObj.audioSrc = audioSrc;
        const positionalAudio = new THREE.PositionalAudio(listener);
        positionalAudio.setNodeSource(audioSrc.output);
        positionalAudio.setRefDistance(5);
        pianoObj.body.add(positionalAudio);
        // console.log(pianoObj, audioSrc, context);
    })
    
}