import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { AnimationClip, VectorKeyframeTrack } from 'three';
import { makeInPlace } from '../src/motion.js';
const file=readFileSync(new URL('../public/assets/tripo_convert_15eb50cf-e3db-4627-b703-1ef3be496a4b.glb',import.meta.url));
const jsonLength=file.readUInt32LE(12);const gltf=JSON.parse(file.subarray(20,20+jsonLength).toString());const binary=file.subarray(28+jsonLength);
function values(id){const a=gltf.accessors[id],b=gltf.bufferViews[a.bufferView],n=a.count*(a.type==='VEC3'?3:1);const result=[];for(let i=0;i<n;i++)result.push(binary.readFloatLE((b.byteOffset||0)+(a.byteOffset||0)+i*4));return result;}
const clip=gltf.animations.find(a=>a.name==='run');const channel=clip.channels.find(c=>gltf.nodes[c.target.node].name==='pelvis'&&c.target.path==='translation');const sampler=clip.samplers[channel.sampler];const raw=new AnimationClip('run',-1,[new VectorKeyframeTrack('pelvis.position',values(sampler.input),values(sampler.output))]);
const source=raw.tracks[0].values;assert.ok(Math.abs(source.at(-3)-source[0])>2,'Reproduce original root-motion jump');
const corrected=makeInPlace(raw).tracks[0].values;for(let i=0;i<3;i++)assert.ok(Math.abs(corrected.at(-3+i)-corrected[i])<.00001,'Run loop has no root teleport');assert.ok(Math.abs(source.at(-3)-source[0])>2,'Original clip preserved');console.log('PASS: original run root jumps 2.76 units; in-place loop closes on all axes without modifying source.');
