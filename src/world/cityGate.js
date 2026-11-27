import * as THREE from 'three';
import { SONG_PALETTE, WORLD_CONFIG } from '../config/palette.js';
import { createPaperMaterial, createAtlasCutoutCard } from '../engine/paperMaterial.js';
import { createContactShadow } from '../engine/paperStructures.js';
import {
  createCityWallTexture,
  createRoofTileTexture,
  createHouseFacadeTexture,
  createBannerTexture,
  createBridgeDeckTexture,
  createAshlarStoneTexture,
  createBridgeTimberTexture,
} from '../art/songCanvasArt.js';
import { papertrailsAssets } from '../art/papertrailsAtlas.js';

/**
 * 第二阶段核心新地标 1：北宋汴京城门楼与瓮城（X = -46）
 * 特点：
 * - 真实可穿行的中央拱形城门洞（书生、行人、骆驼商队可直接穿门入城！）
 * - 夯土青砖城台 + 锯齿女墙箭垛 + 双层宋式歇山青瓦城门敌楼 +「汴京」朱金匾额
 * - 城门内外石灯笼、门洞红灯笼（入夜辉映城墙）与守城旗幡
 */
export function buildCityGate(renderer) {
  const gateRoot = new THREE.Group();
  const gx = WORLD_CONFIG.cityGateX;
  const gz = WORLD_CONFIG.cityGateZ;
  gateRoot.position.set(gx, 0, gz);

  const brickTex = createCityWallTexture();
  const brickMat = createPaperMaterial({ map: brickTex, doubleSided: false });
  const topStoneMat = createPaperMaterial({ color: '#D3C7B0' });
  const roofDarkTex = createRoofTileTexture('dark');
  const roofMat = createPaperMaterial({ map: roofDarkTex, doubleSided: true });
  const darkWoodMat = createPaperMaterial({ color: SONG_PALETTE.ochreDark });
  const redWoodMat = createPaperMaterial({ color: SONG_PALETTE.cinnabarSoft });

  const wallThickX = 4.2;
  const wallH = 4.2;
  const openingHalfZ = WORLD_CONFIG.cityGateOpeningHalfZ + 0.15; // 5.4 单位宽宏大城门洞
  const wingLenZ = 14.8; // 向南北延伸贯通长卷

  // 接触阴影
  gateRoot.add(createContactShadow(wallThickX * 0.9, 17, 0.62));

  // 1. 南北两段巍峨砖石城墙（留出中央城门洞）
  [-1, 1].forEach((side) => {
    const segCenterZ = side * (openingHalfZ + wingLenZ * 0.5);
    const wing = new THREE.Mesh(
      new THREE.BoxGeometry(wallThickX, wallH, wingLenZ),
      [brickMat, brickMat, topStoneMat, topStoneMat, brickMat, brickMat]
    );
    wing.position.set(0, wallH * 0.5, segCenterZ);
    wing.castShadow = true;
    wing.receiveShadow = true;
    gateRoot.add(wing);

    // 东西两侧顶面女墙锯齿箭垛
    const merlonCount = 9;
    for (let m = 0; m < merlonCount; m++) {
      const mz = side * (openingHalfZ + 1.0 + m * 1.55);
      [-wallThickX * 0.44, wallThickX * 0.44].forEach((mx) => {
        const merlon = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.72, 0.92), brickMat);
        merlon.position.set(mx, wallH + 0.36, mz);
        merlon.castShadow = true;
        gateRoot.add(merlon);
      });
    }
  });

  // 2. 城门洞顶部厚重门额过梁（高度 2.75 以上封顶，下方留出 2.75 高畅通门洞）
  const lintelH = wallH - 2.65;
  const lintel = new THREE.Mesh(
    new THREE.BoxGeometry(wallThickX + 0.25, lintelH, openingHalfZ * 2 + 0.2),
    [brickMat, brickMat, topStoneMat, topStoneMat, brickMat, brickMat]
  );
  lintel.position.set(0, 2.65 + lintelH * 0.5, 0);
  lintel.castShadow = true;
  lintel.receiveShadow = true;
  gateRoot.add(lintel);

  // 城门洞内朱漆敞开大木门扇（斜靠在门洞两侧壁上，极具宋城临场感）
  [-1, 1].forEach((side) => {
    const doorLeaf = new THREE.Mesh(new THREE.BoxGeometry(1.6, 2.5, 0.14), redWoodMat);
    doorLeaf.position.set(-0.35, 1.25, side * (openingHalfZ - 0.18));
    doorLeaf.rotation.y = side * 0.12;
    gateRoot.add(doorLeaf);
  });

  // 3. 城台正中巍峨宋代双层城门敌楼（盒折主楼 + 重檐青瓦飞顶）
  const towerW = 3.4;
  const towerD = 8.4;
  const towerH = 2.65;

  const { map: facadeMap, emissiveMap: facadeEmissive } = createHouseFacadeTexture({
    variant: 'tavern',
    plaque: '汴京城门',
    stories: 1,
  });
  const towerFrontMat = createPaperMaterial({
    map: facadeMap,
    emissiveMap: facadeEmissive,
    doubleSided: false,
  });
  renderer.registerGlowMaterials([towerFrontMat]);

  const towerBody = new THREE.Mesh(
    new THREE.BoxGeometry(towerW, towerH, towerD),
    [towerFrontMat, towerFrontMat, topStoneMat, topStoneMat, redWoodMat, redWoodMat]
  );
  towerBody.position.set(0, wallH + towerH * 0.5, 0);
  towerBody.castShadow = true;
  towerBody.receiveShadow = true;
  gateRoot.add(towerBody);

  // 敌楼一重腰檐与二重歇山大青瓦屋顶
  const lowerEave = new THREE.Mesh(
    new THREE.BoxGeometry(towerW + 1.35, 0.14, towerD + 1.35),
    roofMat
  );
  lowerEave.position.set(0, wallH + 0.35, 0);
  lowerEave.castShadow = true;
  gateRoot.add(lowerEave);

  // 一体成型宋代「反宇举折」曲面青瓦坡（消除平盒屋顶折缝，东西两坡共享曲面几何体！）
  const halfSpanX = towerW * 0.5 + 1.08;
  const roofRise = 1.48;
  const roofLenZ = towerD + 1.65;
  const segX = 6;
  const curvedGateRoofGeo = new THREE.PlaneGeometry(roofLenZ, 1, 1, segX);
  const gPos = curvedGateRoofGeo.attributes.position;
  const gUv = curvedGateRoofGeo.attributes.uv;
  for (let i = 0; i < gPos.count; i++) {
    const t = 0.5 - gPos.getY(i); // 0 = 正脊, 1 = 檐口
    const localOut = t * halfSpanX;
    const curveY = wallH + towerH + 0.02 + roofRise * Math.pow(1 - t, 1.32);
    gPos.setY(i, curveY);
    gPos.setZ(i, localOut);
    gUv.setY(i, 1 - t);
  }
  curvedGateRoofGeo.computeVertexNormals();

  const eastRoof = new THREE.Mesh(curvedGateRoofGeo, roofMat);
  eastRoof.rotation.y = Math.PI * 0.5;
  eastRoof.castShadow = true;
  eastRoof.receiveShadow = true;
  gateRoot.add(eastRoof);

  const westRoof = new THREE.Mesh(curvedGateRoofGeo, roofMat);
  westRoof.rotation.y = -Math.PI * 0.5;
  westRoof.castShadow = true;
  westRoof.receiveShadow = true;
  gateRoot.add(westRoof);

  // 补齐敌楼南北两面宋式山墙三角（消除歇山屋脊下方镂空缝隙）
  const gateGableShape = new THREE.Shape();
  gateGableShape.moveTo(-towerW * 0.5, 0);
  gateGableShape.lineTo(towerW * 0.5, 0);
  gateGableShape.lineTo(0, roofRise);
  gateGableShape.closePath();
  const gateGableGeo = new THREE.ShapeGeometry(gateGableShape);
  const gateGableMat = createPaperMaterial({ color: '#E2D4B8', doubleSided: true });
  [-1, 1].forEach((dir) => {
    const gMesh = new THREE.Mesh(gateGableGeo, gateGableMat);
    gMesh.position.set(0, wallH + towerH + 0.02, dir * (towerD * 0.5 + 0.01));
    gateRoot.add(gMesh);
  });

  // 正脊与南北翘角鸱吻
  const ridgeMat = createPaperMaterial({ color: '#45545E' });
  const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.22, towerD + 1.9), ridgeMat);
  ridge.position.set(0, wallH + towerH + roofRise + 0.06, 0);
  ridge.castShadow = true;
  gateRoot.add(ridge);

  [-1, 1].forEach((dir) => {
    const finial = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.48, 0.22), ridgeMat);
    finial.position.set(0, wallH + towerH + roofRise + 0.28, dir * (towerD * 0.5 + 0.85));
    finial.rotation.x = dir * 0.2;
    gateRoot.add(finial);
  });

  // 4. 城楼两侧迎风招展的「汴京」守城锦旗
  const flagTex = createBannerTexture('汴京', '#C95E46');
  const flagMat = createPaperMaterial({ map: flagTex, transparent: true, alphaTest: 0.35 });
  const swayFlags = [];
  [-1, 1].forEach((side) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 3.0, 5), darkWoodMat);
    pole.position.set(1.85, wallH + 1.5, side * (towerD * 0.5 + 1.4));
    gateRoot.add(pole);

    const flagPivot = new THREE.Group();
    flagPivot.position.set(1.85, wallH + 2.8, side * (towerD * 0.5 + 1.4));
    const flagMesh = new THREE.Mesh(new THREE.PlaneGeometry(0.68, 1.45), flagMat);
    flagMesh.position.set(0.36, -0.7, 0);
    flagPivot.add(flagMesh);
    gateRoot.add(flagPivot);
    swayFlags.push(flagPivot);
  });

  // 5. 城门洞四盏大红灯笼 + 石灯笼（入夜璀璨壮观！）
  const lanternMat = createPaperMaterial({ color: SONG_PALETTE.cinnabar });
  lanternMat.emissive = new THREE.Color(SONG_PALETTE.lanternGlow);
  lanternMat.emissiveIntensity = 0;
  renderer.registerGlowMaterials([lanternMat]);

  [
    [wallThickX * 0.5 + 0.28, 2.55, -openingHalfZ + 0.3],
    [wallThickX * 0.5 + 0.28, 2.55, openingHalfZ - 0.3],
    [-wallThickX * 0.5 - 0.28, 2.55, -openingHalfZ + 0.3],
    [-wallThickX * 0.5 - 0.28, 2.55, openingHalfZ - 0.3],
  ].forEach(([lx, ly, lz], idx) => {
    const bulb = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.42, 6), lanternMat);
    bulb.position.set(lx, ly, lz);
    gateRoot.add(bulb);
    if (idx === 0 || idx === 3) {
      const pLight = new THREE.PointLight(0xffbd5e, 0, 16, 1.6);
      pLight.position.set(lx * 1.15, ly + 0.3, 0);
      gateRoot.add(pLight);
      renderer.registerLanternLight(pLight, 3.6);
    }
  });

  // 敌楼檐下加挂四盏宫灯（入夜照亮「汴京城门」匾额与飞檐）
  [
    [towerW * 0.5 + 0.34, wallH + towerH - 0.18, -2.2],
    [towerW * 0.5 + 0.34, wallH + towerH - 0.18, 2.2],
    [-towerW * 0.5 - 0.34, wallH + towerH - 0.18, -2.2],
    [-towerW * 0.5 - 0.34, wallH + towerH - 0.18, 2.2],
  ].forEach(([lx, ly, lz]) => {
    const tBulb = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.14, 0.38, 6), lanternMat);
    tBulb.position.set(lx, ly, lz);
    gateRoot.add(tBulb);
  });

  if (papertrailsAssets.loaded) {
    [
      [wallThickX * 0.5 + 1.2, -openingHalfZ - 0.6],
      [wallThickX * 0.5 + 1.2, openingHalfZ + 0.6],
      [-wallThickX * 0.5 - 1.2, -openingHalfZ - 0.6],
      [-wallThickX * 0.5 - 1.2, openingHalfZ + 0.6],
    ].forEach(([sx, sz]) => {
      const sl = createAtlasCutoutCard({ spriteName: 'stone_lantern_0', height: 1.75, tint: '#f7efdb' });
      if (sl) {
        sl.position.set(sx, 0, sz);
        gateRoot.add(sl);
      }
    });
  }

  return { gateRoot, swayFlags };
}

