import { Vector3, Quaternion } from 'three';

// Convert travelling clips to in-place loops while preserving the authored gait.
export function makeInPlace(clip, rig) {
  const result = clip.clone();
  for (const track of result.tracks) {
    if (!/pelvis\.position$/.test(track.name)) continue;
    const bone = rig?.getObjectByName('pelvis');
    rig?.updateMatrixWorld(true);
    const parentRotation = bone?.parent?.getWorldQuaternion(new Quaternion());
    const last = track.values.length - 3;
    for (let axis = 0; axis < 3; axis++) {
      const start = track.values[axis];
      // This rig uses local Z as world up. Never assume local Y is vertical.
      const axisDirection = new Vector3().setComponent(axis, 1);
      if (parentRotation) axisDirection.applyQuaternion(parentRotation);
      const originOffset = bone && Math.abs(axisDirection.y) < .5
        ? start - bone.position.getComponent(axis) : 0;
      const drift = track.values[last + axis] - start;
      for (let i = 0; i < track.times.length; i++) {
        const progress = (track.times[i] - track.times[0]) / (track.times.at(-1) - track.times[0]);
        track.values[i * 3 + axis] -= originOffset + drift * progress;
      }
    }
  }
  return result;
}
