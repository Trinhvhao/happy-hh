import { Vector3 } from 'three';

const STEP = 1 / 60;
// The simulation owns position; render frames only interpolate between simulation states.
export class CharacterMotor {
  constructor(position, angle = Math.PI) {
    this.position = position.clone();
    this.previousPosition = position.clone();
    this.velocity = new Vector3();
    this.angle = this.previousAngle = angle;
    this.accumulator = 0;
    this.renderPosition = position.clone();
    this.renderAngle = angle;
  }
  stop() { this.velocity.set(0, 0, 0); }
  advance(elapsed, direction, speed, valid) {
    this.accumulator += Math.min(elapsed, .1);
    while (this.accumulator + 1e-9 >= STEP) {
      this.previousPosition.copy(this.position);
      this.previousAngle = this.angle;
      const moving = direction.lengthSq() > 0;
      const blend = 1 - Math.exp(-(moving ? 9 : 14) * STEP);
      this.velocity.x += (direction.x * speed - this.velocity.x) * blend;
      this.velocity.z += (direction.z * speed - this.velocity.z) * blend;
      if (this.velocity.length() < .02) this.stop();
      const x = this.position.x + this.velocity.x * STEP;
      const z = this.position.z + this.velocity.z * STEP;
      if (valid(x, this.position.z)) this.position.x = x; else this.velocity.x = 0;
      if (valid(this.position.x, z)) this.position.z = z; else this.velocity.z = 0;
      if (this.velocity.lengthSq() > .001) {
        const wanted = Math.atan2(this.velocity.x, this.velocity.z);
        const shortest = Math.atan2(Math.sin(wanted - this.angle), Math.cos(wanted - this.angle));
        this.angle += shortest * (1 - Math.exp(-12 * STEP));
      }
      this.accumulator -= STEP;
    }
    const alpha = Math.max(0, this.accumulator / STEP);
    this.renderPosition.lerpVectors(this.previousPosition, this.position, alpha);
    this.renderAngle = this.previousAngle + (this.angle - this.previousAngle) * alpha;
  }
}
