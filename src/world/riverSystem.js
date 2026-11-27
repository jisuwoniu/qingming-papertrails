import * as THREE from 'three';
import { WORLD_CONFIG } from '../config/palette.js';
import { createWaterWaveTexture } from '../art/songCanvasArt.js';

/**
 * 汴河与东郊溪涧双水系、双桥梁高程查询、城门洞通行判定与宋画曲线水波系统
 */
export class RiverSystem {
  constructor() {
    this.riverHalfW = WORLD_CONFIG.riverHalfWidth;
    this.bridgeX = WORLD_CONFIG.bridgeCenterX;
    this.bridgeZ = WORLD_CONFIG.bridgeCenterZ;
    this.bridgeHalfSpan = WORLD_CONFIG.bridgeSpanX * 0.5;
    this.bridgeHalfWidth = WORLD_CONFIG.bridgeWidthZ * 0.5;
    this.bridgeHeight = WORLD_CONFIG.bridgeArchHeight;

    // 东郊溪涧与乡间小木桥
    this.creekHalfW = WORLD_CONFIG.creekHalfWidth;
    this.creekBridgeX = WORLD_CONFIG.creekCenterX;
    this.creekBridgeZ = WORLD_CONFIG.creekBridgeCenterZ;
    this.creekHalfSpan = WORLD_CONFIG.creekBridgeSpanX * 0.5;
    this.creekHalfWidth = WORLD_CONFIG.creekBridgeWidthZ * 0.5;
    this.creekBridgeHeight = WORLD_CONFIG.creekBridgeArchHeight;

    this.rippleMeshes = [];
    this.lanternReflections = [];
    this.waterGroup = new THREE.Group();
  }

  getRiverCenterX(z) {
    return WORLD_CONFIG.riverCenterX + Math.sin(z * 0.085) * 1.45;
  }

  getCreekCenterX(z) {
    // 以桥位 Z = creekBridgeCenterZ 为正弦零点，确保溪涧正中精确穿过桥心 X = 56
    return WORLD_CONFIG.creekCenterX + Math.sin((z - WORLD_CONFIG.creekBridgeCenterZ) * 0.11) * 1.25;
  }

  isInMainRiver(x, z, margin = 0.25) {
    const cx = this.getRiverCenterX(z);
    return Math.abs(x - cx) < this.riverHalfW - margin;
  }

  isInEastCreek(x, z, margin = 0.2) {
    const cx = this.getCreekCenterX(z);
    return Math.abs(x - cx) < this.creekHalfW - margin;
  }

  isInWater(x, z, margin = 0.25) {
    return this.isInMainRiver(x, z, margin) || this.isInEastCreek(x, z, margin);
  }

  isOnRainbowBridge(x, z) {
    return (
      Math.abs(x - this.bridgeX) <= this.bridgeHalfSpan + 1.85 &&
      Math.abs(z - this.bridgeZ) <= this.bridgeHalfWidth - 0.25
    );
  }

  isOnCreekBridge(x, z) {
    return (
      Math.abs(x - this.creekBridgeX) <= this.creekHalfSpan + 1.18 &&
      Math.abs(z - this.creekBridgeZ) <= this.creekHalfWidth - 0.20
    );
  }

  isOnBridge(x, z) {
    return this.isOnRainbowBridge(x, z) || this.isOnCreekBridge(x, z);
  }

  /**
   * 汴京城墙碰撞判定：城门洞中央（cityGateOpeningHalfZ 内）可自由通行，两侧砖墙阻挡穿墙
   */
  isBlockedByCityWall(x, z) {
    const gx = WORLD_CONFIG.cityGateX;
    const gz = WORLD_CONFIG.cityGateZ;
    if (Math.abs(x - gx) < WORLD_CONFIG.cityGateHalfThickX) {
      return Math.abs(z - gz) > WORLD_CONFIG.cityGateOpeningHalfZ;
    }
    return false;
  }

  isWalkable(x, z) {
    if (
      x < WORLD_CONFIG.walkMinX ||
      x > WORLD_CONFIG.walkMaxX ||
      z < WORLD_CONFIG.walkMinZ ||
      z > WORLD_CONFIG.walkMaxZ
    ) {
      return false;
    }
    if (this.isBlockedByCityWall(x, z)) return false;
    if (this.isOnBridge(x, z)) return true;
    return !this.isInWater(x, z, -0.42);
  }

