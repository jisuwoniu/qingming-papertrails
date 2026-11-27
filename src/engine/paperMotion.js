import * as THREE from 'three';

/**
 * 立体书弹簧铰链与纸艺微风动效管理器（参考 paper-motion.js）
 * 支持：
 * 1. 二阶欠阻尼弹簧（弹起时略微过冲后回稳，极具真实折纸弹性）
 * 2. 折叠休眠：远离焦点时平滑折回纸面，接近时立起
 * 3. 微风拂动（垂柳、酒旗、草丛等轻盈摇曳）
 */
export class PaperMotionSystem {
  constructor({ onPopSound = null } = {}) {
    this.hinges = [];
    this.swayers = [];
    this.onPopSound = onPopSound;
    this.soundCooldown = 0;
  }

  /**
   * 注册一个立体书可折叠铰链元素
   * @param {Object} opts
   * @param {THREE.Object3D} opts.object - 被驱动的铰链组
   * @param {THREE.Vector3} opts.worldPos - 该物体在长卷上的锚点坐标
   * @param {'card'|'box'|'bridge'} opts.kind - 折叠形态
   * @param {number} [opts.stiffness=54] - 弹簧刚度
   * @param {number} [opts.damping=7.6] - 阻尼（欠阻尼产生清脆过冲）
   * @param {number} [opts.radiusBoost=0] - 额外展开距离（大地标提前弹起）
   * @param {boolean} [opts.alwaysOpen=false] - 是否始终立起
   */
  registerHinge({
    object,
    worldPos,
    kind = 'card',
    stiffness = 54,
    damping = 7.6,
    radiusBoost = 0,
    alwaysOpen = false,
  }) {
    const item = {
      object,
      worldPos: worldPos.clone(),
      kind,
      stiffness,
      damping,
      radiusBoost,
      alwaysOpen,
      value: alwaysOpen ? 1 : 0,
      velocity: 0,
      target: alwaysOpen ? 1 : 0,
      wasOpen: alwaysOpen,
      baseY: object.position.y,
    };
    this.applyHingePose(item);
    this.hinges.push(item);
    return item;
  }

  /**
   * 注册一个受微风影响的纸艺摇曳对象（垂柳、酒旗等）
   */
  registerSway({ object, amplitude = 0.055, speed = 1.6, phase = 0, axis = 'z' }) {
    this.swayers.push({
      object,
      amplitude,
      speed,
      phase,
      axis,
      baseRot: object.rotation[axis],
    });
  }

  applyHingePose(item) {
    const p = item.value;
    const clampedForScale = Math.max(0.015, p);

    if (item.kind === 'card') {
      // 纸片从平贴卷面 (-PI/2) 弹起至直立 (0)，过冲时可微倾至 +0.12 rad
      const angle = -Math.PI * 0.492 * (1 - p);
      item.object.rotation.x = angle;
      // 完全折叠时微微抬高 0.02 避免与卷面 Z-fighting
      item.object.position.y = item.baseY + (1 - Math.min(1, Math.max(0, p))) * 0.022;
      item.object.visible = p > 0.004 || true;
    } else if (item.kind === 'box') {
      // 盒折建筑：如立体书盒折般从折痕处向上展开，带有纵深展开和微幅前倾过冲
      item.object.scale.y = clampedForScale;
      item.object.scale.z = 0.25 + 0.75 * Math.min(1.06, Math.max(0, p));
      item.object.rotation.x = -0.34 * (1 - p);
      item.object.position.y = item.baseY;
    } else if (item.kind === 'bridge') {
      // 虹桥拱折：从河面平展升起成优雅木拱
      item.object.scale.y = clampedForScale;
      item.object.rotation.x = -0.22 * (1 - p);
    }
  }

  /**
   * 固定步长更新所有弹簧铰链与微风摇曳
   * @param {number} dt - 帧间隔（秒）
   * @param {number} elapsed - 累计时间（秒）
   * @param {THREE.Vector3} focusPos - 当前展开焦点（游画模式为玩家，展卷模式为镜头中心）
   * @param {number} nearRadius - 完全展开半径
   * @param {number} farRadius - 折叠收起半径
   */
  update(dt, elapsed, focusPos, nearRadius, farRadius) {
    const step = Math.min(dt, 0.04);
    if (this.soundCooldown > 0) this.soundCooldown -= step;

    for (let i = 0; i < this.hinges.length; i++) {
      const h = this.hinges[i];
      const openThreshold = nearRadius + h.radiusBoost;
      const closeThreshold = farRadius + h.radiusBoost;

      if (h.alwaysOpen) {
        h.target = 1;
      } else {
        // 长卷以 X 轴为主，Z 轴略收窄，营造卷轴从中心向两侧层层立起的效果
        const dx = h.worldPos.x - focusPos.x;
        const dz = (h.worldPos.z - focusPos.z) * 1.15;
        const dist = Math.hypot(dx, dz);

        // 滞回控制（Hysteresis），避免在边界来回抖动
        if (!h.wasOpen && dist < openThreshold) {
          h.target = 1;
          h.wasOpen = true;
          if (this.onPopSound && this.soundCooldown <= 0) {
            this.onPopSound('open', dist / Math.max(1, openThreshold));
            this.soundCooldown = 0.11;
          }
        } else if (h.wasOpen && dist > closeThreshold) {
          h.target = 0;
          h.wasOpen = false;
          if (this.onPopSound && this.soundCooldown <= 0) {
            this.onPopSound('close', 0.6);
            this.soundCooldown = 0.14;
          }
        }
      }

      // 阶段 3 性能优化：远离视野且已完全收折的构件休眠隐藏，大幅降低三段长卷 Draw Call 开销
      if (!h.alwaysOpen) {
        const cullThreshold = closeThreshold + 18;
        const dxC = h.worldPos.x - focusPos.x;
        const shouldShow = Math.abs(dxC) < cullThreshold || h.value > 0.015;
        if (h.object.visible !== shouldShow) {
          h.object.visible = shouldShow;
        }
        if (!shouldShow) continue;
      }

      // 若已稳定在目标状态且速度极小，直接休眠省算力
      if (Math.abs(h.value - h.target) < 0.001 && Math.abs(h.velocity) < 0.001) {
        if (h.value !== h.target) {
          h.value = h.target;
          h.velocity = 0;
          this.applyHingePose(h);
        }
        continue;
      }

      // 二阶阻尼弹簧积分
      const force = (h.target - h.value) * h.stiffness;
      const damp = -h.velocity * h.damping;
      h.velocity += (force + damp) * step;
      h.value += h.velocity * step;

      // 防止底面穿模，下限钳制在 0
      if (h.value < 0) {
        h.value = 0;
        if (h.velocity < 0) h.velocity *= -0.15;
      }

      this.applyHingePose(h);
    }

    // 清明微风（带缓慢阵风起伏）
    const gust = 0.72 + 0.28 * Math.sin(elapsed * 0.45);
    for (let i = 0; i < this.swayers.length; i++) {
      const s = this.swayers[i];
      const wave =
        Math.sin(elapsed * s.speed + s.phase) * 0.72 +
        Math.sin(elapsed * s.speed * 2.1 + s.phase * 1.7) * 0.28;
      s.object.rotation[s.axis] = s.baseRot + wave * s.amplitude * gust;
    }
  }
}
