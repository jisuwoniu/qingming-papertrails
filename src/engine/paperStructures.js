import * as THREE from 'three';
import { SONG_PALETTE } from '../config/palette.js';
import {
  createPaperMaterial,
  createPaperCutoutCard,
  createAtlasCutoutCard,
  getCardEdgeMaterial,
} from './paperMaterial.js';
import {
  createPuppetPartTextures,
  createQuadrupedPartTextures,
  createRainUmbrellaTexture,
} from '../art/songCanvasArt.js';

/**
 * 宋代立体书标准结构族（融合 papertrails 手绘 4K 图集立牌与宋式盒折建筑）
 */

let sharedAoTexture = null;
function getContactAoTexture() {
  if (sharedAoTexture) return sharedAoTexture;
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  // 参考 papertrails aoTint '#5a3214'：暖褐纸影接触 AO，不发灰
  const g = ctx.createRadialGradient(64, 64, 8, 64, 64, 60);
  g.addColorStop(0, 'rgba(90, 56, 28, 0.36)');
  g.addColorStop(0.58, 'rgba(96, 62, 32, 0.14)');
  g.addColorStop(1, 'rgba(96, 62, 32, 0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  sharedAoTexture = new THREE.CanvasTexture(c);
  return sharedAoTexture;
}

export function createContactShadow(radiusX = 1.2, radiusZ = 1.0, opacity = 0.72) {
  const mat = new THREE.MeshBasicMaterial({
    map: getContactAoTexture(),
    transparent: true,
    opacity,
    depthWrite: false,
  });
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(radiusX * 2, radiusZ * 2), mat);
  mesh.rotation.x = -Math.PI * 0.5;
  mesh.position.y = 0.025;
  return mesh;
}

/**
 * 1A. 复用 papertrails 手绘 4K 图集的插槽十字立体树（完美保留原版手绘笔触与厚度）
 */
export function createAtlasSlottedTree({
  spriteName,
  height = 3.2,
  tint = '#ffffff',
  angleOffset = 0,
  crossed = true,
} = {}) {
  const hingeGroup = new THREE.Group();
  const swayGroup = new THREE.Group();
  hingeGroup.add(swayGroup);

  const cardA = createAtlasCutoutCard({
    spriteName,
    height,
    tint,
    thickness: 0.036,
  });
  if (!cardA) return null;

  const w = cardA.userData.width || height * 0.8;
  hingeGroup.add(createContactShadow(w * 0.44, w * 0.36, 0.7));

  cardA.rotation.y = angleOffset;
  swayGroup.add(cardA);

  if (crossed) {
    const cardB = createAtlasCutoutCard({
      spriteName,
      height: height * 0.96,
      tint,
      thickness: 0.036,
    });
    if (cardB) {
      cardB.rotation.y = angleOffset + Math.PI * 0.48;
      swayGroup.add(cardB);
    }
  }

  return { hingeGroup, swayGroup };
}

/**
 * 1B. 复用 papertrails 手绘 4K 图集的单面/双层裁切道具（灌木、石头、芦苇、栏杆、石灯笼、长凳、车马等）
 */
export function createAtlasProp({
  spriteName,
  height = 1.4,
  width = null,
  tint = '#ffffff',
  withShadow = true,
  doubleLayer = false,
  castShadow = false,
} = {}) {
  const hingeGroup = new THREE.Group();
  const card = createAtlasCutoutCard({
    spriteName,
    height,
    width,
    tint,
    castShadow: castShadow || height >= 1.5,
  });
  if (!card) return null;

  const w = card.userData.width || height;
  if (withShadow) {
    hingeGroup.add(createContactShadow(w * 0.46, Math.max(0.36, w * 0.24), 0.58));
  }
  hingeGroup.add(card);

  if (doubleLayer) {
    const rearTint = new THREE.Color(tint).multiply(new THREE.Color('#e9dec6'));
    const rear = createAtlasCutoutCard({
      spriteName,
      height: height * 0.88,
      width: width ? width * 0.92 : null,
      tint: '#' + rearTint.getHexString(),
      castShadow: false,
    });
    if (rear) {
      rear.position.set(w * 0.12, 0, -0.22);
      hingeGroup.add(rear);
    }
  }

  return { hingeGroup, width: w, height: card.userData.height };
}

/**
 * 1C. Canvas 程序化插槽树（保留宋画垂柳与翠竹专属品种）
 */
export function createSlottedTree({
  texture,
  width = 2.8,
  height = 3.8,
  angleOffset = 0,
  isLowClump = false,
} = {}) {
  const hingeGroup = new THREE.Group();
  const swayGroup = new THREE.Group();
  hingeGroup.add(swayGroup);

  const ao = createContactShadow(width * 0.38, width * 0.32, isLowClump ? 0.55 : 0.7);
  hingeGroup.add(ao);

  const cardA = createPaperCutoutCard({
    width,
    height,
    map: texture,
    thickness: 0.04,
  });
  cardA.rotation.y = angleOffset;
  swayGroup.add(cardA);

  if (!isLowClump) {
    const cardB = createPaperCutoutCard({
      width: width * 0.92,
      height: height * 0.96,
      map: texture,
      thickness: 0.04,
    });
    cardB.rotation.y = angleOffset + Math.PI * 0.48;
    swayGroup.add(cardB);
  }

  return { hingeGroup, swayGroup };
}

/**
 * 2. 宋代盒折屋舍 / 酒楼 / 茶坊（Song Box Fold）
 */
