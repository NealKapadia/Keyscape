import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const CITY_WIDTH = 60;   
const CITY_GAP = 4;     

export async function loadScene(scene) {
  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(400, 400),
    new THREE.MeshStandardMaterial({ color: 0x0b0b14, roughness: 0.6, metalness: 0.2 })
  );
  ground.rotation.x = -Math.PI / 2;
  ground.position.y = -0.01;
  scene.add(ground);

  const loader = new GLTFLoader();
  const { scene: city } = await loader.loadAsync('/models/cyberpunk-city.glb');

  const box = new THREE.Box3().setFromObject(city);
  const size = box.getSize(new THREE.Vector3());
  city.scale.setScalar(CITY_WIDTH / Math.max(size.x, size.z));
  box.setFromObject(city);
  const center = box.getCenter(new THREE.Vector3());
  city.position.set(-center.x, -box.min.y, -box.max.z - CITY_GAP);

  const neonMats = [];
  city.traverse((o) => {
    if (o.isMesh && o.material.emissive && o.material.emissive.getHex() !== 0) {
      o.material.userData.baseEmissive = o.material.emissive.clone();
      neonMats.push(o.material);
    }
  });

  scene.add(city);
  return { city, neonMats, ground };
}
