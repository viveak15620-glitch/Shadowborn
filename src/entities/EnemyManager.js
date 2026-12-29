import * as THREE from 'three';
import { buildDetailedHead, createClothMaterial, createArmorMaterial, buildKatanaMesh } from './CharacterDetails.js';
import { disposeObject3D } from '../core/dispose.js';

export class EnemyManager {
  constructor(scene, audio) {
    this.scene = scene;
    this.audio = audio;
    this.enemies = [];
    this.smokeClouds = [];
    this.enemyProjectiles = [];
  }

  clear() {
    for (const e of this.enemies) {
      this.scene.remove(e.mesh);
      disposeObject3D(e.mesh);
    }
    for (const s of this.smokeClouds) {
      this.scene.remove(s.mesh);
      disposeObject3D(s.mesh);
    }
    for (const p of this.enemyProjectiles) {
      this.scene.remove(p.mesh);
      disposeObject3D(p.mesh);
    }
    this.enemies = [];
    this.smokeClouds = [];
    this.enemyProjectiles = [];
  }

  spawnCourtyardWave() {
    this.spawnLevelWave(0);
  }

  spawnLevelWave(levelIndex = 0) {
    this.clear();
    const bossNames = [
      'Village Captain',
      'Ash Commander',
      'Forest Stalker',
      'Shrine Guardian',
      'Naval Commander',
      'Crow Warden',
      'Hollow Phantom',
      'Siege Warlord',
      'Shadow Enforcer',
      'Master Kuro',
    ];
    const bossName = bossNames[levelIndex] || 'Commander Kage';

    // Patrol formations tailored to each level's rhythm
    this.spawnEnemy(levelIndex >= 5 ? 'ninja' : 'guard', new THREE.Vector3(6, 0, 11), [
      new THREE.Vector3(6, 0, 11),
      new THREE.Vector3(6, 0, 1),
      new THREE.Vector3(1, 0, 1),
    ]);

    if (levelIndex >= 1) {
      this.spawnEnemy('archer', new THREE.Vector3(-8, 0, 4), [
        new THREE.Vector3(-8, 0, 4),
        new THREE.Vector3(-8, 0, -6),
      ]);
    } else {
      this.spawnEnemy('guard', new THREE.Vector3(-7, 0, 2), [
        new THREE.Vector3(-7, 0, 2),
        new THREE.Vector3(-7, 0, -9),
      ]);
    }

    if (levelIndex >= 3) {
      this.spawnEnemy('heavy', new THREE.Vector3(0, 0, -10), [
        new THREE.Vector3(-4, 0, -10),
        new THREE.Vector3(4, 0, -10),
      ]);
    }

    if (levelIndex >= 6) {
      this.spawnEnemy('phantom', new THREE.Vector3(5, 0, -17), [
        new THREE.Vector3(5, 0, -17),
        new THREE.Vector3(-5, 0, -17),
      ]);
    } else {
      this.spawnEnemy('archer', new THREE.Vector3(4, 0, -14), [
        new THREE.Vector3(4, 0, -14),
        new THREE.Vector3(-4, 0, -14),
      ]);
    }

    if (levelIndex >= 4) {
      this.spawnEnemy(levelIndex >= 7 ? 'ninja' : 'guard', new THREE.Vector3(-5, 0, -22), [
        new THREE.Vector3(-6, 0, -22),
        new THREE.Vector3(6, 0, -22),
      ]);
    }

    const bossHp = 160 + levelIndex * 32;
    this.spawnEnemy('boss', new THREE.Vector3(0, 0.8, -33), [
      new THREE.Vector3(0, 0.8, -33),
    ], bossName, bossHp);
  }