export function createSongHouse({
  width = 3.6,
  height = 2.6,
  depth = 2.8,
  stories = 1,
  frontTex,
  frontEmissive = null,
  sideTex,
  roofTex,
  bannerTex = null,
  hasLanterns = true,
  hasCailou = false,
  cailouTex = null,
} = {}) {
  const hingeGroup = new THREE.Group();
  const glowMaterials = [];
  const swayTargets = [];

  const totalWallH = height * stories;

  const ao = createContactShadow(width * 0.68, depth * 0.68, 0.78);
  hingeGroup.add(ao);

  const plinthMat = createPaperMaterial({ color: '#CCBFA6', roughness: 0.96 });
  const plinth = new THREE.Mesh(
    new THREE.BoxGeometry(width + 0.28, 0.16, depth + 0.28),
    plinthMat
  );
  plinth.position.y = 0.08;
  plinth.receiveShadow = true;
  hingeGroup.add(plinth);

  const frontMat = createPaperMaterial({
    map: frontTex,
    emissiveMap: frontEmissive,
    doubleSided: false,
  });
  const sideMat = createPaperMaterial({
    map: sideTex,
    doubleSided: false,
  });
  const edgeMat = getCardEdgeMaterial();

  if (frontEmissive) glowMaterials.push(frontMat);

  const boxGeo = new THREE.BoxGeometry(width, totalWallH, depth);
  const boxMats = [sideMat, sideMat, edgeMat, edgeMat, frontMat, sideMat];
  const bodyMesh = new THREE.Mesh(boxGeo, boxMats);
  bodyMesh.position.y = totalWallH * 0.5 + 0.14;
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  hingeGroup.add(bodyMesh);

  const roofMat = createPaperMaterial({
    map: roofTex,
    doubleSided: true,
    roughness: 0.92,
  });
  const eaveTimberMat = createPaperMaterial({ color: SONG_PALETTE.ochreDark });
  const ridgeMat = createPaperMaterial({ color: '#455660' });

  if (stories >= 2) {
    // 二层楼腰檐采用素雅青瓦纯色板，避免瓦当重复错位
    const midEaveGeo = new THREE.BoxGeometry(width + 0.62, 0.12, depth + 0.62);
    const midEave = new THREE.Mesh(midEaveGeo, ridgeMat);
    midEave.position.y = height + 0.18;
    midEave.castShadow = true;
    midEave.receiveShadow = true;
    hingeGroup.add(midEave);
  }

  const roofOverhangX = 0.62;
  const roofOverhangZ = 0.60;
  const halfSpanZ = depth * 0.5 + roofOverhangZ;
  const roofRise = 1.14;
  const roofW = width + roofOverhangX * 2;

  // 一体成型宋代「反宇举折」曲面瓦坡（单张连续 UV 从屋脊顺滑直抵檐口莲花瓦当，前后坡共享同一份几何体，零错位且法线朝外受光均匀！）
  const segZ = 6;
  const curvedRoofGeo = new THREE.PlaneGeometry(roofW, 1, 1, segZ);
  const pos = curvedRoofGeo.attributes.position;
  const uv = curvedRoofGeo.attributes.uv;
  for (let i = 0; i < pos.count; i++) {
    const t = 0.5 - pos.getY(i); // 0 = 屋脊, 1 = 檐口
    const localZ = t * halfSpanZ;
    // 宋式举折微凹曲线：屋脊较陡、檐口优雅微翘起飞
    const curveY = totalWallH + 0.12 + roofRise * Math.pow(1 - t, 1.32);
    pos.setY(i, curveY);
    pos.setZ(i, localZ);
    uv.setY(i, 1 - t);
  }
  curvedRoofGeo.computeVertexNormals();

  const frontRoof = new THREE.Mesh(curvedRoofGeo, roofMat);
  frontRoof.castShadow = true;
  frontRoof.receiveShadow = true;
  hingeGroup.add(frontRoof);

  const backRoof = new THREE.Mesh(curvedRoofGeo, roofMat);
  backRoof.rotation.y = Math.PI;
  backRoof.castShadow = true;
  backRoof.receiveShadow = true;
  hingeGroup.add(backRoof);

  // 前后檐下通长暗木檐枋（1 个合并构件替代多根独立椽子，兼顾细节与高帧率）
  [-depth * 0.5 - 0.14, depth * 0.5 + 0.14].forEach((ez) => {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(width + 0.55, 0.09, 0.12), eaveTimberMat);
    beam.position.set(0, totalWallH + 0.12, ez);
    hingeGroup.add(beam);
  });

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-depth * 0.5, 0);
  gableShape.lineTo(depth * 0.5, 0);
  gableShape.lineTo(0, roofRise);
  gableShape.closePath();
  const gableGeo = new THREE.ShapeGeometry(gableShape);
  const gableMat = createPaperMaterial({
    color: SONG_PALETTE.silkLight,
    doubleSided: true,
  });

  const leftGable = new THREE.Mesh(gableGeo, gableMat);
  leftGable.rotation.y = -Math.PI * 0.5;
  leftGable.position.set(-width * 0.5 - 0.005, totalWallH + 0.14, 0);
  hingeGroup.add(leftGable);

  const rightGable = new THREE.Mesh(gableGeo, gableMat);
  rightGable.rotation.y = Math.PI * 0.5;
  rightGable.position.set(width * 0.5 + 0.005, totalWallH + 0.14, 0);
  hingeGroup.add(rightGable);

  // 正脊瓦与两端宋式翘首鸱吻
  const ridgeGeo = new THREE.BoxGeometry(roofW + 0.18, 0.18, 0.20);
  const ridge = new THREE.Mesh(ridgeGeo, ridgeMat);
  ridge.position.set(0, totalWallH + roofRise + 0.14, 0);
  ridge.castShadow = true;
  hingeGroup.add(ridge);

  const finialGeo = new THREE.BoxGeometry(0.16, 0.38, 0.18);
  [-1, 1].forEach((dir) => {
    const f = new THREE.Mesh(finialGeo, ridgeMat);
    f.position.set(dir * (roofW * 0.5 + 0.03), totalWallH + roofRise + 0.29, 0);
    f.rotation.z = -dir * 0.22;
    hingeGroup.add(f);
  });

  if (hasCailou && cailouTex) {
    const cailouCard = createPaperCutoutCard({
      width: width * 0.84,
      height: height * 1.26,
      map: cailouTex,
      thickness: 0.06,
    });
    cailouCard.position.set(0, 0, depth * 0.5 + 0.62);
    hingeGroup.add(cailouCard);
  }

  if (bannerTex) {
    const poleMat = createPaperMaterial({ color: SONG_PALETTE.ochreDark });
    const pole = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 1.35), poleMat);
    pole.position.set(width * 0.36, totalWallH, depth * 0.5 + 0.56);
    pole.rotation.x = -0.22;
    hingeGroup.add(pole);

    const bannerPivot = new THREE.Group();
    bannerPivot.position.set(width * 0.36, totalWallH + 0.12, depth * 0.5 + 1.12);
    const flagCard = createPaperCutoutCard({
      width: 0.58,
      height: 1.28,
      map: bannerTex,
      thickness: 0.025,
      pivotBottom: false,
    });
    flagCard.position.y = -0.64;
    bannerPivot.add(flagCard);
    hingeGroup.add(bannerPivot);
    swayTargets.push(bannerPivot);
  }

  const lanternPositions = [];
  if (hasLanterns) {
    const lanternMat = createPaperMaterial({
      color: SONG_PALETTE.cinnabar,
      roughness: 0.78,
    });
    lanternMat.emissive = new THREE.Color(SONG_PALETTE.lanternGlow);
    lanternMat.emissiveIntensity = 0;
    glowMaterials.push(lanternMat);

    const lanternGeo = new THREE.CylinderGeometry(0.14, 0.12, 0.32, 6);
    const offsets = [-width * 0.34, width * 0.34];
    for (const ox of offsets) {
      const l = new THREE.Mesh(lanternGeo, lanternMat);
      l.position.set(ox, Math.min(height, 2.35) - 0.08, depth * 0.5 + 0.24);
      hingeGroup.add(l);
    }

    // 二层大酒楼（孙羊正店 / 十千脚店 / 汴水酒楼等）增挂二楼檐下灯笼
    if (stories >= 2) {
      const upperOffsets = [-width * 0.38, 0, width * 0.38];
      for (const ox of upperOffsets) {
        const ul = new THREE.Mesh(lanternGeo, lanternMat);
        ul.scale.setScalar(0.92);
        ul.position.set(ox, totalWallH - 0.08, depth * 0.5 + 0.36);
        hingeGroup.add(ul);
      }
    }

    // 彩楼欢门顶悬一排华灯（《东京梦华录》「彩楼欢门华灯璀璨」夜市视觉焦点！）
    if (hasCailou) {
      const cailouSpan = width * 0.72;
      for (let ci = 0; ci < 4; ci++) {
        const lx = -cailouSpan * 0.5 + (ci / 3) * cailouSpan;
        const cl = new THREE.Mesh(lanternGeo, lanternMat);
        cl.scale.set(1.06, 1.12, 1.06);
        cl.position.set(lx, height * 1.14, depth * 0.5 + 0.72);
        hingeGroup.add(cl);
      }
    }

    lanternPositions.push(new THREE.Vector3(0, stories >= 2 ? 2.6 : 2.0, depth * 0.5 + 0.75));
  }

  return { hingeGroup, glowMaterials, swayTargets, lanternPositions };
}

