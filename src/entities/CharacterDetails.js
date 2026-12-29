import * as THREE from 'three';

let cachedSkinTex = null;
let cachedSkinBump = null;
let cachedHairTex = null;
let cachedClothBump = null;
let cachedArmorBump = null;
let cachedTsukaTex = null;
let cachedWoodTex = null;
let cachedBladeTex = null;

function createCanvas(size = 256) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  return { c, ctx: c.getContext('2d') };
}

function getSkinTextures() {
  if (cachedSkinTex && cachedSkinBump) {
    return { map: cachedSkinTex, bumpMap: cachedSkinBump };
  }

  const { c, ctx } = createCanvas(256);
  const grad = ctx.createRadialGradient(128, 120, 18, 128, 128, 140);
  grad.addColorStop(0, '#e3bfa6');
  grad.addColorStop(0.6, '#cc9f82');
  grad.addColorStop(1, '#9b7159');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = 'rgba(138, 72, 54, 0.16)';
  ctx.beginPath();
  ctx.ellipse(84, 148, 26, 15, 0, 0, Math.PI * 2);
  ctx.ellipse(172, 148, 26, 15, 0, 0, Math.PI * 2);
  ctx.fill();

  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 256;
    const y = Math.random() * 256;
    ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.03)' : 'rgba(60,30,20,0.04)';
    ctx.fillRect(x, y, 1.5, 1.5);
  }

  cachedSkinTex = new THREE.CanvasTexture(c);
  cachedSkinTex.colorSpace = THREE.SRGBColorSpace;

  const b = createCanvas(256);
  b.ctx.fillStyle = '#808080';
  b.ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 115 + Math.floor(Math.random() * 28);
    b.ctx.fillStyle = `rgb(${v},${v},${v})`;
    b.ctx.fillRect(Math.random() * 256, Math.random() * 256, 1.5, 1.5);
  }
  cachedSkinBump = new THREE.CanvasTexture(b.c);

  return { map: cachedSkinTex, bumpMap: cachedSkinBump };
}

function getHairStrandTexture() {
  if (cachedHairTex) return cachedHairTex;
  const { c, ctx } = createCanvas(256);
  ctx.fillStyle = '#7a7a7a';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 2) {
    const shade = 90 + Math.floor(Math.random() * 90);
    ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
    ctx.fillRect(x, 0, 1.5, 256);
  }
  cachedHairTex = new THREE.CanvasTexture(c);
  cachedHairTex.wrapS = THREE.RepeatWrapping;
  cachedHairTex.wrapT = THREE.RepeatWrapping;
  cachedHairTex.repeat.set(3, 2);
  return cachedHairTex;
}

function getClothBumpTexture() {
  if (cachedClothBump) return cachedClothBump;
  const { c, ctx } = createCanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 256; i += 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.14)';
    ctx.fillRect(i, 0, 2, 256);
    ctx.fillStyle = 'rgba(0,0,0,0.14)';
    ctx.fillRect(0, i, 256, 2);
  }
  cachedClothBump = new THREE.CanvasTexture(c);
  cachedClothBump.wrapS = THREE.RepeatWrapping;
  cachedClothBump.wrapT = THREE.RepeatWrapping;
  cachedClothBump.repeat.set(4, 4);
  return cachedClothBump;
}

function getArmorBumpTexture() {
  if (cachedArmorBump) return cachedArmorBump;
  const { c, ctx } = createCanvas(256);
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 256; y += 16) {
    ctx.fillStyle = 'rgba(255,255,255,0.18)';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillStyle = 'rgba(0,0,0,0.2)';
    ctx.fillRect(0, y + 12, 256, 4);
  }
  cachedArmorBump = new THREE.CanvasTexture(c);
  cachedArmorBump.wrapS = THREE.RepeatWrapping;
  cachedArmorBump.wrapT = THREE.RepeatWrapping;
  cachedArmorBump.repeat.set(2, 2);
  return cachedArmorBump;
}

