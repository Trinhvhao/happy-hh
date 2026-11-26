import assert from 'node:assert/strict';
import { Vector3 } from 'three';
import { CharacterMotor } from '../src/character-motor.js';
const free=()=>true;
function simulate(fps){const m=new CharacterMotor(new Vector3());for(let i=0;i<fps*3;i++)m.advance(1/fps,new Vector3(0,0,-1),4.5,free);return m;}
const reference=simulate(60);
for(const fps of [15,30,120,144]){const motor=simulate(fps);assert.ok(reference.position.distanceTo(motor.position)<1e-6,`Consistent distance at ${fps} FPS`);}
const m=new CharacterMotor(new Vector3());let previous=m.renderPosition.clone();
for(let i=0;i<600;i++){const dt=[1/144,1/30,1/60,1/90][i%4];m.advance(dt,new Vector3(0,0,-1),4.5,free);const step=m.renderPosition.distanceTo(previous);assert.ok(step<=4.5*dt+.001,'Continuous rendered movement under changing frame intervals');previous.copy(m.renderPosition);}
for(let i=0;i<120;i++)m.advance(1/60,new Vector3(),4.5,free);assert.equal(m.velocity.length(),0);
const blocked=new CharacterMotor(new Vector3());for(let i=0;i<120;i++)blocked.advance(1/60,new Vector3(0,0,-1),4.5,(x,z)=>z>=-1);assert.ok(blocked.position.z>=-1,'No tunnelling through stage collision');
console.log('PASS: same distance at 15/30/60/120/144 FPS, bounded render steps at variable frame times, stopping, collision.');
