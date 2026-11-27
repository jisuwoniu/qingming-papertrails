import * as THREE from 'three';
import { SONG_PALETTE, WORLD_CONFIG } from '../config/palette.js';
import { createPaperMaterial } from '../engine/paperMaterial.js';
import { createArticulatedPaperPerson, animatePaperPuppet } from '../engine/paperStructures.js';
import {
  createBoatTextures,
  createWaterWaveTexture,
} from '../art/songCanvasArt.js';

/**
 * 汴河漕船编队系统（含过虹桥自动放桅杆、划动木桨、满载粮包与柔和水纹）
 */
export class BargeSystem {
  constructor(riverSystem, renderer) {
    this.riverSystem = riverSystem;
    this.renderer = renderer;
    this.barges = [];
    this.group = new THREE.Group();
  }

  createBarge({ length = 5.6, width = 1.85, zStart = -12, laneOffset = 0, speed = 1.45, dir = 1 } = {}) {
    const { hullMap, hullEmissive, canopyMap, sailMap } = createBoatTextures();
    const waveTex = createWaterWaveTexture();
    const root = new THREE.Group();

    const hullMat = createPaperMaterial({
      map: hullMap,
      emissiveMap: hullEmissive,
      roughness: 0.86,
    });
    const hullSideMat = createPaperMaterial({ map: hullMap, roughness: 0.88 });
    const deckMat = createPaperMaterial({ color: '#CFA571', roughness: 0.9 });
    const canopyMat = createPaperMaterial({ map: canopyMap, doubleSided: true });
    const sailMat = createPaperMaterial({ map: sailMap, doubleSided: true });
    const darkWoodMat = createPaperMaterial({ color: '#5E3B20' });
    const redTrimMat = createPaperMaterial({ color: '#A94934' });
    const ropeMat = createPaperMaterial({ color: '#C6AE82' });

    this.renderer.registerGlowMaterials([hullMat]);

    // 1. 写实流线型宋代汴河平底翘头大漕船船壳（7 段流畅收腰 + 翘头船首与高尾楼）
    const hullH = 0.72;
    const halfL = length * 0.5;
    const hullShape = new THREE.Shape();
    hullShape.moveTo(-width * 0.24, halfL);
    hullShape.bezierCurveTo(-width * 0.54, halfL * 0.58, -width * 0.54, -halfL * 0.52, -width * 0.30, -halfL);
    hullShape.lineTo(width * 0.30, -halfL);
    hullShape.bezierCurveTo(width * 0.54, -halfL * 0.52, width * 0.54, halfL * 0.58, width * 0.24, halfL);
    hullShape.closePath();

    const hullGeo = new THREE.ExtrudeGeometry(hullShape, {
      depth: hullH,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.07,
      bevelSegments: 2,
    });
    hullGeo.rotateX(Math.PI * 0.5);
    const mainHull = new THREE.Mesh(hullGeo, [deckMat, hullSideMat]);
    mainHull.position.y = hullH + 0.04;
    mainHull.castShadow = true;
    mainHull.receiveShadow = true;
    root.add(mainHull);

    // 飞翘船首方板与双系缆将军柱（典型宋代汴河客货船方首飞翘！）
    const bowRamp = new THREE.Mesh(new THREE.BoxGeometry(width * 0.54, 0.22, length * 0.20), hullSideMat);
    bowRamp.position.set(0, hullH * 0.96, halfL - 0.16);
    bowRamp.rotation.x = -0.34;
    bowRamp.castShadow = true;
    root.add(bowRamp);

    [-width * 0.18, width * 0.18].forEach((bx) => {
      const bitt = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 0.42, 6), darkWoodMat);
      bitt.position.set(bx, hullH + 0.22, halfL - 0.34);
      root.add(bitt);
    });

    // 船舷两侧防撞大木抗木与低矮船舷围栏
    [-1, 1].forEach((side) => {
      const fender = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.14, length * 0.68), darkWoodMat);
      fender.position.set(side * (width * 0.52), hullH * 0.68, 0);
      root.add(fender);

      const gunwale = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.22, length * 0.72), redTrimMat);
      gunwale.position.set(side * (width * 0.47), hullH + 0.16, 0);
      gunwale.castShadow = true;
      root.add(gunwale);
    });

    // 2. 写实双段宋式船舱（木格雕花窗舱壁 + 人字竹席编织拱篷 + 压篷深木竹弓）
    const cabinLen = length * 0.46;
    const cabinW = width * 0.78;
    const cabinH = 0.64;
    const cabinBox = new THREE.Mesh(
      new THREE.BoxGeometry(cabinW, cabinH, cabinLen),
      [hullMat, hullMat, deckMat, deckMat, darkWoodMat, darkWoodMat]
    );
    cabinBox.position.set(0, hullH + cabinH * 0.5 + 0.04, -0.22);
    cabinBox.castShadow = true;
    cabinBox.receiveShadow = true;
    root.add(cabinBox);

    const canopyGeo = new THREE.CylinderGeometry(
      cabinW * 0.54,
      cabinW * 0.55,
      cabinLen * 1.06,
      12,
      1,
      true,
      0,
      Math.PI
    );
    canopyGeo.rotateZ(Math.PI * 0.5);
    canopyGeo.rotateY(Math.PI * 0.5);
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(0, hullH + cabinH + 0.02, -0.22);
    canopy.castShadow = true;
    canopy.receiveShadow = true;
    root.add(canopy);

    // 乌篷外侧 4 道拱形竹弓压条
    for (let r = -1.5; r <= 1.5; r += 1) {
      const hoop = new THREE.Mesh(
        new THREE.TorusGeometry(cabinW * 0.555, 0.032, 6, 14, Math.PI),
        darkWoodMat
      );
      hoop.position.set(0, hullH + cabinH + 0.02, -0.22 + r * (cabinLen * 0.30));
      root.add(hoop);
    }

    // 船尾高翘尾楼与宋代标志性大木平衡舵
    const sternDeck = new THREE.Mesh(new THREE.BoxGeometry(width * 0.62, 0.32, length * 0.16), hullSideMat);
    sternDeck.position.set(0, hullH + 0.18, -halfL + 0.42);
    sternDeck.rotation.x = 0.16;
    sternDeck.castShadow = true;
    root.add(sternDeck);

    const rudderBlade = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.92, 0.52), darkWoodMat);
    rudderBlade.position.set(0, hullH * 0.42, -halfL - 0.18);
    rudderBlade.rotation.x = 0.18;
    root.add(rudderBlade);

    const tiller = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 1.05, 5), darkWoodMat);
    tiller.rotation.x = Math.PI * 0.5 - 0.25;
    tiller.position.set(0, hullH + 0.54, -halfL + 0.25);
    root.add(tiller);

    // 前甲板堆叠粮包、酒坛与货箱
    const sackMat = createPaperMaterial({ color: '#E3CFA4' });
    const crateMat = createPaperMaterial({ color: '#B47D4C' });
    const cargo1 = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.34, 0.52), crateMat);
    cargo1.position.set(-0.34, hullH + 0.22, halfL * 0.48);
    cargo1.castShadow = true;
    root.add(cargo1);

    const cargo2 = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.26, 0.64), sackMat);
    cargo2.position.set(0.28, hullH + 0.18, halfL * 0.42);
    cargo2.rotation.y = 0.22;
    root.add(cargo2);

    // 两侧摇橹大长桨（带船舷支点与扁平桨叶）
    const oars = [];
    [-1, 1].forEach((side) => {
      const oarGroup = new THREE.Group();
      oarGroup.position.set(side * (width * 0.48), hullH + 0.08, halfL * 0.24);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.035, 1.45, 5), darkWoodMat);
      shaft.rotation.z = side * (Math.PI * 0.5 - 0.32);
      shaft.position.set(side * 0.52, -0.18, 0);
      oarGroup.add(shaft);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.16), darkWoodMat);
      blade.rotation.z = side * -0.32;
      blade.position.set(side * 1.12, -0.38, 0);
      oarGroup.add(blade);
      root.add(oarGroup);
      oars.push({ mesh: oarGroup, side });
    });

    // 3. 写实可动折叠船桅铰链（带前后支索、横桁、肋条硬帆与飘动朱旗）
    const mastPivot = new THREE.Group();
    mastPivot.position.set(0, hullH + 0.14, halfL * 0.36);

    const mastH = 3.65;
    const mastPole = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.082, mastH, 7), darkWoodMat);
    mastPole.position.y = mastH * 0.5;
    mastPole.castShadow = true;
    mastPivot.add(mastPole);

    // 双横桁与宋代竹篾硬帆（收束状）
    const topYard = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.68, 5), darkWoodMat);
    topYard.rotation.z = Math.PI * 0.5;
    topYard.position.set(0, mastH * 0.80, 0.06);
    mastPivot.add(topYard);

    const botYard = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 1.56, 5), darkWoodMat);
    botYard.rotation.z = Math.PI * 0.5;
    botYard.position.set(0, mastH * 0.54, 0.08);
    mastPivot.add(botYard);

    const sailMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.52, mastH * 0.28, 4, 2), sailMat);
    sailMesh.position.set(0, mastH * 0.67, 0.09);
    sailMesh.castShadow = true;
    mastPivot.add(sailMesh);

    // 船桅斜拉缆绳（左右支索）
    [-0.45, 0.45].forEach((sx) => {
      const stay = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, mastH * 0.82, 4), ropeMat);
      stay.position.set(sx * 0.5, mastH * 0.42, 0);
      stay.rotation.z = sx > 0 ? 0.15 : -0.15;
      mastPivot.add(stay);
    });

    const flagMat = createPaperMaterial({ color: SONG_PALETTE.cinnabar, doubleSided: true });
    const topFlag = new THREE.Mesh(new THREE.PlaneGeometry(0.54, 0.24), flagMat);
    topFlag.position.set(0.27, mastH - 0.12, 0);
    mastPivot.add(topFlag);

    root.add(mastPivot);

    // 4. 船头撑篙船夫（带动态斜插水面长竹篙！）& 船尾掌舵梢公
    const bowMan = createArticulatedPaperPerson({ role: 'boatman', height: 0.96 });
    bowMan.position.set(0.24, hullH + 0.08, halfL * 0.62);
    root.add(bowMan);

    const polePivot = new THREE.Group();
    polePivot.position.set(0.42, hullH + 0.56, halfL * 0.64);
    const puntPole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.028, 2.65, 5), darkWoodMat);
    puntPole.position.set(0.32, -0.45, 0.45);
    puntPole.rotation.set(0.55, 0, -0.35);
    polePivot.add(puntPole);
    root.add(polePivot);

    const sternMan = createArticulatedPaperPerson({ role: 'boatman', height: 0.92 });
    sternMan.position.set(-0.22, hullH + 0.32, -halfL + 0.42);
    root.add(sternMan);

    // 5. 船头悬杆渔火红灯笼
    const lanternMat = createPaperMaterial({ color: SONG_PALETTE.cinnabar });
    lanternMat.emissive = new THREE.Color(SONG_PALETTE.lanternGlow);
    lanternMat.emissiveIntensity = 0;
    this.renderer.registerGlowMaterials([lanternMat]);

    const lanternPole = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.88, 5), darkWoodMat);
    lanternPole.position.set(0, hullH + 0.48, halfL - 0.12);
    lanternPole.rotation.x = 0.24;
    root.add(lanternPole);

    const boatLantern = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.09, 0.26, 6), lanternMat);
    boatLantern.position.set(0, hullH + 0.84, halfL + 0.02);
    root.add(boatLantern);

    const pLight = new THREE.PointLight(0xffbe62, 0, 8.5, 1.75);
    pLight.position.set(0, hullH + 0.95, halfL * 0.85);
    root.add(pLight);
    this.renderer.registerLanternLight(pLight, 2.4);

    // 船头渔火水面柔和波纹倒影（无硬边，黄昏与夜市随波曳动！）
    if (!BargeSystem._sharedRefTex) {
      const rc = document.createElement('canvas');
      rc.width = 64;
      rc.height = 128;
      const rCtx = rc.getContext('2d');
      const rg = rCtx.createRadialGradient(32, 64, 4, 32, 64, 56);
      rg.addColorStop(0.0, 'rgba(255, 236, 174, 0.92)');
      rg.addColorStop(0.42, 'rgba(255, 170, 72, 0.52)');
      rg.addColorStop(1.0, 'rgba(220, 100, 38, 0.0)');
      rCtx.fillStyle = rg;
      rCtx.fillRect(0, 0, 64, 128);
      rCtx.globalCompositeOperation = 'destination-out';
      for (let y = 10; y < 120; y += 11) {
        rCtx.fillStyle = 'rgba(0,0,0,0.45)';
        rCtx.fillRect(0, y, 64, 3.2);
      }
      BargeSystem._sharedRefTex = new THREE.CanvasTexture(rc);
      BargeSystem._sharedRefTex.colorSpace = THREE.SRGBColorSpace;
    }
    const refMat = new THREE.MeshBasicMaterial({
      map: BargeSystem._sharedRefTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const bowReflection = new THREE.Mesh(new THREE.PlaneGeometry(1.7, 3.2), refMat);
    bowReflection.rotation.x = -Math.PI * 0.5;
    bowReflection.position.set(0, 0.032, halfL + 0.72);
    bowReflection.visible = false;
    root.add(bowReflection);

    // 6. 柔和曲线船尾水纹
    const wakeMat = new THREE.MeshBasicMaterial({
      map: waveTex,
      transparent: true,
      opacity: 0.58,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const wakeLeft = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 2.5), wakeMat);
    wakeLeft.rotation.x = -Math.PI * 0.5;
    wakeLeft.rotation.z = 0.24;
    wakeLeft.position.set(-0.62, 0.045, -(halfL + 1.25));
    root.add(wakeLeft);

    const wakeRight = new THREE.Mesh(new THREE.PlaneGeometry(0.52, 2.5), wakeMat);
    wakeRight.rotation.x = -Math.PI * 0.5;
    wakeRight.rotation.z = -0.24;
    wakeRight.position.set(0.62, 0.045, -(halfL + 1.25));
    root.add(wakeRight);

    const startX = this.riverSystem.getRiverCenterX(zStart) + laneOffset;
    root.position.set(startX, 0.02, zStart);
    if (dir < 0) root.rotation.y = Math.PI;

    this.group.add(root);

    const bargeData = {
      root,
      mastPivot,
      polePivot,
      rudderBlade,
      tiller,
      bowReflection,
      oars,
      crew: [bowMan, sternMan],
      wakeLeft,
      wakeRight,
      z: zStart,
      laneOffset,
      speed,
      dir,
      mastAngle: 0,
      mastVelocity: 0,
      phase: Math.random() * Math.PI * 2,
      isLoweringMast: false,
    };
    this.barges.push(bargeData);
    return bargeData;
  }

  init(scene) {
    // 严格分道航行（西侧南下、中道错峰南下、东侧北上），绝不互相穿模碰撞
    this.createBarge({
      length: 5.8,
      width: 1.88,
      zStart: -6.8,
      laneOffset: -2.4,
      speed: 1.32,
      dir: 1,
    });

    this.createBarge({
      length: 4.9,
      width: 1.62,
      zStart: 10.5,
      laneOffset: 2.5,
      speed: 1.15,
      dir: -1,
    });

    this.createBarge({
      length: 5.2,
      width: 1.72,
      zStart: -24.5,
      laneOffset: -0.1,
      speed: 1.32,
      dir: 1,
    });

    scene.add(this.group);
  }

  update(dt, elapsed) {
    const step = Math.min(dt, 0.04);
    const minZ = WORLD_CONFIG.scrollMinZ - 2.5;
    const maxZ = WORLD_CONFIG.scrollMaxZ + 2.5;
    const bridgeZ = WORLD_CONFIG.bridgeCenterZ;

    for (let i = 0; i < this.barges.length; i++) {
      const b = this.barges[i];
      b.z += b.speed * b.dir * step;

      if (b.dir > 0 && b.z > maxZ) b.z = minZ;
      if (b.dir < 0 && b.z < minZ) b.z = maxZ;

      const curX = this.riverSystem.getRiverCenterX(b.z) + b.laneOffset;
      const aheadX = this.riverSystem.getRiverCenterX(b.z + 0.5 * b.dir) + b.laneOffset;
      const yaw = Math.atan2(aheadX - curX, 0.5 * b.dir);

      b.root.position.x = curX;
      b.root.position.z = b.z;
      b.root.position.y = 0.02 + Math.sin(elapsed * 2.1 + b.phase) * 0.045;
      b.root.rotation.y = yaw;
      b.root.rotation.z = Math.sin(elapsed * 1.7 + b.phase) * 0.032;

      // 摇橹动作、船头竹篙撑水与尾舵轻摆同步动画
      const stroke = Math.sin(elapsed * 3.0 + b.phase);
      for (const o of b.oars) {
        o.mesh.rotation.y = stroke * 0.24 * o.side;
      }
      if (b.polePivot) {
        b.polePivot.rotation.x = stroke * 0.22;
        b.polePivot.position.y = 0.72 + 0.56 + Math.cos(elapsed * 3.0 + b.phase) * 0.08;
      }
      if (b.rudderBlade && b.tiller) {
        const rudderSway = Math.sin(elapsed * 1.4 + b.phase) * 0.14;
        b.rudderBlade.rotation.y = rudderSway;
        b.tiller.rotation.y = rudderSway;
      }
      if (b.crew) {
        for (let k = 0; k < b.crew.length; k++) {
          animatePaperPuppet(b.crew[k], {
            moving: false,
            talking: true,
            elapsed,
            phase: b.phase + k * 1.4,
          });
        }
      }

      // 临近虹桥自动放倒桅杆
      const distToBridge = Math.abs(b.z - bridgeZ);
      const shouldLower = distToBridge < 6.4;
      b.isLoweringMast = shouldLower;

      const targetAngle = shouldLower ? -1.46 : 0;
      const k = shouldLower ? 18 : 26;
      const damp = shouldLower ? 7.2 : 5.4;
      const force = (targetAngle - b.mastAngle) * k;
      b.mastVelocity += (force - b.mastVelocity * damp) * step;
      b.mastAngle += b.mastVelocity * step;
      b.mastPivot.rotation.x = b.mastAngle;

      const wakeScale = 0.88 + 0.16 * Math.sin(elapsed * 4.2 + b.phase);
      b.wakeLeft.scale.y = wakeScale;
      b.wakeRight.scale.y = wakeScale;

      if (b.bowReflection) {
        const gl = this.renderer.glowLevel || 0;
        b.bowReflection.visible = gl > 0.03;
        if (b.bowReflection.visible) {
          b.bowReflection.material.opacity = gl * (0.42 + 0.12 * Math.sin(elapsed * 4.4 + b.phase));
          b.bowReflection.scale.y = 1.65 + 0.25 * Math.sin(elapsed * 3.2 + b.phase);
        }
      }
    }
  }
}