export function createClothMaterial(color, roughness = 0.78) {
  const bump = getClothBumpTexture();
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.06,
    bumpMap: bump,
    bumpScale: 0.022,
  });
}

export function createArmorMaterial(color, metalness = 0.72, roughness = 0.34) {
  const bump = getArmorBumpTexture();
  return new THREE.MeshStandardMaterial({
    color,
    metalness,
    roughness,
    bumpMap: bump,
    bumpScale: 0.018,
  });
}

export function createHairMaterial(color) {
  const strandTex = getHairStrandTexture();
  return new THREE.MeshStandardMaterial({
    color,
    roughness: 0.42,
    metalness: 0.16,
    bumpMap: strandTex,
    bumpScale: 0.028,
  });
}

function getTsukaWrapTexture() {
  if (cachedTsukaTex) return cachedTsukaTex;
  const { c, ctx } = createCanvas(256);
  ctx.fillStyle = '#181416';
  ctx.fillRect(0, 0, 256, 256);
  // Alternating diamond ray-skin (samegawa) + silk ito wrap
  for (let y = 0; y < 256; y += 24) {
    ctx.fillStyle = '#d4af37';
    ctx.beginPath();
    ctx.moveTo(128, y + 3);
    ctx.lineTo(152, y + 12);
    ctx.lineTo(128, y + 21);
    ctx.lineTo(104, y + 12);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#0e0c0e';
    ctx.fillRect(0, y, 256, 3);
    ctx.fillRect(0, y + 21, 256, 3);
  }
  cachedTsukaTex = new THREE.CanvasTexture(c);
  cachedTsukaTex.colorSpace = THREE.SRGBColorSpace;
  cachedTsukaTex.wrapS = THREE.RepeatWrapping;
  cachedTsukaTex.wrapT = THREE.RepeatWrapping;
  cachedTsukaTex.repeat.set(2, 4);
  return cachedTsukaTex;
}

function getNaturalWoodTexture() {
  if (cachedWoodTex) return cachedWoodTex;
  const { c, ctx } = createCanvas(256);
  ctx.fillStyle = '#c8a888';
  ctx.fillRect(0, 0, 256, 256);
  for (let x = 0; x < 256; x += 2) {
    const wave = Math.sin(x * 0.14) * 14 + (Math.random() - 0.5) * 16;
    const r = Math.min(255, Math.max(120, 196 + wave));
    const g = Math.min(255, Math.max(95, 162 + wave * 0.75));
    const b = Math.min(255, Math.max(70, 130 + wave * 0.55));
    ctx.fillStyle = `rgb(${r}, ${g}, ${b})`;
    ctx.fillRect(x, 0, 2, 256);
  }
  cachedWoodTex = new THREE.CanvasTexture(c);
  cachedWoodTex.colorSpace = THREE.SRGBColorSpace;
  cachedWoodTex.wrapS = THREE.RepeatWrapping;
  cachedWoodTex.wrapT = THREE.RepeatWrapping;
  return cachedWoodTex;
}

function getDamascusBladeTexture() {
  if (cachedBladeTex) return cachedBladeTex;
  const { c, ctx } = createCanvas(256);
  const grad = ctx.createLinearGradient(0, 0, 0, 256);
  grad.addColorStop(0, '#6c7582');
  grad.addColorStop(0.35, '#b6c0ce');
  grad.addColorStop(0.55, '#e8eef6');
  grad.addColorStop(0.72, '#8b94a3');
  grad.addColorStop(1, '#cdd6e3');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 256, 256);

  // Subtle brushed stainless-steel grain & wavy Hamon temper line
  for (let y = 0; y < 256; y += 3) {
    ctx.fillStyle = y % 6 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(20,25,35,0.05)';
    ctx.fillRect(0, y, 256, 1);
  }
  ctx.strokeStyle = 'rgba(245, 250, 255, 0.55)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  for (let x = 0; x <= 256; x += 6) {
    const y = 175 + Math.sin(x * 0.16) * 14 + Math.cos(x * 0.3) * 5;
    if (x === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.stroke();

  cachedBladeTex = new THREE.CanvasTexture(c);
  cachedBladeTex.colorSpace = THREE.SRGBColorSpace;
  return cachedBladeTex;
}

