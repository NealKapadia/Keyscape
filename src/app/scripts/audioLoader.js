import * as THREE from 'three';

const toneMap = new Map();
toneMap.set("A",900);
toneMap.set("A#",1000);
toneMap.set("B",1100);
toneMap.set("C",0);
toneMap.set("C#",100);
toneMap.set("D",200);
toneMap.set("D#",300);
toneMap.set("E",400);
toneMap.set("F",500);
toneMap.set("F#",600);
toneMap.set("G",700);
toneMap.set("G#",800);

export function loadAudio(keys){
    const audioLoader = new THREE.AudioLoader();
    audioLoader.load( 'piano-c5.mp3', function( buffer ) {
        keys.forEach((keyPair, keyName) => {
            keyPair[1].setBuffer( buffer );
	        keyPair[1].setLoop( false );
	        keyPair[1].setVolume( 0.5 );
            let detune = (toneMap.get(keyName.substring(0,keyName.length-1)))+1200*(parseInt(keyName.substring(keyName.length-1))-5);
            keyPair[1].setDetune(detune);
        });
    });
}