  getSurfaceHeight(x, z) {
    if (this.isOnRainbowBridge(x, z)) {
      return this.getBridgeArchY(x);
    }
    if (this.isOnCreekBridge(x, z)) {
      return this.getCreekBridgeArchY(x);
    }
    return 0;
  }

  getBridgeArchY(x) {
    const dx = Math.abs(x - this.bridgeX);
    const edgeY = 0.14;
    if (dx <= this.bridgeHalfSpan) {
      const u = dx / this.bridgeHalfSpan;
      const arch = 0.5 * (1 + Math.cos(u * Math.PI));
      return edgeY + Math.pow(arch, 0.85) * (this.bridgeHeight - edgeY);
    }
    // 虹桥两端青石引桥缓坡段（长度 1.85，从 0.14 平滑缓降至 0.02 贴地，行人脚步绝不穿石！）
    const rampLen = 1.85;
    if (dx <= this.bridgeHalfSpan + rampLen) {
      const t = 1 - (dx - this.bridgeHalfSpan) / rampLen;
      return 0.02 + t * (edgeY - 0.02);
    }
    return 0;
  }

  getCreekBridgeArchY(x) {
    const dx = Math.abs(x - this.creekBridgeX);
    const edgeY = 0.10;
    if (dx <= this.creekHalfSpan) {
      const u = dx / this.creekHalfSpan;
      const arch = 0.5 * (1 + Math.cos(u * Math.PI));
      return edgeY + arch * (this.creekBridgeHeight - edgeY);
    }
    // 东郊溪桥两端条石引坡段（长度 1.18，从 0.10 平滑缓降至 0.02 贴地）
    const rampLen = 1.18;
    if (dx <= this.creekHalfSpan + rampLen) {
      const t = 1 - (dx - this.creekHalfSpan) / rampLen;
      return 0.02 + t * (edgeY - 0.02);
    }
    return 0;
  }

