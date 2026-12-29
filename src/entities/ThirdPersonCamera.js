import * as THREE from 'three';

export class ThirdPersonCamera {
  constructor(camera, target) {
    this.camera = camera;
    this.target = target;
    this.yaw = Math.PI;
    this.pitch = 0.25;
    this.distance = 5.6;
    this.minPitch = -0.12;
    this.maxPitch = 0.95;
    this.sensitivity = 0.0024;
    this.invertY = false;
    this.currentPos = new THREE.Vector3();
    this.lookAtPos = new THREE.Vector3();
    this.shakeTime = 0;
    this.shakeIntensity = 0;
    this.cinematicMode = false;
    this.cinematicPos = new THREE.Vector3();
    this.cinematicLookAt = new THREE.Vector3();
    this._pivot = new THREE.Vector3();
    this._desired = new THREE.Vector3();
    this._dir = new THREE.Vector3();
    this._hit = new THREE.Vector3();
    this._ray = new THREE.Ray();
    this._toEnemy = new THREE.Vector3();
  }

  setSensitivity(mult) {
    this.sensitivity = 0.0024 * mult;
  }

  setInvertY(invert) {
    this.invertY = Boolean(invert);
  }

  triggerShake(intensity = 0.25, duration = 0.18) {
    this.shakeIntensity = Math.max(this.shakeIntensity, intensity);
    this.shakeTime = Math.max(this.shakeTime, duration);
  }

  setCinematic(active, pos = null, lookAt = null) {
    this.cinematicMode = active;
    if (pos) this.cinematicPos.copy(pos);
    if (lookAt) this.cinematicLookAt.copy(lookAt);
  }

  update(dt, input, colliders = [], lockOnTarget = null) {
    if (this.cinematicMode) {
      this.currentPos.lerp(this.cinematicPos, Math.min(1, dt * 3));
      this.lookAtPos.lerp(this.cinematicLookAt, Math.min(1, dt * 3));
      this.camera.position.copy(this.currentPos);
      this.camera.lookAt(this.lookAtPos);
      return;
    }

    const { dx, dy } = input.consumeMouseDelta();
    this.yaw -= dx * this.sensitivity;
    const dySigned = this.invertY ? -dy : dy;
    this.pitch = Math.max(this.minPitch, Math.min(this.maxPitch, this.pitch + dySigned * this.sensitivity));

    if (lockOnTarget && lockOnTarget.alive) {
      const toEnemy = this._toEnemy.subVectors(lockOnTarget.position, this.target.position);
      const desiredYaw = Math.atan2(-toEnemy.x, -toEnemy.z);
      let diff = desiredYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * (1 - Math.exp(-6 * dt));
    }

    const pivot = this._pivot.set(
      this.target.position.x,
      this.target.position.y + (this.target.isCrouching ? 1.05 : 1.45),
      this.target.position.z
    );

    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertDist = Math.sin(this.pitch) * this.distance;

    const desiredPos = this._desired.set(
      pivot.x + Math.sin(this.yaw) * horizDist,
      pivot.y + vertDist,
      pivot.z + Math.cos(this.yaw) * horizDist
    );

    const dir = this._dir.subVectors(desiredPos, pivot);
    const maxLen = dir.length();
    dir.normalize();
    const ray = this._ray.set(pivot, dir);
    const hitPoint = this._hit;
    let closest = maxLen;

    for (const box of colliders) {
      if (ray.intersectBox(box, hitPoint)) {
        const d = pivot.distanceTo(hitPoint) - 0.35;
        if (d > 0.8 && d < closest) {
          closest = d;
        }
      }
    }

    const finalDesired = desiredPos.copy(pivot).addScaledVector(dir, closest);
    const minCamY = this.target.position.y + 0.72;
    if (finalDesired.y < minCamY) {
      finalDesired.y = minCamY;
    }

    if (this.currentPos.lengthSq() === 0) {
      this.currentPos.copy(finalDesired);
    } else {
      this.currentPos.lerp(finalDesired, 1 - Math.exp(-14 * dt));
    }
    if (this.currentPos.y < minCamY) {
      this.currentPos.y = minCamY;
    }

    this.lookAtPos.lerp(pivot, 1 - Math.exp(-18 * dt));
    this.camera.position.copy(this.currentPos);
    if (this.camera.position.y < minCamY) {
      this.camera.position.y = minCamY;
    }

    if (this.shakeTime > 0) {
      this.shakeTime -= dt;
      this.camera.position.x += (Math.random() - 0.5) * this.shakeIntensity;
      this.camera.position.y += (Math.random() - 0.5) * this.shakeIntensity;
      if (this.shakeTime <= 0) this.shakeIntensity = 0;
    }

    this.camera.lookAt(this.lookAtPos);
  }
}
