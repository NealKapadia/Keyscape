import * as THREE from 'three';
import { Soundfont, CacheStorage } from "smplr";

function onLoadProgress(dat){
    console.log(dat)
}

export async function loadAudio(pianoObj,listener){   
    const storage = CacheStorage();
    const context = listener.context;
    const positionalAudio = new THREE.PositionalAudio(listener);
    const input = context.createGain();
    positionalAudio.setNodeSource(input);
    positionalAudio.setRefDistance(5);
    const audioSrc = Soundfont(context,{
        instrument:"acoustic_grand_piano",
        storage,
        destination: input,
        // onLoadProgress
    });
    await audioSrc.ready;
    pianoObj.audioSrc = audioSrc;
    pianoObj.body.add(positionalAudio);
    
}