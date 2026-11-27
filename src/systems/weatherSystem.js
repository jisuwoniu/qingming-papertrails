import * as THREE from 'three';
import { WORLD_CONFIG } from '../config/palette.js';

/**
 * 清明细雨天气系统（雨丝 + 水面同心圆涟漪池 + 点击点水涟漪）
 * 全程对象池零 GC，保证 60fps 流畅运行。
 */
export class WeatherSystem {
  constructor(scene, riverSystem) {
    this.scene = scene;
    this.riverSystem = riverSystem;
    this.isRaining = false;
    this.rainMix = 0;

    this.dropCount = 240;
    this.dropPositions = new Float32Array(this.dropCount * 6);
    this.dropData = [];
    this.ripples = [];
    this.rainSpawnTimer = 0;

    this.buildRainStreaks();
    this.buildRipplePool();
  }

  buildRainStreaks() {
    for (let i = 0; i < this.dropCount; i++) {
      const rx = (Math.random() - 0.5) * 38;
      const ry = Math.random() * 16;
      const rz = (Math.random() - 0.5) * 28;
      const speed = 16 + Math.random() * 7;
      const len = 0.62 + Math.random() * 0.38;
      this.dropData.push({ rx, ry, rz, speed, len });
    }

    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.dropPositions, 3));
    this.rainMat = new THREE.LineBasicMaterial({
      color: 0xf4efe0,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.rainLines = new THREE.LineSegments(geo, this.rainMat);
    this.rainLines.frustumCulled = false;
    this.rainLines.visible = false;
    this.scene.add(this.rainLines);
  }

  buildRipplePool() {
    const ringGeo = new THREE.RingGeometry(0.18, 0.26, 20);
    for (let i = 0; i < 28; i++) {
      const mat = new THREE.MeshBasicMaterial({
        color: 0xf9f5e8,
        transparent: true,
        opacity: 0,
        side: THREE.DoubleSide,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(ringGeo, mat);
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.visible = false;
      this.scene.add(mesh);
      this.ripples.push({ mesh, age: 1, maxAge: 1, maxScale: 1 });
    }
  }

  toggleRain() {
    this.isRaining = !this.isRaining;
    return this.isRaining;
  }

  setRain(on) {
    this.isRaining = Boolean(on);
  }

  /**
   * 在指定水面坐标激起一圈柔和的水墨同心涟漪（支持雨滴落水、点击水面与垂钓点波）
   */
  spawnRipple(x, z, maxScale = 2.2, maxAge = 1.25) {
    const slot = this.ripples.find((r) => r.age >= r.maxAge) || this.ripples[0];
    slot.age = 0;
    slot.maxAge = maxAge;
    slot.maxScale = maxScale;
    slot.mesh.position.set(x, 0.048, z);
    slot.mesh.scale.setScalar(0.25);
    slot.mesh.material.opacity = 0.65;
    slot.mesh.visible = true;
  }

  update(dt, focusPos) {
    const step = Math.min(dt, 0.05);
    const target = this.isRaining ? 1 : 0;
    this.rainMix += (target - this.rainMix) * Math.min(1, step * 2.8);

    // 1. 更新斜织清明细雨丝
    const showRain = this.rainMix > 0.02;
    this.rainLines.visible = showRain;
    if (showRain) {
      this.rainMat.opacity = this.rainMix * 0.44;
      const pos = this.dropPositions;
      const windX = -3.4;
      for (let i = 0; i < this.dropCount; i++) {
        const d = this.dropData[i];
        d.ry -= d.speed * step;
        d.rx += windX * step;
        if (d.ry < 0) {
          d.ry = 14 + Math.random() * 4;
          d.rx = (Math.random() - 0.5) * 38;
          d.rz = (Math.random() - 0.5) * 28;
        }
        const wx = focusPos.x + d.rx;
        const wz = focusPos.z + d.rz;
        const i6 = i * 6;
        pos[i6] = wx;
        pos[i6 + 1] = d.ry;
        pos[i6 + 2] = wz;
        pos[i6 + 3] = wx - windX * 0.045 * d.len;
        pos[i6 + 4] = d.ry + d.len;
        pos[i6 + 5] = wz;
      }
      this.rainLines.geometry.attributes.position.needsUpdate = true;

      // 在当前镜头附近的汴河或东郊溪涧水面持续激起雨滴涟漪
      this.rainSpawnTimer += step * this.rainMix;
      if (this.rainSpawnTimer > 0.075) {
        this.rainSpawnTimer = 0;
        const rx = focusPos.x + (Math.random() - 0.5) * 28;
        const rz = focusPos.z + (Math.random() - 0.5) * 20;
        if (this.riverSystem.isInWater(rx, rz, 0.4)) {
          this.spawnRipple(rx, rz, 1.45 + Math.random() * 0.9, 0.95 + Math.random() * 0.35);
        } else if (Math.abs(focusPos.x) < 28) {
          const rrz = (Math.random() - 0.5) * 22;
          const rrx = this.riverSystem.getRiverCenterX(rrz) + (Math.random() - 0.5) * (WORLD_CONFIG.riverHalfWidth * 1.6);
          this.spawnRipple(rrx, rrz, 1.5, 1.0);
        } else if (Math.abs(focusPos.x - WORLD_CONFIG.creekCenterX) < 22) {
          const rrz = (Math.random() - 0.5) * 20;
          const rrx = this.riverSystem.getCreekCenterX(rrz) + (Math.random() - 0.5) * (WORLD_CONFIG.creekHalfWidth * 1.3);
          this.spawnRipple(rrx, rrz, 1.3, 0.95);
        }
      }
    }

    // 2. 更新所有水面同心圆涟漪扩散与淡出
    for (let i = 0; i < this.ripples.length; i++) {
      const r = this.ripples[i];
      if (r.age < r.maxAge) {
        r.age += step;
        const t = Math.min(1, r.age / r.maxAge);
        r.mesh.scale.setScalar(0.25 + t * r.maxScale);
        r.mesh.material.opacity = (1 - t) * (1 - t) * 0.62;
        if (t >= 1) r.mesh.visible = false;
      }
    }
  }
}
