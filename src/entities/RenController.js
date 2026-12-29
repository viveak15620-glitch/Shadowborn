import * as THREE from 'three';
import { buildDetailedHead, createClothMaterial, createArmorMaterial, buildKatanaMesh } from './CharacterDetails.js';
import { disposeObject3D } from '../core/dispose.js';

export class RenController {
  constructor(scene, audio) {
    this.scene = scene;
    this.audio = audio;

    this.position = new THREE.Vector3(0, 0, 26);
    this.velocity = new THREE.Vector3();
    this.rotationY = Math.PI;
    this.radius = 0.42;
    this.height = 1.8;

    this.maxHealth = 100;
    this.health = 100;
    this.maxStamina = 100;
    this.stamina = 100;
    this.maxShadowEnergy = 100;
    this.shadowEnergy = 100;
    this.shurikens = 6;
    this.smokeBombs = 3;
    this.equippedSword = null;
    this.swordDamage = 15;
    this.swordRange = 1.8;
    this.attackSpeedMult = 1.0;

    this.grounded = true;
    this.isCrouching = false;
    this.isBlocking = false;
    this.isSprinting = false;
    this.isHiddenInShadow = false;
    this.isWallClimbing = false;
    // Gated abilities start locked; MissionManager unlocks per level.
    this.unlockedAbilities = { shuriken: true, takedown: true, smoke: false, shadowHide: false, shadowDash: false };
    this.dodgeTimer = 0;
    this.dodgeDir = new THREE.Vector3();
    this.invulnerableTimer = 0;

    this.attackTimer = 0;
    this.attackType = null;
    this.comboStep = 0;
    this.comboResetTimer = 0;
    this.attackHitRegistered = false;
    this.stepTimer = 0;
    this.walkCycle = 0;

    this.mesh = this._buildCharacterMesh();
    this.mesh.position.copy(this.position);
    this.scene.add(this.mesh);
  }