/**
 * 3. 市集遮阳伞摊位（闭合伞底 + DoubleSide 完整投影 + 居中对齐，彻底修复红伞残缺/偏移阴影！）
 */
export function createMarketStall({ umbrellaTex, stallTex, scale = 1.0 } = {}) {
  const hingeGroup = new THREE.Group();
  hingeGroup.add(createContactShadow(0.72 * scale, 0.52 * scale, 0.30));

  const tableCard = createPaperCutoutCard({
    width: 1.35 * scale,
    height: 0.85 * scale,
    map: stallTex,
    thickness: 0.04,
    castShadow: true,
  });
  hingeGroup.add(tableCard);

  const poleMat = createPaperMaterial({ color: SONG_PALETTE.ochreDark });
  const pole = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03 * scale, 0.035 * scale, 1.82 * scale, 6),
    poleMat
  );
  pole.position.set(0, 0.91 * scale, 0);
  pole.castShadow = true;
  hingeGroup.add(pole);

  const umbrellaMat = createPaperMaterial({
    map: umbrellaTex,
    doubleSided: true,
    roughness: 0.9,
  });
  // 关键修复：openEnded = false 闭合伞底，且显式设置 shadowSide = DoubleSide，保证太阳投下饱满完整的圆形伞影！
  umbrellaMat.shadowSide = THREE.DoubleSide;
  const coneGeo = new THREE.ConeGeometry(1.08 * scale, 0.42 * scale, 10, 1, false);
  const canopy = new THREE.Mesh(coneGeo, umbrellaMat);
  canopy.position.set(0, 1.84 * scale, 0);
  canopy.castShadow = true;
  canopy.receiveShadow = true;
  hingeGroup.add(canopy);

  return { hingeGroup };
}

/**
 * 4. Canvas 通用宋代纸艺道具立牌
 */
export function createPaperProp({
  texture,
  width = 1.6,
  height = 1.3,
  thickness = 0.045,
  withShadow = true,
} = {}) {
  const hingeGroup = new THREE.Group();
  if (withShadow) {
    hingeGroup.add(createContactShadow(width * 0.45, Math.max(0.45, width * 0.25), 0.52));
  }
  const card = createPaperCutoutCard({
    width,
    height,
    map: texture,
    thickness,
    pivotBottom: true,
  });
  hingeGroup.add(card);
  return { hingeGroup };
}

/**
 * 5. 多层手绘剪纸片拼合宋代立体纸偶（Cut-Paper Articulated Doll，彻底摒弃厚重方块纸盒！）
 * 参考原版 papertrails 剪纸皮影美学：由 6 张带宣纸裁切白边的手绘水彩薄纸片在 Z 轴微叠拼合而成：
 *   - 独立头冠纸片（宋代斗笠 / 东坡巾 / 仕女发髻金簪 / 宋式铁盔 / 软帽 / 伙计头巾）
 *   - 独立宽袍躯干纸片（交领右衽 / 札甲 / 围裙 / 丝绦）
 *   - 左/右宽袖臂纸片（右臂自带折扇 / 团扇 / 食盘 / 宋枪，肩关节独立摆动）
 *   - 左/右布鞋腿纸片（髋关节独立交叉迈步，摆动自然飘逸，绝非积木纸盒！）
 */
const puppetPartMatCache = new Map();
function getCutoutPartMat(tex) {
  if (!puppetPartMatCache.has(tex)) {
    puppetPartMatCache.set(
      tex,
      new THREE.MeshLambertMaterial({
        map: tex,
        transparent: false,
        alphaTest: 0.35,
        side: THREE.DoubleSide,
      })
    );
  }
  return puppetPartMatCache.get(tex);
}

const puppetSolidMatCache = new Map();
function getPuppetSolidMat(color) {
  if (!puppetSolidMatCache.has(color)) {
    puppetSolidMatCache.set(
      color,
      new THREE.MeshLambertMaterial({ color: new THREE.Color(color), side: THREE.DoubleSide })
    );
  }
  return puppetSolidMatCache.get(color);
}

