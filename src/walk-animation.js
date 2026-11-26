import { AnimationClip, AnimationMixer, Quaternion, QuaternionKeyframeTrack, Vector3, VectorKeyframeTrack } from 'three';

// Author a walking cycle for the supplied rig, which has no embedded clips.
// Sample a relaxed reference pose so the hands start at the character's sides.
export function createWalkClip(rig, referenceClip) {
  const saved = [];
  rig.traverse(b => { if (b.isBone) saved.push({ b, p: b.position.clone(), q: b.quaternion.clone(), s: b.scale.clone() }); });
  const mixer = new AnimationMixer(rig);
  mixer.clipAction(referenceClip).play(); mixer.update(.1); rig.updateMatrixWorld(true);
  const tracks = [], times = Array.from({ length: 33 }, (_, i) => i / 32 * 1.05);
  const worldX = new Vector3(1, 0, 0), delta = new Quaternion(), parent = new Quaternion();
  const gait = {
    thigh_l: t => Math.sin(t) * .36,
    thigh_r: t => -Math.sin(t) * .36,
    calf_l: t => -Math.max(0, Math.cos(t)) * .62,
    calf_r: t => -Math.max(0, -Math.cos(t)) * .62,
    foot_l: t => -Math.sin(t) * .13 + Math.max(0, Math.cos(t)) * .25,
    foot_r: t => Math.sin(t) * .13 + Math.max(0, -Math.cos(t)) * .25,
    upperarm_l: t => -Math.sin(t) * .2,
    upperarm_r: t => Math.sin(t) * .2,
    lowerarm_l: t => .12 - Math.sin(t) * .035,
    lowerarm_r: t => .12 + Math.sin(t) * .035,
  };
  for (const [name, swing] of Object.entries(gait)) {
    const bone = rig.getObjectByName(name); if (!bone) continue;
    bone.parent.getWorldQuaternion(parent).invert();
    const axis = worldX.clone().applyQuaternion(parent).normalize();
    const values = [];
    for (let i = 0; i < times.length; i++) {
      const phase = (i % 32) / 32 * Math.PI * 2;
      delta.setFromAxisAngle(axis, swing(phase)).multiply(bone.quaternion).normalize();
      values.push(...delta.toArray());
    }
    tracks.push(new QuaternionKeyframeTrack(`${name}.quaternion`, times, values));
  }
  const pelvis = rig.getObjectByName('pelvis');
  if (pelvis) {
    pelvis.parent.getWorldQuaternion(parent).invert();
    const localUp = new Vector3(0, 1, 0).applyQuaternion(parent), values = [];
    for (let i = 0; i < times.length; i++) {
      const bob = .009 * (1 - Math.cos((i % 32) / 32 * Math.PI * 4));
      values.push(...pelvis.position.clone().addScaledVector(localUp, bob).toArray());
    }
    tracks.push(new VectorKeyframeTrack('pelvis.position', times, values));
  }
  // Preserve the full relaxed pose for bones that are not part of the gait.
  for (const { b } of saved) {
    if (!gait[b.name]) tracks.push(new QuaternionKeyframeTrack(`${b.name}.quaternion`, [0,1.05], [...b.quaternion.toArray(),...b.quaternion.toArray()]));
    if (b !== pelvis) tracks.push(new VectorKeyframeTrack(`${b.name}.position`, [0,1.05], [...b.position.toArray(),...b.position.toArray()]));
  }
  mixer.stopAllAction(); mixer.uncacheRoot(rig);
  saved.forEach(({ b,p,q,s }) => { b.position.copy(p); b.quaternion.copy(q); b.scale.copy(s); });
  rig.updateMatrixWorld(true);
  return new AnimationClip('walk', 1.05, tracks);
}
