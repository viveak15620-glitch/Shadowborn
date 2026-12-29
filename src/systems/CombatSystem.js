import * as THREE from 'three';
import { disposeObject3D } from '../core/dispose.js';

export class CombatSystem {
  constructor(scene, audio, cameraCtrl) {
    this.scene = scene;
    this.audio = audio;
    this.cameraCtrl = cameraCtrl;
    this.shurikens = [];
    this.lockOnTarget = null;
  }

  clear() {
    for (const s of this.shurikens) {
      this.scene.remove(s.mesh);
      disposeObject3D(s.mesh);
    }
    this.shurikens = [];
    this.lockOnTarget = null;
  }

  toggleLockOn(ren, enemies) {
    if (this.lockOnTarget && this.lockOnTarget.alive) {
      this.lockOnTarget = null;
      return null;
    }
    let best = null;
    let bestDist = 18;
    for (const e of enemies) {
      if (!e.alive) continue;
      const d = e.position.distanceTo(ren.position);
      if (d < bestDist) {
        best = e;
        bestDist = d;
      }
    }
    this.lockOnTarget = best;
    return best;
  }

  throwShuriken(ren) {
    if (ren.shurikens <= 0 || !ren.canAct()) return false;
    ren.shurikens -= 1;
    this.audio.playShuriken();

    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.9, roughness: 0.2 })
    );
    mesh.scale.set(1.4, 0.2, 1.4);
    const origin = ren.position.clone().add(new THREE.Vector3(0, 1.35, 0));
    mesh.position.copy(origin);

    let dir = ren.getForwardVector();
    if (this.lockOnTarget && this.lockOnTarget.alive) {
      dir = new THREE.Vector3()
        .subVectors(this.lockOnTarget.position.clone().add(new THREE.Vector3(0, 1.1, 0)), origin)
        .normalize();
    }

    this.scene.add(mesh);
    this.shurikens.push({ mesh, velocity: dir.multiplyScalar(28), life: 1.6 });
    return true;
  }

  useSmokeBomb(ren, enemyManager) {
    if (!ren.hasAbility('smoke')) return false;
    if (ren.smokeBombs <= 0) return false;
    ren.smokeBombs -= 1;
    this.audio.playSmokeBomb();
    enemyManager.addSmokeCloud(ren.position);
    for (const e of enemyManager.enemies) {
      if (e.alive && e.position.distanceTo(ren.position) < 5.5) {
        e.blindTimer = 3.5;
      }
    }
    return true;
  }

  update(dt, input, ren, enemyManager, onEnemyKilled) {
    if (this.lockOnTarget && !this.lockOnTarget.alive) {
      this.lockOnTarget = null;
    }

    if (input.wasKeyPressed('Tab')) {
      this.toggleLockOn(ren, enemyManager.enemies);
    }

    if (input.wasMousePressed(0)) {
      ren.startLightAttack();
    }

    if (input.wasKeyPressed('KeyE')) {
      ren.startHeavyAttack();
    }

    if (input.wasKeyPressed('KeyQ')) {
      this.throwShuriken(ren);
    }

    if (input.wasKeyPressed('KeyR')) {
      this.useSmokeBomb(ren, enemyManager);
    }

    if (input.wasKeyPressed('KeyX')) {
      ren.useShadowDash(ren.getForwardVector());
    }

    const takedownTarget = enemyManager.getTakedownCandidate(ren);
    let takedownPerformed = false;
    if (takedownTarget && input.wasKeyPressed('KeyF')) {
      takedownPerformed = true;
      ren.startTakedown();
      const killed = enemyManager.damageEnemy(takedownTarget, 999, 0.5);
      if (killed) onEnemyKilled?.(takedownTarget);
      this.audio.playHit();
      this.cameraCtrl.triggerShake(0.22, 0.16);
    }

    if (ren.attackTimer > 0 && !ren.attackHitRegistered && ren.attackType !== 'takedown') {
      const spd = ren.attackSpeedMult || 1.0;
      const hitWindow = (ren.attackType === 'heavy' ? 0.32 : 0.2) / spd;
      if (ren.attackTimer <= hitWindow) {
        ren.attackHitRegistered = true;
        const swordId = ren.equippedSword?.id;
        const baseDmg = ren.swordDamage || 12;
        let dmg = ren.attackType === 'heavy' ? Math.round(baseDmg * 1.55) : baseDmg;
        if (swordId === 'tachi' && ren.attackType === 'heavy') dmg = Math.round(dmg * 1.35);
        if (swordId === 'uchigatana') dmg = Math.round(dmg * 1.15); // Double Slash bonus
        const range = (ren.swordRange || 1.0) + (ren.attackType === 'heavy' ? 0.45 : 0.25);
        const stagger = swordId === 'nodachi' || swordId === 'tachi' ? 0.6 : ren.attackType === 'heavy' ? 0.42 : 0.22;
        const arcDot = swordId === 'nodachi' ? -0.2 : 0.2;
        const fwd = ren.getForwardVector();

        // Ranged slash projectiles for Kage no Tachi (Shadow Slash) & Kusanagi (Wind Cutter)
        if (swordId === 'kage_no_tachi' || swordId === 'kusanagi') {
          this._spawnSlashProjectile(ren, swordId === 'kusanagi' ? 0xbfe3ff : 0x845ef7, Math.round(baseDmg * 0.65));
        }

        for (const e of enemyManager.enemies) {
          if (!e.alive) continue;
          const toE = new THREE.Vector3().subVectors(e.position, ren.position).setY(0);
          const dist = toE.length();
          if (dist <= range && (dist < 1.0 || fwd.dot(toE.clone().normalize()) > arcDot)) {
            let finalDmg = dmg;
            // Tanto: Silent Strike bonus damage from behind
            if (swordId === 'tanto') {
              const enemyFwd = new THREE.Vector3(-Math.sin(e.rotationY), 0, -Math.cos(e.rotationY));
              if (enemyFwd.dot(toE.clone().normalize()) > 0.2) finalDmg = Math.round(finalDmg * 1.65);
            }
            const killed = enemyManager.damageEnemy(e, finalDmg, stagger);
            if (killed) onEnemyKilled?.(e);
            if (swordId === 'oni_no_ken') {
              ren.health = Math.min(ren.maxHealth, ren.health + 12);
            } else if (swordId === 'nodachi' && ren.attackType === 'heavy') {
              e.position.add(toE.clone().normalize().multiplyScalar(1.8));
            }
            this.audio.playHit();
            this.cameraCtrl.triggerShake(ren.attackType === 'heavy' ? 0.3 : 0.14, 0.14);
          }
        }
      }
    }

    for (let i = this.shurikens.length - 1; i >= 0; i--) {
      const s = this.shurikens[i];
      s.life -= dt;
      s.mesh.position.addScaledVector(s.velocity, dt);
      s.mesh.rotation.y += dt * 24;

      let hit = false;
      for (const e of enemyManager.enemies) {
        if (!e.alive) continue;
        const d = s.mesh.position.distanceTo(e.position.clone().add(new THREE.Vector3(0, 1.1, 0)));
        if (d < 0.85) {
          const killed = enemyManager.damageEnemy(e, s.customDamage || 28, 0.28);
          if (killed) onEnemyKilled?.(e);
          this.audio.playHit();
          hit = true;
          break;
        }
      }

      if (hit || s.life <= 0) {
        this.scene.remove(s.mesh);
        disposeObject3D(s.mesh);
        this.shurikens.splice(i, 1);
      }
    }

    return { takedownTarget, takedownPerformed };
  }

  _spawnSlashProjectile(ren, colorHex, damage) {
    const mesh = new THREE.Mesh(
      new THREE.TorusGeometry(0.45, 0.05, 6, 12, Math.PI * 0.75),
      new THREE.MeshBasicMaterial({ color: colorHex })
    );
    const origin = ren.position.clone().add(new THREE.Vector3(0, 1.2, 0));
    mesh.position.copy(origin);
    mesh.rotation.x = Math.PI / 2;
    mesh.rotation.z = ren.rotationY;
    const dir = ren.getForwardVector();
    this.scene.add(mesh);
    this.shurikens.push({ mesh, velocity: dir.multiplyScalar(22), life: 0.9, customDamage: damage });
  }
}
