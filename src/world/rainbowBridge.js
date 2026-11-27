import * as THREE from 'three';
import { SONG_PALETTE, WORLD_CONFIG } from '../config/palette.js';
import { createPaperMaterial, createAtlasCutoutCard } from '../engine/paperMaterial.js';
import { createMarketStall } from '../engine/paperStructures.js';
import {
  createBridgeTimberTexture,
  createBridgeDeckTexture,
  createBridgeBalustradeTexture,
  createAshlarStoneTexture,
  createStallTextures,
} from '../art/songCanvasArt.js';
import { papertrailsAssets } from '../art/papertrailsAtlas.js';

/**
 * 写实宋代木构虹桥（第三阶段精工升级版）
 * 严格还原北宋《清明上河图》无柱贯木叠梁拱桥建筑工艺：
 * - 双层交错圆木主/副拱肋 + 探出桥身的横穿枋木楔
 * - 阶梯式风化青石桥台 + 八字形石砌引桥护墙 + 临水拴船木桩
 * - 风化铺桥厚木板 + 车辙印 + 两侧护轮木条
 * - 宋式寻杖斗子蜀柱镂空木栏杆 + 雕花莲瓣望柱 + 桥面油纸伞市集与暖灯
 */
export function buildRainbowBridge(riverSystem, renderer) {
  const bridgeRoot = new THREE.Group();
  const centerX = WORLD_CONFIG.bridgeCenterX;
  const centerZ = WORLD_CONFIG.bridgeCenterZ;
  const spanX = WORLD_CONFIG.bridgeSpanX;
  const widthZ = WORLD_CONFIG.bridgeWidthZ;

  bridgeRoot.position.set(centerX, 0, centerZ);

  const timberTex = createBridgeTimberTexture();
  const deckTex = createBridgeDeckTexture();
  const balustradeTex = createBridgeBalustradeTexture();
  const ashlarTex = createAshlarStoneTexture();

  const timberMat = createPaperMaterial({ map: timberTex });
  const deckMat = createPaperMaterial({ map: deckTex });
  const ashlarMat = createPaperMaterial({ map: ashlarTex });
  const railPanelMat = createPaperMaterial({
    map: balustradeTex,
    transparent: true,
    alphaTest: 0.35,
    doubleSided: true,
  });
  const redWoodMat = createPaperMaterial({ color: '#9D4F39' });
  const darkWoodMat = createPaperMaterial({ color: '#6E4527' });
  const curbMat = createPaperMaterial({ color: '#8A5E3B' });
  const stoneCapMat = createPaperMaterial({ color: '#DFD6C2' });

  const segments = 16;
  const segLen = spanX / segments;

  // 预创建共享几何体，大幅降低虹桥内存与阴影渲染开销
  const crossLogGeo = new THREE.CylinderGeometry(0.13, 0.13, widthZ + 0.72, 6);
  const pegGeo = new THREE.BoxGeometry(0.18, 0.18, 0.08);
  const postGeo = new THREE.BoxGeometry(0.15, 0.94, 0.15);
  const neckGeo = new THREE.BoxGeometry(0.19, 0.08, 0.19);
  const lotusGeo = new THREE.OctahedronGeometry(0.095, 0);

  // 1. 桥面铺装、护轮木、双层贯木叠梁拱架与宋式镂空栏杆
  for (let i = 0; i < segments; i++) {
    const x0 = -spanX * 0.5 + i * segLen;
    const x1 = x0 + segLen;
    const xm = (x0 + x1) * 0.5;
    const y0 = riverSystem.getBridgeArchY(centerX + x0);
    const y1 = riverSystem.getBridgeArchY(centerX + x1);
    const ym = (y0 + y1) * 0.5;

    const dx = x1 - x0;
    const dy = y1 - y0;
    const actualLen = Math.hypot(dx, dy) + 0.05;
    const slope = Math.atan2(dy, dx);

    // 1.1 风化木石桥面踏板
    const deckSeg = new THREE.Mesh(
      new THREE.BoxGeometry(actualLen, 0.16, widthZ),
      deckMat
    );
    deckSeg.position.set(xm, ym - 0.08, 0);
    deckSeg.rotation.z = slope;
    deckSeg.castShadow = true;
    deckSeg.receiveShadow = true;
    bridgeRoot.add(deckSeg);

    // 1.2 桥面两侧纵向护轮木条
    [-widthZ * 0.44, widthZ * 0.44].forEach((cz) => {
      const curb = new THREE.Mesh(new THREE.BoxGeometry(actualLen + 0.03, 0.11, 0.16), curbMat);
      curb.position.set(xm, ym + 0.04, cz);
      curb.rotation.z = slope;
      bridgeRoot.add(curb);
    });

    // 1.3 第一层主拱圆木肋（3 道纵向大圆木，贴合桥腹弧线）
    const ribOffsets = [-widthZ * 0.45, 0, widthZ * 0.45];
    for (const rz of ribOffsets) {
      const mainRib = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.14, actualLen + 0.14, 6),
        timberMat
      );
      mainRib.rotation.z = slope + Math.PI * 0.5;
      mainRib.position.set(xm, ym - 0.28, rz);
      bridgeRoot.add(mainRib);

      if (i > 0 && i < segments - 1 && rz !== 0) {
        const subRib = new THREE.Mesh(
          new THREE.BoxGeometry(actualLen + 0.16, 0.18, 0.20),
          darkWoodMat
        );
        subRib.position.set(xm, ym - 0.52, rz);
        subRib.rotation.z = slope * 0.94;
        bridgeRoot.add(subRib);
      }
    }

    // 1.4 探出桥身两侧的「横穿枋」圆木穿梁
    if (i % 2 === 1 && i > 0 && i < segments - 1) {
      const crossLog = new THREE.Mesh(crossLogGeo, darkWoodMat);
      crossLog.rotation.x = Math.PI * 0.5;
      crossLog.position.set(xm, ym - 0.42, 0);
      bridgeRoot.add(crossLog);

      [-widthZ * 0.5 - 0.36, widthZ * 0.5 + 0.36].forEach((ez) => {
        const peg = new THREE.Mesh(pegGeo, redWoodMat);
        peg.position.set(xm, ym - 0.42, ez);
        bridgeRoot.add(peg);
      });
    }

    // 1.5 两侧宋式镂空木栏杆华板（寻杖 + 斗子蜀柱）
    [-widthZ * 0.48, widthZ * 0.48].forEach((rz) => {
      const railPanel = new THREE.Mesh(
        new THREE.PlaneGeometry(actualLen + 0.03, 0.78),
        railPanelMat
      );
      railPanel.position.set(xm, ym + 0.40, rz);
      railPanel.rotation.z = slope;
      bridgeRoot.add(railPanel);

      const topHandrail = new THREE.Mesh(
        new THREE.BoxGeometry(actualLen + 0.05, 0.09, 0.13),
        redWoodMat
      );
      topHandrail.position.set(xm, ym + 0.76, rz);
      topHandrail.rotation.z = slope;
      topHandrail.castShadow = true;
      bridgeRoot.add(topHandrail);
    });

    // 1.6 宋式雕花莲瓣望柱（每隔 2 段立一对）
    if (i % 2 === 0 || i === segments - 1) {
      const px = i === segments - 1 ? x1 : x0;
      const py = riverSystem.getBridgeArchY(centerX + px);
      [-widthZ * 0.48, widthZ * 0.48].forEach((rz) => {
        const post = new THREE.Mesh(postGeo, redWoodMat);
        post.position.set(px, py + 0.45, rz);
        bridgeRoot.add(post);

        const baseNeck = new THREE.Mesh(neckGeo, stoneCapMat);
        baseNeck.position.set(px, py + 0.94, rz);
        bridgeRoot.add(baseNeck);

        const lotusBud = new THREE.Mesh(lotusGeo, stoneCapMat);
        lotusBud.position.set(px, py + 1.04, rz);
        lotusBud.scale.set(0.9, 1.25, 0.9);
        bridgeRoot.add(lotusBud);
      });
    }
  }

  // 2. 写实青石缓坡引桥石板路 + 两侧阶梯桥墩与八字护墙（中央缓坡顶面严格匹配 getBridgeArchY，绝不卡脚穿石！）
  [-1, 1].forEach((side) => {
    const edgeX = side * (spanX * 0.5);
    const rampLen = 1.85;
    const rampSteps = 5;
    const stepW = rampLen / rampSteps;

    // 2.1 中央平滑青石缓坡引道板（顶面从 y = 0.14 平滑落至 y = 0.02）
    for (let s = 0; s < rampSteps; s++) {
      const t0 = 1 - s / rampSteps;
      const t1 = 1 - (s + 1) / rampSteps;
      const tm = (t0 + t1) * 0.5;
      const topY = 0.02 + tm * (0.14 - 0.02);
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(stepW + 0.03, topY, widthZ + 0.12),
        ashlarMat
      );
      slab.position.set(edgeX + side * ((s + 0.5) * stepW), topY * 0.5, 0);
      slab.receiveShadow = true;
      bridgeRoot.add(slab);
    }

    // 2.2 桥端两侧厚重青石桥墩（立于桥宽外侧，承托桥栏但不侵入人行通道！）
    [-1, 1].forEach((zDir) => {
      const sidePier = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.56, 0.52), ashlarMat);
      sidePier.position.set(edgeX + side * 0.42, 0.28, zDir * (widthZ * 0.5 + 0.26));
      sidePier.castShadow = true;
      sidePier.receiveShadow = true;
      bridgeRoot.add(sidePier);

      const pierCap = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.08, 0.58), stoneCapMat);
      pierCap.position.set(edgeX + side * 0.42, 0.58, zDir * (widthZ * 0.5 + 0.26));
      bridgeRoot.add(pierCap);

      // 两侧外展八字形石砌引桥矮护墙（位于人行通道外侧）
      const wingWall = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.62, 0.32), ashlarMat);
      wingWall.position.set(
        edgeX + side * 1.52,
        0.30,
        zDir * (widthZ * 0.5 + 0.62)
      );
      wingWall.rotation.y = -side * zDir * 0.34;
      wingWall.castShadow = true;
      wingWall.receiveShadow = true;
      bridgeRoot.add(wingWall);

      const coping = new THREE.Mesh(new THREE.BoxGeometry(2.02, 0.09, 0.40), stoneCapMat);
      coping.position.set(
        edgeX + side * 1.52,
        0.63,
        zDir * (widthZ * 0.5 + 0.62)
      );
      coping.rotation.y = -side * zDir * 0.34;
      bridgeRoot.add(coping);

      // 桥脚河岸拴船旧木桩
      const bollard = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.95, 6), darkWoodMat);
      bollard.position.set(edgeX - side * 0.25, 0.38, zDir * (widthZ * 0.5 + 0.92));
      bollard.castShadow = true;
      bridgeRoot.add(bollard);
    });
  });

  // 3. 复用 papertrails 手绘石灯笼
  if (papertrailsAssets.loaded) {
    const cornerSpots = [
      [-spanX * 0.5 - 1.85, -widthZ * 0.68],
      [-spanX * 0.5 - 1.85, widthZ * 0.68],
      [spanX * 0.5 + 1.85, -widthZ * 0.68],
      [spanX * 0.5 + 1.85, widthZ * 0.68],
    ];
    cornerSpots.forEach(([sx, sz]) => {
      const stoneLantern = createAtlasCutoutCard({
        spriteName: 'stone_lantern_0',
        height: 1.65,
        tint: '#f6eedc',
      });
      if (stoneLantern) {
        stoneLantern.position.set(sx, 0, sz);
        bridgeRoot.add(stoneLantern);
      }
    });
  }

  // 4. 桥面多样化宋代油纸伞市集小摊（香饮、炊饼、钧瓷、字画、绫罗、药材）
  const bridgeStalls = [
    { lx: -5.5, lz: -1.68, col: '#CE6C52', goods: 'food' },
    { lx: -2.2, lz: -1.72, col: '#DFB258', goods: 'tea' },
    { lx: 2.6, lz: -1.70, col: '#688F98', goods: 'pottery' },
    { lx: 5.5, lz: -1.68, col: '#C68254', goods: 'books' },
    { lx: -4.2, lz: 1.70, col: '#DFB258', goods: 'silk' },
    { lx: 4.1, lz: 1.70, col: '#CE6C52', goods: 'herbs' },
  ];

  bridgeStalls.forEach((cfg) => {
    const { stallMap, umbrellaMap } = createStallTextures(cfg.col, cfg.goods);
    const { hingeGroup } = createMarketStall({
      umbrellaTex: umbrellaMap,
      stallTex: stallMap,
      scale: 0.68,
    });
    const y = riverSystem.getBridgeArchY(centerX + cfg.lx);
    hingeGroup.position.set(cfg.lx, y, cfg.lz);
    if (cfg.lz > 0) hingeGroup.rotation.y = Math.PI;
    bridgeRoot.add(hingeGroup);
  });

  // 5. 桥头与拱顶六盏暖光红灯笼
  const lanternMat = createPaperMaterial({ color: SONG_PALETTE.cinnabar });
  lanternMat.emissive = new THREE.Color(SONG_PALETTE.lanternGlow);
  lanternMat.emissiveIntensity = 0;
  renderer.registerGlowMaterials([lanternMat]);

  const lanternSpots = [
    [-spanX * 0.44, -widthZ * 0.48],
    [-spanX * 0.44, widthZ * 0.48],
    [spanX * 0.44, -widthZ * 0.48],
    [spanX * 0.44, widthZ * 0.48],
    [0, -widthZ * 0.48],
    [0, widthZ * 0.48],
  ];

  lanternSpots.forEach(([lx, lz], idx) => {
    const y = riverSystem.getBridgeArchY(centerX + lx);
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.07, 1.5, 0.07), darkWoodMat);
    pole.position.set(lx, y + 0.96, lz);
    bridgeRoot.add(pole);

    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.36, 6), lanternMat);
    bulb.position.set(lx, y + 1.62, lz);
    bridgeRoot.add(bulb);

    if (idx === 0 || idx === 3 || idx === 4) {
      const pLight = new THREE.PointLight(0xffbd5e, 0, 15, 1.65);
      pLight.position.set(lx, y + 1.95, lz);
      bridgeRoot.add(pLight);
      renderer.registerLanternLight(pLight, 3.4);
    }
  });

  return bridgeRoot;
}
