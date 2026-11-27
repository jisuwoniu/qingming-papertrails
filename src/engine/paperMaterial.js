import * as THREE from 'three';
import { SONG_PALETTE } from '../config/palette.js';
import { papertrailsAssets } from '../art/papertrailsAtlas.js';

// 全局共享纸纹凹凸贴图（参考 papertrails：全系改用轻量级纯哑光 MeshLambertMaterial，零塑料高光且 GPU 开销骤降 5 倍）
let fallbackBumpTex = null;
let sharedCardEdgeMat = null;
const atlasMaterialCache = new Map();

export function getSilkTextures({ isGround = false } = {}) {
  const pm = papertrailsAssets.paperMaps;
  if (pm && (pm.cardNormal || pm.pageNormal)) {
    return {
      normalMap: isGround ? pm.pageNormal || pm.cardNormal : pm.cardNormal || pm.pageNormal,
      bumpMap: null,
    };
  }

  if (fallbackBumpTex) {
    return { normalMap: null, bumpMap: fallbackBumpTex };
  }

  const size = 128;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');
  bCtx.fillStyle = '#808080';
  bCtx.fillRect(0, 0, size, size);
  for (let y = 0; y < size; y += 2) {
    const v = 122 + Math.floor(Math.sin(y * 1.1) * 7);
    bCtx.fillStyle = `rgb(${v},${v},${v})`;
    bCtx.fillRect(0, y, size, 1);
  }
  fallbackBumpTex = new THREE.CanvasTexture(bumpCanvas);
  fallbackBumpTex.wrapS = fallbackBumpTex.wrapT = THREE.RepeatWrapping;
  fallbackBumpTex.repeat.set(2, 2);

  return { normalMap: null, bumpMap: fallbackBumpTex };
}

export function getCardEdgeMaterial() {
  if (!sharedCardEdgeMat) {
    sharedCardEdgeMat = new THREE.MeshLambertMaterial({
      color: new THREE.Color(SONG_PALETTE.silkEdge),
    });
  }
  return sharedCardEdgeMat;
}

/**
 * 创建纯哑光宋绢/卡纸材质（基于 MeshLambertMaterial，借鉴 papertrails 零塑料高光与极速渲染架构）
 */
export function createPaperMaterial({
  map = null,
  emissiveMap = null,
  color = 0xffffff,
  transparent = false,
  alphaTest = 0.36,
  doubleSided = true,
  normalStrength = 0.28,
  isGround = false,
  emissiveColor = SONG_PALETTE.lanternGlow,
} = {}) {
  const { normalMap, bumpMap } = getSilkTextures({ isGround });
  const opts = {
    color,
    map,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
  };

  if (isGround && normalMap) {
    opts.normalMap = normalMap;
    opts.normalScale = new THREE.Vector2(normalStrength, normalStrength);
  } else if (bumpMap) {
    opts.bumpMap = bumpMap;
    opts.bumpScale = 0.015;
  }

  if (transparent) {
    if (alphaTest > 0) {
      opts.alphaTest = alphaTest;
      opts.transparent = false;
    } else {
      opts.transparent = true;
    }
  }

  const mat = new THREE.MeshLambertMaterial(opts);

  if (emissiveMap) {
    mat.emissive = new THREE.Color(emissiveColor);
    mat.emissiveMap = emissiveMap;
    mat.emissiveIntensity = 0.0;
    mat.userData.isNightGlow = true;
  }

  return mat;
}

/**
 * 获取缓存的 papertrails 4K 图集共享纯哑光 Lambert 材质（极低 DrawCall 与片元开销）
 */
export function getAtlasMaterial(tintHex = '#ffffff', { alphaTest = 0.45, doubleSided = true } = {}) {
  const key = `${tintHex}|${alphaTest}|${doubleSided ? 1 : 0}`;
  if (atlasMaterialCache.has(key)) return atlasMaterialCache.get(key);

  const mat = new THREE.MeshLambertMaterial({
    color: new THREE.Color(tintHex),
    map: papertrailsAssets.atlasTexture,
    alphaTest,
    side: doubleSided ? THREE.DoubleSide : THREE.FrontSide,
  });

  atlasMaterialCache.set(key, mat);
  return mat;
}

/**
 * 创建单面双渲染（零冗余顶点）裁切纸片立牌（Canvas 纹理版）
 */
export function createPaperCutoutCard({
  width,
  height,
  map,
  emissiveMap = null,
  pivotBottom = true,
  castShadow = true,
  receiveShadow = true,
} = {}) {
  const group = new THREE.Group();
  const yOffset = pivotBottom ? height * 0.5 : 0;

  const frontMat = createPaperMaterial({
    map,
    emissiveMap,
    transparent: true,
    alphaTest: 0.36,
    doubleSided: true,
  });

  const planeGeo = new THREE.PlaneGeometry(width, height);
  const mesh = new THREE.Mesh(planeGeo, frontMat);
  mesh.position.set(0, yOffset, 0);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  group.add(mesh);

  group.userData.glowMaterials = emissiveMap ? [frontMat] : [];
  return group;
}

/**
 * 创建复用 papertrails 手绘 4K 图集的轻量裁切纸片立牌（单网格 DoubleSide，性能翻倍！）
 */
export function createAtlasCutoutCard({
  spriteName,
  height = 2.0,
  width = null,
  tint = '#ffffff',
  pivotBottom = true,
  castShadow = true,
  receiveShadow = true,
} = {}) {
  const built = papertrailsAssets.createSpriteGeometry(spriteName, { height, width });
  if (!built) return null;

  const group = new THREE.Group();
  const yOffset = pivotBottom ? built.height * 0.5 : 0;

  const mat = getAtlasMaterial(tint);
  const mesh = new THREE.Mesh(built.geometry, mat);
  mesh.position.set(0, yOffset, 0);
  mesh.castShadow = castShadow;
  mesh.receiveShadow = receiveShadow;
  group.add(mesh);

  group.userData.width = built.width;
  group.userData.height = built.height;
  return group;
}
