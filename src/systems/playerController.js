import * as THREE from 'three';
import { SONG_PALETTE, WORLD_CONFIG } from '../config/palette.js';
import { createPaperMaterial } from '../engine/paperMaterial.js';
import { createArticulatedPaperPerson, animatePaperPuppet } from '../engine/paperStructures.js';

/**
 * 6 套可实时切换的北宋主角「画中人」装束配置
 */
export const PLAYER_COSTUMES = [
  { id: 'scholar', label: '竹笠书生', title: '游学书生', umbrella: '#C4533C' },
  { id: 'official', label: '展脚宋官', title: '东京县丞', umbrella: '#B84735' },
  { id: 'veiled_lady', label: '帷帽仕女', title: '踏青仕女', umbrella: '#DF8B78' },
  { id: 'literati', label: '东坡雅士', title: '汴京词客', umbrella: '#5D8692' },
  { id: 'taoist', label: '道冠方士', title: '清虚道长', umbrella: '#6E9172' },
  { id: 'monk', label: '游方禅僧', title: '相国寺僧', umbrella: '#D99E4C' },
];

/**
 * 多关节可动宋代主角纸偶控制器（支持 6 套北宋换装 + 登舟穿虹桥游汴河 + 干笔水墨脚印 + 清明油纸伞！）
 */
export class PlayerController {
  constructor(scene, riverSystem, { onStepSound = null } = {}) {
    this.scene = scene;
    this.riverSystem = riverSystem;
    this.onStepSound = onStepSound;

    // 初始位置：东岸柳林入口，面向西侧虹桥（纯正左侧面剪影！）
    this.position = new THREE.Vector3(15.2, 0, 1.4);
    this.role = 'scholar';
    this.rolePopScale = 1.0;
    this.inBoat = false;
    this.boatLaneOffset = 1.65;
    this.boatOars = [];
    this.boatLanternMat = null;
    this.boatRefMesh = null;

    this.facing = -1;
    this.heading = -Math.PI * 0.5; // 严格 4 向朝向角：+PI/2 东、-PI/2 西、PI 北（背影）、0 南（正面）
    this.targetHeading = -Math.PI * 0.5;
    this.targetPos = null;
    this.walkCycle = 0;
    this.stepTimer = 0;
    this.footprintDist = 0;
    this.footSide = 1;
    this.footprints = [];
    this.isMoving = false;
    this.visitedTrail = [{ x: this.position.x, z: this.position.z }];

    this.keys = {
      w: false,
      a: false,
      s: false,
      d: false,
      shift: false,
      ctrl: false,
    };

    this.buildAvatar();
    this.buildTargetIndicator();
    this.buildInkFootprintPool();
    this.bindKeyboard();
  }

  buildAvatar() {
    this.root = new THREE.Group();
    this.root.position.copy(this.position);

    // 书生多关节立体纸偶（支持 6 套北宋装束一键换装！）
    this.cardPivot = new THREE.Group();
    this.puppet = this.createRolePuppet(this.role);
    this.cardPivot.add(this.puppet);
    this.root.add(this.cardPivot);

    // 专属可登乘宋式乌篷游舟（平时隐藏，登舟时展开，可沿汴河穿行虹桥桥腹拱洞！）
    this.buildPlayerBoat();

    // 随身护身纸灯（黄昏/入夜柔和随身照明）
    this.personalLight = new THREE.PointLight(0xffcb77, 0, 8.2, 1.75);
    this.personalLight.position.set(0, 1.15, 0.35);
    this.root.add(this.personalLight);

    this.scene.add(this.root);
  }

  createRolePuppet(roleId) {
    const cfg = PLAYER_COSTUMES.find((c) => c.id === roleId) || PLAYER_COSTUMES[0];
    return createArticulatedPaperPerson({
      role: cfg.id,
      height: 1.38,
      withLantern: true,
      withRainUmbrella: true,
      umbrellaColor: cfg.umbrella,
    });
  }

