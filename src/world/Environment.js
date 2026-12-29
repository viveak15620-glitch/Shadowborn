import * as THREE from 'three';
import { buildDetailedHead, createClothMaterial } from '../entities/CharacterDetails.js';
import { disposeObject3D } from '../core/dispose.js';

export class Environment {
  constructor(scene) {
    this.scene = scene;
    this.colliders = [];
    this.shadowZones = [];
    this.lanternLights = [];
    this.rainParticles = null;
    this.kuroMesh = null;
    this.bundleMesh = null;
    this.bundleLight = null;
    this.moonHalo = null;
    this.weatherMode = 'rain';
    this.levelPropsGroup = new THREE.Group();
    this.scene.add(this.levelPropsGroup);
    this.levelObjectives = [];
    this.secretRelic = null;

    this._buildLightingAndSky();
    this._buildTerrain();
    this._buildJapaneseMountains();
    this._buildShadowHeadquarters();
    this._buildCourtyardAndFortress();
    this._buildPagodaSanctum();
    this._buildForest();
    this._buildRain();
  }

  _buildLightingAndSky() {
    this.scene.background = new THREE.Color(0x182640);
    this.scene.fog = new THREE.FogExp2(0x182640, 0.0085);

    const hemi = new THREE.HemisphereLight(0x88aee6, 0x263147, 1.55);
    this.scene.add(hemi);

    const moonLight = new THREE.DirectionalLight(0xd6e6ff, 2.55);
    moonLight.position.set(-28, 42, 24);
    moonLight.castShadow = true;
    moonLight.shadow.mapSize.width = 1024;
    moonLight.shadow.mapSize.height = 1024;
    moonLight.shadow.bias = -0.0008;
    moonLight.shadow.camera.near = 5;
    moonLight.shadow.camera.far = 140;
    const d = 42;
    moonLight.shadow.camera.left = -d;
    moonLight.shadow.camera.right = d;
    moonLight.shadow.camera.top = d;
    moonLight.shadow.camera.bottom = -d;
    this.scene.add(moonLight);

    // Subtle warm lantern bounce fill from front-right for crisp character & roof readability
    const fillLight = new THREE.DirectionalLight(0xffcf99, 0.72);
    fillLight.position.set(22, 18, 32);
    this.scene.add(fillLight);

    // Textured Full Moon + Atmospheric Halo
    const moonCanvas = document.createElement('canvas');
    moonCanvas.width = 256;
    moonCanvas.height = 256;
    const mctx = moonCanvas.getContext('2d');
    const mGrad = mctx.createRadialGradient(115, 110, 15, 128, 128, 128);
    mGrad.addColorStop(0, '#f8fbff');
    mGrad.addColorStop(0.7, '#d9e5f8');
    mGrad.addColorStop(1, '#9db4d8');
    mctx.fillStyle = mGrad;
    mctx.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 45; i++) {
      mctx.fillStyle = i % 3 === 0 ? 'rgba(95, 115, 148, 0.22)' : 'rgba(130, 148, 178, 0.16)';
      mctx.beginPath();
      mctx.arc(Math.random() * 256, Math.random() * 256, 6 + Math.random() * 24, 0, Math.PI * 2);
      mctx.fill();
    }
    const moonTex = new THREE.CanvasTexture(moonCanvas);
    moonTex.colorSpace = THREE.SRGBColorSpace;

    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(5.6, 28, 28),
      new THREE.MeshBasicMaterial({ map: moonTex })
    );
    moon.position.set(-44, 58, -68);
    this.scene.add(moon);

    const moonHalo = new THREE.Mesh(
      new THREE.SphereGeometry(8.5, 24, 24),
      new THREE.MeshBasicMaterial({ color: 0x7ea6e8, transparent: true, opacity: 0.14 })
    );
    moonHalo.position.copy(moon.position);
    this.moonHalo = moonHalo;
    this.scene.add(moonHalo);

    // Drifting 3D Night Clouds
    this.clouds = [];
    const cloudCanvas = document.createElement('canvas');
    cloudCanvas.width = 256;
    cloudCanvas.height = 128;
    const cctx = cloudCanvas.getContext('2d');
    for (let i = 0; i < 14; i++) {
      const cx = 40 + Math.random() * 176;
      const cy = 36 + Math.random() * 56;
      const r = 24 + Math.random() * 34;
      const cg = cctx.createRadialGradient(cx, cy, 4, cx, cy, r);
      cg.addColorStop(0, 'rgba(130, 152, 192, 0.24)');
      cg.addColorStop(1, 'rgba(15, 22, 38, 0)');
      cctx.fillStyle = cg;
      cctx.beginPath();
      cctx.arc(cx, cy, r, 0, Math.PI * 2);
      cctx.fill();
    }
    const cloudTex = new THREE.CanvasTexture(cloudCanvas);
    for (let i = 0; i < 16; i++) {
      const cMat = new THREE.MeshBasicMaterial({
        map: cloudTex,
        transparent: true,
        opacity: 0.45 + Math.random() * 0.25,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const cloud = new THREE.Mesh(new THREE.PlaneGeometry(34 + Math.random() * 22, 14 + Math.random() * 8), cMat);
      cloud.position.set(-80 + Math.random() * 160, 36 + Math.random() * 18, -75 + Math.random() * 90);
      cloud.rotation.x = Math.PI * 0.18;
      this.scene.add(cloud);
      this.clouds.push({ mesh: cloud, speed: 0.22 + Math.random() * 0.25 });
    }
  }

  _addBox(x, y, z, w, h, d, material, climbable = false, castShadow = true) {
    const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), material);
    mesh.position.set(x, y, z);
    mesh.castShadow = castShadow;
    mesh.receiveShadow = true;
    this.scene.add(mesh);

    const box = new THREE.Box3().setFromCenterAndSize(
      new THREE.Vector3(x, y, z),
      new THREE.Vector3(w, h, d)
    );
    this.colliders.push({ box, climbable });
    return mesh;
  }

  _addLantern(x, y, z, color = 0xff7b29, intensity = 3.2) {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x383c47, roughness: 0.9 });
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.18, 1.4, 8), stoneMat);
    post.position.set(x, y + 0.7, z);
    this.scene.add(post);

    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.38, 0.28, 4), stoneMat);
    cap.position.set(x, y + 1.68, z);
    cap.rotation.y = Math.PI / 4;
    this.scene.add(cap);

    const glow = new THREE.Mesh(
      new THREE.BoxGeometry(0.24, 0.26, 0.24),
      new THREE.MeshBasicMaterial({ color })
    );
    glow.position.set(x, y + 1.45, z);
    this.scene.add(glow);

    const light = new THREE.PointLight(color, intensity, 14, 1.8);
    light.position.set(x, y + 1.5, z);
    this.scene.add(light);
    this.lanternLights.push({ light, base: intensity, phase: Math.random() * 10 });
  }

  _buildTerrain() {
    const groundMat = new THREE.MeshStandardMaterial({
      color: 0x1d2538,
      roughness: 0.48,
      metalness: 0.16,
    });
    const ground = new THREE.Mesh(new THREE.PlaneGeometry(240, 240), groundMat);
    ground.rotation.x = -Math.PI / 2;
    ground.receiveShadow = true;
    this.scene.add(ground);

    const pathMat = new THREE.MeshStandardMaterial({ color: 0x3e465a, roughness: 0.45, metalness: 0.18 });
    for (let z = 28; z >= -30; z -= 2.6) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(3.6, 0.07, 2.0), pathMat);
      slab.position.set((Math.sin(z * 0.12) * 0.6), 0.035, z);
      slab.receiveShadow = true;
      this.scene.add(slab);
    }

    const wallMat = new THREE.MeshStandardMaterial({ color: 0x293040, roughness: 0.85 });
    this._addBox(0, 3, 42, 86, 6, 2, wallMat, false);
    this._addBox(0, 3, -52, 86, 6, 2, wallMat, false);
    this._addBox(-42, 3, -5, 2, 6, 96, wallMat, false);
    this._addBox(42, 3, -5, 2, 6, 96, wallMat, false);
  }

  _buildJapaneseMountains() {
    const rockMat = new THREE.MeshStandardMaterial({
      color: 0x25324a,
      roughness: 0.88,
      metalness: 0.08,
      flatShading: true,
    });
    const distantRockMat = new THREE.MeshStandardMaterial({
      color: 0x1c273d,
      roughness: 0.92,
      flatShading: true,
    });
    const snowMat = new THREE.MeshStandardMaterial({
      color: 0xeaf3ff,
      roughness: 0.62,
      metalness: 0.05,
      flatShading: true,
    });

    // Sacred Mount Fuji-inspired snow-capped central peak behind the Crimson Pagoda
    const fuji = new THREE.Mesh(new THREE.ConeGeometry(44, 54, 9), distantRockMat);
    fuji.position.set(8, 25, -108);
    const fujiSnow = new THREE.Mesh(new THREE.ConeGeometry(16.5, 20, 9), snowMat);
    fujiSnow.position.set(8, 42.2, -108);
    this.scene.add(fuji, fujiSnow);

    // Surrounding jagged Japanese mountain ridges framing the valley
    const peaks = [
      { x: -72, z: -78, r: 32, h: 42, snow: true },
      { x: -38, z: -92, r: 28, h: 36, snow: true },
      { x: 52, z: -86, r: 34, h: 44, snow: true },
      { x: 84, z: -64, r: 28, h: 34, snow: false },
      { x: -78, z: -26, r: 26, h: 30, snow: false },
      { x: -74, z: 22, r: 24, h: 26, snow: false },
      { x: 78, z: -18, r: 27, h: 32, snow: false },
      { x: 76, z: 28, r: 25, h: 27, snow: false },
      { x: -45, z: 74, r: 30, h: 32, snow: false },
      { x: 42, z: 76, r: 32, h: 35, snow: false },
    ];

    for (let i = 0; i < peaks.length; i++) {
      const p = peaks[i];
      const peak = new THREE.Mesh(new THREE.ConeGeometry(p.r, p.h, 7), i % 2 === 0 ? rockMat : distantRockMat);
      peak.position.set(p.x, p.h * 0.48, p.z);
      peak.rotation.y = i * 0.7;
      this.scene.add(peak);

      if (p.snow) {
        const cap = new THREE.Mesh(new THREE.ConeGeometry(p.r * 0.36, p.h * 0.36, 7), snowMat);
        cap.position.set(p.x, p.h * 0.79, p.z);
        cap.rotation.y = i * 0.7;
        this.scene.add(cap);
      }
    }
  }

  _buildShadowHeadquarters() {
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x261a14, roughness: 0.8 });
    const roofMat = new THREE.MeshStandardMaterial({ color: 0x151926, roughness: 0.7 });

    this._addBox(0, 0.25, 31, 14, 0.5, 10, woodMat, false);
    [-6, 6].forEach((px) => {
      this._addBox(px, 2.5, 27, 0.4, 4.5, 0.4, woodMat, false);
      this._addBox(px, 2.5, 35, 0.4, 4.5, 0.4, woodMat, false);
    });
    const roof = new THREE.Mesh(new THREE.ConeGeometry(10.5, 2.4, 4), roofMat);
    roof.position.set(0, 5.7, 31);
    roof.rotation.y = Math.PI / 4;
    roof.castShadow = true;
    this.scene.add(roof);

    this._addLantern(-4.5, 0.5, 26.5, 0xffaa44, 3.0);
    this._addLantern(4.5, 0.5, 26.5, 0xffaa44, 3.0);

    this.kuroMesh = this._buildMasterKuro();
    this.kuroMesh.position.set(0, 0.5, 29.5);
    this.scene.add(this.kuroMesh);
  }

  _buildMasterKuro() {
    const g = new THREE.Group();
    const robeMat = createClothMaterial(0x1b1e2b, 0.78);
    const sleeveMat = createClothMaterial(0x252a3b, 0.75);
    const goldMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, roughness: 0.35, metalness: 0.7 });
    const strawMat = createClothMaterial(0x423828, 0.88);

    const skirt = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.38, 0.92, 12), robeMat);
    skirt.position.y = 0.46;
    skirt.castShadow = true;
    const torso = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.25, 0.56, 12), robeMat);
    torso.position.y = 1.15;
    torso.castShadow = true;
    const sash = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.12, 12), goldMat);
    sash.position.y = 0.92;

    const lSleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 0.5, 8), sleeveMat);
    lSleeve.position.set(-0.28, 1.12, 0);
    lSleeve.rotation.z = 0.22;
    const rSleeve = lSleeve.clone();
    rSleeve.position.x = 0.28;
    rSleeve.rotation.z = -0.22;

    const { headGroup } = buildDetailedHead({
      hairColor: 0xd8dce4,
      irisColor: 0x3b2c20,
      hasMask: false,
      hasBeard: true,
      hairStyle: 'elder',
      scale: 1.05,
    });
    headGroup.position.y = 1.54;
    const hat = new THREE.Mesh(new THREE.ConeGeometry(0.48, 0.22, 16), strawMat);
    hat.position.y = 1.69;

    const staff = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 1.85, 8), strawMat);
    staff.position.set(0.42, 0.92, -0.1);
    const orb = new THREE.Mesh(
      new THREE.SphereGeometry(0.075, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffc069 })
    );
    orb.position.set(0.42, 1.88, -0.1);

    this.kuroRibbons = [];
    for (let i = 0; i < 2; i++) {
      const rib = new THREE.Mesh(
        new THREE.BoxGeometry(0.11, 0.02, 0.56),
        createClothMaterial(0xb89635, 0.65)
      );
      rib.position.set((i === 0 ? -0.14 : 0.14), 0.88, 0.28);
      rib.rotation.x = 0.6;
      g.add(rib);
      this.kuroRibbons.push({ mesh: rib, phase: i * 1.7 });
    }

    g.add(skirt, torso, sash, lSleeve, rSleeve, headGroup, hat, staff, orb);
    return g;
  }

  _buildCourtyardAndFortress() {
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x7a1616, roughness: 0.65 });
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x262934, roughness: 0.9 });
    const woodMat = new THREE.MeshStandardMaterial({ color: 0x332218, roughness: 0.8 });

    this._addBox(-2.8, 2.4, 16, 0.45, 4.8, 0.45, crimsonMat, false);
    this._addBox(2.8, 2.4, 16, 0.45, 4.8, 0.45, crimsonMat, false);
    this._addBox(0, 4.8, 16, 7.6, 0.42, 0.55, crimsonMat, false);
    this._addBox(0, 4.0, 16, 6.4, 0.25, 0.35, crimsonMat, false);
    for (const side of [-1, 1]) {
      const tip = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.36, 0.58), crimsonMat);
      tip.position.set(side * 4.2, 5.02, 16);
      tip.rotation.z = side * 0.32;
      this.scene.add(tip);
    }

    this._addBox(-10, 1.4, 6, 4.5, 2.8, 4.5, stoneMat, true);
    this._addBox(-10, 3.2, 6, 3.2, 0.8, 3.2, woodMat, true);
    this._addBox(11, 1.5, 2, 5.0, 3.0, 4.0, stoneMat, true);
    this._addBox(-6, 1.0, -6, 3.2, 2.0, 3.2, woodMat, true);
    this._addBox(8, 1.4, -10, 4.0, 2.8, 4.0, stoneMat, true);

    this._addBox(-4.5, 0.9, 8, 3.0, 1.8, 0.6, stoneMat, false);
    this._addBox(5.0, 0.9, -2, 3.4, 1.8, 0.6, stoneMat, false);

    this._addShadowZone(-14, 6, 4.5);
    this._addShadowZone(14, -4, 4.5);
    this._addShadowZone(-9, -12, 4.5);
    this._addShadowZone(10, -18, 4.5);

    this._addLantern(-3.8, 0, 12);
    this._addLantern(3.8, 0, 4);
    this._addLantern(-4.2, 0, -8);
    this._addLantern(4.2, 0, -18);
  }

  _addShadowZone(x, z, radius) {
    this.shadowZones.push({ center: new THREE.Vector3(x, 0, z), radius });
    const patch = new THREE.Mesh(
      new THREE.CircleGeometry(radius, 20),
      new THREE.MeshBasicMaterial({ color: 0x05060b, transparent: true, opacity: 0.65 })
    );
    patch.rotation.x = -Math.PI / 2;
    patch.position.set(x, 0.02, z);
    this.scene.add(patch);
  }

  _buildPagodaSanctum() {
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x20232d, roughness: 0.85 });
    const crimsonMat = new THREE.MeshStandardMaterial({ color: 0x6b1414, roughness: 0.6 });
    const darkRoof = new THREE.MeshStandardMaterial({ color: 0x12151f, roughness: 0.7 });

    this._addBox(0, 0.4, -34, 20, 0.8, 16, stoneMat, false);
    this._addBox(0, 0.2, -25.2, 6, 0.4, 1.8, stoneMat, false);

    [-7, 7].forEach((px) => {
      this._addBox(px, 3.2, -28, 0.55, 5.2, 0.55, crimsonMat, false);
      this._addBox(px, 3.2, -40, 0.55, 5.2, 0.55, crimsonMat, false);
    });

    const r1 = new THREE.Mesh(new THREE.ConeGeometry(13.5, 2.8, 4), darkRoof);
    r1.position.set(0, 7.0, -34);
    r1.rotation.y = Math.PI / 4;
    r1.castShadow = true;
    this.scene.add(r1);

    const r2 = new THREE.Mesh(new THREE.ConeGeometry(9.2, 2.4, 4), darkRoof);
    r2.position.set(0, 9.6, -34);
    r2.rotation.y = Math.PI / 4;
    r2.castShadow = true;
    this.scene.add(r2);

    const r3 = new THREE.Mesh(new THREE.ConeGeometry(5.5, 2.0, 4), darkRoof);
    r3.position.set(0, 11.8, -34);
    r3.rotation.y = Math.PI / 4;
    r3.castShadow = true;
    this.scene.add(r3);

    const spire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.06, 0.22, 2.6, 8),
      new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.85, roughness: 0.25 })
    );
    spire.position.set(0, 13.8, -34);
    this.scene.add(spire);

    const beamMat = new THREE.MeshBasicMaterial({
      color: 0x8fb4f0,
      transparent: true,
      opacity: 0.045,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.ConeGeometry(7.5, 26, 16, 1, true), beamMat);
    beam.position.set(0, 13, 2);
    this.scene.add(beam);

    this._addLantern(-6, 0.8, -27, 0xff4d4d, 3.8);
    this._addLantern(6, 0.8, -27, 0xff4d4d, 3.8);

    this.bundleMesh = new THREE.Group();
    const wrapMat = new THREE.MeshStandardMaterial({ color: 0x2b1d36, roughness: 0.7 });
    const cordMat = new THREE.MeshStandardMaterial({ color: 0xd4af37, metalness: 0.7, roughness: 0.3 });
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.42, 0.52), wrapMat);
    const cord1 = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.45, 0.08), cordMat);
    const cord2 = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.45, 0.55), cordMat);
    this.bundleMesh.add(body, cord1, cord2);
    this.bundleMesh.position.set(0, 1.1, -37);
    this.scene.add(this.bundleMesh);

    this.bundleLight = new THREE.PointLight(0x9b59b6, 2.5, 8);
    this.bundleLight.position.set(0, 1.6, -37);
    this.scene.add(this.bundleLight);
  }

  _buildForest() {
    const bambooMat = new THREE.MeshStandardMaterial({ color: 0x2e5438, roughness: 0.72 });
    const trunkMat = new THREE.MeshStandardMaterial({ color: 0x3b2920, roughness: 0.85 });
    const leavesMat = new THREE.MeshStandardMaterial({ color: 0x1f402e, roughness: 0.8 });
    const sakuraMat = new THREE.MeshStandardMaterial({
      color: 0xf9a8d4,
      emissive: 0x5c1838,
      emissiveIntensity: 0.25,
      roughness: 0.75,
    });

    // Deterministic seeded placement: same forest every load, and every
    // tree is rejection-sampled so trunk AND full canopy stay clear of
    // walls, buildings, rocks, the path and other trees. Previously pure
    // Math.random() placement let trees spawn inside/against structures
    // and each other, so canopies looked half-cut.
    let seed = 1234567;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };
    const placed = [];
    const clearOf = (x, z, radius) => {
      // Keep inside the perimeter walls with the whole canopy visible.
      if (Math.abs(x) + radius > 39 || z + radius > 39 || z - radius < -49) return false;
      // Keep off the central path and away from every collider box.
      if (Math.abs(x) < 5 + radius) return false;
      for (const { box } of this.colliders) {
        if (x + radius > box.min.x && x - radius < box.max.x &&
            z + radius > box.min.z && z - radius < box.max.z) return false;
      }
      for (const p of placed) {
        if (Math.hypot(x - p.x, z - p.z) < radius + p.r + 1.2) return false;
      }
      return true;
    };
    const findSpot = (radius) => {
      for (let tries = 0; tries < 60; tries++) {
        const side = rand() < 0.5 ? -1 : 1;
        const x = side * (17 + rand() * 15);
        const z = 26 - rand() * 68;
        if (clearOf(x, z, radius)) {
          placed.push({ x, z, r: radius });
          return { x, z };
        }
      }
      return null;
    };

    // Bamboo: shared geometry, no shadow casting (48 small casters were
    // a big chunk of the shadow-pass cost).
    const bambooGeo = new THREE.CylinderGeometry(0.11, 0.14, 1, 6);
    for (let i = 0; i < 40; i++) {
      const spot = findSpot(0.5);
      if (!spot) continue;
      const h = 5 + rand() * 5;
      const stalk = new THREE.Mesh(bambooGeo, bambooMat);
      stalk.scale.y = h;
      stalk.position.set(spot.x, h / 2, spot.z);
      this.scene.add(stalk);
    }

    // Pines + sakura with shared geometries. Trunk base sits exactly on
    // the ground, canopy fully above the trunk and clear of everything.
    const trunkGeo = new THREE.CylinderGeometry(0.24, 0.38, 3.2, 7);
    const pineGeo = new THREE.ConeGeometry(2.3, 4.4, 7);
    const pineTopGeo = new THREE.ConeGeometry(1.5, 3.0, 7);
    const sakuraGeo = new THREE.DodecahedronGeometry(1.5, 1);
    for (let i = 0; i < 20; i++) {
      const isSakura = i % 3 === 0;
      const spot = findSpot(isSakura ? 2.6 : 2.5);
      if (!spot) continue;
      const { x, z } = spot;
      const s = 0.9 + rand() * 0.35;
      const tree = new THREE.Group();
      tree.position.set(x, 0, z);
      tree.scale.setScalar(s);
      tree.rotation.y = rand() * Math.PI * 2;

      const trunk = new THREE.Mesh(trunkGeo, trunkMat);
      trunk.position.y = 1.6;
      trunk.castShadow = true;
      tree.add(trunk);

      if (isSakura) {
        // Three canopy puffs centred over the trunk, all fully visible.
        const puffs = [[0, 4.1, 0, 1.15], [-1.05, 3.55, 0.35, 0.85], [1.05, 3.55, -0.35, 0.85]];
        for (const [px, py, pz, ps] of puffs) {
          const canopy = new THREE.Mesh(sakuraGeo, sakuraMat);
          canopy.scale.set(ps * 1.2, ps * 0.78, ps * 1.2);
          canopy.position.set(px, py, pz);
          canopy.castShadow = true;
          tree.add(canopy);
        }
      } else {
        const foliage = new THREE.Mesh(pineGeo, leavesMat);
        foliage.position.y = 4.6;
        foliage.castShadow = true;
        const top = new THREE.Mesh(pineTopGeo, leavesMat);
        top.position.y = 6.6;
        top.castShadow = true;
        tree.add(foliage, top);
      }
      this.scene.add(tree);
    }
  }

  _buildRain() {
    const count = 550;
    const geo = new THREE.BufferGeometry();
    const positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      positions[i * 3] = (Math.random() - 0.5) * 70;
      positions[i * 3 + 1] = Math.random() * 26;
      positions[i * 3 + 2] = (Math.random() - 0.5) * 70;
    }
    geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      color: 0x8da2c4,
      size: 0.11,
      transparent: true,
      opacity: 0.42,
    });
    this.rainParticles = new THREE.Points(geo, mat);
    this.scene.add(this.rainParticles);
  }

  getCameraColliders() {
    if (!this._cameraColliders || this._cameraColliders.length !== this.colliders.length) {
      this._cameraColliders = this.colliders.map((c) => c.box);
    }
    return this._cameraColliders;
  }

  isInShadowZone(pos) {
    return this.shadowZones.some(
      (z) => Math.hypot(pos.x - z.center.x, pos.z - z.center.z) <= z.radius
    );
  }

  isNearClimbableWall(pos, forward) {
    const px = pos.x + forward.x * 0.75;
    const py = pos.y + 0.9;
    const pz = pos.z + forward.z * 0.75;
    for (const { box, climbable } of this.colliders) {
      if (!climbable) continue;
      if (px > box.min.x - 0.35 && px < box.max.x + 0.35 &&
          py > box.min.y - 0.35 && py < box.max.y + 0.35 &&
          pz > box.min.z - 0.35 && pz < box.max.z + 0.35) return true;
    }
    return false;
  }

  resolveMovement(oldPos, nextPos, radius, height, velocity) {
    const pos = nextPos.clone();
    let grounded = false;

    if (pos.y <= 0) {
      pos.y = 0;
      velocity.y = 0;
      grounded = true;
    }

    for (const { box } of this.colliders) {
      const overlapX = pos.x + radius > box.min.x && pos.x - radius < box.max.x;
      const overlapZ = pos.z + radius > box.min.z && pos.z - radius < box.max.z;
      if (!overlapX || !overlapZ) continue;

      if (oldPos.y >= box.max.y - 0.15 && pos.y <= box.max.y) {
        pos.y = box.max.y;
        velocity.y = 0;
        grounded = true;
        continue;
      }

      if (pos.y < box.max.y - 0.1 && pos.y + height > box.min.y) {
        const pushLeft = pos.x + radius - box.min.x;
        const pushRight = box.max.x - (pos.x - radius);
        const pushFront = pos.z + radius - box.min.z;
        const pushBack = box.max.z - (pos.z - radius);
        const minPush = Math.min(pushLeft, pushRight, pushFront, pushBack);

        if (minPush === pushLeft) pos.x = box.min.x - radius;
        else if (minPush === pushRight) pos.x = box.max.x + radius;
        else if (minPush === pushFront) pos.z = box.min.z - radius;
        else pos.z = box.max.z + radius;
      }
    }

    return { position: pos, grounded };
  }

  applyLevelTheme(levelIndex, theme = {}) {
    const sky = theme.sky ?? 0x182640;
    const fogDensity = Math.min(0.0115, (theme.fogDensity ?? 0.012) * 0.62);
    const moonCol = theme.moonColor ?? 0xd9e5f8;
    this.weatherMode = theme.weather || 'rain';

    // Keep sky/fog lifted enough for crisp visibility across all 10 levels
    const liftedSky = new THREE.Color(sky).lerp(new THREE.Color(0x1b2a46), 0.42);
    this.scene.background = liftedSky;
    this.scene.fog = new THREE.FogExp2(liftedSky.getHex(), fogDensity);
    if (this.moonHalo) {
      this.moonHalo.material.color.setHex(moonCol);
    }
    if (this.rainParticles) {
      const mat = this.rainParticles.material;
      if (this.weatherMode === 'snow') {
        mat.color.setHex(0xeef6ff);
        mat.size = 0.12;
      } else if (this.weatherMode === 'embers') {
        mat.color.setHex(0xff7833);
        mat.size = 0.11;
      } else {
        mat.color.setHex(0x88a4d4);
        mat.size = 0.07;
      }
    }
  }

  setupLevelProps(levelIndex) {
    while (this.levelPropsGroup.children.length > 0) {
      const child = this.levelPropsGroup.children[0];
      this.levelPropsGroup.remove(child);
      disposeObject3D(child);
    }
    this.levelObjectives = [];
    this.secretRelic = null;

    const objectiveConfigs = [
      [{ pos: [-4, 1.0, 12], label: 'Recover Village Intelligence', color: 0x38bdf8 }],
      [
        { pos: [-8, 1.0, 8], label: 'Rescue Villager (1)', color: 0x4ade80 },
        { pos: [8, 1.0, -4], label: 'Rescue Villager (2)', color: 0x4ade80 },
      ],
      [
        { pos: [9, 1.0, 6], label: 'Inspect Bundle Clue', color: 0xa78bfa },
        { pos: [-9, 1.0, -10], label: 'Decode Forest Cipher', color: 0xa78bfa },
      ],
      [
        { pos: [-6, 1.1, 4], label: 'Activate West Shrine Seal', color: 0x60a5fa },
        { pos: [6, 1.1, -8], label: 'Activate East Shrine Seal', color: 0x60a5fa },
      ],
      [
        { pos: [-9, 0.9, 6], label: 'Sabotage Harbor Crate', color: 0xf97316 },
        { pos: [9, 0.9, -10], label: 'Detonate Supply Barrel', color: 0xf97316 },
      ],
      [
        { pos: [-7, 1.1, 2], label: 'Steal Clan Ledger', color: 0xfacc15 },
        { pos: [7, 1.1, -14], label: 'Steal Fortress Cipher', color: 0xfacc15 },
      ],
      [
        { pos: [-8, 1.1, 0], label: 'Channel Shadow Seal I', color: 0xc084fc },
        { pos: [8, 1.1, -16], label: 'Channel Shadow Seal II', color: 0xc084fc },
      ],
      [
        { pos: [-9, 1.0, 10], label: 'Rescue Capital Citizen (1)', color: 0x4ade80 },
        { pos: [9, 1.0, -2], label: 'Rescue Capital Citizen (2)', color: 0x4ade80 },
        { pos: [-6, 1.0, -16], label: 'Rescue Capital Citizen (3)', color: 0x4ade80 },
      ],
      [
        { pos: [-7, 1.1, 6], label: 'Read Betrayal Scroll I', color: 0xf43f5e },
        { pos: [7, 1.1, -14], label: 'Read Betrayal Scroll II', color: 0xf43f5e },
      ],
      [],
    ];

    const list = objectiveConfigs[levelIndex] || [];
    for (const cfg of list) {
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshStandardMaterial({
          color: cfg.color,
          emissive: cfg.color,
          emissiveIntensity: 0.85,
          roughness: 0.2,
          metalness: 0.6,
        })
      );
      mesh.position.set(cfg.pos[0], cfg.pos[1], cfg.pos[2]);
      const light = new THREE.PointLight(cfg.color, 2.0, 7);
      light.position.copy(mesh.position);
      this.levelPropsGroup.add(mesh, light);
      this.levelObjectives.push({
        label: cfg.label,
        mesh,
        light,
        completed: false,
      });
    }

    // Secret Shinobi Relic hidden off the main path in every level
    const sx = levelIndex % 2 === 0 ? -13 : 13;
    const sz = -6 - (levelIndex % 3) * 5;
    const relic = new THREE.Mesh(
      new THREE.TorusKnotGeometry(0.28, 0.08, 40, 8),
      new THREE.MeshStandardMaterial({ color: 0xfacc15, emissive: 0xb45309, emissiveIntensity: 0.6, metalness: 0.9, roughness: 0.2 })
    );
    relic.position.set(sx, 1.1, sz);
    this.levelPropsGroup.add(relic);
    this.secretRelic = { mesh: relic, collected: false };
  }

  getNearestObjective(pos) {
    for (const obj of this.levelObjectives) {
      if (obj.completed) continue;
      if (pos.distanceTo(obj.mesh.position) < 2.8) return obj;
    }
    return null;
  }

  checkSecretCollectible(pos) {
    if (!this.secretRelic || this.secretRelic.collected) return false;
    if (pos.distanceTo(this.secretRelic.mesh.position) < 2.2) {
      this.secretRelic.collected = true;
      this.secretRelic.mesh.visible = false;
      return true;
    }
    return false;
  }

  update(dt, playerPos) {
    const t = performance.now() * 0.004;
    for (const l of this.lanternLights) {
      l.light.intensity = l.base + Math.sin(t * 2.3 + l.phase) * 0.35;
    }

    for (const obj of this.levelObjectives) {
      if (!obj.completed) {
        obj.mesh.rotation.y += dt * 1.8;
        obj.mesh.position.y = 1.05 + Math.sin(t + obj.mesh.position.x) * 0.14;
      }
    }
    if (this.secretRelic && !this.secretRelic.collected) {
      this.secretRelic.mesh.rotation.y += dt * 2.4;
      this.secretRelic.mesh.rotation.x += dt * 1.1;
    }

    if (this.clouds) {
      for (const c of this.clouds) {
        c.mesh.position.x += c.speed * dt;
        if (c.mesh.position.x > 95) c.mesh.position.x = -95;
      }
    }

    if (this.kuroRibbons) {
      for (const r of this.kuroRibbons) {
        r.mesh.rotation.x = 0.55 + Math.sin(t * 1.8 + r.phase) * 0.22;
        r.mesh.rotation.y = Math.cos(t * 1.4 + r.phase) * 0.18;
      }
    }

    if (this.bundleMesh && this.bundleMesh.visible) {
      this.bundleMesh.rotation.y += dt * 0.6;
      this.bundleMesh.position.y = 1.15 + Math.sin(t) * 0.08;
    }

    if (this.rainParticles) {
      const posAttr = this.rainParticles.geometry.getAttribute('position');
      const fallSpeed = this.weatherMode === 'snow' ? 4.5 : this.weatherMode === 'embers' ? -3.2 : 24;
      for (let i = 0; i < posAttr.count; i++) {
        let y = posAttr.getY(i) - dt * fallSpeed;
        if (y < 0) y = 26;
        if (y > 26) y = 0.5;
        posAttr.setY(i, y);
      }
      posAttr.needsUpdate = true;
      this.rainParticles.position.x = playerPos.x;
      this.rainParticles.position.z = playerPos.z;
    }
  }
}
