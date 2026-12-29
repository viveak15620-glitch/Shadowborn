import * as THREE from 'three';

function createScaleColorTexture() {
  const c = document.createElement('canvas'); c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#7e1414'; ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 14) {
    const offset = (y / 14) % 2 === 0 ? 0 : 9;
    for (let x = -9; x < 256; x += 18) {
      const g = ctx.createRadialGradient(x + offset + 9, y + 5, 1, x + offset + 9, y + 8, 11);
      g.addColorStop(0, '#e05545'); g.addColorStop(0.55, '#a81f1f'); g.addColorStop(1, '#4d0a0a');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.arc(x + offset + 9, y + 7, 9.5, 0, Math.PI * 2); ctx.fill();
      ctx.strokeStyle = 'rgba(255,190,130,0.35)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(x + offset + 9, y + 7, 8.6, Math.PI * 1.15, Math.PI * 1.75); ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping; tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(3, 2);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}
function createScaleBumpTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#606060';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 14) {
    const offset = (y / 14) % 2 === 0 ? 0 : 9;
    for (let x = -9; x < 256; x += 18) {
      const g = ctx.createRadialGradient(x + offset + 9, y + 7, 1, x + offset + 9, y + 7, 10);
      g.addColorStop(0, '#f2f2f2');
      g.addColorStop(0.7, '#888888');
      g.addColorStop(1, '#303030');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(x + offset + 9, y + 7, 9, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 2);
  return tex;
}

export class DragonLoader3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.active = false;
    this.rafId = null;
    this.progress = 0;

    this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.55;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(40, 420 / 86, 0.1, 60);
    this.camera.position.set(0, 0.35, 5.6);
    this.camera.lookAt(0, 0, 0);

    const hemi = new THREE.HemisphereLight(0xbdd4ff, 0x4a1a0c, 1.55);
    const keyLight = new THREE.DirectionalLight(0xffe9cc, 3.0);
    keyLight.position.set(4, 6, 6);
    const rimLight = new THREE.DirectionalLight(0xaad0ff, 1.8);
    rimLight.position.set(-5, 4, -4);
    this.fireLight = new THREE.PointLight(0xff5511, 2.8, 9);
    this.scene.add(hemi, keyLight, rimLight, this.fireLight);

    this.dragonGroup = new THREE.Group();
    this.dragonGroup.scale.setScalar(1.9);
    this.segments = [];
    this.legs = [];
    this.whiskers = [];
    this._buildEasternDragon();
    this.scene.add(this.dragonGroup);

    const emberCount = 42;
    const geo = new THREE.BufferGeometry();
    this.emberPositions = new Float32Array(emberCount * 3);
    this.emberLife = new Float32Array(emberCount);
    for (let i = 0; i < emberCount; i++) {
      this.emberLife[i] = Math.random();
    }
    geo.setAttribute('position', new THREE.BufferAttribute(this.emberPositions, 3));
    this.embers = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ color: 0xff8c33, size: 0.1, transparent: true, opacity: 0.9 })
    );
    this.scene.add(this.embers);
  }

  _buildEasternDragon() {
    const scaleBump = createScaleBumpTexture();
    const scaleMat = new THREE.MeshStandardMaterial({
      map: createScaleColorTexture(),
      color: 0xffffff,
      roughness: 0.28,
      metalness: 0.52,
      bumpMap: scaleBump,
      bumpScale: 0.09,
    });
    const bellyMat = new THREE.MeshStandardMaterial({
      color: 0xd99b4e,
      roughness: 0.42,
      metalness: 0.35,
    });
    const hornMat = new THREE.MeshStandardMaterial({
      color: 0xe6c88a,
      roughness: 0.32,
      metalness: 0.45,
    });
    const maneMat = new THREE.MeshStandardMaterial({
      color: 0x5c0808,
      roughness: 0.65,
    });
    const eyeMat = new THREE.MeshBasicMaterial({ color: 0xffe066 });

    const head = new THREE.Group();
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 14), scaleMat);
    skull.scale.set(1.25, 0.85, 0.92);

    const snout = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.18, 0.52, 10), scaleMat);
    snout.rotation.z = -Math.PI / 2;
    snout.position.set(0.32, 0.02, 0);

    const lowerJaw = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.075, 0.15), bellyMat);
    lowerJaw.position.set(0.26, -0.09, 0);
    lowerJaw.rotation.z = -0.14;

    for (const side of [-1, 1]) {
      const hornMain = new THREE.Mesh(new THREE.ConeGeometry(0.036, 0.44, 8), hornMat);
      hornMain.position.set(-0.16, 0.22, side * 0.1);
      hornMain.rotation.z = 0.78;
      hornMain.rotation.x = side * 0.22;
      head.add(hornMain);

      const hornBranch = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.2, 6), hornMat);
      hornBranch.position.set(-0.22, 0.26, side * 0.13);
      hornBranch.rotation.z = 0.25;
      head.add(hornBranch);

      const eye = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), eyeMat);
      eye.position.set(0.18, 0.07, side * 0.14);
      head.add(eye);

      const whisker = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.52, 6), hornMat);
      whisker.position.set(0.36, -0.02, side * 0.14);
      whisker.rotation.z = Math.PI / 2 + 0.25;
      whisker.rotation.y = side * -0.45;
      head.add(whisker);
      this.whiskers.push({ mesh: whisker, side });
    }

    for (let m = 0; m < 4; m++) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.34, 6), maneMat);
      tuft.position.set(-0.18, 0.12 - m * 0.05, (m - 1.5) * 0.07);
      tuft.rotation.z = 1.15;
      head.add(tuft);
    }

    // teeth rows, nostrils, brow ridges, tongue — realistic head detail
    const toothMat = new THREE.MeshStandardMaterial({ color: 0xf5ecd8, roughness: 0.35 });
    for (let ti = 0; ti < 6; ti++) {
      const tooth = new THREE.Mesh(new THREE.ConeGeometry(0.016, ti % 3 === 0 ? 0.09 : 0.055, 6), toothMat);
      tooth.position.set(0.14 + ti * 0.075, -0.075, (ti % 2 ? 0.055 : -0.055));
      tooth.rotation.x = Math.PI;
      head.add(tooth);
      const toothUp = new THREE.Mesh(new THREE.ConeGeometry(0.013, 0.045, 6), toothMat);
      toothUp.position.set(0.18 + ti * 0.07, -0.115, (ti % 2 ? -0.045 : 0.045));
      head.add(toothUp);
    }
    const tongue = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.025, 0.07),
      new THREE.MeshStandardMaterial({ color: 0xb83a4a, roughness: 0.4 }));
    tongue.position.set(0.34, -0.085, 0); tongue.rotation.z = -0.1;
    head.add(tongue);
    for (const side of [-1, 1]) {
      const nostril = new THREE.Mesh(new THREE.SphereGeometry(0.028, 8, 8),
        new THREE.MeshStandardMaterial({ color: 0x2a0808, roughness: 0.7 }));
      nostril.position.set(0.52, 0.075, side * 0.055); nostril.scale.set(1, 0.7, 1);
      head.add(nostril);
      const brow = new THREE.Mesh(new THREE.ConeGeometry(0.045, 0.22, 6), maneMat);
      brow.position.set(0.16, 0.16, side * 0.15);
      brow.rotation.z = 1.25; brow.rotation.x = side * 0.5;
      head.add(brow);
      const earFin = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.3, 6), maneMat);
      earFin.position.set(-0.2, 0.02, side * 0.2);
      earFin.rotation.z = 1.5; earFin.rotation.x = side * 0.7; earFin.scale.z = 0.35;
      head.add(earFin);
    }
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.42, 7), hornMat);
    beard.position.set(0.42, -0.26, 0); beard.rotation.x = Math.PI; beard.rotation.z = -0.25;
    head.add(beard);
    head.add(skull, snout, lowerJaw);
    this.dragonGroup.add(head);
    this.segments.push({ mesh: head, offset: 0 });

    const segCount = 18;
    for (let i = 1; i <= segCount; i++) {
      const t = i / segCount;
      const radius = 0.21 * (1 - t * 0.84);
      const seg = new THREE.Group();

      const body = new THREE.Mesh(new THREE.SphereGeometry(radius, 14, 12), scaleMat);
      body.scale.set(1.45, 0.92, 0.96);
      seg.add(body);

      const belly = new THREE.Mesh(new THREE.SphereGeometry(radius * 0.78, 10, 8), bellyMat);
      belly.position.y = -radius * 0.32;
      belly.scale.set(1.3, 0.6, 0.85);
      seg.add(belly);

      // segmented belly plate ring
      const plate = new THREE.Mesh(new THREE.TorusGeometry(radius * 0.92, radius * 0.1, 6, 18), bellyMat);
      plate.rotation.y = Math.PI / 2; plate.scale.set(1, 0.92, 1);
      seg.add(plate);
      const spike = new THREE.Mesh(new THREE.ConeGeometry(radius * 0.28, radius * 1.15, 6), hornMat);
      spike.position.y = radius * 1.05;
      spike.rotation.z = 0.42;
      seg.add(spike);

      if (i === 4 || i === 11) {
        for (const side of [-1, 1]) {
          const leg = new THREE.Group();
          leg.position.set(0, -radius * 0.3, side * radius * 0.85);
          const thigh = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.16, 4, 8), scaleMat);
          thigh.position.y = -0.09;
          thigh.rotation.z = 0.45;
          leg.add(thigh);
          for (let toe = -1; toe <= 1; toe++) { // three-toed claw foot
            const claw = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.13, 5), hornMat);
            claw.position.set(-0.05 + Math.abs(toe) * 0.02, -0.21, toe * 0.045);
            claw.rotation.z = 1.25; claw.rotation.y = toe * 0.45;
            leg.add(claw);
          }
          seg.add(leg);
          this.legs.push({ mesh: leg, phase: i + side });
        }
      }

      if (i === segCount) { // tail fin fan
        for (let f = -2; f <= 2; f++) {
          const fin = new THREE.Mesh(new THREE.ConeGeometry(0.05, 0.34, 6), maneMat);
          fin.position.set(-0.16, f * 0.045, 0);
          fin.rotation.z = Math.PI / 2 + f * 0.34; fin.scale.z = 0.3;
          seg.add(fin);
        }
      }
      seg.position.x = -i * 0.2;
      this.dragonGroup.add(seg);
      this.segments.push({ mesh: seg, offset: i * 0.38 });
    }
  }

  setProgress(percent) {
    this.progress = Math.max(0, Math.min(1, percent / 100));
  }

  start() {
    if (this.active) return;
    this.active = true;
    const startTime = performance.now();

    const render = (now) => {
      if (!this.active) return;
      this.rafId = requestAnimationFrame(render);

      const rect = this.canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.renderer.setSize(rect.width, rect.height, false);
        this.camera.aspect = rect.width / rect.height;
        this.camera.updateProjectionMatrix();
      }

      const t = (now - startTime) * 0.0045;
      const headX = THREE.MathUtils.lerp(-3.2, 3.4, this.progress);
      this.dragonGroup.position.x = headX;
      this.fireLight.position.set(headX + 0.5, 0.2, 1.2);

      for (let i = 0; i < this.segments.length; i++) {
        const s = this.segments[i];
        s.mesh.position.y = Math.sin(t * 2.4 - s.offset) * (0.08 + i * 0.011);
        s.mesh.position.z = Math.cos(t * 2.0 - s.offset) * (0.05 + i * 0.012);
        if (i === 0) {
          s.mesh.rotation.z = Math.cos(t * 2.4) * 0.15;
        }
      }

      for (const l of this.legs) {
        l.mesh.rotation.z = Math.sin(t * 2.6 + l.phase) * 0.35;
      }

      for (const w of this.whiskers) {
        w.mesh.rotation.x = Math.sin(t * 3.2 + w.side) * 0.22;
      }

      const posAttr = this.embers.geometry.getAttribute('position');
      for (let i = 0; i < this.emberLife.length; i++) {
        this.emberLife[i] += 0.025;
        if (this.emberLife[i] >= 1) {
          this.emberLife[i] = 0;
          this.emberPositions[i * 3] = headX - 0.5 - Math.random() * 2.6;
          this.emberPositions[i * 3 + 1] = (Math.random() - 0.5) * 0.45;
          this.emberPositions[i * 3 + 2] = (Math.random() - 0.5) * 0.45;
        } else {
          this.emberPositions[i * 3] -= 0.045;
          this.emberPositions[i * 3 + 1] += 0.008;
        }
      }
      posAttr.needsUpdate = true;

      this.renderer.render(this.scene, this.camera);
    };

    this.rafId = requestAnimationFrame(render);
  }

  stop() {
    this.active = false;
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
  }
}