  /**
   * 实时切换主角北宋装束，附带立体书弹起缩放手感
   */
  setRole(roleId) {
    if (!PLAYER_COSTUMES.some((c) => c.id === roleId)) return this.role;
    this.role = roleId;
    if (this.puppet) {
      this.cardPivot.remove(this.puppet);
    }
    this.puppet = this.createRolePuppet(roleId);
    this.cardPivot.add(this.puppet);
    this.rolePopScale = 0.42;
    return this.role;
  }

  /**
   * 构建主角可驾乘的宋式乌篷游舟（带拱形竹篷、双木摇橹、船首暖灯与水面灯影）
   */
  buildPlayerBoat() {
    this.boatGroup = new THREE.Group();
    const hullMat = createPaperMaterial({ color: '#9D683C', roughness: 0.88 });
    const darkWood = createPaperMaterial({ color: '#5E3B20' });
    const canopyMat = createPaperMaterial({ color: '#DFC186', doubleSided: true });
    const redTrim = createPaperMaterial({ color: '#B84B36' });

    // 流线型小舟船体
    const shape = new THREE.Shape();
    shape.moveTo(-0.34, 1.75);
    shape.bezierCurveTo(-0.68, 0.9, -0.68, -0.9, -0.36, -1.75);
    shape.lineTo(0.36, -1.75);
    shape.bezierCurveTo(0.68, -0.9, 0.68, 0.9, 0.34, 1.75);
    shape.closePath();
    const hullGeo = new THREE.ExtrudeGeometry(shape, { depth: 0.44, bevelEnabled: true, bevelThickness: 0.05, bevelSize: 0.04, bevelSegments: 2 });
    hullGeo.rotateX(Math.PI * 0.5);
    const hull = new THREE.Mesh(hullGeo, hullMat);
    hull.position.y = 0.46;
    hull.castShadow = true;
    hull.receiveShadow = true;
    this.boatGroup.add(hull);

    // 船舷红漆饰条
    [-0.60, 0.60].forEach((sx) => {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.14, 2.35), redTrim);
      rail.position.set(sx, 0.52, 0);
      this.boatGroup.add(rail);
    });

    // 后段宋式乌篷竹拱顶
    const canopyGeo = new THREE.CylinderGeometry(0.56, 0.58, 1.45, 10, 1, true, 0, Math.PI);
    canopyGeo.rotateZ(Math.PI * 0.5);
    canopyGeo.rotateY(Math.PI * 0.5);
    const canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(0, 0.50, -0.58);
    canopy.castShadow = true;
    this.boatGroup.add(canopy);

    // 船头暖光红灯笼 + 水面暖金倒影
    this.boatLanternMat = createPaperMaterial({ color: SONG_PALETTE.cinnabar });
    this.boatLanternMat.emissive = new THREE.Color(SONG_PALETTE.lanternGlow);
    this.boatLanternMat.emissiveIntensity = 0;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.024, 0.72, 5), darkWood);
    pole.position.set(0, 0.76, 1.48);
    pole.rotation.x = 0.25;
    const lamp = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.075, 0.22, 6), this.boatLanternMat);
    lamp.position.set(0, 1.06, 1.62);
    this.boatGroup.add(pole, lamp);

    const rc = document.createElement('canvas');
    rc.width = 64;
    rc.height = 128;
    const rCtx = rc.getContext('2d');
    const rg = rCtx.createRadialGradient(32, 64, 4, 32, 64, 54);
    rg.addColorStop(0.0, 'rgba(255, 236, 174, 0.92)');
    rg.addColorStop(0.45, 'rgba(255, 172, 74, 0.50)');
    rg.addColorStop(1.0, 'rgba(220, 100, 38, 0.0)');
    rCtx.fillStyle = rg;
    rCtx.fillRect(0, 0, 64, 128);
    rCtx.globalCompositeOperation = 'destination-out';
    for (let y = 10; y < 120; y += 11) {
      rCtx.fillStyle = 'rgba(0,0,0,0.45)';
      rCtx.fillRect(0, y, 64, 3.2);
    }
    const boatRefTex = new THREE.CanvasTexture(rc);
    boatRefTex.colorSpace = THREE.SRGBColorSpace;
    const refMat = new THREE.MeshBasicMaterial({
      map: boatRefTex,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.boatRefMesh = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 2.7), refMat);
    this.boatRefMesh.rotation.x = -Math.PI * 0.5;
    this.boatRefMesh.position.set(0, 0.036, 1.75);
    this.boatGroup.add(this.boatRefMesh);

    // 两侧动态摇橹木桨
    this.boatOars = [];
    [-1, 1].forEach((side) => {
      const og = new THREE.Group();
      og.position.set(side * 0.62, 0.44, 0.35);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 1.25, 5), darkWood);
      shaft.rotation.z = side * (Math.PI * 0.5 - 0.35);
      shaft.position.set(side * 0.44, -0.14, 0);
      const blade = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.028, 0.13), darkWood);
      blade.rotation.z = side * -0.35;
      blade.position.set(side * 0.94, -0.32, 0);
      og.add(shaft, blade);
      this.boatGroup.add(og);
      this.boatOars.push({ mesh: og, side });
    });

    this.boatGroup.visible = false;
    this.root.add(this.boatGroup);
  }

  /**
   * 登舟游汴河 / 靠岸登陆切换
   */
  toggleBoat() {
    if (this.inBoat) {
      this.inBoat = false;
      this.boatGroup.visible = false;
      this.cardPivot.position.set(0, 0, 0);
      // 平滑登至最近的东岸或西岸陆地
      const zNow = THREE.MathUtils.clamp(this.position.z, -11.5, 11.5);
      const cx = this.riverSystem.getRiverCenterX(zNow);
      const goWest = this.position.x < cx;
      const landX = cx + (goWest ? -(WORLD_CONFIG.riverHalfWidth + 1.8) : WORLD_CONFIG.riverHalfWidth + 1.8);
      this.teleportTo(landX, zNow);
      this.rolePopScale = 0.65;
      return false;
    }

    this.inBoat = true;
    this.clearTarget();
    this.boatGroup.visible = true;
    // 默认于东岸柳林码头启航，朝南顺流穿行汴河虹桥桥洞！
    const startZ = Math.abs(this.position.x) < 16 ? THREE.MathUtils.clamp(this.position.z, -12, 12) : -7.6;
    this.boatLaneOffset = 1.45;
    const bx = this.riverSystem.getRiverCenterX(startZ) + this.boatLaneOffset;
    this.position.set(bx, 0.02, startZ);
    this.heading = 0; // 朝南 +Z 面向虹桥拱洞
    this.targetHeading = 0;
    this.cardPivot.position.set(0, 0.44, 0.45);
    this.root.position.copy(this.position);
    this.rolePopScale = 0.65;
    return true;
  }

  buildTargetIndicator() {
    const geo = new THREE.RingGeometry(0.28, 0.38, 24);
    const mat = new THREE.MeshBasicMaterial({
      color: SONG_PALETTE.cinnabar,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    this.targetRing = new THREE.Mesh(geo, mat);
    this.targetRing.rotation.x = -Math.PI * 0.5;
    this.targetRing.visible = false;
    this.scene.add(this.targetRing);
  }

  /**
   * 干笔水墨脚印对象池（行走在宣纸长卷与桥面留下淡墨小脚印，数秒后缓缓洇散）
   */
  buildInkFootprintPool() {
    const c = document.createElement('canvas');
    c.width = 32;
    c.height = 48;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 32, 48);
    ctx.fillStyle = 'rgba(68, 50, 34, 0.72)';
    ctx.beginPath();
    ctx.ellipse(16, 17, 7, 11, 0, 0, Math.PI * 2);
    ctx.ellipse(16, 35, 5.5, 6.5, 0, 0, Math.PI * 2);
    ctx.fill();
    const tex = new THREE.CanvasTexture(c);
    const geo = new THREE.PlaneGeometry(0.16, 0.24);
    for (let i = 0; i < 24; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: tex,
        transparent: true,
        opacity: 0,
        depthWrite: false,
      });
      const mesh = new THREE.Mesh(geo, mat);
      mesh.rotation.x = -Math.PI * 0.5;
      mesh.visible = false;
      this.scene.add(mesh);
      this.footprints.push({ mesh, age: 5, maxAge: 4.5 });
    }
  }

  spawnInkFootprint() {
    const slot = this.footprints.find((f) => f.age >= f.maxAge) || this.footprints[0];
    slot.age = 0;
    slot.maxAge = 4.5;
    this.footSide *= -1;
    const sideX = Math.cos(this.heading) * 0.08 * this.footSide;
    const sideZ = -Math.sin(this.heading) * 0.08 * this.footSide;
    slot.mesh.position.set(this.position.x + sideX, this.position.y + 0.036, this.position.z + sideZ);
    slot.mesh.rotation.z = this.heading;
    slot.mesh.material.opacity = 0.34;
    slot.mesh.visible = true;
  }

  bindKeyboard() {
    window.addEventListener('keydown', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') this.keys.w = true;
      if (k === 's' || k === 'arrowdown') this.keys.s = true;
      if (k === 'a' || k === 'arrowleft') this.keys.a = true;
      if (k === 'd' || k === 'arrowright') this.keys.d = true;
      if (e.key === 'Shift') this.keys.shift = true;
      if (e.key === 'Control') this.keys.ctrl = true;
    });

    window.addEventListener('keyup', (e) => {
      const k = e.key.toLowerCase();
      if (k === 'w' || k === 'arrowup') this.keys.w = false;
      if (k === 's' || k === 'arrowdown') this.keys.s = false;
      if (k === 'a' || k === 'arrowleft') this.keys.a = false;
      if (k === 'd' || k === 'arrowright') this.keys.d = false;
      if (e.key === 'Shift') this.keys.shift = false;
      if (e.key === 'Control') this.keys.ctrl = false;
    });
  }

  setClickTarget(worldPoint) {
    if (!this.riverSystem.isWalkable(worldPoint.x, worldPoint.z)) {
      if (this.riverSystem.isBlockedByCityWall(worldPoint.x, worldPoint.z)) {
        // 点击城墙时自动引导穿行汴京城门洞
        this.targetPos = new THREE.Vector3(worldPoint.x, 0, 1.2);
      } else if (worldPoint.x > 34) {
        // 点击东郊小溪时引导前往乡间小木桥
        const creekEntX = worldPoint.x >= 56 ? 61.2 : 50.8;
        this.targetPos = new THREE.Vector3(creekEntX, 0, 1.8);
      } else {
        // 点击汴河水面时自动引导前往最近的虹桥入口
        const bridgeEntranceX = worldPoint.x >= 0 ? 7.8 : -7.8;
        this.targetPos = new THREE.Vector3(bridgeEntranceX, 0, 0.4);
      }
    } else {
      this.targetPos = worldPoint.clone();
    }
    const y = this.riverSystem.getSurfaceHeight(this.targetPos.x, this.targetPos.z);
    this.targetRing.position.set(this.targetPos.x, y + 0.07, this.targetPos.z);
    this.targetRing.visible = true;
  }

  clearTarget() {
    this.targetPos = null;
    this.targetRing.visible = false;
  }

  teleportTo(x, z) {
    this.position.set(x, this.riverSystem.getSurfaceHeight(x, z), z);
    this.root.position.copy(this.position);
    this.clearTarget();
  }

  update(dt, elapsed, enabled, glowLevel, raining = false) {
    // 随身提灯与游舟灯笼照明（黄昏微亮、夜市全亮）
    this.personalLight.intensity = glowLevel * 2.25;
    if (this.boatLanternMat) {
      this.boatLanternMat.emissiveIntensity = glowLevel * 1.9;
    }
    if (this.boatRefMesh) {
      this.boatRefMesh.visible = this.inBoat && glowLevel > 0.03;
      if (this.boatRefMesh.visible) {
        this.boatRefMesh.material.opacity = glowLevel * (0.48 + 0.12 * Math.sin(elapsed * 4.2));
      }
    }

    // 换装 / 登舟弹起缩放回弹
    if (this.rolePopScale < 0.999) {
      this.rolePopScale += (1 - this.rolePopScale) * Math.min(1, dt * 11);
      this.cardPivot.scale.set(1, this.rolePopScale, 1);
    } else {
      this.cardPivot.scale.set(1, 1, 1);
    }

    // 淡化干笔水墨脚印
    const fpStep = Math.min(dt, 0.05);
    for (let i = 0; i < this.footprints.length; i++) {
      const fp = this.footprints[i];
      if (fp.age < fp.maxAge) {
        fp.age += fpStep;
        const t = Math.min(1, fp.age / fp.maxAge);
        fp.mesh.material.opacity = (1 - t) * 0.34;
        if (t >= 1) fp.mesh.visible = false;
      }
    }

    if (!enabled) {
      this.isMoving = false;
      animatePaperPuppet(this.puppet, { moving: false, elapsed, phase: 0, raining });
      return;
    }

    const step = Math.min(dt, 0.05);
    let ix = 0;
    let iz = 0;
    if (this.keys.a) ix -= 1;
    if (this.keys.d) ix += 1;
    if (this.keys.w) iz -= 1;
    if (this.keys.s) iz += 1;

    // === 登舟游汴河模式：顺流/逆流自由穿行汴河虹桥桥洞 ===
    if (this.inBoat) {
      const boatSpeed = this.keys.shift ? 6.2 : 3.6;
      const moveZ = iz !== 0 ? iz * boatSpeed : 0.45; // 无按键时轻缓顺流慢漂，尽赏虹桥仰角
      this.position.z = THREE.MathUtils.clamp(
        this.position.z + moveZ * step,
        WORLD_CONFIG.scrollMinZ + 3.5,
        WORLD_CONFIG.scrollMaxZ - 3.5
      );
      this.boatLaneOffset = THREE.MathUtils.clamp(
        this.boatLaneOffset + ix * 2.8 * step,
        -(WORLD_CONFIG.riverHalfWidth - 2.0),
        WORLD_CONFIG.riverHalfWidth - 2.0
      );
      this.position.x = this.riverSystem.getRiverCenterX(this.position.z) + this.boatLaneOffset;
      this.position.y = 0.02 + Math.sin(elapsed * 2.4) * 0.04;
      this.root.position.copy(this.position);

      const boatYaw = iz < 0 ? Math.PI : 0;
      let diff = boatYaw - this.heading;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.heading += diff * Math.min(1, step * 6.5);
      this.boatGroup.rotation.y = this.heading;
      this.boatGroup.rotation.z = Math.sin(elapsed * 1.9) * 0.035;
      this.cardPivot.rotation.y = this.heading;
      const bowOffZ = Math.cos(this.heading) * 0.45;
      const bowOffX = Math.sin(this.heading) * 0.45;
      this.cardPivot.position.set(bowOffX, 0.44, bowOffZ);

      // 摇橹动画与船上人物姿态
      const oarFreq = iz !== 0 || ix !== 0 ? 4.8 : 1.8;
      const oarAmp = iz !== 0 || ix !== 0 ? 0.34 : 0.12;
      for (const o of this.boatOars) {
        o.mesh.rotation.y = Math.sin(elapsed * oarFreq) * oarAmp * o.side;
      }
      animatePaperPuppet(this.puppet, {
        moving: false,
        talking: iz !== 0 || ix !== 0,
        elapsed,
        phase: 0,
        raining,
      });
      this.isMoving = true;
      return;
    }

    // 键盘输入优先并取消点击寻路
    if (ix !== 0 || iz !== 0) {
      this.clearTarget();
    } else if (this.targetPos) {
      const dx = this.targetPos.x - this.position.x;
      const dz = this.targetPos.z - this.position.z;
      const dist = Math.hypot(dx, dz);
      if (dist < 0.35) {
        this.clearTarget();
      } else {
        ix = dx / dist;
        iz = dz / dist;
      }
    }

    const len = Math.hypot(ix, iz);
    this.isMoving = len > 0.01;

    if (this.isMoving) {
      ix /= len;
      iz /= len;

      const baseSpeed = this.keys.shift ? 8.2 : this.keys.ctrl ? 2.4 : 4.8;
      const nx = this.position.x + ix * baseSpeed * step;
      const nz = this.position.z + iz * baseSpeed * step;

      // 分别校验 X 与 Z 轴碰撞，允许顺滑沿河岸滑动，不卡死
      let moved = false;
      if (this.riverSystem.isWalkable(nx, nz)) {
        this.position.x = nx;
        this.position.z = nz;
        moved = true;
      } else if (this.riverSystem.isWalkable(nx, this.position.z)) {
        this.position.x = nx;
        moved = true;
      } else if (this.riverSystem.isWalkable(this.position.x, nz)) {
        this.position.z = nz;
        moved = true;
      } else {
        this.clearTarget();
      }

      if (Math.abs(ix) > 0.15) {
        this.facing = ix > 0 ? 1 : -1;
      }
      // 严格按移动方向转向 4 个真实方位：东(+PI/2) / 西(-PI/2) / 北(PI 背影多片立面) / 南(0 正面多片立面)
      this.targetHeading = Math.atan2(ix, iz);

      if (moved) {
        const cadence = this.keys.shift ? 13.5 : this.keys.ctrl ? 5.5 : 9.2;
        this.walkCycle += step * cadence;

        this.stepTimer += step * (this.keys.shift ? 1.5 : 1.0);
        if (this.stepTimer > 0.38) {
          this.stepTimer = 0;
          if (this.onStepSound) this.onStepSound();
          this.spawnInkFootprint();
        }

        // 记录探索足迹（供 Tab 长卷图录绘制水墨行迹）
        const last = this.visitedTrail[this.visitedTrail.length - 1];
        if (!last || Math.hypot(this.position.x - last.x, this.position.z - last.z) > 1.2) {
          this.visitedTrail.push({ x: this.position.x, z: this.position.z });
          if (this.visitedTrail.length > 260) this.visitedTrail.shift();
        }
      }
    }

    // 高度平滑跟随虹桥/溪桥拱面与青石缓坡
    const targetY = this.riverSystem.getSurfaceHeight(this.position.x, this.position.z);
    this.position.y = THREE.MathUtils.lerp(this.position.y, targetY, Math.min(1, step * 18));

    this.root.position.set(this.position.x, this.position.y, this.position.z);

    // 最短角路径平滑转向 4 方位，保持 scale.x = 1 不镜像歪曲
    let diff = this.targetHeading - this.heading;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.heading += diff * Math.min(1, step * 12);
    this.cardPivot.rotation.y = this.heading;
    this.cardPivot.scale.x = 1;

    // 驱动多关节纸偶步态（迈腿、摆臂、摇扇、灯笼滞后摆动、细雨油纸伞撑开、呼吸张望！）
    animatePaperPuppet(this.puppet, {
      moving: this.isMoving,
      walkCycle: this.walkCycle,
      elapsed,
      phase: 0,
      speedFactor: this.keys.shift ? 1.25 : this.keys.ctrl ? 0.65 : 1.0,
      raining,
    });

    // 目标圆圈脉冲动画
    if (this.targetRing.visible) {
      const s = 0.85 + Math.sin(elapsed * 6.0) * 0.18;
      this.targetRing.scale.setScalar(s);
    }
  }
}
