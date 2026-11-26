import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {makeInPlace} from '../src/motion.js';
globalThis.self=globalThis;
// Decode geometry and animation in Node; textures do not affect bone transforms.
globalThis.createImageBitmap=async()=>({width:1,height:1});
const bytes=readFileSync(new URL('../public/assets/tripo_convert_15eb50cf-e3db-4627-b703-1ef3be496a4b.glb',import.meta.url));
const {scene,animations}=await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
assert.equal(animations.length,12,'Use all clips embedded in the supplied model');
const mixer=new THREE.AnimationMixer(scene),pelvis=scene.getObjectByName('pelvis');
const world=()=>{scene.updateMatrixWorld(true);return pelvis.getWorldPosition(new THREE.Vector3())};
mixer.clipAction(animations.find(c=>c.name==='agree')).play();mixer.update(.1);const rest=world();mixer.stopAllAction();
for(const name of ['walk','run']){
  const raw=animations.find(c=>c.name===name),clip=makeInPlace(raw,scene);
  assert.ok(raw,'Locomotion must come from the model');
  for(let i=0;i<raw.tracks.length;i++){
    if(raw.tracks[i].name==='pelvis.position')continue;
    assert.deepEqual(clip.tracks[i].values,raw.tracks[i].values,'Preserve authored limb and joint motion');
  }
  mixer.clipAction(clip).play();mixer.update(.001);const start=world();
  assert.ok(Math.hypot(start.x-rest.x,start.z-rest.z)<.01,`${name} starts at the idle origin`);
  let previous=start,largestStep=0;
  for(let i=0;i<Math.ceil(clip.duration*4*120);i++){
    mixer.update(1/120);const next=world();largestStep=Math.max(largestStep,next.distanceTo(previous));previous=next;
  }
  assert.ok(largestStep<.025,`${name} has no root teleport over four loops`);
  mixer.stopAllAction();
  console.log(`PASS: embedded ${name}, original limb tracks, idle origin, four loops; largest root step ${largestStep.toFixed(4)}`);
}