export function buildKatanaMesh({
  bladeColor = 0xc8d2de,
  emissiveColor = 0x000000,
  hiltColor = 0x8b1a1a,
  metalColor = 0xebc65e,
  bladeStyle = 'standard',
  sori = 0.024,
  bladeWidth = 0.033,
  hiltStyle = 'cord_diamond',
  tsubaStyle = 'round_openwork',
  hookStyle = 'gold_dragon',
  hookColor = 0xebc65e,
  scale = 1.0,
  isPolearm = false,
} = {}) {
  const katana = new THREE.Group();
  const isWood = bladeStyle === 'wood';
  const isPlainWoodHilt = hiltStyle === 'plain_wood' || hiltStyle === 'carved_wood';

  const hiltMat = new THREE.MeshStandardMaterial({
    color: hiltColor,
    map: isPlainWoodHilt ? getNaturalWoodTexture() : getTsukaWrapTexture(),
    roughness: isPlainWoodHilt ? 0.84 : 0.52,
    metalness: isPlainWoodHilt ? 0.02 : hiltStyle === 'imperial_braid' ? 0.45 : 0.2,
  });
  const accentMat = isPlainWoodHilt
    ? hiltMat
    : new THREE.MeshStandardMaterial({
        color: metalColor,
        metalness: isWood ? 0.35 : 0.92,
        roughness: isWood ? 0.45 : 0.18,
      });
  const hookMat = new THREE.MeshStandardMaterial({
    color: hookColor,
    metalness: 0.92,
    roughness: 0.16,
    emissive: bladeStyle === 'demon' || bladeStyle === 'shadow_wave' ? emissiveColor : 0x000000,
    emissiveIntensity: 0.35,
  });
  const darkIronMat = new THREE.MeshStandardMaterial({ color: 0x1c1e26, metalness: 0.85, roughness: 0.32 });

  const steelMat = isWood
    ? new THREE.MeshStandardMaterial({
        color: bladeColor,
        roughness: 0.62,
        metalness: 0.08,
      })
    : new THREE.MeshStandardMaterial({
        color: bladeColor,
        map: getDamascusBladeTexture(),
        emissive: emissiveColor,
        emissiveIntensity: bladeStyle === 'demon' || bladeStyle === 'shadow_wave' ? 0.22 : 0.06,
        metalness: 1.0,
        roughness: bladeStyle === 'divine' ? 0.08 : 0.14,
        envMapIntensity: 1.9,
      });

  const hiltLen = isPolearm ? 0.95 * scale : 0.26 * scale;
  const hiltRadialSegs = hiltStyle === 'hex_assassin' ? 6 : hiltStyle === 'ringed_grip' ? 8 : 14;
  const hilt = new THREE.Mesh(
    new THREE.CylinderGeometry(0.017 * scale, 0.02 * scale, hiltLen, hiltRadialSegs),
    hiltMat
  );
  hilt.rotation.x = Math.PI / 2;
  if (isPolearm) hilt.position.z = 0.22 * scale;
  katana.add(hilt);

  // Distinct Handle (Tsuka) Silhouette Details per hiltStyle
  const hiltDetails = new THREE.Group();
  const baseHiltZ = isPolearm ? 0.22 * scale : 0;
  if (hiltStyle === 'carved_wood') {
    const grooveMat = new THREE.MeshStandardMaterial({
      color: 0x382a20,
      map: getNaturalWoodTexture(),
      roughness: 0.88,
      metalness: 0.02,
    });
    for (let i = 0; i < 4; i++) {
      const z = baseHiltZ - 0.075 * scale + i * 0.05 * scale;
      const band = new THREE.Mesh(new THREE.TorusGeometry(0.019 * scale, 0.0024 * scale, 8, 16), grooveMat);
      band.position.z = z;
      hiltDetails.add(band);
    }
  } else if (hiltStyle === 'ringed_grip' || hiltStyle === 'ribbed_leather') {
    const ringCount = hiltStyle === 'ringed_grip' ? 5 : 6;
    for (let i = 0; i < ringCount; i++) {
      const z = baseHiltZ - 0.085 * scale + (i * 0.17 * scale) / (ringCount - 1);
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.0195 * scale, 0.0028 * scale, 8, 16),
        hiltStyle === 'ringed_grip' ? accentMat : darkIronMat
      );
      ring.position.z = z;
      hiltDetails.add(ring);
    }
  } else if (hiltStyle === 'studded_war' || hiltStyle === 'spined_demon') {
    const count = 5;
    for (let i = 0; i < count; i++) {
      const z = baseHiltZ - 0.08 * scale + i * 0.04 * scale;
      for (const side of [-1, 1]) {
        const stud = new THREE.Mesh(
          hiltStyle === 'spined_demon'
            ? new THREE.ConeGeometry(0.005 * scale, 0.016 * scale, 5)
            : new THREE.SphereGeometry(0.005 * scale, 8, 8),
          hiltStyle === 'spined_demon' ? hookMat : accentMat
        );
        stud.position.set(side * 0.02 * scale, 0, z);
        if (hiltStyle === 'spined_demon') stud.rotation.z = side * -Math.PI / 2;
        hiltDetails.add(stud);
      }
    }
  } else if (hiltStyle === 'spiral_shadow' || hiltStyle === 'imperial_braid') {
    for (let i = 0; i < 4; i++) {
      const z = baseHiltZ - 0.075 * scale + i * 0.05 * scale;
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.0205 * scale, 0.0024 * scale, 8, 16),
        accentMat
      );
      band.position.z = z;
      band.rotation.x = 0.45;
      band.rotation.y = i * 0.5;
      hiltDetails.add(band);
    }
  }
  katana.add(hiltDetails);

  // Distinct Handle Menuki Ornament + Pommel Hook per hookStyle
  const hookGroup = new THREE.Group();
  const menukiZ = isPolearm ? 0.15 * scale : 0.0 * scale;
  const kashiraZ = (isPolearm ? 0.7 : 0.13) * scale;

  if (hookStyle !== 'none') {
    // Coiled Japanese Dragon Menuki on handle (tinted per sword's hookMat)
    const coil1 = new THREE.Mesh(new THREE.TorusGeometry(0.021 * scale, 0.003 * scale, 8, 16, Math.PI * 1.4), hookMat);
    coil1.position.z = menukiZ - 0.03 * scale;
    coil1.rotation.z = 0.4;
    const coil2 = new THREE.Mesh(new THREE.TorusGeometry(0.021 * scale, 0.003 * scale, 8, 16, Math.PI * 1.4), hookMat);
    coil2.position.z = menukiZ + 0.02 * scale;
    coil2.rotation.z = -0.6;
    const dragonHead = new THREE.Mesh(new THREE.ConeGeometry(0.0065 * scale, 0.02 * scale, 6), hookMat);
    dragonHead.position.set(0.021 * scale, 0.005 * scale, menukiZ - 0.045 * scale);
    dragonHead.rotation.x = -Math.PI / 2;
    hookGroup.add(coil1, coil2, dragonHead);

    // Distinct Pommel Hook / Lanyard Ring at Kashira end
    if (hookStyle === 'kunai_ring' || hookStyle === 'assassin_ring' || hookStyle === 'celestial_halo') {
      const ringRadius = hookStyle === 'celestial_halo' ? 0.028 * scale : 0.022 * scale;
      const pommelRing = new THREE.Mesh(new THREE.TorusGeometry(ringRadius, 0.004 * scale, 8, 18), hookMat);
      pommelRing.position.z = kashiraZ + 0.028 * scale;
      hookGroup.add(pommelRing);
    } else if (hookStyle === 'cavalry_hook' || hookStyle === 'oni_fang_hook' || hookStyle === 'shadow_talon' || hookStyle === 'jade_claw') {
      const hookCurve = new THREE.Mesh(
        new THREE.TorusGeometry(0.022 * scale, 0.0042 * scale, 8, 14, Math.PI * 1.25),
        hookMat
      );
      hookCurve.position.set(0, -0.008 * scale, kashiraZ + 0.022 * scale);
      hookCurve.rotation.y = Math.PI / 2;
      const fangTip = new THREE.Mesh(new THREE.ConeGeometry(0.0055 * scale, 0.024 * scale, 6), hookMat);
      fangTip.position.set(0, -0.028 * scale, kashiraZ + 0.018 * scale);
      fangTip.rotation.x = Math.PI * 0.65;
      hookGroup.add(hookCurve, fangTip);
    } else {
      // Classic rope loop / iron shackle / dragon tassel loop
      const loop = new THREE.Mesh(new THREE.TorusGeometry(0.016 * scale, 0.0036 * scale, 8, 14), hookMat);
      loop.position.z = kashiraZ + 0.02 * scale;
      loop.rotation.y = Math.PI / 2;
      hookGroup.add(loop);
    }
  }

  // Sculpted Kashira (Pommel) + Fuchi Collar
  const kashira = new THREE.Mesh(new THREE.CylinderGeometry(0.021 * scale, 0.018 * scale, 0.028 * scale, 14), accentMat);
  kashira.rotation.x = Math.PI / 2;
  kashira.position.z = kashiraZ;

  const guardZ = isPolearm ? -0.25 * scale : -0.13 * scale;
  const fuchi = new THREE.Mesh(new THREE.CylinderGeometry(0.021 * scale, 0.021 * scale, 0.024 * scale, 14), accentMat);
  fuchi.rotation.x = Math.PI / 2;
  fuchi.position.z = guardZ + 0.015 * scale;

  // Distinct Tsuba Handguard per tsubaStyle
  const tsubaGroup = new THREE.Group();
  tsubaGroup.position.z = guardZ;
  if (tsubaStyle === 'wood_ring') {
    const woodRing = new THREE.Mesh(new THREE.CylinderGeometry(0.036 * scale, 0.036 * scale, 0.012 * scale, 16), hiltMat);
    woodRing.rotation.x = Math.PI / 2;
    tsubaGroup.add(woodRing);
  } else if (tsubaStyle === 'square') {
    const sqRim = new THREE.Mesh(new THREE.BoxGeometry(0.088 * scale, 0.088 * scale, 0.01 * scale), darkIronMat);
    const sqTrim = new THREE.Mesh(new THREE.BoxGeometry(0.072 * scale, 0.072 * scale, 0.012 * scale), accentMat);
    tsubaGroup.add(sqRim, sqTrim);
  } else if (tsubaStyle === 'quatrefoil' || tsubaStyle === 'sunburst_flower') {
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.044 * scale, 0.044 * scale, 0.008 * scale, 16), darkIronMat);
    core.rotation.x = Math.PI / 2;
    tsubaGroup.add(core);
    const lobes = tsubaStyle === 'sunburst_flower' ? 8 : 4;
    for (let i = 0; i < lobes; i++) {
      const ang = (i * Math.PI * 2) / lobes;
      const lobe = new THREE.Mesh(new THREE.SphereGeometry(0.014 * scale, 8, 8), accentMat);
      lobe.scale.set(1.1, 1.1, 0.45);
      lobe.position.set(Math.cos(ang) * 0.042 * scale, Math.sin(ang) * 0.042 * scale, 0);
      tsubaGroup.add(lobe);
    }
  } else if (tsubaStyle === 'minimal_guard') {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.036 * scale, 0.056 * scale, 0.01 * scale), accentMat);
    tsubaGroup.add(bar);
  } else if (tsubaStyle === 'heavy_cross') {
    const crossH = new THREE.Mesh(new THREE.BoxGeometry(0.115 * scale, 0.024 * scale, 0.014 * scale), accentMat);
    const crossV = new THREE.Mesh(new THREE.BoxGeometry(0.026 * scale, 0.11 * scale, 0.014 * scale), darkIronMat);
    tsubaGroup.add(crossH, crossV);
  } else if (tsubaStyle === 'crescent_shadow' || tsubaStyle === 'oni_horns') {
    const core = new THREE.Mesh(new THREE.CylinderGeometry(0.04 * scale, 0.04 * scale, 0.009 * scale, 16), darkIronMat);
    core.rotation.x = Math.PI / 2;
    tsubaGroup.add(core);
    for (const side of [-1, 1]) {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.011 * scale, 0.068 * scale, 6), accentMat);
      horn.position.set(side * 0.038 * scale, 0.032 * scale, 0);
      horn.rotation.z = side * -0.55;
      tsubaGroup.add(horn);
    }
  } else if (tsubaStyle === 'oval_compact') {
    const oval = new THREE.Mesh(new THREE.TorusGeometry(0.042 * scale, 0.006 * scale, 10, 20), accentMat);
    oval.scale.set(0.75, 1.15, 1.0);
    const ovalCore = new THREE.Mesh(new THREE.CylinderGeometry(0.038 * scale, 0.038 * scale, 0.008 * scale, 18), darkIronMat);
    ovalCore.rotation.x = Math.PI / 2;
    ovalCore.scale.set(0.75, 1.15, 1.0);
    tsubaGroup.add(oval, ovalCore);
  } else {
    const tsubaRim = new THREE.Mesh(new THREE.TorusGeometry(0.052 * scale, 0.007 * scale, 10, 24), accentMat);
    const tsubaCore = new THREE.Mesh(new THREE.CylinderGeometry(0.048 * scale, 0.048 * scale, 0.008 * scale, 20), darkIronMat);
    tsubaCore.rotation.x = Math.PI / 2;
    tsubaGroup.add(tsubaRim, tsubaCore);
    for (let a = 0; a < 4; a++) {
      const ang = (a * Math.PI) / 2;
      const stud = new THREE.Mesh(new THREE.SphereGeometry(0.008 * scale, 8, 8), accentMat);
      stud.position.set(Math.cos(ang) * 0.03 * scale, Math.sin(ang) * 0.03 * scale, 0);
      tsubaGroup.add(stud);
    }
  }

  const habaki = new THREE.Mesh(new THREE.BoxGeometry(0.02 * scale, 0.038 * scale, 0.042 * scale), accentMat);
  habaki.position.z = guardZ - 0.028 * scale;

  const bladeLen = isPolearm ? 0.62 * scale : 0.88 * scale;
  const bladeStartZ = guardZ - 0.04 * scale;

  const bladeShape = new THREE.Shape();
  const h = (isPolearm ? 0.046 : bladeWidth) * scale;
  const bladeSori = sori * scale;
  bladeShape.moveTo(0, -h * 0.45);
  bladeShape.quadraticCurveTo(bladeLen * 0.55, -h * 0.45 + bladeSori * 0.4, bladeLen * 0.86, -h * 0.4 + bladeSori);
  bladeShape.quadraticCurveTo(bladeLen * 0.95, -h * 0.22 + bladeSori * 1.15, bladeLen, h * 0.48 + bladeSori * 1.25);
  bladeShape.quadraticCurveTo(bladeLen * 0.52, h * 0.5 + bladeSori * 0.45, 0, h * 0.52);
  bladeShape.closePath();

  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.0045 * scale,
    bevelEnabled: false,
    curveSegments: 24,
  });
  bladeGeo.rotateY(Math.PI / 2);
  bladeGeo.translate(-0.00225 * scale, 0, bladeStartZ);

  const blade = new THREE.Mesh(bladeGeo, steelMat);
  blade.castShadow = true;

  // Razor-sharp honed cutting-edge (Ha) + Shinogi ridge line for crisp metallic definition
  const edgeMat = isWood
    ? new THREE.MeshStandardMaterial({ color: 0xa4713e, roughness: 0.5, metalness: 0.1 })
    : new THREE.MeshStandardMaterial({
        color: bladeStyle === 'demon' ? 0xfecaca : bladeStyle === 'shadow_wave' ? 0xe9d5ff : 0xf1f5f9,
        metalness: 1.0,
        roughness: 0.04,
        envMapIntensity: 2.2,
      });
  const edgeShape = new THREE.Shape();
  edgeShape.moveTo(0, -h * 0.48);
  edgeShape.quadraticCurveTo(bladeLen * 0.55, -h * 0.48 + bladeSori * 0.4, bladeLen * 0.86, -h * 0.43 + bladeSori);
  edgeShape.quadraticCurveTo(bladeLen * 0.95, -h * 0.24 + bladeSori * 1.15, bladeLen, h * 0.48 + bladeSori * 1.25);
  edgeShape.lineTo(bladeLen * 0.96, h * 0.28 + bladeSori * 1.15);
  edgeShape.quadraticCurveTo(bladeLen * 0.84, -h * 0.34 + bladeSori, 0, -h * 0.36);
  edgeShape.closePath();

  const edgeGeo = new THREE.ExtrudeGeometry(edgeShape, {
    depth: 0.0018 * scale,
    bevelEnabled: false,
    curveSegments: 24,
  });
  edgeGeo.rotateY(Math.PI / 2);
  edgeGeo.translate(-0.0009 * scale, 0, bladeStartZ);
  const cuttingEdge = new THREE.Mesh(edgeGeo, edgeMat);

  katana.add(hookGroup, kashira, fuchi, tsubaGroup, habaki, blade, cuttingEdge);
  return katana;
}

