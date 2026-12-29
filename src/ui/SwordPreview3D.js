import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { buildKatanaMesh, createClothMaterial } from '../entities/CharacterDetails.js';
import { disposeObject3D } from '../core/dispose.js';

export class SwordPreview3D {
  constructor() {
    this.canvas = null;
    this.renderer = null;
    this.active = false;
    this.rafId = null;
    this.mode = 'showcase'; // 'showcase' | 'inspect360'

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(36, 1.4, 0.1, 30);
    this.camera.position.set(0, 0.18, 2.35);

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x1e1410, 1.25);
    const key = new THREE.DirectionalLight(0xffffff, 3.6);
    key.position.set(2.4, 3.8, 3.0);
    const rim = new THREE.DirectionalLight(0xbfe3ff, 2.4);
    rim.position.set(-2.8, 1.4, -2.2);
    const under = new THREE.PointLight(0xff8c33, 1.6, 6);
    under.position.set(0, -0.8, 1.2);
    this.rarityLight = new THREE.PointLight(0xffd43b, 2.2, 5);
    this.rarityLight.position.set(-1.2, 0.4, 1.0);
    this.scene.add(hemi, key, rim, under, this.rarityLight);

    // Floating forge embers & sakura dust in 3D Armory space
    const pCount = 48;
    const pGeo = new THREE.BufferGeometry();
    this.pPos = new Float32Array(pCount * 3);
    for (let i = 0; i < pCount; i++) {
      this.pPos[i * 3] = (Math.random() - 0.5) * 3.6;
      this.pPos[i * 3 + 1] = (Math.random() - 0.5) * 2.2;
      this.pPos[i * 3 + 2] = (Math.random() - 0.5) * 1.6;
    }
    pGeo.setAttribute('position', new THREE.BufferAttribute(this.pPos, 3));
    this.embers = new THREE.Points(
      pGeo,
      new THREE.PointsMaterial({ color: 0xffb74d, size: 0.022, transparent: true, opacity: 0.72 })
    );
    this.scene.add(this.embers);

    this.pivot = new THREE.Group();
    this.standGroup = this._buildKatanaStand();
    this.ringMesh = this._build360Ring();
    this.scene.add(this.pivot, this.standGroup, this.ringMesh);