export function createArticulatedPaperPerson({
  role = 'townsperson',
  height = 1.18,
  withLantern = false,
  withRainUmbrella = false,
  umbrellaColor = '#C95E46',
} = {}) {
  const parts = createPuppetPartTextures(role);
  const s = height / 1.18;
  const root = new THREE.Group();
  root.add(createContactShadow(0.32 * s, 0.28 * s, 0.38));

  const rig = new THREE.Group();
  root.add(rig);

  const paperCoreMat = getPuppetSolidMat('#EFE4CA');

  // 辅助函数：构建一张沿 YZ 平面竖立、面向 +Z 的薄卡纸切片（带 0.022 极薄卡纸立面边，背影俯视清晰呈现多片平行纸偶结构！）
  const makeProfileSlice = (w, h, tex, offsetY = 0, addCoreEdge = true) => {
    const holder = new THREE.Group();
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, offsetY, 0);
    // 将默认 +X（图右）旋转到局部 +Z（人物前进方向）
    geo.rotateY(-Math.PI * 0.5);
    const mat = getCutoutPartMat(tex);

    const meshL = new THREE.Mesh(geo, mat);
    meshL.position.x = -0.010 * s;
    meshL.castShadow = true;
    holder.add(meshL);

    if (addCoreEdge) {
      // 另一侧贴合薄纸片 + 极窄纸芯边条，从北/南俯视看正是参考图中的精致多层立面卡纸！
      const meshR = new THREE.Mesh(geo, mat);
      meshR.position.x = 0.010 * s;
      holder.add(meshR);

      const core = new THREE.Mesh(
        new THREE.BoxGeometry(0.018 * s, h * 0.72, w * 0.34),
        paperCoreMat
      );
      core.position.y = offsetY;
      holder.add(core);
    }
    return holder;
  };

  // 1. 左/右腿平行纵向薄卡纸片（沿 YZ 平面并列于 x = ±0.068，绕 X 轴大步前后交叉迈步！）
  const legH = 0.40 * s;
  const legW = 0.24 * s;
  const legL = new THREE.Group();
  legL.position.set(-0.068 * s, 0.38 * s, 0);
  legL.add(makeProfileSlice(legW, legH, parts.legMap, -legH * 0.48, true));

  const legR = new THREE.Group();
  legR.position.set(0.068 * s, 0.38 * s, 0);
  legR.add(makeProfileSlice(legW, legH, parts.legMap, -legH * 0.48, true));
  rig.add(legL, legR);

  // 2. 十字正交宋袍躯干（纵向侧影纸片 YZ + 正向宽幅正/背纸片 XY，侧面/正面/背影皆饱满，绝不细成一条线！）
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, 0.34 * s, 0);
  rig.add(bodyPivot);

  const torsoW = 0.48 * s;
  const torsoH = 0.62 * s;
  // 2A. 纵向侧影宋袍纸片（东西向看饱满飘逸）
  bodyPivot.add(makeProfileSlice(torsoW, torsoH, parts.torsoMap, torsoH * 0.46, true));

  // 2B. 正/背面宋袍双面单向贴合纸片（沿 XY 平面十字插接，朝南见宋式交领，朝北见整洁后背与腰带！）
  const frontTorsoGeo = new THREE.PlaneGeometry(0.46 * s, torsoH);
  frontTorsoGeo.translate(0, torsoH * 0.46, 0);
  const frontTorsoMat = new THREE.MeshLambertMaterial({
    map: parts.torsoFrontMap,
    alphaTest: 0.42,
    side: THREE.FrontSide,
  });
  const frontTorsoMesh = new THREE.Mesh(frontTorsoGeo, frontTorsoMat);
  frontTorsoMesh.position.z = 0.010 * s;
  frontTorsoMesh.castShadow = true;
  bodyPivot.add(frontTorsoMesh);

  const backTorsoMat = new THREE.MeshLambertMaterial({
    map: parts.torsoBackMap || parts.torsoFrontMap,
    alphaTest: 0.42,
    side: THREE.FrontSide,
  });
  const backTorsoMesh = new THREE.Mesh(frontTorsoGeo, backTorsoMat);
  backTorsoMesh.position.z = -0.010 * s;
  backTorsoMesh.rotation.y = Math.PI;
  backTorsoMesh.castShadow = true;
  bodyPivot.add(backTorsoMesh);

  // 2C. 主角游学书生专属背负：宋代红漆书箧 + 横捆宣纸画卷行囊（精准复刻参考图绝美背影！）
  if (parts.hasPack || withLantern) {
    const packGroup = new THREE.Group();
    packGroup.position.set(0, torsoH * 0.56, -0.11 * s);
    // 宋代朱红书箧方箱
    const boxMat = getPuppetSolidMat('#A8412C');
    const trimMat = getPuppetSolidMat('#EFE4CA');
    const strapMat = getPuppetSolidMat('#3F2A1A');
    const scrollMat = getPuppetSolidMat('#E4CFA0');

    const packBox = new THREE.Mesh(new THREE.BoxGeometry(0.28 * s, 0.32 * s, 0.14 * s), boxMat);
    packBox.position.y = -0.04 * s;
    packBox.castShadow = true;
    packGroup.add(packBox);

    const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.20 * s, 0.14 * s, 0.03 * s), getPuppetSolidMat('#BF5A3E'));
    pocket.position.set(0, -0.10 * s, -0.075 * s);
    packGroup.add(pocket);

    const rim = new THREE.Mesh(new THREE.BoxGeometry(0.29 * s, 0.025 * s, 0.15 * s), trimMat);
    rim.position.y = 0.12 * s;
    packGroup.add(rim);

    // 书箧上方横捆一卷宣纸画轴/卧具（带两道深褐皮带，完全复刻参考图！）
    const bedroll = new THREE.Mesh(new THREE.CylinderGeometry(0.085 * s, 0.085 * s, 0.36 * s, 10), scrollMat);
    bedroll.rotation.z = Math.PI * 0.5;
    bedroll.position.set(0, 0.19 * s, 0);
    bedroll.castShadow = true;
    packGroup.add(bedroll);

    [-0.10 * s, 0.10 * s].forEach((sx) => {
      const strap = new THREE.Mesh(new THREE.TorusGeometry(0.088 * s, 0.015 * s, 5, 12), strapMat);
      strap.rotation.y = Math.PI * 0.5;
      strap.position.set(sx, 0.19 * s, 0);
      packGroup.add(strap);
    });
    bodyPivot.add(packGroup);
  }

  // 3. 左/右宽袖臂平行纵向薄卡纸片（保持纤薄立体剪纸片质感，x = ±0.175）
  const armW = 0.34 * s;
  const armH = 0.48 * s;

  const armL = new THREE.Group();
  armL.position.set(-0.175 * s, torsoH * 0.78, 0);
  armL.add(makeProfileSlice(armW, armH, parts.armLMap, -armH * 0.40, true));

  const armR = new THREE.Group();
  armR.position.set(0.175 * s, torsoH * 0.78, 0);
  armR.add(makeProfileSlice(armW, armH, parts.armRMap, -armH * 0.40, true));
  bodyPivot.add(armL, armR);

  // 货郎肩担扁担 / 禁军长枪 / 书生行旅竹杖（复刻参考图右侧纸片细杖！）
  if (role === 'peddler') {
    const pole = new THREE.Mesh(
      new THREE.BoxGeometry(0.032 * s, 0.036 * s, 0.96 * s),
      getPuppetSolidMat('#7D5533')
    );
    pole.position.set(0.18 * s, torsoH * 0.78, 0);
    bodyPivot.add(pole);
  } else if (role === 'guard') {
    const spear = new THREE.Mesh(
      new THREE.BoxGeometry(0.028 * s, 1.32 * s, 0.032 * s),
      getPuppetSolidMat('#6B4728')
    );
    spear.position.set(0.03 * s, -0.08 * s, 0.08 * s);
    armR.add(spear);
  } else if (role === 'scholar' && withLantern) {
    const staff = new THREE.Mesh(
      new THREE.BoxGeometry(0.024 * s, 1.06 * s, 0.030 * s),
      getPuppetSolidMat('#6B4728')
    );
    staff.position.set(0.03 * s, -0.22 * s, 0.09 * s);
    staff.rotation.x = 0.12;
    armR.add(staff);
  }

  // 主角专属左臂随身小纸灯笼
  let lanternPivot = null;
  if (withLantern) {
    lanternPivot = new THREE.Group();
    lanternPivot.position.set(-0.02 * s, -armH * 0.68, 0.08 * s);
    const frameMat = getPuppetSolidMat('#4E3320');
    const glowPaperMat = getPuppetSolidMat('#FFF4D2');
    const lBox = new THREE.Mesh(new THREE.BoxGeometry(0.11 * s, 0.14 * s, 0.11 * s), glowPaperMat);
    lBox.position.y = -0.10 * s;
    const lCap = new THREE.Mesh(new THREE.BoxGeometry(0.13 * s, 0.035 * s, 0.13 * s), frameMat);
    lCap.position.y = -0.02 * s;
    const lBase = new THREE.Mesh(new THREE.BoxGeometry(0.13 * s, 0.035 * s, 0.13 * s), frameMat);
    lBase.position.y = -0.17 * s;
    lanternPivot.add(lBox, lCap, lBase);
    armL.add(lanternPivot);
  }

  // 4. 独立颈部头部（十字正交侧脸+正脸纸片 + 真正 3D 立体多阶层叠大斗笠/宋式冠帽，俯视效果拉满！）
  const headPivot = new THREE.Group();
  headPivot.position.set(0, torsoH * 0.84, 0);
  bodyPivot.add(headPivot);

  const headSize = 0.44 * s;
  const headProfileWithHat = makeProfileSlice(headSize, headSize, parts.headMap, headSize * 0.36, true);
  headPivot.add(headProfileWithHat);
  let headProfileNoHat = null;
  if (withRainUmbrella && parts.headNoHatMap) {
    headProfileNoHat = makeProfileSlice(headSize, headSize, parts.headNoHatMap, headSize * 0.36, true);
    headProfileNoHat.visible = false;
    headPivot.add(headProfileNoHat);
  }

  // 正脸与后脑薄纸片（与侧脸十字插槽：朝南正面见宋人端正五官，朝北背面见黑发后脑不穿帮！）
  const frontHeadGeo = new THREE.PlaneGeometry(0.38 * s, 0.38 * s);
  frontHeadGeo.translate(0, 0.15 * s, 0);
  const frontHeadMesh = new THREE.Mesh(
    frontHeadGeo,
    new THREE.MeshLambertMaterial({ map: parts.headFrontMap, alphaTest: 0.42, side: THREE.FrontSide })
  );
  frontHeadMesh.position.z = 0.012 * s;
  const backHeadMesh = new THREE.Mesh(
    frontHeadGeo,
    new THREE.MeshLambertMaterial({ map: parts.headBackMap || parts.headFrontMap, alphaTest: 0.42, side: THREE.FrontSide })
  );
  backHeadMesh.position.z = -0.012 * s;
  backHeadMesh.rotation.y = Math.PI;
  headPivot.add(frontHeadMesh, backHeadMesh);

  // 真正 3D 立体宋代冠帽容器（打油纸伞时自动摘除 3D 冠帽，停雨收伞恢复！）
  const hatHolder = new THREE.Group();
  headPivot.add(hatHolder);
  const keepUnderUmbrella = parts.hatType === 'hair_bun' || parts.hatType === 'monk_shaved';
  const hatTarget = keepUnderUmbrella ? headPivot : hatHolder;

  if (parts.hatType === 'bamboo_hat') {
    const hatGroup = new THREE.Group();
    hatGroup.position.y = headSize * 0.48;
    const bambooMat = new THREE.MeshLambertMaterial({
      map: parts.bambooConeMap,
      side: THREE.DoubleSide,
    });
    // 使用 LatheGeometry 车削标准北宋微弧圆锥斗笠（檐口微敞、笠身弧线平滑收尖，俯视与侧视皆极富宋韵！）
    const conePts = [
      new THREE.Vector2(0.004 * s, 0.235 * s),
      new THREE.Vector2(0.055 * s, 0.215 * s),
      new THREE.Vector2(0.145 * s, 0.160 * s),
      new THREE.Vector2(0.255 * s, 0.088 * s),
      new THREE.Vector2(0.355 * s, 0.020 * s),
      new THREE.Vector2(0.370 * s, 0.008 * s),
    ];
    const coneGeo = new THREE.LatheGeometry(conePts, 18);
    // 翻转 V 坐标让贴图顶边对应笠顶、底边包边对应笠檐
    const uvAttr = coneGeo.attributes.uv;
    for (let i = 0; i < uvAttr.count; i++) {
      uvAttr.setY(i, 1 - uvAttr.getY(i));
    }
    uvAttr.needsUpdate = true;

    const douliMesh = new THREE.Mesh(coneGeo, bambooMat);
    douliMesh.castShadow = true;
    hatGroup.add(douliMesh);

    // 斗笠顶心编织小竹结（笠顶收口尖钮，绝无西式双层平顶筒冠）
    const finialMat = getPuppetSolidMat(role === 'scholar' ? '#45616A' : '#8A5E2B');
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.036 * s, 0.055 * s, 8), finialMat);
    finial.position.y = 0.252 * s;
    hatGroup.add(finial);

    hatTarget.add(hatGroup);
  } else if (parts.hatType === 'official_wings') {
    // 北宋标志性「展脚幞头」乌纱官帽（拱形乌纱帽胎 + 两根极细长水平展翅，俯视辨识度全卷第一！）
    const hatGroup = new THREE.Group();
    hatGroup.position.y = headSize * 0.56;
    const blackSilkMat = getPuppetSolidMat('#232220');
    const crown = new THREE.Mesh(new THREE.BoxGeometry(0.24 * s, 0.20 * s, 0.24 * s), blackSilkMat);
    crown.position.y = 0.10 * s;
    crown.castShadow = true;
    const backStep = new THREE.Mesh(new THREE.BoxGeometry(0.22 * s, 0.12 * s, 0.12 * s), blackSilkMat);
    backStep.position.set(0, 0.17 * s, -0.04 * s);
    // 左右平展双长翅（展宽 0.92*s！）
    const wings = new THREE.Mesh(new THREE.BoxGeometry(0.92 * s, 0.024 * s, 0.048 * s), blackSilkMat);
    wings.position.set(0, 0.09 * s, -0.08 * s);
    wings.castShadow = true;
    hatGroup.add(crown, backStep, wings);
    hatTarget.add(hatGroup);
  } else if (parts.hatType === 'dongpo') {
    // 北宋文人「高方东坡巾」（四棱折角高方乌纱巾 + 脑后两条微扬飘带）
    const hatGroup = new THREE.Group();
    hatGroup.position.y = headSize * 0.54;
    const inkSilkMat = getPuppetSolidMat('#282522');
    const trimMat = getPuppetSolidMat('#4E4840');
    const lowerBox = new THREE.Mesh(new THREE.BoxGeometry(0.26 * s, 0.16 * s, 0.28 * s), inkSilkMat);
    lowerBox.position.y = 0.09 * s;
    lowerBox.castShadow = true;
    const upperFold = new THREE.Mesh(new THREE.BoxGeometry(0.21 * s, 0.13 * s, 0.22 * s), trimMat);
    upperFold.position.set(0, 0.22 * s, -0.02 * s);
    upperFold.castShadow = true;
    hatGroup.add(lowerBox, upperFold);
    [-0.05 * s, 0.05 * s].forEach((tx, idx) => {
      const ribbon = new THREE.Mesh(new THREE.BoxGeometry(0.036 * s, 0.016 * s, 0.18 * s), inkSilkMat);
      ribbon.position.set(tx, 0.03 * s, -0.20 * s);
      ribbon.rotation.y = idx === 0 ? 0.16 : -0.16;
      ribbon.rotation.x = -0.28;
      hatGroup.add(ribbon);
    });
    hatTarget.add(hatGroup);
  } else if (parts.hatType === 'weimao') {
    // 北宋踏青仕女「垂纱帷帽」（浅竹笠檐 + 四周垂挂半透明素纱轻幕！）
    const hatGroup = new THREE.Group();
    hatGroup.position.y = headSize * 0.50;
    const brimMat = getPuppetSolidMat('#E4CB8E');
    const brim = new THREE.Mesh(new THREE.ConeGeometry(0.32 * s, 0.14 * s, 14), brimMat);
    brim.position.y = 0.10 * s;
    brim.castShadow = true;
    const veilMat = new THREE.MeshLambertMaterial({
      color: '#FAF4E8',
      transparent: true,
      opacity: 0.62,
      side: THREE.DoubleSide,
    });
    const veil = new THREE.Mesh(new THREE.CylinderGeometry(0.30 * s, 0.34 * s, 0.24 * s, 14, 1, true), veilMat);
    veil.position.y = -0.07 * s;
    hatGroup.add(brim, veil);
    hatTarget.add(hatGroup);
  } else if (parts.hatType === 'taoist_crown') {
    // 宋代道士「混元莲花道冠」（高束发髻 + 暗木小冠 + 横插玉簪）
    const hatGroup = new THREE.Group();
    hatGroup.position.y = headSize * 0.56;
    const darkHair = getPuppetSolidMat('#2E2620');
    const woodCrown = getPuppetSolidMat('#4D3B2A');
    const jadePin = getPuppetSolidMat('#E5DFC8');
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.11 * s, 0.14 * s, 0.14 * s, 8), darkHair);
    base.position.y = 0.07 * s;
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.075 * s, 0.095 * s, 0.14 * s, 8), woodCrown);
    crown.position.y = 0.17 * s;
    crown.castShadow = true;
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.32 * s, 0.022 * s, 0.022 * s), jadePin);
    pin.position.y = 0.16 * s;
    hatGroup.add(base, crown, pin);
    hatTarget.add(hatGroup);
  } else if (parts.hatType === 'monk_shaved') {
    // 游方僧侣圆润光头顶盖（俯视清晰暖肤圆顶，无帽无发，一眼认出和尚！）
    const scalp = new THREE.Mesh(
      new THREE.SphereGeometry(0.145 * s, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.6),
      getPuppetSolidMat('#F4DFBE')
    );
    scalp.position.y = headSize * 0.54;
    hatTarget.add(scalp);
  } else if (parts.hatType === 'hu_felt_hat') {
    // 西域胡商高尖顶卷檐毡帽（红褐圆锥毡帽 + 金锦卷边）
    const hatGroup = new THREE.Group();
    hatGroup.position.y = headSize * 0.52;
    const feltMat = getPuppetSolidMat('#7A3E30');
    const goldBrimMat = getPuppetSolidMat('#DFB154');
    const brim = new THREE.Mesh(new THREE.TorusGeometry(0.17 * s, 0.042 * s, 6, 12), goldBrimMat);
    brim.rotation.x = Math.PI * 0.5;
    brim.position.y = 0.04 * s;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.165 * s, 0.30 * s, 10), feltMat);
    cone.position.y = 0.18 * s;
    cone.castShadow = true;
    hatGroup.add(brim, cone);
    hatTarget.add(hatGroup);
  } else if (parts.hatType === 'song_helm') {
    const helmGroup = new THREE.Group();
    helmGroup.position.y = headSize * 0.50;
    const ironMat = getPuppetSolidMat('#54636C');
    const plumeMat = getPuppetSolidMat('#C84D38');
    // 宋军禁卫笠形铁盔（微弧斜檐铁笠 + 朱红缨顶）
    const helmPts = [
      new THREE.Vector2(0.005 * s, 0.20 * s),
      new THREE.Vector2(0.085 * s, 0.175 * s),
      new THREE.Vector2(0.165 * s, 0.105 * s),
      new THREE.Vector2(0.255 * s, 0.025 * s),
    ];
    const brim = new THREE.Mesh(new THREE.LatheGeometry(helmPts, 14), ironMat);
    brim.castShadow = true;
    const finial = new THREE.Mesh(new THREE.ConeGeometry(0.042 * s, 0.08 * s, 8), plumeMat);
    finial.position.y = 0.22 * s;
    helmGroup.add(brim, finial);
    hatTarget.add(helmGroup);
  } else if (parts.hatType === 'hair_bun') {
    const hairMat = getPuppetSolidMat('#2E2620');
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.115 * s, 9, 7), hairMat);
    bun.position.set(0, headSize * 0.66, -0.04 * s);
    bun.scale.set(1.05, 0.88, 1.0);
    const pin = new THREE.Mesh(new THREE.BoxGeometry(0.34 * s, 0.022 * s, 0.022 * s), getPuppetSolidMat('#EAB84E'));
    pin.position.set(0, headSize * 0.68, -0.04 * s);
    const flower = new THREE.Mesh(new THREE.SphereGeometry(0.040 * s, 6, 5), getPuppetSolidMat('#E87664'));
    flower.position.set(0.10 * s, headSize * 0.69, -0.01 * s);
    hatTarget.add(bun, pin, flower);
  } else if (parts.hatType === 'headscarf') {
    // 宋代酒保伙计「白布抹额包头巾」（素白包巾 + 脑后短结，与黑软帽彻底区分）
    const capGroup = new THREE.Group();
    capGroup.position.y = headSize * 0.56;
    const whiteCloth = getPuppetSolidMat('#F4ECE0');
    const bandMat = getPuppetSolidMat('#597986');
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.158 * s, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.55), whiteCloth);
    dome.castShadow = true;
    const band = new THREE.Mesh(new THREE.TorusGeometry(0.155 * s, 0.025 * s, 5, 12), bandMat);
    band.rotation.x = Math.PI * 0.5;
    band.position.y = 0.03 * s;
    capGroup.add(dome, band);
    hatTarget.add(capGroup);
  } else {
    // 宋代百姓软脚幞头（拱顶乌巾 + 脑后两条飘垂软巾脚，俯视辨识度高！）
    const capGroup = new THREE.Group();
    capGroup.position.y = headSize * 0.56;
    const capMat = getPuppetSolidMat('#3C362E');
    const dome = new THREE.Mesh(new THREE.SphereGeometry(0.165 * s, 10, 7, 0, Math.PI * 2, 0, Math.PI * 0.58), capMat);
    dome.scale.set(1.0, 0.92, 1.08);
    dome.castShadow = true;
    capGroup.add(dome);
    // 脑后两条短垂软脚巾带
    [-0.045 * s, 0.045 * s].forEach((tx, idx) => {
      const tie = new THREE.Mesh(new THREE.BoxGeometry(0.036 * s, 0.016 * s, 0.14 * s), capMat);
      tie.position.set(tx, 0.01 * s, -0.17 * s);
      tie.rotation.y = idx === 0 ? 0.18 : -0.18;
      tie.rotation.x = -0.25;
      capGroup.add(tie);
    });
    hatTarget.add(capGroup);
  }

  // 打伞时清爽束发顶盖（无帽时露出柔和墨发发髻，不露空壳！）
  let bareHairCap = null;
  if (withRainUmbrella && !keepUnderUmbrella) {
    bareHairCap = new THREE.Group();
    const hairMat = getPuppetSolidMat('#2E2620');
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.145 * s, 9, 6, 0, Math.PI * 2, 0, Math.PI * 0.56), hairMat);
    crown.position.y = headSize * 0.54;
    const topKnot = new THREE.Mesh(new THREE.SphereGeometry(0.068 * s, 7, 6), hairMat);
    topKnot.position.set(0, headSize * 0.68, -0.04 * s);
    bareHairCap.add(crown, topKnot);
    bareHairCap.visible = false;
    headPivot.add(bareHairCap);
  }

  // 5. 清明细雨可展开「手绘油纸伞」（晴天完全收起隐藏，雨天平滑撑开！）
  let rainUmbrella = null;
  if (withRainUmbrella) {
    rainUmbrella = new THREE.Group();
    rainUmbrella.position.set(0.18 * s, torsoH * 0.62, 0.08 * s);
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.016 * s, 0.018 * s, 0.92 * s, 5), getPuppetSolidMat('#6E4728'));
    pole.position.y = 0.44 * s;
    const uMat = new THREE.MeshLambertMaterial({
      map: createRainUmbrellaTexture(umbrellaColor),
      side: THREE.DoubleSide,
    });
    uMat.shadowSide = THREE.DoubleSide;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(0.46 * s, 0.18 * s, 10, 1, false), uMat);
    canopy.position.y = 0.88 * s;
    canopy.castShadow = true;
    rainUmbrella.add(pole, canopy);
    rainUmbrella.rotation.x = -0.12;
    rainUmbrella.rotation.z = -0.08;
    rainUmbrella.scale.setScalar(0.001);
    rainUmbrella.visible = false;
    bodyPivot.add(rainUmbrella);
  }

  root.userData.puppet = {
    rig,
    bodyPivot,
    headPivot,
    hatHolder,
    bareHairCap,
    headProfileWithHat,
    headProfileNoHat,
    legL,
    legR,
    armL,
    armR,
    lanternPivot,
    rainUmbrella,
    umbrellaOpen: 0,
    s,
  };
  return root;
}