export function buildDetailedHead({
  hairColor = 0x14161f,
  irisColor = 0x2b1d14,
  hasMask = false,
  maskColor = 0x161822,
  hasBeard = false,
  hairStyle = 'shinobi',
  scale = 1.0,
} = {}) {
  const headGroup = new THREE.Group();

  const { map: skinMap, bumpMap: skinBump } = getSkinTextures();
  const skinMat = new THREE.MeshStandardMaterial({
    map: skinMap,
    bumpMap: skinBump,
    bumpScale: 0.008,
    roughness: 0.54,
    metalness: 0.03,
  });
  const hairMat = createHairMaterial(hairColor);
  const maskMat = createClothMaterial(maskColor, 0.8);

  const cranium = new THREE.Mesh(new THREE.SphereGeometry(0.145 * scale, 22, 22), skinMat);
  cranium.scale.set(0.92, 1.08, 0.98);
  cranium.castShadow = true;
  headGroup.add(cranium);

  const nose = new THREE.Mesh(new THREE.ConeGeometry(0.022 * scale, 0.055 * scale, 8), skinMat);
  nose.position.set(0, -0.01 * scale, -0.142 * scale);
  nose.rotation.x = -0.35;
  headGroup.add(nose);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.028 * scale, 10, 10), skinMat);
    ear.scale.set(0.45, 1.1, 0.7);
    ear.position.set(side * 0.132 * scale, -0.005 * scale, 0);
    headGroup.add(ear);
  }

  const scleraMat = new THREE.MeshStandardMaterial({ color: 0xf4f6f8, roughness: 0.18 });
  const irisMat = new THREE.MeshStandardMaterial({ color: irisColor, roughness: 0.22 });
  const pupilMat = new THREE.MeshBasicMaterial({ color: 0x050508 });
  const glintMat = new THREE.MeshBasicMaterial({ color: 0xffffff });

  for (const side of [-1, 1]) {
    const eyeWrap = new THREE.Group();
    eyeWrap.position.set(side * 0.052 * scale, 0.022 * scale, -0.128 * scale);

    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.021 * scale, 12, 12), scleraMat);
    sclera.scale.set(1.25, 0.78, 0.65);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.013 * scale, 10, 10), irisMat);
    iris.position.z = -0.01 * scale;
    iris.scale.set(1.0, 1.0, 0.6);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.007 * scale, 8, 8), pupilMat);
    pupil.position.z = -0.015 * scale;

    const glint = new THREE.Mesh(new THREE.SphereGeometry(0.003 * scale, 6, 6), glintMat);
    glint.position.set(0.004 * scale, 0.004 * scale, -0.018 * scale);

    const brow = new THREE.Mesh(new THREE.BoxGeometry(0.048 * scale, 0.011 * scale, 0.016 * scale), hairMat);
    brow.position.set(0, 0.025 * scale, -0.004 * scale);
    brow.rotation.z = side * -0.14;

    eyeWrap.add(sclera, iris, pupil, glint, brow);
    headGroup.add(eyeWrap);
  }

  if (hasMask) {
    const mask = new THREE.Mesh(
      new THREE.CylinderGeometry(0.136 * scale, 0.118 * scale, 0.12 * scale, 18, 1, false, -Math.PI * 0.65, Math.PI * 1.3),
      maskMat
    );
    mask.position.set(0, -0.055 * scale, -0.01 * scale);
    mask.rotation.y = Math.PI;
    headGroup.add(mask);
  } else {
    const mouth = new THREE.Mesh(
      new THREE.BoxGeometry(0.045 * scale, 0.008 * scale, 0.012 * scale),
      new THREE.MeshStandardMaterial({ color: 0x8f564b, roughness: 0.55 })
    );
    mouth.position.set(0, -0.068 * scale, -0.132 * scale);
    headGroup.add(mouth);
  }

  if (hasBeard) {
    const beard = new THREE.Mesh(new THREE.ConeGeometry(0.08 * scale, 0.22 * scale, 12), hairMat);
    beard.position.set(0, -0.16 * scale, -0.085 * scale);
    beard.rotation.x = Math.PI - 0.18;
    headGroup.add(beard);

    for (const side of [-1, 1]) {
      const stache = new THREE.Mesh(new THREE.ConeGeometry(0.02 * scale, 0.075 * scale, 8), hairMat);
      stache.position.set(side * 0.032 * scale, -0.052 * scale, -0.135 * scale);
      stache.rotation.z = side * -1.15;
      headGroup.add(stache);
    }
  }

  const hairStrands = [];
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.153 * scale, 20, 16, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat
  );
  hairCap.position.y = 0.012 * scale;
  hairCap.rotation.x = -0.15;
  headGroup.add(hairCap);

  if (hairStyle === 'shinobi') {
    for (let i = -2; i <= 2; i++) {
      const bang = new THREE.Mesh(new THREE.ConeGeometry(0.028 * scale, 0.11 * scale, 8), hairMat);
      bang.position.set(i * 0.042 * scale, 0.085 * scale, -0.132 * scale);
      bang.rotation.x = Math.PI - 0.25;
      bang.rotation.z = i * 0.12;
      headGroup.add(bang);
    }
    for (let i = 0; i < 6; i++) {
      const strand = new THREE.Mesh(new THREE.ConeGeometry(0.034 * scale, 0.27 * scale, 8), hairMat);
      strand.position.set((i - 2.5) * 0.04 * scale, 0.02 * scale, 0.14 * scale);
      strand.rotation.x = Math.PI * 0.72;
      headGroup.add(strand);
      hairStrands.push({ mesh: strand, baseRotX: Math.PI * 0.72, phase: i * 0.9 });
    }
  } else if (hairStyle === 'samurai') {
    const knot = new THREE.Mesh(new THREE.CylinderGeometry(0.03 * scale, 0.038 * scale, 0.12 * scale, 10), hairMat);
    knot.position.set(0, 0.17 * scale, 0.02 * scale);
    knot.rotation.x = -0.35;
    headGroup.add(knot);
  } else if (hairStyle === 'elder') {
    for (const side of [-1, 1]) {
      const sideLock = new THREE.Mesh(new THREE.CylinderGeometry(0.025 * scale, 0.015 * scale, 0.2 * scale, 8), hairMat);
      sideLock.position.set(side * 0.12 * scale, -0.02 * scale, -0.04 * scale);
      headGroup.add(sideLock);
    }
  }

  return { headGroup, hairStrands };
}