  spawnEnemy(type, pos, waypoints, customName = null, customHp = null) {
    const isBoss = type === 'boss';
    const isScout = type === 'scout' || type === 'archer';
    const isHeavy = type === 'heavy';
    const isNinja = type === 'ninja';
    const isPhantom = type === 'phantom';
    const scale = isBoss ? 1.3 : isHeavy ? 1.18 : 1.0;

    const root = new THREE.Group();
    const armorColor = isBoss
      ? 0x721616
      : isPhantom
        ? 0x2b1648
        : isHeavy
          ? 0x3a322c
          : isNinja
            ? 0x151924
            : isScout
              ? 0x203044
              : 0x33212a;
    const armorMat = createArmorMaterial(armorColor, 0.68, 0.35);
    const darkMat = createClothMaterial(isPhantom ? 0x1b0f2e : 0x14161f, 0.82);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.75 });

    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.26 * scale, 0.2 * scale, 0.62 * scale, 12), armorMat);
    body.scale.set(1.08, 1, 0.74);
    body.position.y = 1.02 * scale;
    body.castShadow = true;

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.22 * scale, 0.3 * scale, 0.32 * scale, 10), armorMat);
    skirt.position.y = 0.68 * scale;
    skirt.castShadow = true;

    const { headGroup } = buildDetailedHead({
      hairColor: 0x16141a,
      irisColor: isBoss ? 0x8b1a1a : 0x3a2618,
      hasMask: isBoss,
      maskColor: 0x241618,
      hairStyle: 'samurai',
      scale: scale,
    });
    headGroup.position.y = 1.5 * scale;

    const helmet = new THREE.Mesh(new THREE.ConeGeometry(0.28 * scale, 0.16 * scale, 12), armorMat);
    helmet.position.y = 1.66 * scale;

    if (isBoss) {
      const crest = new THREE.Mesh(new THREE.TorusGeometry(0.14 * scale, 0.02 * scale, 6, 12, Math.PI), goldMat);
      crest.position.set(0, 1.72 * scale, -0.14 * scale);
      crest.rotation.z = Math.PI;
      root.add(crest);
    }

    const lArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.065 * scale, 0.38 * scale, 6, 8), darkMat);
    lArm.position.set(-0.31 * scale, 1.04 * scale, 0);
    lArm.castShadow = true;

    const rArm = new THREE.Group();
    rArm.position.set(0.32 * scale, 1.24 * scale, 0);
    const pauldron = new THREE.Mesh(new THREE.SphereGeometry(0.11 * scale, 10, 10), armorMat);
    pauldron.scale.set(1.1, 0.75, 1);
    const armMesh = new THREE.Mesh(new THREE.CapsuleGeometry(0.065 * scale, 0.38 * scale, 6, 8), darkMat);
    armMesh.position.y = -0.22 * scale;
    const enemyKatana = buildKatanaMesh({
      bladeColor: isBoss ? 0xff6b6b : 0xdde4f0,
      emissiveColor: isBoss ? 0x440000 : 0x000000,
      hiltColor: isBoss ? 0x5c1111 : 0x22242e,
      scale: scale,
    });
    enemyKatana.position.set(0, -0.45 * scale, -0.05 * scale);
    rArm.add(pauldron, armMesh, enemyKatana);

    // Legs pivot at the hip so they can swing while walking (no sliding).
    const makeLeg = (x) => {
      const hip = new THREE.Group();
      hip.position.set(x * scale, 0.66 * scale, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.085 * scale, 0.3 * scale, 6, 8), darkMat);
      thigh.position.y = -0.2 * scale;
      thigh.castShadow = true;
      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.07 * scale, 0.26 * scale, 6, 8), darkMat);
      shin.position.y = -0.5 * scale;
      shin.castShadow = true;
      hip.add(thigh, shin);
      return hip;
    };
    const lLeg = makeLeg(-0.13);
    const rLeg = makeLeg(0.13);

    const cape = new THREE.Mesh(
      new THREE.BoxGeometry(0.42 * scale, 0.025, 0.78 * scale),
      createClothMaterial(isBoss ? 0x8b1a1a : 0x262938, 0.72)
    );
    cape.position.set(0, 1.18 * scale, 0.38 * scale);
    cape.rotation.x = 0.75;
    root.add(cape);

    root.add(body, skirt, headGroup, helmet, lArm, rArm, lLeg, rLeg);
    root.position.copy(pos);
    this.scene.add(root);

    const defaultName = isBoss
      ? 'Commander Kage'
      : isPhantom
        ? 'Hollow Phantom'
        : isHeavy
          ? 'Armored Brute'
          : isNinja
            ? 'Shadow Assassin'
            : isScout
              ? 'Clan Archer'
              : 'Clan Guard';
    const maxHp = customHp ?? (isBoss ? 260 : isHeavy ? 145 : isPhantom ? 115 : isNinja ? 85 : isScout ? 65 : 90);
    const enemy = {
      id: Math.random().toString(36).slice(2),
      type,
      isBoss,
      name: customName || defaultName,
      mesh: root,
      rArm,
      lArm,
      lLeg,
      rLeg,
      walkCycle: Math.random() * Math.PI * 2,
      cape,
      position: pos.clone(),
      rotationY: 0,
      waypoints,
      waypointIndex: 0,
      health: maxHp,
      maxHealth: maxHp,
      alive: true,
      state: 'patrol',
      awareness: 0,
      blindTimer: 0,
      attackCooldown: 0,
      attackWindup: 0,
      staggerTimer: 0,
      investigatePos: null,
      searchTimer: 0,
      phase2Triggered: false,
      speed: isBoss ? 4.5 : isNinja ? 5.6 : isHeavy ? 2.9 : isScout ? 4.4 : 3.8,
      attackRange: isBoss ? 2.6 : isScout ? 13.0 : isHeavy ? 2.3 : 2.0,
      visionRange: isBoss ? 19 : isScout ? 18 : isNinja ? 16 : 13,
      damage: isBoss ? 24 : isHeavy ? 24 : isPhantom ? 20 : isNinja ? 19 : isScout ? 14 : 17,
    };

    this.enemies.push(enemy);
    return enemy;
  }

  addSmokeCloud(pos) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(3.8, 14, 14),
      new THREE.MeshBasicMaterial({ color: 0x3b3f4c, transparent: true, opacity: 0.52 })
    );
    mesh.position.copy(pos).add(new THREE.Vector3(0, 1.2, 0));
    this.scene.add(mesh);
    this.smokeClouds.push({ position: pos.clone(), radius: 4.0, timer: 5.5, mesh });
  }

  isPointInSmoke(pos) {
    return this.smokeClouds.some((s) => s.position.distanceTo(pos) <= s.radius);
  }

  getTakedownCandidate(ren) {
    let best = null;
    let bestDist = 2.4;
    for (const e of this.enemies) {
      if (!e.alive || e.isBoss || e.state === 'alert') continue;
      const dist = e.position.distanceTo(ren.position);
      if (dist > bestDist) continue;
      const enemyFwd = new THREE.Vector3(-Math.sin(e.rotationY), 0, -Math.cos(e.rotationY));
      const toRen = new THREE.Vector3().subVectors(ren.position, e.position).setY(0).normalize();
      if (enemyFwd.dot(toRen) < -0.15) {
        best = e;
        bestDist = dist;
      }
    }
    return best;
  }

  damageEnemy(enemy, amount, stagger = 0.25) {
    if (!enemy.alive) return false;
    enemy.health = Math.max(0, enemy.health - amount);
    enemy.staggerTimer = Math.max(enemy.staggerTimer, stagger);
    if (enemy.state !== 'alert') {
      enemy.state = 'alert';
      enemy.awareness = 100;
    }
    if (enemy.health <= 0) {
      enemy.alive = false;
      enemy.mesh.visible = false;
      return true;
    }
    return false;
  }

  getHighestAwareness() {
    let max = 0;
    let anyAlert = false;
    for (const e of this.enemies) {
      if (!e.alive) continue;
      max = Math.max(max, e.awareness);
      if (e.state === 'alert') anyAlert = true;
    }
    return { maxAwareness: max, anyAlert };
  }

  getBoss() {
    return this.enemies.find((e) => e.isBoss && e.alive) || null;
  }

  update(dt, ren, env, onPlayerHit) {
    for (let i = this.smokeClouds.length - 1; i >= 0; i--) {
      const s = this.smokeClouds[i];
      s.timer -= dt;
      s.mesh.material.opacity = Math.min(0.52, s.timer * 0.15);
      if (s.timer <= 0) {
        this.scene.remove(s.mesh);
        disposeObject3D(s.mesh);
        this.smokeClouds.splice(i, 1);
      }
    }

    for (let i = this.enemyProjectiles.length - 1; i >= 0; i--) {
      const p = this.enemyProjectiles[i];
      p.life -= dt;
      p.mesh.position.addScaledVector(p.velocity, dt);
      p.mesh.rotation.y += dt * 18;
      const hitDist = p.mesh.position.distanceTo(ren.position.clone().add(new THREE.Vector3(0, 1.0, 0)));
      if (hitDist < 0.7) {
        onPlayerHit(p.damage);
        this.scene.remove(p.mesh);
        disposeObject3D(p.mesh);
        this.enemyProjectiles.splice(i, 1);
        continue;
      }
      if (p.life <= 0) {
        this.scene.remove(p.mesh);
        disposeObject3D(p.mesh);
        this.enemyProjectiles.splice(i, 1);
      }
    }

    const renInSmoke = this.isPointInSmoke(ren.position);

    for (const e of this.enemies) {
      if (!e.alive) continue;

      if (e.staggerTimer > 0) {
        e.staggerTimer -= dt;
        continue;
      }

      if (e.blindTimer > 0) {
        e.blindTimer -= dt;
        e.awareness = Math.max(0, e.awareness - dt * 25);
        continue;
      }

      const toRen = new THREE.Vector3().subVectors(ren.position, e.position);
      const dist = toRen.length();
      const flatToRen = toRen.clone().setY(0).normalize();
      const enemyFwd = new THREE.Vector3(-Math.sin(e.rotationY), 0, -Math.cos(e.rotationY));
      const angleDot = enemyFwd.dot(flatToRen);

      let effectiveVision = e.visionRange;
      if (ren.isHiddenInShadow) effectiveVision *= 0.28;
      else if (ren.isCrouching) effectiveVision *= 0.55;
      if (renInSmoke || this.isPointInSmoke(e.position)) effectiveVision = 1.5;

      const canSee = dist < effectiveVision && (angleDot > 0.35 || dist < 2.2);
      const canHear = !ren.isCrouching && Math.hypot(ren.velocity.x, ren.velocity.z) > 6.5 && dist < 8.5;

      if (canSee || canHear) {
        const gainRate = dist < 5 ? 95 : 55;
        e.awareness = Math.min(100, e.awareness + dt * gainRate);
        e.investigatePos = ren.position.clone();
        if (e.awareness >= 100 && e.state !== 'alert') {
          e.state = 'alert';
          this.audio.playAlert();
          // Communicate alarm to nearby allies within 9m
          for (const ally of this.enemies) {
            if (ally.alive && ally !== e && ally.position.distanceTo(e.position) < 9.0) {
              ally.awareness = Math.max(ally.awareness, 75);
              ally.investigatePos = ren.position.clone();
              if (ally.state === 'patrol') ally.state = 'investigate';
            }
          }
        } else if (e.awareness >= 35 && (e.state === 'patrol' || e.state === 'suspicious')) {
          e.state = 'investigate';
          e.searchTimer = 4.0;
        }
      } else {
        e.awareness = Math.max(0, e.awareness - dt * (e.state === 'alert' ? 8 : 18));
        if (e.awareness <= 0) {
          e.state = 'patrol';
          e.investigatePos = null;
        }
      }

      if (e.state === 'alert') {
        const targetYaw = Math.atan2(-flatToRen.x, -flatToRen.z);
        e.rotationY = targetYaw;

        // Multi-phase Boss rage below 50% HP
        if (e.isBoss && !e.phase2Triggered && e.health <= e.maxHealth * 0.5) {
          e.phase2Triggered = true;
          e.speed *= 1.22;
          this._fireEnemyKunai(e, ren.position, 0);
          this._fireEnemyKunai(e, ren.position, -0.22);
          this._fireEnemyKunai(e, ren.position, 0.22);
        }

        if (e.attackCooldown > 0) e.attackCooldown -= dt;

        if (e.attackWindup > 0) {
          e.attackWindup -= dt;
          e.rArm.rotation.x = -1.6;
          if (e.attackWindup <= 0) {
            e.rArm.rotation.x = 0.5;
            if ((e.type === 'scout' || e.type === 'archer') && dist > 3.2) {
              this._fireEnemyKunai(e, ren.position, 0);
            } else if (e.isBoss && e.phase2Triggered && dist > 4.0) {
              this._fireEnemyKunai(e, ren.position, -0.14);
              this._fireEnemyKunai(e, ren.position, 0.14);
            } else if (dist <= e.attackRange + 0.7) {
              onPlayerHit(e.damage);
            }
            e.attackCooldown = e.isBoss ? (e.phase2Triggered ? 0.9 : 1.15) : 1.45;
          }
        } else if (dist > e.attackRange) {
          const step = flatToRen.clone().multiplyScalar(e.speed * dt);
          const next = e.position.clone().add(step);
          next.y = e.isBoss ? 0.8 : 0;
          e.position.copy(next);
        } else if (e.attackCooldown <= 0) {
          e.attackWindup = e.isBoss ? 0.42 : 0.38;
        }
      } else if (e.state === 'investigate' && e.investigatePos) {
        const toInv = new THREE.Vector3().subVectors(e.investigatePos, e.position).setY(0);
        if (toInv.length() > 1.2) {
          toInv.normalize();
          e.rotationY = Math.atan2(-toInv.x, -toInv.z);
          e.position.addScaledVector(toInv, 2.3 * dt);
        } else {
          e.searchTimer -= dt;
          e.rotationY += dt * 1.4;
          if (e.searchTimer <= 0) {
            e.state = 'patrol';
            e.investigatePos = null;
          }
        }
      } else if (e.waypoints.length > 0) {
        const wp = e.waypoints[e.waypointIndex];
        const toWp = new THREE.Vector3().subVectors(wp, e.position).setY(0);
        if (toWp.length() < 0.4) {
          e.waypointIndex = (e.waypointIndex + 1) % e.waypoints.length;
        } else {
          toWp.normalize();
          e.rotationY = Math.atan2(-toWp.x, -toWp.z);
          e.position.addScaledVector(toWp, 1.8 * dt);
        }
        e.rArm.rotation.x = THREE.MathUtils.lerp(e.rArm.rotation.x, 0, Math.min(1, dt * 8));
      }

      // Walk animation driven by real displacement this frame.
      const moved = e.mesh.position.distanceTo(e.position);
      const speedNow = dt > 0 ? moved / dt : 0;
      if (speedNow > 0.15) {
        e.walkCycle += dt * speedNow * 1.7;
        const swing = Math.sin(e.walkCycle) * 0.55;
        e.lLeg.rotation.x = swing;
        e.rLeg.rotation.x = -swing;
        if (e.lArm) e.lArm.rotation.x = -swing * 0.6;
      } else {
        const b = Math.min(1, dt * 10);
        e.lLeg.rotation.x = THREE.MathUtils.lerp(e.lLeg.rotation.x, 0, b);
        e.rLeg.rotation.x = THREE.MathUtils.lerp(e.rLeg.rotation.x, 0, b);
        if (e.lArm) e.lArm.rotation.x = THREE.MathUtils.lerp(e.lArm.rotation.x, 0, b);
      }
      e.mesh.position.copy(e.position);
      e.mesh.rotation.y = e.rotationY;
      if (e.cape) {
        const wt = performance.now() * 0.006;
        e.cape.rotation.x = 0.72 + Math.sin(wt + e.position.x) * 0.18;
        e.cape.rotation.z = Math.cos(wt * 0.8 + e.position.z) * 0.1;
      }
    }
  }

  _fireEnemyKunai(enemy, targetPos, yawOffset = 0) {
    const mesh = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.14, 0),
      new THREE.MeshBasicMaterial({ color: 0xff6b6b })
    );
    const origin = enemy.position.clone().add(new THREE.Vector3(0, 1.3, 0));
    mesh.position.copy(origin);
    const dir = new THREE.Vector3().subVectors(targetPos.clone().add(new THREE.Vector3(0, 1.0, 0)), origin).normalize();
    if (yawOffset !== 0) {
      dir.applyAxisAngle(new THREE.Vector3(0, 1, 0), yawOffset);
    }
    this.scene.add(mesh);
    this.enemyProjectiles.push({
      mesh,
      velocity: dir.multiplyScalar(18),
      life: 2.0,
      damage: enemy.damage,
    });
  }
}