/**
 * 驱动平行纵向薄剪纸片宋代纸偶的真实步态、摆臂、前倾、点头与灯笼滞后摆锤动画
 * 所有腿臂均绕局部 X 轴前后大幅交替摆动：东西向看是纯正侧面大步迈进，南北向看是纵向平行多片卡纸错步前行！
 */
export function animatePaperPuppet(
  root,
  {
    moving = false,
    walkCycle = 0,
    elapsed = 0,
    phase = 0,
    talking = false,
    speedFactor = 1,
    raining = false,
  } = {}
) {
  const p = root?.userData?.puppet;
  if (!p) return;

  // 清明细雨油纸伞平滑撑开/收拢：打伞时自动摘掉 3D 冠帽并切为清爽束发侧脸，停雨收伞恢复戴帽！
  if (p.rainUmbrella) {
    const targetOpen = raining ? 1 : 0;
    p.umbrellaOpen += (targetOpen - p.umbrellaOpen) * 0.14;
    const isVisible = p.umbrellaOpen > 0.03;
    p.rainUmbrella.visible = isVisible;
    if (isVisible) {
      p.rainUmbrella.scale.setScalar(Math.max(0.01, p.umbrellaOpen));
      p.rainUmbrella.rotation.z = -0.08 + Math.sin(elapsed * 2.2 + phase) * 0.04;
    }
    const hideHat = p.umbrellaOpen > 0.18;
    if (p.hatHolder) p.hatHolder.visible = !hideHat;
    if (p.bareHairCap) p.bareHairCap.visible = hideHat;
    if (p.headProfileWithHat && p.headProfileNoHat) {
      p.headProfileWithHat.visible = !hideHat;
      p.headProfileNoHat.visible = hideHat;
    }
  }

  if (moving) {
    const stride = Math.sin(walkCycle);
    const strideAmp = 0.62 * Math.min(1.2, speedFactor);
    // 绕 X 轴前后大步交替摆腿（局部 +Z 为前方）
    p.legL.rotation.x = stride * strideAmp;
    p.legR.rotation.x = -stride * strideAmp;
    // 左右宽袖臂绕 X 轴反相摆动
    p.armL.rotation.x = -stride * strideAmp * 0.78;
    p.armR.rotation.x = stride * strideAmp * 0.72;
    p.armR.rotation.z = 0;

    // 躯干前倾 + 轻快踏步弹起
    p.bodyPivot.rotation.x = 0.10;
    p.bodyPivot.rotation.z = stride * 0.04;
    p.rig.position.y = Math.abs(stride) * 0.08 * p.s;

    // 头部随步轻点
    p.headPivot.rotation.x = -0.04 + Math.abs(stride) * 0.05;
    p.headPivot.rotation.y = Math.sin(walkCycle * 0.5) * 0.07;
    if (p.lanternPivot) {
      p.lanternPivot.rotation.x = -p.armL.rotation.x * 0.85 + Math.cos(walkCycle) * 0.16;
    }
  } else {
    p.legL.rotation.x *= 0.82;
    p.legR.rotation.x *= 0.82;
    p.rig.position.y = Math.sin(elapsed * 2.1 + phase) * 0.012 * p.s;
    p.bodyPivot.rotation.x *= 0.84;
    p.bodyPivot.rotation.z = Math.sin(elapsed * 1.6 + phase) * 0.02;

    if (talking) {
      // 交谈时热情抬右臂摇扇/作揖、频频点头说话！
      p.armR.rotation.x = -0.78 + Math.sin(elapsed * 5.2 + phase) * 0.28;
      p.armR.rotation.z = -0.10;
      p.armL.rotation.x = -0.22 + Math.sin(elapsed * 3.0 + phase) * 0.08;
      p.headPivot.rotation.x = Math.sin(elapsed * 6.0 + phase) * 0.11;
      p.headPivot.rotation.y = Math.sin(elapsed * 2.5 + phase) * 0.16;
    } else {
      // 待机呼吸、轻摆袖口、悠然顾盼
      p.armL.rotation.x = Math.sin(elapsed * 1.8 + phase) * 0.06;
      p.armR.rotation.x = -Math.sin(elapsed * 1.8 + phase) * 0.06;
      p.armR.rotation.z = 0;
      p.headPivot.rotation.x = Math.sin(elapsed * 1.3 + phase) * 0.04;
      p.headPivot.rotation.y = Math.sin(elapsed * 0.85 + phase) * 0.26;
    }
    if (p.lanternPivot) {
      p.lanternPivot.rotation.x = Math.sin(elapsed * 2.4 + phase) * 0.08;
    }
  }
}