  _buildCharacterMesh() {
    const root = new THREE.Group();

    const darkCloth = createClothMaterial(0x161a26, 0.78);
    const haoriMat = createClothMaterial(0x1e2232, 0.72);
    const armorMat = createArmorMaterial(0x2e3448, 0.75, 0.3);
    const scarfMat = createClothMaterial(0xb01e1e, 0.66);
    const leatherMat = createClothMaterial(0x2b1e18, 0.82);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 });

    // Torso (layered shinobi vest, armored breastplate, crisscross straps, pouches & scabbard)
    this.torso = new THREE.Group();
    this.torso.position.y = 1.02;

    const chest = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.175, 0.56, 14), darkCloth);
    chest.scale.set(1.06, 1, 0.7);
    chest.castShadow = true;
    this.torso.add(chest);

    // Sleeveless Shinobi Haori Vest
    const haori = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.23, 0.42, 14), haoriMat);
    haori.scale.set(1.08, 1, 0.75);
    haori.position.y = 0.05;
    haori.castShadow = true;
    this.torso.add(haori);

    // Armored Chest Plate (Do)
    const chestPlate = new THREE.Mesh(new THREE.CylinderGeometry(0.255, 0.205, 0.3, 14), armorMat);
    chestPlate.scale.set(1.08, 1, 0.77);
    chestPlate.position.y = 0.1;
    chestPlate.castShadow = true;
    this.torso.add(chestPlate);

    // Crisscross Leather Straps
    for (const dir of [-1, 1]) {
      const strap = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.52, 0.28), leatherMat);
      strap.rotation.z = dir * 0.48;
      strap.position.y = 0.06;
      this.torso.add(strap);
    }

    // Crimson Obi Belt + Kunai & Smoke Pouches
    const obiBelt = new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.2, 0.12, 14), scarfMat);
    obiBelt.scale.set(1.06, 1, 0.74);
    obiBelt.position.y = -0.2;
    this.torso.add(obiBelt);

    for (const side of [-1, 1]) {
      const pouch = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.12, 0.09), leatherMat);
      pouch.position.set(side * 0.21, -0.21, 0.04);
      const clasp = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.02, 0.095), goldMat);
      clasp.position.copy(pouch.position);
      this.torso.add(pouch, clasp);
    }

    // Dual Flowing Sash Tails
    this.sashTails = [];
    for (let i = 0; i < 2; i++) {
      const tail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.015, 0.48), scarfMat);
      tail.position.set(i === 0 ? -0.1 : 0.1, -0.24, 0.25);
      tail.rotation.x = 0.65;
      this.torso.add(tail);
      this.sashTails.push({ mesh: tail, phase: i * 1.4 });
    }

    // Detailed Back Scabbard (Saya) with gold fittings
    const scabbard = new THREE.Mesh(new THREE.CylinderGeometry(0.023, 0.019, 0.94, 10), leatherMat);
    scabbard.position.set(-0.04, 0.05, 0.175);
    scabbard.rotation.z = -0.55;
    scabbard.castShadow = true;
    const scabbardCap = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.06, 10), goldMat);
    scabbardCap.position.set(-0.28, 0.44, 0.175);
    scabbardCap.rotation.z = -0.55;
    this.torso.add(scabbard, scabbardCap);

    // Crimson Scarf + Trailing Tail
    const scarfCollar = new THREE.Mesh(new THREE.TorusGeometry(0.185, 0.058, 12, 20), scarfMat);
    scarfCollar.rotation.x = Math.PI / 2;
    scarfCollar.position.y = 0.295;
    this.torso.add(scarfCollar);

    this.scarfTail = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.018, 0.68, 8), scarfMat);
    this.scarfTail.rotation.x = Math.PI / 2 - 0.32;
    this.scarfTail.position.set(0, 0.22, 0.36);
    this.torso.add(this.scarfTail);

    // Detailed Head, Realistic Eyes, Shinobi Mask, Armored Headband & Hair
    const { headGroup, hairStrands } = buildDetailedHead({
      hairColor: 0x12141c,
      irisColor: 0x3b281a,
      hasMask: true,
      maskColor: 0x161822,
      hairStyle: 'shinobi',
      scale: 1.0,
    });
    this.head = headGroup;
    this.head.position.y = 0.45;
    this.hairStrands = hairStrands;

    const headband = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.017, 8, 20), scarfMat);
    headband.rotation.x = Math.PI / 2;
    headband.position.y = 0.055;
    const metalPlate = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.036, 0.018), armorMat);
    metalPlate.position.set(0, 0.055, -0.152);
    this.head.add(headband, metalPlate);
    this.torso.add(this.head);

    // Articulated Left Arm (Shoulder + Upper Arm + Forearm + Gauntlet + Hand)
    this.leftArm = new THREE.Group();
    this.leftArm.position.set(-0.3, 0.22, 0);
    const lPauldron = new THREE.Mesh(new THREE.SphereGeometry(0.105, 12, 10), armorMat);
    lPauldron.scale.set(1.15, 0.72, 1.05);
    const lUpper = new THREE.Mesh(new THREE.CapsuleGeometry(0.062, 0.2, 6, 10), darkCloth);
    lUpper.position.y = -0.13;
    lUpper.castShadow = true;
    this.leftForearm = new THREE.Group();
    this.leftForearm.position.y = -0.25;
    const lLower = new THREE.Mesh(new THREE.CapsuleGeometry(0.055, 0.18, 6, 10), darkCloth);
    lLower.position.y = -0.11;
    const lBracer = new THREE.Mesh(new THREE.CylinderGeometry(0.064, 0.054, 0.18, 10), armorMat);
    lBracer.position.y = -0.12;
    const lHand = new THREE.Mesh(new THREE.SphereGeometry(0.048, 8, 8), leatherMat);
    lHand.position.y = -0.23;
    this.leftForearm.add(lLower, lBracer, lHand);
    this.leftArm.add(lPauldron, lUpper, this.leftForearm);
    this.torso.add(this.leftArm);

    // Articulated Right Arm + Forged Katana + Slash Arc
    this.rightArm = new THREE.Group();
    this.rightArm.position.set(0.3, 0.22, 0);
    const rPauldron = lPauldron.clone();
    const rUpper = lUpper.clone();
    this.rightForearm = new THREE.Group();
    this.rightForearm.position.y = -0.25;
    const rLower = lLower.clone();
    const rBracer = lBracer.clone();
    const rHand = lHand.clone();

    this.katana = buildKatanaMesh({
      bladeColor: 0xeef3fa,
      hiltColor: 0x9e1c1c,
      scale: 1.0,
    });
    this.katana.position.set(0, -0.23, -0.04);

    // Glowing Katana Slash Arc (visible during active swings)
    this.slashArc = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 1.15, 20, 1, -Math.PI * 0.45, Math.PI * 0.9),
      new THREE.MeshBasicMaterial({
        color: 0xdbeafe,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
      })
    );
    this.slashArc.rotation.x = Math.PI / 2;
    this.slashArc.position.set(0, -0.23, -0.35);

    this.rightForearm.add(rLower, rBracer, rHand, this.katana, this.slashArc);
    this.rightArm.add(rPauldron, rUpper, this.rightForearm);
    this.torso.add(this.rightArm);

    // Articulated Legs (Thigh + Knee Guard + Shin + Tabi Boot)
    const buildLeg = (xPos) => {
      const hip = new THREE.Group();
      hip.position.set(xPos, 0.68, 0);

      const thighPlate = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.24, 0.16), armorMat);
      thighPlate.position.set(xPos < 0 ? -0.02 : 0.02, -0.13, 0);
      const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.084, 0.24, 6, 10), darkCloth);
      thigh.position.y = -0.16;
      thigh.castShadow = true;

      const knee = new THREE.Group();
      knee.position.y = -0.33;
      const kneeGuard = new THREE.Mesh(new THREE.SphereGeometry(0.068, 8, 8), armorMat);
      kneeGuard.scale.set(1.0, 0.9, 0.8);
      kneeGuard.position.z = -0.05;

      const shin = new THREE.Mesh(new THREE.CapsuleGeometry(0.068, 0.24, 6, 10), darkCloth);
      shin.position.y = -0.16;
      shin.castShadow = true;
      const shinGuard = new THREE.Mesh(new THREE.CylinderGeometry(0.074, 0.058, 0.26, 10), armorMat);
      shinGuard.position.y = -0.15;

      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.08, 0.22), leatherMat);
      boot.position.set(0, -0.32, -0.04);
      boot.castShadow = true;

      knee.add(kneeGuard, shin, shinGuard, boot);
      hip.add(thighPlate, thigh, knee);
      return { hip, knee };
    };

    const lLeg = buildLeg(-0.13);
    const rLeg = buildLeg(0.13);
    this.leftLeg = lLeg.hip;
    this.leftKnee = lLeg.knee;
    this.rightLeg = rLeg.hip;
    this.rightKnee = rLeg.knee;

    root.add(this.torso, this.leftLeg, this.rightLeg);
    return root;
  }

  equipSword(sword) {
    if (!sword || !this.rightForearm) return;
    this.equippedSword = sword;
    this.swordDamage = sword.damage ?? 15;
    this.swordRange = sword.range ?? 1.8;
    this.attackSpeedMult = sword.attackSpeed ?? 1.0;
    if (this.katana) {
      this.rightForearm.remove(this.katana);
      disposeObject3D(this.katana);
    }
    this.katana = buildKatanaMesh({
      bladeColor: sword.bladeColor,
      emissiveColor: sword.emissiveColor,
      hiltColor: sword.hiltColor,
      metalColor: sword.metalColor,
      bladeStyle: sword.bladeStyle,
      sori: sword.sori,
      bladeWidth: sword.bladeWidth,
      hiltStyle: sword.hiltStyle,
      tsubaStyle: sword.tsubaStyle,
      hookStyle: sword.hookStyle,
      hookColor: sword.hookColor,
      scale: sword.scaleLength ?? 1.0,
      isPolearm: Boolean(sword.isPolearm),
    });
    this.katana.position.set(0, -0.23, -0.04);
    this.rightForearm.add(this.katana);
  }

  setUnlockedAbilities(abilities = {}) {
    this.unlockedAbilities = {
      shuriken: true,
      takedown: true,
      smoke: false,
      shadowHide: false,
      shadowDash: false,
      ...abilities,
    };
  }

  reset(pos = new THREE.Vector3(0, 0, 26)) {
    this.position.copy(pos);
    this.velocity.set(0, 0, 0);
    this.health = this.maxHealth;
    this.stamina = this.maxStamina;
    this.shadowEnergy = this.maxShadowEnergy;
    this.shurikens = 6;
    this.smokeBombs = 3;
    this.attackTimer = 0;
    this.dodgeTimer = 0;
    this.invulnerableTimer = 0;
    this.isBlocking = false;
    this.isCrouching = false;
  }

  getForwardVector() {
    return new THREE.Vector3(-Math.sin(this.rotationY), 0, -Math.cos(this.rotationY)).normalize();
  }

  canAct() {
    return this.attackTimer <= 0 && this.dodgeTimer <= 0;
  }

  startLightAttack() {
    if (!this.canAct() || this.stamina < 12) return false;
    this.stamina -= 12;
    this.attackType = 'light';
    this.attackTimer = 0.32 / (this.attackSpeedMult || 1.0);
    this.attackHitRegistered = false;
    this.comboStep = (this.comboStep + 1) % 3;
    this.comboResetTimer = 0.9;
    this.audio.playSlash(false);
    return true;
  }

  startHeavyAttack() {
    if (!this.canAct() || this.stamina < 26) return false;
    this.stamina -= 26;
    this.attackType = 'heavy';
    this.attackTimer = 0.54 / (this.attackSpeedMult || 1.0);
    this.attackHitRegistered = false;
    this.audio.playSlash(true);
    return true;
  }

  startTakedown() {
    this.attackType = 'takedown';
    this.attackTimer = 0.45;
    this.attackHitRegistered = false;
    this.audio.playSlash(true);
  }

  startDodge(moveDir) {
    if (!this.canAct() || !this.grounded || this.stamina < 20) return false;
    this.stamina -= 20;
    this.dodgeTimer = 0.34;
    this.invulnerableTimer = 0.32;
    this.dodgeDir.copy(moveDir.lengthSq() > 0 ? moveDir : this.getForwardVector()).normalize();
    this.audio.playFootstep(false);
    return true;
  }

  hasAbility(name) {
    return Boolean(this.unlockedAbilities?.[name]);
  }

  useShadowDash(moveDir) {
    if (!this.hasAbility('shadowDash')) return false;
    if (!this.canAct() || this.shadowEnergy < 35) return false;
    this.shadowEnergy -= 35;
    this.dodgeTimer = 0.24;
    this.invulnerableTimer = 0.35;
    this.dodgeDir.copy(moveDir.lengthSq() > 0 ? moveDir : this.getForwardVector()).normalize();
    this.velocity.addScaledVector(this.dodgeDir, 18);
    this.audio.playSmokeBomb();
    return true;
  }

  takeDamage(amount) {
    if (this.invulnerableTimer > 0) return { blocked: false, evaded: true };
    const blockCost = this.equippedSword?.id === 'tachi' ? 6 : 12; // Tachi: Heavy Draw guard perk
    if (this.isBlocking && this.stamina >= blockCost) {
      this.stamina -= blockCost;
      this.audio.playClang();
      return { blocked: true, evaded: false };
    }
    this.health = Math.max(0, this.health - amount);
    this.audio.playHit();
    return { blocked: false, evaded: false };
  }

  update(dt, input, cameraYaw, env) {
    if (this.invulnerableTimer > 0) this.invulnerableTimer -= dt;
    if (this.comboResetTimer > 0) {
      this.comboResetTimer -= dt;
      if (this.comboResetTimer <= 0) this.comboStep = 0;
    }

    const auraBoost = this.equippedSword?.id === 'kusanagi' ? 1.6 : 1.0; // Kusanagi aura regen perk
    if (!this.isBlocking && this.attackTimer <= 0 && this.dodgeTimer <= 0) {
      this.stamina = Math.min(this.maxStamina, this.stamina + dt * 22 * auraBoost);
    }
    this.shadowEnergy = Math.min(this.maxShadowEnergy, this.shadowEnergy + dt * 6 * auraBoost);

    if (input.wasKeyPressed('KeyC')) {
      this.isCrouching = !this.isCrouching;
    }

    this.isBlocking = input.isMouseDown(2) && this.canAct() && this.grounded;

    let ix = 0;
    let iz = 0;
    if (input.isKeyDown('KeyW')) iz -= 1;
    if (input.isKeyDown('KeyS')) iz += 1;
    if (input.isKeyDown('KeyA')) ix -= 1;
    if (input.isKeyDown('KeyD')) ix += 1;

    const moveInput = new THREE.Vector3(ix, 0, iz);
    const hasMove = moveInput.lengthSq() > 0;
    if (hasMove) {
      moveInput.normalize().applyAxisAngle(new THREE.Vector3(0, 1, 0), cameraYaw);
    }

    this.isSprinting = hasMove && input.isKeyDown('ShiftLeft') && !this.isCrouching && !this.isBlocking && this.stamina > 5;
    if (this.isSprinting) {
      this.stamina = Math.max(0, this.stamina - dt * 14);
    }

    if (input.wasKeyPressed('KeyV')) {
      this.startDodge(moveInput);
    }

    if (this.dodgeTimer > 0) {
      this.dodgeTimer -= dt;
      const speed = 13.5;
      this.velocity.x = this.dodgeDir.x * speed;
      this.velocity.z = this.dodgeDir.z * speed;
    } else if (this.attackTimer > 0) {
      this.attackTimer -= dt;
      const fwd = this.getForwardVector();
      this.velocity.x = fwd.x * 2.4;
      this.velocity.z = fwd.z * 2.4;
    } else {
      const targetSpeed = this.isBlocking ? 2.4 : this.isCrouching ? 3.2 : this.isSprinting ? 9.4 : 6.0;
      const desiredX = hasMove ? moveInput.x * targetSpeed : 0;
      const desiredZ = hasMove ? moveInput.z * targetSpeed : 0;
      this.velocity.x = THREE.MathUtils.lerp(this.velocity.x, desiredX, Math.min(1, dt * 14));
      this.velocity.z = THREE.MathUtils.lerp(this.velocity.z, desiredZ, Math.min(1, dt * 14));

      if (hasMove) {
        const targetYaw = Math.atan2(-moveInput.x, -moveInput.z);
        let diff = targetYaw - this.rotationY;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.rotationY += diff * Math.min(1, dt * 12);
      }
    }

    this.isWallClimbing = false;
    if (input.wasKeyPressed('Space')) {
      if (this.grounded) {
        this.velocity.y = 8.6;
        this.grounded = false;
        this.isCrouching = false;
        this.audio.playFootstep(false);
      } else if (env.isNearClimbableWall(this.position, this.getForwardVector())) {
        this.velocity.y = 7.4;
        this.isWallClimbing = true;
        this.audio.playFootstep(false);
      }
    }

    if (!this.grounded && hasMove && input.isKeyDown('KeyW') && env.isNearClimbableWall(this.position, this.getForwardVector())) {
      this.velocity.y = Math.max(this.velocity.y, 3.8);
      this.isWallClimbing = true;
    }

    this.velocity.y -= 22 * dt;

    const nextPos = this.position.clone().addScaledVector(this.velocity, dt);
    const resolved = env.resolveMovement(this.position, nextPos, this.radius, this.height, this.velocity);
    this.position.copy(resolved.position);
    this.grounded = resolved.grounded;

    this.isHiddenInShadow = this.hasAbility('shadowHide') && this.isCrouching && env.isInShadowZone(this.position);

    const horizSpeed = Math.hypot(this.velocity.x, this.velocity.z);
    if (this.grounded && horizSpeed > 1.2 && this.dodgeTimer <= 0) {
      this.stepTimer -= dt * (this.isSprinting ? 1.5 : 1.0);
      if (this.stepTimer <= 0) {
        this.audio.playFootstep(this.isCrouching);
        this.stepTimer = this.isCrouching ? 0.48 : 0.34;
      }
    }

    this._updateAnimations(dt, horizSpeed);
  }

  _updateAnimations(dt, horizSpeed) {
    this.mesh.position.copy(this.position);
    this.mesh.rotation.y = this.rotationY;

    const idleBreath = Math.sin(performance.now() * 0.003) * 0.015;
    const crouchOffset = this.isCrouching ? -0.28 : 0;
    this.torso.position.y = THREE.MathUtils.lerp(this.torso.position.y, 1.02 + crouchOffset + idleBreath, Math.min(1, dt * 14));
    this.torso.rotation.x = THREE.MathUtils.lerp(
      this.torso.rotation.x,
      this.isCrouching ? 0.35 : this.isSprinting ? 0.22 : 0.04,
      Math.min(1, dt * 12)
    );

    // Proper gait: legs swing from the hip, knees bend only while that
    // leg is lifting through the swing phase, straight in stance/idle.
    // Body proportions never scale — only joint rotations change.
    const blend = Math.min(1, dt * 12);
    if (!this.grounded) {
      // Airborne: front leg tucked, back leg trailing, arms balancing.
      const rising = this.velocity.y > 0;
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, rising ? -0.55 : -0.25, blend);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, rising ? 0.35 : 0.15, blend);
      this.leftKnee.rotation.x = THREE.MathUtils.lerp(this.leftKnee.rotation.x, rising ? 0.9 : 0.45, blend);
      this.rightKnee.rotation.x = THREE.MathUtils.lerp(this.rightKnee.rotation.x, 0.25, blend);
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, -0.7, blend);
      this.leftForearm.rotation.x = THREE.MathUtils.lerp(this.leftForearm.rotation.x, -0.4, blend);
    } else if (horizSpeed > 0.5) {
      // Stride frequency matched to actual ground speed (no foot sliding).
      this.walkCycle += dt * horizSpeed * 1.55;
      const phase = this.walkCycle;
      const amp = this.isSprinting ? 0.78 : 0.55;
      const swingL = Math.sin(phase) * amp;
      const swingR = Math.sin(phase + Math.PI) * amp;
      this.leftLeg.rotation.x = swingL;
      this.rightLeg.rotation.x = swingR;
      // Knee bends as the leg swings forward (lift), straightens at landing.
      this.leftKnee.rotation.x = Math.max(0, Math.cos(phase)) * (this.isSprinting ? 1.05 : 0.7);
      this.rightKnee.rotation.x = Math.max(0, Math.cos(phase + Math.PI)) * (this.isSprinting ? 1.05 : 0.7);
      this.leftArm.rotation.x = -swingL * 0.75;
      this.leftForearm.rotation.x = -0.35 - Math.max(0, -swingL) * 0.3;
      // Vertical bob twice per stride, feet stay planted in stance.
      this.torso.position.y += Math.abs(Math.sin(phase)) * (this.isSprinting ? 0.055 : 0.035);
    } else {
      // Idle standing: upright, legs straight and together, knees locked.
      this.leftLeg.rotation.x = THREE.MathUtils.lerp(this.leftLeg.rotation.x, this.isCrouching ? -0.35 : 0.02, blend);
      this.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rightLeg.rotation.x, this.isCrouching ? -0.25 : -0.02, blend);
      this.leftKnee.rotation.x = THREE.MathUtils.lerp(this.leftKnee.rotation.x, this.isCrouching ? 0.7 : 0, blend);
      this.rightKnee.rotation.x = THREE.MathUtils.lerp(this.rightKnee.rotation.x, this.isCrouching ? 0.55 : 0, blend);
      this.leftArm.rotation.x = THREE.MathUtils.lerp(this.leftArm.rotation.x, 0.08, blend);
      this.leftForearm.rotation.x = THREE.MathUtils.lerp(this.leftForearm.rotation.x, -0.25, blend);
    }

    const wt = performance.now() * 0.015;
    const wind = Math.min(0.55, horizSpeed * 0.05);
    this.scarfTail.rotation.x = Math.PI / 2 - 0.32 - wind + Math.sin(wt) * 0.12;
    this.scarfTail.rotation.z = Math.cos(wt * 0.8) * 0.14;
    if (this.sashTails) {
      for (const s of this.sashTails) {
        s.mesh.rotation.x = 0.6 + wind * 0.8 + Math.sin(wt * 1.1 + s.phase) * 0.18;
        s.mesh.rotation.y = Math.cos(wt * 0.9 + s.phase) * 0.15;
      }
    }
    if (this.hairStrands) {
      for (const s of this.hairStrands) {
        s.mesh.rotation.x = s.baseRotX + wind * 0.8 + Math.sin(wt * 1.15 + s.phase) * 0.1;
      }
    }

    if (this.attackTimer > 0) {
      const dur = this.attackType === 'heavy' ? 0.54 : 0.32;
      const progress = 1 - this.attackTimer / dur;
      this.slashArc.material.color.setHex(this.attackType === 'heavy' ? 0xff6b6b : 0xdbeafe);
      this.slashArc.material.opacity = Math.sin(progress * Math.PI) * 0.65;
      if (this.attackType === 'heavy') {
        this.rightArm.rotation.x = -1.6 + progress * 2.6;
        this.rightArm.rotation.z = -0.4;
        this.rightForearm.rotation.x = -0.2;
      } else {
        const dir = this.comboStep % 2 === 0 ? 1 : -1;
        this.rightArm.rotation.x = -0.9;
        this.rightArm.rotation.y = dir * (-1.1 + progress * 2.2);
        this.rightForearm.rotation.x = -0.35;
      }
    } else if (this.isBlocking) {
      this.slashArc.material.opacity = 0;
      this.rightArm.rotation.x = -1.1;
      this.rightArm.rotation.y = 0.65;
      this.rightArm.rotation.z = 0.5;
      this.rightForearm.rotation.x = -0.45;
    } else {
      this.slashArc.material.opacity = 0;
      this.rightArm.rotation.x = THREE.MathUtils.lerp(this.rightArm.rotation.x, horizSpeed > 0.5 ? 0.35 : 0.12, Math.min(1, dt * 12));
      this.rightArm.rotation.y = THREE.MathUtils.lerp(this.rightArm.rotation.y, 0, Math.min(1, dt * 12));
      this.rightArm.rotation.z = THREE.MathUtils.lerp(this.rightArm.rotation.z, 0, Math.min(1, dt * 12));
      this.rightForearm.rotation.x = THREE.MathUtils.lerp(this.rightForearm.rotation.x, -0.3, Math.min(1, dt * 12));
    }
  }
}