    // Interactive orbit state for inspect360
    this.rotY = 0;
    this.rotX = 0.08;
    this.zoomDist = 1.55;
    this.panX = 0;
    this.panY = 0;
    this.targetRotY = 0;
    this.targetRotX = 0.08;
    this.targetZoom = 1.55;
    this.targetPanX = 0;
    this.targetPanY = 0;
    this.autoSpin = true;
    this._dragging = false;
    this._panning = false;
    this._lastX = 0;
    this._lastY = 0;
  }

  _createWoodTexture() {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#24140d';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const v = Math.sin(y * 0.12) * 10 + (Math.random() - 0.5) * 12;
      ctx.fillStyle = `rgb(${Math.max(18, 36 + v)}, ${Math.max(10, 20 + v * 0.5)}, ${Math.max(6, 13 + v * 0.3)})`;
      ctx.fillRect(0, y, 256, 2);
    }
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  _createStandPatternTexture(sword = {}) {
    const c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext('2d');
    const pattern = sword.standPattern || 'seigaiha_waves';
    const accentHex = `#${(sword.standHookColor ?? 0xe6c15a).toString(16).padStart(6, '0')}`;

    // Rich wood/lacquer grain base
    ctx.fillStyle = '#d4c8bc';
    ctx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 2) {
      const v = Math.sin(y * 0.14) * 14 + (Math.random() - 0.5) * 10;
      const g = Math.max(150, Math.min(235, 200 + v));
      ctx.fillStyle = `rgb(${g}, ${Math.round(g * 0.94)}, ${Math.round(g * 0.88)})`;
      ctx.fillRect(0, y, 256, 2);
    }

    ctx.strokeStyle = accentHex;
    ctx.fillStyle = accentHex;
    ctx.globalAlpha = 0.52;

    if (pattern === 'seigaiha_waves' || pattern === 'jade_swirls') {
      ctx.lineWidth = 2;
      for (let y = 32; y < 256; y += 48) {
        for (let x = 24; x < 256; x += 48) {
          ctx.beginPath();
          ctx.arc(x, y, 18, Math.PI, 0);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x, y, 10, Math.PI, 0);
          ctx.stroke();
        }
      }
    } else if (pattern === 'asanoha_diamonds' || pattern === 'riveted_grid') {
      ctx.lineWidth = 1.6;
      for (let y = 16; y < 256; y += 36) {
        for (let x = 16; x < 256; x += 36) {
          ctx.strokeRect(x, y, 26, 26);
          ctx.beginPath();
          ctx.arc(x + 13, y + 13, 3, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (pattern === 'shuriken_dots' || pattern === 'lunar_dots') {
      for (let y = 20; y < 256; y += 32) {
        for (let x = 20; x < 256; x += 32) {
          ctx.beginPath();
          ctx.arc(x, y, 3.2, 0, Math.PI * 2);
          ctx.fill();
          ctx.beginPath();
          ctx.arc(x + 16, y + 16, 1.8, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (pattern === 'kiku_filigree' || pattern === 'flame_scales' || pattern === 'crimson_runes') {
      ctx.lineWidth = 2;
      for (let y = 32; y < 256; y += 48) {
        for (let x = 32; x < 256; x += 48) {
          ctx.beginPath();
          ctx.moveTo(x, y - 14);
          ctx.lineTo(x + 12, y);
          ctx.lineTo(x, y + 14);
          ctx.lineTo(x - 12, y);
          ctx.closePath();
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(x, y, 3.5, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else {
      ctx.lineWidth = 2;
      for (let y = 24; y < 256; y += 36) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(256, y);
        ctx.stroke();
      }
    }

    ctx.globalAlpha = 1;
    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    return tex;
  }

  _addMiniDragon(parent, x, y, z, scale, mat, flip = 1) {
    const dg = new THREE.Group();
    const coil = new THREE.Mesh(new THREE.TorusGeometry(0.028 * scale, 0.007 * scale, 8, 16, Math.PI * 1.45), mat);
    coil.rotation.z = 0.4 * flip;
    const head = new THREE.Mesh(new THREE.ConeGeometry(0.014 * scale, 0.036 * scale, 6), mat);
    head.position.set(0.026 * scale * flip, 0.018 * scale, 0.006 * scale);
    head.rotation.z = -0.75 * flip;
    const horn = new THREE.Mesh(new THREE.ConeGeometry(0.006 * scale, 0.022 * scale, 5), mat);
    horn.position.set(0.018 * scale * flip, 0.034 * scale, 0.006 * scale);
    dg.add(coil, head, horn);
    dg.position.set(x, y, z);
    parent.add(dg);
  }

  _buildKatanaStand(sword = {}) {
    const g = new THREE.Group();
    const woodTex = this._createStandPatternTexture(sword);
    const standStyle = sword.standStyle || 'classic_lacquer';
    const primaryCol = sword.standPrimary ?? 0x4a1216;
    const secondaryCol = sword.standSecondary ?? 0x1a090b;
    const hookCol = sword.standHookColor ?? 0xe6c15a;
    const velvetCol = sword.standVelvetColor ?? 0x7a1216;
    const gemCol = sword.standGemColor ?? 0x3b82f6;

    const primaryMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      color: primaryCol,
      roughness: 0.34,
      metalness: standStyle === 'shinobi_slate' ? 0.28 : 0.16,
    });
    const secondaryMat = new THREE.MeshStandardMaterial({
      map: woodTex,
      color: secondaryCol,
      roughness: 0.38,
      metalness: 0.14,
    });
    const hookMat = new THREE.MeshStandardMaterial({
      color: hookCol,
      metalness: 0.92,
      roughness: 0.18,
    });
    const gemMat = new THREE.MeshStandardMaterial({
      color: gemCol,
      emissive: gemCol,
      emissiveIntensity: 0.85,
      metalness: 0.2,
      roughness: 0.1,
    });
    const velvetMat = createClothMaterial(velvetCol, 0.95);

    // Ensure every sword fits cleanly on its stand cradles
    const spanX = standStyle === 'obsidian_pedestal' ? 0.24 : standStyle === 'fortress_ironwood' ? 0.34 : 0.29;

    for (const sx of [-spanX, spanX]) {
      const sign = sx < 0 ? -1 : 1;
      // Distinct ancient base feet per standStyle
      if (standStyle === 'dojo_bamboo') {
        const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.38, 12), secondaryMat);
        foot.rotation.x = Math.PI / 2;
        foot.position.set(sx, -0.36, 0);
        g.add(foot);
      } else if (standStyle === 'shinobi_slate' || standStyle === 'obsidian_pedestal') {
        const step1 = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.028, 0.36), secondaryMat);
        step1.position.set(sx, -0.365, 0);
        const step2 = new THREE.Mesh(new THREE.BoxGeometry(0.088, 0.026, 0.26), primaryMat);
        step2.position.set(sx, -0.34, 0);
        g.add(step1, step2);
      } else {
        const foot = new THREE.Mesh(new THREE.BoxGeometry(0.086, 0.04, 0.4), secondaryMat);
        foot.position.set(sx, -0.36, 0);
        g.add(foot);
        for (const sz of [-0.2, 0.2]) {
          const scroll = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.03, 0.058, 10), hookMat);
          scroll.rotation.x = sz > 0 ? -0.5 : 0.5;
          scroll.position.set(sx, -0.345, sz);
          g.add(scroll);
        }
      }

      // Distinct vertical pillar per standStyle + side inlaid dots & gems
      if (standStyle === 'dojo_bamboo') {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.028, 0.3, 12), primaryMat);
        pole.position.set(sx, -0.2, 0);
        const node = new THREE.Mesh(new THREE.TorusGeometry(0.027, 0.005, 8, 14), hookMat);
        node.rotation.x = Math.PI / 2;
        node.position.set(sx, -0.18, 0);
        g.add(pole, node);
      } else if (standStyle === 'void_ebony' || standStyle === 'crimson_obsidian') {
        const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.044, 0.29, 8), primaryMat);
        pillar.position.set(sx, -0.2, 0);
        const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.034, 0.024, 8), hookMat);
        collar.position.set(sx, -0.072, 0);
        g.add(pillar, collar);
      } else {
        const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.28, 0.096), primaryMat);
        pillar.position.set(sx, -0.2, 0);
        const collarTop = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.024, 0.108), hookMat);
        collarTop.position.set(sx, -0.072, 0);
        g.add(pillar, collarTop);
      }

      // Embedded Glowing Gem on each pillar front
      const pillarGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.015, 0), gemMat);
      pillarGem.position.set(sx, -0.21, 0.052);
      g.add(pillarGem);

      // Miniature Coiled Dragons on ornate stands
      if (
        standStyle === 'classic_lacquer' ||
        standStyle === 'imperial_ivory_gold' ||
        standStyle === 'crimson_obsidian' ||
        standStyle === 'void_ebony' ||
        standStyle === 'fortress_ironwood'
      ) {
        this._addMiniDragon(g, sx + sign * 0.038, -0.14, 0.04, 0.95, hookMat, sign);
      }

      // Distinct Stand Cradle Hooks (resting at y = -0.045)
      if (standStyle === 'crimson_obsidian' || standStyle === 'void_ebony') {
        const baseHook = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.01, 10, 16, Math.PI), hookMat);
        baseHook.rotation.z = Math.PI;
        baseHook.position.set(sx, -0.038, 0);
        g.add(baseHook);
        for (const sz of [-0.034, 0.034]) {
          const horn = new THREE.Mesh(new THREE.ConeGeometry(0.008, 0.045, 6), hookMat);
          horn.position.set(sx, -0.012, sz);
          horn.rotation.x = sz > 0 ? 0.35 : -0.35;
          g.add(horn);
        }
      } else if (standStyle === 'shinobi_slate' || standStyle === 'obsidian_pedestal') {
        const vLeft = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.054, 0.014), hookMat);
        vLeft.position.set(sx, -0.038, -0.022);
        vLeft.rotation.x = -0.45;
        const vRight = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.054, 0.014), hookMat);
        vRight.position.set(sx, -0.038, 0.022);
        vRight.rotation.x = 0.45;
        const pad = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.012, 0.028), velvetMat);
        pad.position.set(sx, -0.048, 0);
        g.add(vLeft, vRight, pad);
      } else {
        const cradleOuter = new THREE.Mesh(new THREE.TorusGeometry(0.037, 0.011, 10, 16, Math.PI), hookMat);
        cradleOuter.rotation.z = Math.PI;
        cradleOuter.position.set(sx, -0.038, 0);
        const cradleVelvet = new THREE.Mesh(new THREE.TorusGeometry(0.033, 0.008, 8, 14, Math.PI), velvetMat);
        cradleVelvet.rotation.z = Math.PI;
        cradleVelvet.position.set(sx, -0.037, 0);
        g.add(cradleOuter, cradleVelvet);
      }
    }

    // Stretcher Bars + Inlaid Gold/Bronze Dots + Center Gem Crest
    const barW = spanX * 2 + 0.08;
    const upperBar = new THREE.Mesh(new THREE.BoxGeometry(barW, 0.034, 0.04), primaryMat);
    upperBar.position.set(0, -0.15, 0);
    const lowerBar = new THREE.Mesh(new THREE.BoxGeometry(barW + 0.02, 0.04, 0.046), secondaryMat);
    lowerBar.position.set(0, -0.29, 0);
    g.add(upperBar, lowerBar);

    // Decorative inlaid dots along lower stretcher bar
    for (let dx = -spanX + 0.08; dx <= spanX - 0.08; dx += 0.08) {
      const dot = new THREE.Mesh(new THREE.SphereGeometry(0.008, 8, 8), hookMat);
      dot.position.set(dx, -0.29, 0.026);
      g.add(dot);
    }

    // Unique Center Ancient Crest + Glowing Center Gem + Twin Dragons on Upper Bar
    const crestRing = new THREE.Mesh(
      standStyle === 'imperial_ivory_gold'
        ? new THREE.TorusGeometry(0.044, 0.008, 10, 24)
        : new THREE.TorusGeometry(0.036, 0.007, 8, 20),
      hookMat
    );
    crestRing.position.set(0, -0.15, 0.024);
    const centerGem = new THREE.Mesh(new THREE.OctahedronGeometry(0.022, 0), gemMat);
    centerGem.position.set(0, -0.15, 0.028);
    g.add(crestRing, centerGem);

    if (standStyle === 'imperial_ivory_gold' || standStyle === 'arched_oak' || standStyle === 'jade_scholar') {
      this._addMiniDragon(g, -0.075, -0.15, 0.026, 0.75, hookMat, -1);
      this._addMiniDragon(g, 0.075, -0.15, 0.026, 0.75, hookMat, 1);
    }

    return g;
  }

  _build360Ring() {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(0.76, 0.785, 64),
      new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.75, side: THREE.DoubleSide })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(0, -0.58, 0);
    return ring;
  }

  _bindControls(canvas) {
    if (canvas._boundPreview) return;
    canvas._boundPreview = true;

    canvas.addEventListener('mousedown', (e) => {
      if (this.mode !== 'inspect360') return;
      this.autoSpin = false;
      this._dragging = true;
      this._panning = e.button === 2 || e.shiftKey;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
    });

    window.addEventListener('mousemove', (e) => {
      if (!this._dragging || this.mode !== 'inspect360') return;
      const dx = e.clientX - this._lastX;
      const dy = e.clientY - this._lastY;
      this._lastX = e.clientX;
      this._lastY = e.clientY;
      if (this._panning) {
        this.targetPanX = Math.max(-0.8, Math.min(0.8, this.targetPanX - dx * 0.003));
        this.targetPanY = Math.max(-0.5, Math.min(0.5, this.targetPanY + dy * 0.003));
      } else {
        this.targetRotY += dx * 0.012;
        this.targetRotX = Math.max(-1.0, Math.min(1.0, this.targetRotX + dy * 0.01));
      }
    });

    window.addEventListener('mouseup', () => {
      this._dragging = false;
    });

    canvas.addEventListener('wheel', (e) => {
      if (this.mode !== 'inspect360') return;
      e.preventDefault();
      this.targetZoom = Math.max(0.95, Math.min(3.2, this.targetZoom + e.deltaY * 0.002));
    }, { passive: false });

    canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  }

  resetCamera() {
    this.targetRotY = 0;
    this.targetRotX = 0.08;
    this.targetZoom = 1.55;
    this.targetPanX = 0;
    this.targetPanY = 0;
    this.autoSpin = true;
  }

  focusPart(part) {
    this.autoSpin = false;
    if (part === 'blade') {
      this.targetPanX = -0.25;
      this.targetPanY = 0.02;
      this.targetZoom = 1.0;
      this.targetRotY = 0.25;
      this.targetRotX = 0.1;
    } else if (part === 'tsuba') {
      this.targetPanX = 0.22;
      this.targetPanY = 0.05;
      this.targetZoom = 0.85;
      this.targetRotY = 0.75;
      this.targetRotX = 0.2;
    } else if (part === 'tsuka') {
      this.targetPanX = 0.42;
      this.targetPanY = 0.08;
      this.targetZoom = 0.9;
      this.targetRotY = 0.35;
      this.targetRotX = 0.12;
    } else if (part === 'kashira') {
      this.targetPanX = 0.56;
      this.targetPanY = 0.1;
      this.targetZoom = 0.8;
      this.targetRotY = 1.2;
      this.targetRotX = 0.15;
    } else if (part === 'saya') {
      this.targetPanX = -0.1;
      this.targetPanY = 0.0;
      this.targetZoom = 1.35;
      this.targetRotY = Math.PI * 0.85;
      this.targetRotX = 0.18;
    }
  }

  attach(canvas, sword, mode = 'showcase') {
    if (!canvas) return;
    this.mode = mode;
    const rarityHex = {
      Common: 0xcbd5e1,
      Rare: 0x3b82f6,
      Epic: 0xa855f7,
      Legendary: 0xf59e0b,
      Mythical: 0xef4444,
    };
    if (this.rarityLight) {
      this.rarityLight.color.setHex(rarityHex[sword.rarity] || 0xf59e0b);
    }
    if (this.canvas !== canvas || !this.renderer) {
      this.canvas = canvas;
      this.renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true });
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
      this.renderer.toneMappingExposure = 1.35;
      const pmrem = new THREE.PMREMGenerator(this.renderer);
      this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }
    this._bindControls(canvas);

    while (this.pivot.children.length > 0) {
      const child = this.pivot.children[0];
      this.pivot.remove(child);
      disposeObject3D(child);
    }

    if (this.standGroup) {
      this.scene.remove(this.standGroup);
      disposeObject3D(this.standGroup);
    }
    this.standGroup = this._buildKatanaStand(sword);
    this.scene.add(this.standGroup);

    const mesh = buildKatanaMesh({
      bladeColor: sword.bladeStyle === 'wood' ? sword.bladeColor : 0xdbe4ef,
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
      scale: 1.0,
    });

    if (mode === 'showcase') {
      this.standGroup.visible = true;
      this.ringMesh.visible = false;
      // Rest katana flush inside the velvet U-cradle hooks (y = -0.062) and fit completely inside the stand
      mesh.rotation.y = Math.PI / 2;
      mesh.rotation.z = 0.0;
      mesh.position.set(0.45, 0, 0);
      const normScale = THREE.MathUtils.clamp((sword.scaleLength || 1.0) * 0.72, 0.64, 0.82);
      this.pivot.scale.setScalar(normScale);
      this.pivot.position.set(0, -0.062, 0);
      this.pivot.rotation.set(0, 0, 0);
      this.camera.position.set(0, 0.03, 3.05);
      this.camera.lookAt(0, -0.1, 0);
    } else {
      this.standGroup.visible = false;
      this.ringMesh.visible = false; // red ring removed: clean showcase
      mesh.rotation.y = Math.PI / 2;
      mesh.rotation.z = 0.16;
      mesh.position.set(0.42, 0, 0);
      // Frame weapon to fill ~70% of preview width regardless of type.
      this.pivot.scale.setScalar(1.5);
      this.pivot.position.set(0, -0.05, 0);
      this.resetCamera();
    }

    this.pivot.add(mesh);
    if (!this.active) this.start();
  }

  start() {
    if (this.active) return;
    this.active = true;
    const render = () => {
      if (!this.active) return;
      this.rafId = requestAnimationFrame(render);
      if (!this.canvas || !this.renderer) return;

      const rect = this.canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        this.renderer.setSize(rect.width, rect.height, false);
        this.camera.aspect = rect.width / rect.height;
        this.camera.updateProjectionMatrix();
      }

      if (this.mode === 'showcase') {
        this.pivot.rotation.y = Math.sin(performance.now() * 0.0012) * 0.14;
      } else {
        if (this.autoSpin) {
          this.targetRotY += 0.012;
        }
        this.rotY = THREE.MathUtils.lerp(this.rotY, this.targetRotY, 0.12);
        this.rotX = THREE.MathUtils.lerp(this.rotX, this.targetRotX, 0.12);
        this.zoomDist = THREE.MathUtils.lerp(this.zoomDist, this.targetZoom, 0.12);
        this.panX = THREE.MathUtils.lerp(this.panX, this.targetPanX, 0.12);
        this.panY = THREE.MathUtils.lerp(this.panY, this.targetPanY, 0.12);

        this.pivot.rotation.y = this.rotY;
        this.pivot.rotation.x = this.rotX;
        this.camera.position.set(this.panX, this.panY + 0.08, this.zoomDist);
        this.camera.lookAt(this.panX, this.panY, 0);
      }

      if (this.embers) {
        const attr = this.embers.geometry.getAttribute('position');
        for (let i = 0; i < attr.count; i++) {
          let y = attr.getY(i) + 0.0025;
          let x = attr.getX(i) + Math.sin(performance.now() * 0.001 + i) * 0.0008;
          if (y > 1.1) y = -1.1;
          attr.setXY(i, x, y);
        }
        attr.needsUpdate = true;
      }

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