/**
 * 6. 可旋转宋代木辐条车轮（用于老牛拉草车与独轮货车，行进时按真实周长物理转动！）
 */
export function createSpinningWoodWheel(radius = 0.42, rimWidth = 0.085) {
  const wheel = new THREE.Group();
  const woodMat = getPuppetSolidMat('#6E4728');
  const darkIronMat = getPuppetSolidMat('#3F2D1E');
  const hubMat = getPuppetSolidMat('#A84B35');

  // 外木轮辋
  const rim = new THREE.Mesh(
    new THREE.TorusGeometry(radius, rimWidth * 0.48, 6, 16),
    woodMat
  );
  rim.castShadow = true;
  wheel.add(rim);

  // 8 根放射木辐条（4 条贯穿圆心直径木条）
  const spokeGeo = new THREE.BoxGeometry(radius * 1.92, 0.045, 0.042);
  for (let i = 0; i < 4; i++) {
    const spoke = new THREE.Mesh(spokeGeo, darkIronMat);
    spoke.rotation.z = (i * Math.PI) / 4;
    wheel.add(spoke);
  }

  // 中心朱漆木车毂
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, rimWidth * 1.2, 8),
    hubMat
  );
  hub.rotation.x = Math.PI * 0.5;
  wheel.add(hub);

  return wheel;
}