/**
 * 第二/三阶段精工地标：东郊踏青「写实圆木溪桥」（X = +56，跨越东郊溪涧）
 * 升级：水中圆木排桩桥墩 + 水面浪花圈 + 纵向托梁 + 风化木板桥面 + 阶梯石桥台 + 原版手绘木桥护栏！
 */
export function buildCreekFootbridge(riverSystem) {
  const root = new THREE.Group();
  const cx = WORLD_CONFIG.creekCenterX;
  const cz = WORLD_CONFIG.creekBridgeCenterZ;
  const spanX = WORLD_CONFIG.creekBridgeSpanX;
  const widthZ = WORLD_CONFIG.creekBridgeWidthZ;
  root.position.set(cx, 0, cz);

  const deckTex = createBridgeDeckTexture();
  const timberTex = createBridgeTimberTexture();
  const ashlarTex = createAshlarStoneTexture();

  const deckMat = createPaperMaterial({ map: deckTex });
  const timberMat = createPaperMaterial({ map: timberTex });
  const woodMat = createPaperMaterial({ color: '#6E4628' });
  const ashlarMat = createPaperMaterial({ map: ashlarTex });
  const foamMat = new THREE.MeshBasicMaterial({
    color: SONG_PALETTE.waterFoam,
    transparent: true,
    opacity: 0.6,
    side: THREE.DoubleSide,
  });

  // 1. 水中两排圆木排桩桥墩（对称立于溪水左右两侧，各 3 根圆木立桩 + 顶部横枕木 + 桩底水花圈）
  [-1.85, 1.85].forEach((px) => {
    const py = riverSystem.getCreekBridgeArchY(cx + px);
    [-widthZ * 0.38, 0, widthZ * 0.38].forEach((pz) => {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.14, py + 0.28, 7), woodMat);
      pile.position.set(px, py * 0.5 - 0.08, pz);
      pile.castShadow = true;
      root.add(pile);

      const foam = new THREE.Mesh(new THREE.RingGeometry(0.15, 0.28, 14), foamMat);
      foam.rotation.x = -Math.PI * 0.5;
      foam.position.set(px, 0.04, pz);
      root.add(foam);
    });

    const capBeam = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.22, widthZ + 0.32), timberMat);
    capBeam.position.set(px, py - 0.22, 0);
    root.add(capBeam);
  });

  // 2. 分段微拱风化木桥面 + 底部 3 道纵向圆木大梁 + 贴合桥拱的写实乡间木栏杆
  const segs = 14;
  const segLen = spanX / segs;
  const railMat = createPaperMaterial({ color: '#7D4F2D' });
  const postCapMat = createPaperMaterial({ color: '#D9C9AE' });

  for (let i = 0; i < segs; i++) {
    const x0 = -spanX * 0.5 + i * segLen;
    const x1 = x0 + segLen;
    const xm = (x0 + x1) * 0.5;
    const y0 = riverSystem.getCreekBridgeArchY(cx + x0);
    const y1 = riverSystem.getCreekBridgeArchY(cx + x1);
    const ym = (y0 + y1) * 0.5;
    const len = Math.hypot(x1 - x0, y1 - y0) + 0.04;
    const slope = Math.atan2(y1 - y0, x1 - x0);

    const plank = new THREE.Mesh(new THREE.BoxGeometry(len, 0.15, widthZ), deckMat);
    plank.position.set(xm, ym - 0.075, 0);
    plank.rotation.z = slope;
    plank.castShadow = true;
    plank.receiveShadow = true;
    root.add(plank);

    [-widthZ * 0.36, 0, widthZ * 0.36].forEach((sz) => {
      const stringer = new THREE.Mesh(new THREE.BoxGeometry(len + 0.06, 0.16, 0.16), timberMat);
      stringer.position.set(xm, ym - 0.21, sz);
      stringer.rotation.z = slope;
      root.add(stringer);
    });

    // 贴合拱线的乡间双层圆木护栏（上扶手 + 中腰横杠，完全在桥面之上绝不入水）
    [-widthZ * 0.47, widthZ * 0.47].forEach((rz) => {
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.08, 0.09), railMat);
      topRail.position.set(xm, ym + 0.68, rz);
      topRail.rotation.z = slope;
      topRail.castShadow = true;
      root.add(topRail);

      const midRail = new THREE.Mesh(new THREE.BoxGeometry(len + 0.04, 0.06, 0.07), woodMat);
      midRail.position.set(xm, ym + 0.38, rz);
      midRail.rotation.z = slope;
      root.add(midRail);
    });

    if (i % 2 === 0 || i === segs - 1) {
      const px = i === segs - 1 ? x1 : x0;
      const py = riverSystem.getCreekBridgeArchY(cx + px);
      [-widthZ * 0.47, widthZ * 0.47].forEach((rz) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.78, 0.12), railMat);
        post.position.set(px, py + 0.39, rz);
        post.castShadow = true;
        root.add(post);

        const cap = new THREE.Mesh(new THREE.BoxGeometry(0.15, 0.07, 0.15), postCapMat);
        cap.position.set(px, py + 0.80, rz);
        root.add(cap);
      });
    }
  }

  // 3. 两岸风化青石缓坡引道板（顶面高度 0.10 -> 0.02 精确匹配 getCreekBridgeArchY，绝不卡脚穿石！）
  [-1, 1].forEach((side) => {
    const edgeX = side * (spanX * 0.5);
    const rampLen = 1.18;
    const rampSteps = 4;
    const stepW = rampLen / rampSteps;
    for (let s = 0; s < rampSteps; s++) {
      const tm = 1 - (s + 0.5) / rampSteps;
      const topY = 0.02 + tm * (0.10 - 0.02);
      const slab = new THREE.Mesh(
        new THREE.BoxGeometry(stepW + 0.03, topY, widthZ + 0.16),
        ashlarMat
      );
      slab.position.set(edgeX + side * ((s + 0.5) * stepW), topY * 0.5, 0);
      slab.receiveShadow = true;
      root.add(slab);
    }

    // 引道两侧矮石护墩（位于通道外侧，美观不挡路）
    [-1, 1].forEach((zDir) => {
      const curbStone = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.34, 0.32), ashlarMat);
      curbStone.position.set(edgeX + side * 0.58, 0.17, zDir * (widthZ * 0.5 + 0.20));
      curbStone.castShadow = true;
      curbStone.receiveShadow = true;
      root.add(curbStone);
    });
  });

  return root;
}