  /**
   * 构建汴河与东郊溪涧的手绘曲线水波
   */
  buildWaterRipples(scene) {
    const waveTex = createWaterWaveTexture();
    const waveMat = new THREE.MeshBasicMaterial({
      map: waveTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      side: THREE.DoubleSide,
    });

    // 汴河主河道顺流纤细乳白水丝（参考图 2 灵动流线）
    for (let i = 0; i < 30; i++) {
      const waveW = 0.48 + (i % 3) * 0.12;
      const waveH = 2.4 + (i % 4) * 0.55;
      const geo = new THREE.PlaneGeometry(waveW, waveH);
      const mesh = new THREE.Mesh(geo, waveMat);
      mesh.rotation.x = -Math.PI * 0.5;

      const z =
        WORLD_CONFIG.scrollMinZ +
        2 +
        ((i * 3.9) % (WORLD_CONFIG.scrollMaxZ - WORLD_CONFIG.scrollMinZ - 4));
      const maxLane = this.riverHalfW - 2.3;
      const laneOffset = (((i % 7) - 3) / 3) * maxLane;
      const speed = 0.78 + (i % 5) * 0.15;

      mesh.position.set(this.getRiverCenterX(z) + laneOffset, 0.032, z);
      mesh.userData = { water: 'main', laneOffset, speed, phase: i * 0.85 };
      this.waterGroup.add(mesh);
      this.rippleMeshes.push(mesh);
    }

    // 东郊小溪顺流纤细轻波
    for (let i = 0; i < 14; i++) {
      const geo = new THREE.PlaneGeometry(0.38, 1.85);
      const mesh = new THREE.Mesh(geo, waveMat);
      mesh.rotation.x = -Math.PI * 0.5;

      const z =
        WORLD_CONFIG.scrollMinZ +
        2 +
        ((i * 4.5) % (WORLD_CONFIG.scrollMaxZ - WORLD_CONFIG.scrollMinZ - 4));
      const laneOffset = (((i % 3) - 1) * 0.85);
      const speed = 0.92 + (i % 3) * 0.12;

      mesh.position.set(this.getCreekCenterX(z) + laneOffset, 0.032, z);
      mesh.userData = { water: 'creek', laneOffset, speed, phase: i * 1.1 };
      this.waterGroup.add(mesh);
      this.rippleMeshes.push(mesh);
    }

    // 汴河黄昏/夜市水面灯火波光倒影（虹桥六盏红灯笼 + 东/西岸十千脚店与柳林码头临水灯影！）
    const refCanvas = document.createElement('canvas');
    refCanvas.width = 64;
    refCanvas.height = 128;
    const rCtx = refCanvas.getContext('2d');
    const rg = rCtx.createRadialGradient(32, 64, 4, 32, 64, 54);
    rg.addColorStop(0.0, 'rgba(255, 236, 176, 0.95)');
    rg.addColorStop(0.38, 'rgba(255, 172, 74, 0.62)');
    rg.addColorStop(0.75, 'rgba(220, 104, 42, 0.22)');
    rg.addColorStop(1.0, 'rgba(220, 104, 42, 0.0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(0, 0, 64, 128);
    // 水平水波切片纹理，营造波光粼粼的真实倒影感
    rCtx.globalCompositeOperation = 'destination-out';
    for (let y = 10; y < 120; y += 10) {
      rCtx.fillStyle = 'rgba(0,0,0,0.42)';
      rCtx.fillRect(0, y, 64, 3.2);
    }
    const refTex = new THREE.CanvasTexture(refCanvas);
    refTex.colorSpace = THREE.SRGBColorSpace;

    const reflectionSpots = [
      // 虹桥桥腹下 6 处红灯笼倒影
      { x: -5.2, z: -2.0, sx: 1.5, sz: 3.4 },
      { x: -5.2, z: 2.8, sx: 1.5, sz: 3.4 },
      { x: 0.0, z: -2.0, sx: 1.8, sz: 4.0 },
      { x: 0.0, z: 2.8, sx: 1.8, sz: 4.0 },
      { x: 5.2, z: -2.0, sx: 1.5, sz: 3.4 },
      { x: 5.2, z: 2.8, sx: 1.5, sz: 3.4 },
      // 东西两岸码头与酒楼映入水面的柔波灯影
      { x: -6.2, z: -6.5, sx: 1.4, sz: 3.2 },
      { x: -6.0, z: 7.2, sx: 1.4, sz: 3.2 },
      { x: 6.0, z: -7.0, sx: 1.4, sz: 3.2 },
      { x: 6.0, z: 6.4, sx: 1.3, sz: 3.0 },
    ];
    const refGeo = new THREE.PlaneGeometry(1, 1);
    reflectionSpots.forEach((sp, idx) => {
      const mat = new THREE.MeshBasicMaterial({
        map: refTex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
      });
      const m = new THREE.Mesh(refGeo, mat);
      m.rotation.x = -Math.PI * 0.5;
      m.position.set(sp.x, 0.036, sp.z);
      m.scale.set(sp.sx, sp.sz, 1);
      m.visible = false;
      this.waterGroup.add(m);
      this.lanternReflections.push({ mesh: m, baseX: sp.x, sx: sp.sx, sz: sp.sz, phase: idx * 1.15 });
    });

    scene.add(this.waterGroup);
  }

  update(dt, elapsed, glowLevel = 0) {
    const minZ = WORLD_CONFIG.scrollMinZ + 1.5;
    const maxZ = WORLD_CONFIG.scrollMaxZ - 1.5;
    for (let i = 0; i < this.rippleMeshes.length; i++) {
      const m = this.rippleMeshes[i];
      m.position.z += m.userData.speed * dt;
      if (m.position.z > maxZ) m.position.z = minZ;
      const cx =
        m.userData.water === 'creek'
          ? this.getCreekCenterX(m.position.z)
          : this.getRiverCenterX(m.position.z);
      m.position.x = cx + m.userData.laneOffset + Math.sin(elapsed * 1.2 + m.userData.phase) * 0.14;
    }

    // 驱动黄昏与夜市汴河水面灯火波光倒影随波曳动
    const showRef = glowLevel > 0.03;
    for (let i = 0; i < this.lanternReflections.length; i++) {
      const r = this.lanternReflections[i];
      r.mesh.visible = showRef;
      if (!showRef) continue;
      const wave = Math.sin(elapsed * 3.4 + r.phase);
      r.mesh.position.x = r.baseX + wave * 0.16;
      r.mesh.scale.set(r.sx * (1 + wave * 0.08), r.sz * (1 + Math.cos(elapsed * 2.8 + r.phase) * 0.12), 1);
      r.mesh.material.opacity = glowLevel * (0.58 + 0.14 * Math.sin(elapsed * 4.2 + r.phase));
    }
  }
}