/**
 * 7. 多关节剪纸四足活体牲畜（北宋拉车黄牛 / 东郊运炭毛驴）
 * 四条独立剪纸腿按真实四足对角步态迈进 + 随步微点带角牛头/长耳驴头 + 甩动尾巴，彻底告别静态纸片滑行！
 * 默认朝向局部 +X（匹配车队自然行进方向）。
 */
export function createArticulatedPaperQuadruped({ kind = 'ox', height = 1.24 } = {}) {
  const parts = createQuadrupedPartTextures(kind);
  const isOx = kind === 'ox';
  const s = height / 1.24;
  const root = new THREE.Group();
  root.add(createContactShadow((isOx ? 0.78 : 0.62) * s, 0.36 * s, 0.44));

  const rig = new THREE.Group();
  root.add(rig);

  const paperCoreMat = getPuppetSolidMat('#EFE4CA');
  const makeSlice = (w, h, tex, offsetY = 0, coreThick = 0.036) => {
    const g = new THREE.Group();
    const geo = new THREE.PlaneGeometry(w, h);
    geo.translate(0, offsetY, 0);
    const mat = getCutoutPartMat(tex);
    const mF = new THREE.Mesh(geo, mat);
    mF.position.z = coreThick * 0.5 * s;
    mF.castShadow = true;
    const mB = new THREE.Mesh(geo, mat);
    mB.position.z = -coreThick * 0.5 * s;
    const core = new THREE.Mesh(
      new THREE.BoxGeometry(w * 0.58, h * 0.52, coreThick * 0.85 * s),
      paperCoreMat
    );
    core.position.y = offsetY;
    g.add(mF, mB, core);
    return g;
  };

  // 1. 躯干中心枢轴
  const bodyPivot = new THREE.Group();
  bodyPivot.position.set(0, (isOx ? 0.54 : 0.48) * s, 0);
  rig.add(bodyPivot);

  const bodyW = (isOx ? 1.44 : 1.18) * s;
  const bodyH = (isOx ? 0.88 : 0.74) * s;
  bodyPivot.add(makeSlice(bodyW, bodyH, parts.bodyMap, 0.14 * s, 0.12));

  // 黄牛脊背加一条立体弧背薄片增强俯视厚度；毛驴两侧加立体竹炭筐俯视体积！
  if (isOx) {
    const backRidge = new THREE.Mesh(
      new THREE.BoxGeometry(bodyW * 0.66, 0.10 * s, 0.24 * s),
      getPuppetSolidMat('#A5703C')
    );
    backRidge.position.set(0.05 * s, 0.42 * s, 0);
    backRidge.castShadow = true;
    bodyPivot.add(backRidge);
  } else {
    const basketMat = getPuppetSolidMat('#CBA468');
    const coalMat = getPuppetSolidMat('#3A342E');
    [-0.18 * s, 0.18 * s].forEach((bz) => {
      const basket = new THREE.Mesh(new THREE.BoxGeometry(0.46 * s, 0.28 * s, 0.16 * s), basketMat);
      basket.position.set(-0.02 * s, 0.28 * s, bz);
      basket.castShadow = true;
      const coal = new THREE.Mesh(new THREE.SphereGeometry(0.11 * s, 7, 5), coalMat);
      coal.scale.set(1.4, 0.65, 0.8);
      coal.position.set(-0.02 * s, 0.43 * s, bz);
      bodyPivot.add(basket, coal);
    });
  }

  // 2. 四条独立迈步腿（左前/右前/左后/右后）
  const legW = (isOx ? 0.30 : 0.24) * s;
  const legH = (isOx ? 0.58 : 0.52) * s;
  const frontX = (isOx ? 0.42 : 0.34) * s;
  const backX = (isOx ? -0.44 : -0.35) * s;
  const legY = (isOx ? 0.50 : 0.44) * s;
  const zSpread = (isOx ? 0.11 : 0.085) * s;

  const makeLeg = (lx, lz) => {
    const pivot = new THREE.Group();
    pivot.position.set(lx, legY, lz);
    pivot.add(makeSlice(legW, legH, parts.legMap, -legH * 0.46, 0.024));
    rig.add(pivot);
    return pivot;
  };
  const legFL = makeLeg(frontX, zSpread);
  const legFR = makeLeg(frontX, -zSpread);
  const legBL = makeLeg(backX, zSpread);
  const legBR = makeLeg(backX, -zSpread);

  // 3. 随步轻点头部枢轴（带 3D 俯视弯牛角或长驴耳）
  const headPivot = new THREE.Group();
  headPivot.position.set((isOx ? 0.62 : 0.50) * s, (isOx ? 0.24 : 0.22) * s, 0);
  bodyPivot.add(headPivot);
  headPivot.add(makeSlice((isOx ? 0.68 : 0.56) * s, (isOx ? 0.68 : 0.56) * s, parts.headMap, 0.06 * s, 0.04));

  if (isOx) {
    const hornMat = getPuppetSolidMat('#EFE4C8');
    [-0.14 * s, 0.14 * s].forEach((hz) => {
      const horn = new THREE.Mesh(new THREE.ConeGeometry(0.032 * s, 0.24 * s, 6), hornMat);
      horn.position.set(0.06 * s, 0.28 * s, hz);
      horn.rotation.x = hz > 0 ? 0.52 : -0.52;
      horn.rotation.z = -0.22;
      headPivot.add(horn);
    });
  }

  // 4. 甩动尾巴枢轴
  const tailPivot = new THREE.Group();
  tailPivot.position.set((isOx ? -0.64 : -0.52) * s, 0.18 * s, 0);
  bodyPivot.add(tailPivot);
  tailPivot.add(makeSlice(0.24 * s, 0.44 * s, parts.tailMap, -0.20 * s, 0.016));

  root.userData.quadruped = {
    rig,
    bodyPivot,
    headPivot,
    tailPivot,
    legFL,
    legFR,
    legBL,
    legBR,
    s,
  };
  return root;
}

/**
 * 驱动多关节剪纸黄牛/毛驴真实四足对角迈步、点头用力拉车与尾巴甩动
 */
export function animatePaperQuadruped(root, { walkCycle = 0, elapsed = 0, phase = 0 } = {}) {
  const q = root?.userData?.quadruped;
  if (!q) return;
  const strideA = Math.sin(walkCycle);
  const strideB = Math.sin(walkCycle + Math.PI);
  const amp = 0.46;

  // 真实四足对角交替步态：左前+右后同步，右前+左后同步
  q.legFL.rotation.z = strideA * amp;
  q.legBR.rotation.z = strideA * amp * 0.92;
  q.legFR.rotation.z = strideB * amp;
  q.legBL.rotation.z = strideB * amp * 0.92;

  // 躯干稳健踏步微伏与起伏
  q.rig.position.y = Math.abs(strideA) * 0.045 * q.s;
  q.bodyPivot.rotation.z = Math.sin(walkCycle * 2) * 0.025;

  // 头部随拉车步伐有节奏低首微点、尾巴轻快甩动
  q.headPivot.rotation.z = -0.06 + Math.sin(walkCycle * 2 + 0.4) * 0.085;
  q.headPivot.rotation.y = Math.sin(elapsed * 1.4 + phase) * 0.09;
  q.tailPivot.rotation.z = -0.14 + Math.sin(elapsed * 4.2 + phase) * 0.24;
  q.tailPivot.rotation.x = Math.cos(elapsed * 3.1 + phase) * 0.16;
}

/**
 * 兼容旧接口：若传入 role 则直接构建多层剪纸片拼合纸偶
 */
export function createPaperPerson({ texture = null, role = null, height = 1.16, width = 0.72 } = {}) {
  if (role || !texture) {
    return createArticulatedPaperPerson({ role: role || 'townsperson', height });
  }
  const root = new THREE.Group();
  root.add(createContactShadow(width * 0.42, width * 0.32, 0.44));
  const card = createPaperCutoutCard({
    width,
    height,
    map: texture,
    thickness: 0.032,
    pivotBottom: true,
  });
  root.add(card);
  return root;
}
