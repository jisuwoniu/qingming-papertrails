import * as THREE from 'three';
import { LIGHTING_PRESETS } from '../config/palette.js';

/**
 * 宋绢水墨纸艺 WebGL2 渲染管线（第三阶段升级版）
 * 核心特性：
 * - 左前暖金主光 + 右侧暖奶油补光 + 暖绢半球漫反射
 * - 实时「宋画水墨宣绢」后处理着色器：
 *   1. 16 采样圆盘移轴微距浅景深（Tilt-Shift Macro DOF）
 *   2. 屏幕空间 Sobel 干笔水墨勾线（随宣纸纤维自然断续，营造真宋代工笔淡彩/浓墨写意韵味）
 *   3. 宣纸水彩渗化粒感 + 淡雅青墨/古绢色调统一
 *   4. 支持 `I` 键在「工笔淡彩（默认）」与「浓墨写意」两种水墨强度间实时切换
 * - 内置 `preserveDrawingBuffer` 留影支持与古绢题跋明信片导出
 */
export class PaperRenderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    // 控制渲染分辨率上限在 1.25x，在 Retina 高分屏下大幅提升帧率且水墨纸纹依旧细腻
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      preserveDrawingBuffer: false,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.NeutralToneMapping || THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.12;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(LIGHTING_PRESETS.day.bg);
    this.scene.fog = new THREE.Fog(
      LIGHTING_PRESETS.day.fogColor,
      LIGHTING_PRESETS.day.fogNear,
      LIGHTING_PRESETS.day.fogFar
    );

    this.camera = new THREE.PerspectiveCamera(24, this.width / this.height, 2, 240);
    this.camera.position.set(22, 24, 34);
    this.camera.lookAt(22, 0.5, 0);

    // 预分配每帧复用的颜色与向量对象，消除 GC 卡顿抖动
    this._duskBg = new THREE.Color(LIGHTING_PRESETS.dusk.bg);
    this._duskFog = new THREE.Color(LIGHTING_PRESETS.dusk.fogColor);
    this._duskSun = new THREE.Color(LIGHTING_PRESETS.dusk.sunColor);
    this._duskFill = new THREE.Color(LIGHTING_PRESETS.dusk.fillColor);
    this._duskHemiSky = new THREE.Color(LIGHTING_PRESETS.dusk.hemiSky);
    this._duskHemiGnd = new THREE.Color(LIGHTING_PRESETS.dusk.hemiGround);
    this._duskAmbient = new THREE.Color(LIGHTING_PRESETS.dusk.ambientColor);

    this._nightBg = new THREE.Color(LIGHTING_PRESETS.night.bg);
    this._nightFog = new THREE.Color(LIGHTING_PRESETS.night.fogColor);
    this._nightSun = new THREE.Color(LIGHTING_PRESETS.night.sunColor);
    this._nightFill = new THREE.Color(LIGHTING_PRESETS.night.fillColor);
    this._nightHemiSky = new THREE.Color(LIGHTING_PRESETS.night.hemiSky);
    this._nightHemiGnd = new THREE.Color(LIGHTING_PRESETS.night.hemiGround);
    this._nightAmbient = new THREE.Color(LIGHTING_PRESETS.night.ambientColor);
    this._tmpWorld = new THREE.Vector3();

    this.setupLights();
    this.setupPostProcessing();

    // 时辰状态：'day' | 'dusk' | 'night'，timePhase 连续值 0 = 白昼, 1 = 黄昏, 2 = 夜市
    this.timeMode = 'day';
    this.timePhase = 0;
    this.targetTimePhase = 0;
    this.duskMix = 0;
    this.nightMix = 0;
    this.targetNight = 0;
    // 水墨模式：0 = 工笔淡彩（清晰水墨勾线+宋代矿物淡彩），1 = 浓墨写意（高水墨留白宣纸韵味）
    this.inkStyle = 0;
    this.inkMix = 0;
    this.glowMaterials = [];
    this.lanternLights = [];
  }

  setupLights() {
    const d = LIGHTING_PRESETS.day;

    this.ambientLight = new THREE.AmbientLight(d.ambientColor, d.ambientIntensity);
    this.scene.add(this.ambientLight);

    this.hemiLight = new THREE.HemisphereLight(d.hemiSky, d.hemiGround, d.hemiIntensity);
    this.scene.add(this.hemiLight);

    this.sunLight = new THREE.DirectionalLight(d.sunColor, d.sunIntensity);
    this.sunLight.position.set(...d.sunPos);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(1024, 1024);
    this.sunLight.shadow.camera.near = 6;
    this.sunLight.shadow.camera.far = 115;
    const span = 26;
    this.sunLight.shadow.camera.left = -span;
    this.sunLight.shadow.camera.right = span;
    this.sunLight.shadow.camera.top = span;
    this.sunLight.shadow.camera.bottom = -span;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.025;
    this.sunLight.shadow.radius = 3.0;
    this.scene.add(this.sunLight);
    this.scene.add(this.sunLight.target);

    this.fillLight = new THREE.DirectionalLight(d.fillColor, d.fillIntensity);
    this.fillLight.position.set(...d.fillPos);
    this.scene.add(this.fillLight);
  }

  setupPostProcessing() {
    const rtWidth = Math.max(1, Math.floor(this.width * this.dpr));
    const rtHeight = Math.max(1, Math.floor(this.height * this.dpr));

    this.renderTarget = new THREE.WebGLRenderTarget(rtWidth, rtHeight, {
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      format: THREE.RGBAFormat,
      type: THREE.UnsignedByteType,
      samples: 0,
    });

    this.postScene = new THREE.Scene();
    this.postCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    this.postMaterial = new THREE.ShaderMaterial({
      uniforms: {
        tDiffuse: { value: this.renderTarget.texture },
        uResolution: { value: new THREE.Vector2(rtWidth, rtHeight) },
        uFocusCenter: { value: new THREE.Vector2(0.5, 0.48) },
        uFocusBand: { value: 0.23 }, // 精准圆形中央清晰区：涵盖中央街道与两侧店铺人物，同时让四周呈现迷人奶油微距虚化！
        uBlurStrength: { value: 7.4 }, // 双环 13 采样平滑高斯圆盘，丝滑奶油虚化且零颗粒感
        uNightMix: { value: 0.0 },
        uDuskMix: { value: 0.0 }, // 汴京残阳黄昏晚霞氛围
        uInkMix: { value: 0.0 }, // 0 = 明润青绿微距, 1 = 浓墨写意水墨画
        uRainMix: { value: 0.0 }, // 清明细雨烟青氛围
        uTime: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = vec4(position.xy, 0.0, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform vec2 uResolution;
        uniform vec2 uFocusCenter;
        uniform float uFocusBand;
        uniform float uBlurStrength;
        uniform float uNightMix;
        uniform float uDuskMix;
        uniform float uInkMix;
        uniform float uRainMix;
        uniform float uTime;
        varying vec2 vUv;

        float lumaOf(vec3 c) {
          return dot(c, vec3(0.299, 0.587, 0.114));
        }

        float hash21(vec2 p) {
          p = fract(p * vec2(123.34, 456.21));
          p += dot(p, p + 45.32);
          return fract(p.x * p.y);
        }

        float valueNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          f = f * f * (3.0 - 2.0 * f);
          float a = hash21(i);
          float b = hash21(i + vec2(1.0, 0.0));
          float c = hash21(i + vec2(0.0, 1.0));
          float d = hash21(i + vec2(1.0, 1.0));
          return mix(mix(a, b, f.x), mix(c, d, f.x), f.y);
        }

        // 双环 13 采样平滑高斯圆盘微距景深（内环 4 点 + 外环 8 点 + 中心，无离散重影与颗粒感！）
        void accumSample(vec2 uv, vec2 off, vec2 texel, float baseW, inout vec4 acc, inout float total) {
          vec4 s = texture2D(tDiffuse, uv + off * texel);
          acc += s * baseW;
          total += baseW;
        }

        vec4 sampleTiltShift(vec2 uv, float radius) {
          vec4 center = texture2D(tDiffuse, uv);
          if (radius < 0.18) {
            return center;
          }
          vec2 texel = radius / uResolution;
          vec4 acc = center * 1.65;
          float total = 1.65;

          // 内环（0.46r）：填补中心与外环空隙，彻底消除点状颗粒与双影
          vec2 tIn = texel * 0.46;
          accumSample(uv, vec2( 0.707,  0.707), tIn, 1.15, acc, total);
          accumSample(uv, vec2(-0.707,  0.707), tIn, 1.15, acc, total);
          accumSample(uv, vec2( 0.707, -0.707), tIn, 1.15, acc, total);
          accumSample(uv, vec2(-0.707, -0.707), tIn, 1.15, acc, total);

          // 外环（1.0r）：柔和奶油散景边缘
          accumSample(uv, vec2( 1.0,    0.0),   texel, 0.78, acc, total);
          accumSample(uv, vec2(-1.0,    0.0),   texel, 0.78, acc, total);
          accumSample(uv, vec2( 0.0,    1.0),   texel, 0.78, acc, total);
          accumSample(uv, vec2( 0.0,   -1.0),   texel, 0.78, acc, total);
          accumSample(uv, vec2( 0.707,  0.707), texel, 0.68, acc, total);
          accumSample(uv, vec2(-0.707,  0.707), texel, 0.68, acc, total);
          accumSample(uv, vec2( 0.707, -0.707), texel, 0.68, acc, total);
          accumSample(uv, vec2(-0.707, -0.707), texel, 0.68, acc, total);

          return acc / total;
        }

        // 高效 4 邻域干笔水墨轮廓检测（较 8 采样 Sobel 快一倍且线条更清爽细腻）
        float computeInkEdge(vec2 uv, float fiberNoise) {
          vec2 px = (1.15 + uInkMix * 0.45) / uResolution;
          vec3 cL = texture2D(tDiffuse, uv + vec2(-px.x, 0.0)).rgb;
          vec3 cR = texture2D(tDiffuse, uv + vec2( px.x, 0.0)).rgb;
          vec3 cU = texture2D(tDiffuse, uv + vec2(0.0,  px.y)).rgb;
          vec3 cD = texture2D(tDiffuse, uv + vec2(0.0, -px.y)).rgb;

          float edge = length(cR - cL) + length(cU - cD);

          float thresholdLow = mix(0.11, 0.075, uInkMix);
          float thresholdHigh = mix(0.36, 0.25, uInkMix);
          float stroke = smoothstep(thresholdLow, thresholdHigh, edge);
          stroke *= (0.74 + 0.34 * fiberNoise);
          return stroke;
        }

        void main() {
          // 圆形中央微距锐化视角：街道中央与两侧门面人物清晰锐利，四周边缘呈现柔滑无颗粒奶油微距虚化！
          vec2 focusDelta = (vUv - uFocusCenter) * vec2(0.92, 1.18);
          float radialDist = length(focusDelta);
          float coc = smoothstep(uFocusBand, 0.54, radialDist);
          float blurRadius = coc * uBlurStrength;

          vec4 col = sampleTiltShift(vUv, blurRadius);

          // 极细腻宣纸纤维噪声（大幅降低焦外颗粒感，画面温润通透）
          vec2 paperCoord = vUv * uResolution * 0.22;
          float paperMottle = valueNoise(paperCoord * 0.12) * 0.65 + valueNoise(paperCoord * 0.45) * 0.35;
          float silkWeave = sin(vUv.x * uResolution.x * 0.8) * sin(vUv.y * uResolution.y * 0.8) * 0.5 + 0.5;

          // 宋画干笔勾线：默认明润青绿采用清淡工笔墨线（0.14），浓墨写意强化墨线（0.68）
          float inkEdge = computeInkEdge(vUv, paperMottle);
          float focusWeight = 1.0 - coc * 0.72;
          float inkStrength = mix(0.14, 0.68, uInkMix) * focusWeight * mix(1.0, 0.40, uNightMix);
          vec3 sumiInk = mix(vec3(0.24, 0.18, 0.13), vec3(0.10, 0.12, 0.16), uNightMix);
          col.rgb = mix(col.rgb, col.rgb * 0.40 + sumiInk * 0.60, clamp(inkEdge * inkStrength, 0.0, 0.74));

          float luma = lumaOf(col.rgb);
          float sat = mix(1.15, 0.40, uInkMix);
          vec3 graded = mix(vec3(luma), col.rgb, sat);

          // 圆形中央温和暖光聚光（自然通透，不再是生硬横向亮带）
          float focalGlow = (1.0 - coc) * mix(0.07, 0.02, uInkMix);
          vec3 sunnyTint = vec3(1.03, 1.00, 0.94);
          vec3 silkTint = vec3(0.97, 0.93, 0.84);
          vec3 brightDay = graded * sunnyTint * (1.0 + focalGlow) + vec3(0.024, 0.019, 0.010);
          brightDay += max(0.0, luma - 0.72) * vec3(0.15, 0.12, 0.07);

          vec3 inkDay = mix(graded, graded * silkTint * (0.95 + 0.10 * paperMottle), 0.65) + vec3(0.020, 0.016, 0.009);
          vec3 dayGrade = mix(brightDay, inkDay, uInkMix);

          // 卷顶远景极轻柔暖雾烟岚（细雨呈烟雨青绿，黄昏呈落霞暖橘）
          float topMist = smoothstep(0.80 - uRainMix * 0.14, 1.0, vUv.y) * (mix(0.14, 0.34, uInkMix) + uRainMix * 0.22 + uDuskMix * 0.12);
          vec3 mistColor = mix(vec3(0.95, 0.91, 0.82), vec3(0.84, 0.89, 0.86), uRainMix);
          mistColor = mix(mistColor, vec3(0.96, 0.68, 0.44), uDuskMix);
          dayGrade = mix(dayGrade, mistColor, topMist);
          // 残阳黄昏暖金橘色调 + 细雨微青色调
          vec3 duskTint = vec3(1.10, 0.93, 0.78);
          dayGrade = mix(dayGrade, dayGrade * duskTint + max(0.0, luma - 0.62) * vec3(0.16, 0.08, 0.02), uDuskMix * 0.78);
          dayGrade = mix(dayGrade, dayGrade * vec3(0.93, 0.97, 0.99), uRainMix * 0.62);

          // 夜市青墨月色 + 暖橙灯火泛光
          vec3 nightGrade = mix(vec3(luma), col.rgb, mix(1.05, 0.68, uInkMix)) * vec3(0.92, 0.97, 1.10);
          nightGrade += max(0.0, luma - 0.50) * vec3(0.48, 0.28, 0.09);

          col.rgb = mix(dayGrade, nightGrade, uNightMix);

          // 极轻盈纸纹微粒（仅在焦内细腻呈现，避免焦外颗粒感！）
          float grain = ((silkWeave - 0.5) * 0.007 + (paperMottle - 0.5) * 0.010) * (1.0 - coc * 0.8);
          col.rgb += grain * mix(1.0, 0.45, uNightMix);

          // 柔和圆形边缘微距暗角
          vec2 centered = (vUv - 0.5) * vec2(1.06, 1.02);
          float vig = dot(centered, centered);
          float vigAmt = mix(0.11, 0.34, uNightMix);
          vec3 vigColor = mix(vec3(0.88, 0.79, 0.64), vec3(0.08, 0.12, 0.18), uNightMix);
          col.rgb = mix(col.rgb, col.rgb * vigColor, smoothstep(0.28, 0.92, vig) * vigAmt);

          gl_FragColor = vec4(col.rgb, 1.0);
        }
      `,
      depthTest: false,
      depthWrite: false,
    });

    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.postMaterial);
    this.postScene.add(quad);
  }

  registerGlowMaterials(mats) {
    if (!mats) return;
    for (const m of mats) {
      if (m && !this.glowMaterials.includes(m)) {
        this.glowMaterials.push(m);
      }
    }
  }

  registerLanternLight(light, maxIntensity = 2.4) {
    light.intensity = 0;
    this.lanternLights.push({ light, maxIntensity, phase: Math.random() * Math.PI * 2 });
  }

  setNightMode(isNight) {
    this.setTimeMode(isNight ? 'night' : 'day');
  }

  setTimeMode(mode) {
    this.timeMode = mode;
    this.targetTimePhase = mode === 'night' ? 2 : mode === 'dusk' ? 1 : 0;
    this.targetNight = mode === 'night' ? 1 : 0;
    return this.timeMode;
  }

  cycleTimeMode() {
    const order = ['day', 'dusk', 'night'];
    const next = order[(order.indexOf(this.timeMode) + 1) % order.length];
    return this.setTimeMode(next);
  }

  toggleNightMode() {
    const next = this.cycleTimeMode();
    return next === 'night';
  }

  toggleInkStyle() {
    this.inkStyle = this.inkStyle > 0.5 ? 0 : 1;
    return this.inkStyle > 0.5;
  }

  isNightMode() {
    return this.targetNight > 0.5;
  }

  /**
   * 阶段 3 特色文化交互：一键导出带古绢装裱、竖排题跋与朱砂印章的当前画卷明信片 PNG
   */
  exportScrollPostcard({ sectionName = '汴河虹桥', sealCount = 0, totalSeals = 12 } = {}) {
    this.render();
    const src = this.canvas;
    const padX = 76;
    const padY = 64;
    const out = document.createElement('canvas');
    out.width = src.width + padX * 2;
    out.height = src.height + padY * 2;
    const ctx = out.getContext('2d');

    // 古绢装裱外框
    ctx.fillStyle = '#E8DCC0';
    ctx.fillRect(0, 0, out.width, out.height);
    ctx.strokeStyle = '#9D8660';
    ctx.lineWidth = 4;
    ctx.strokeRect(18, 18, out.width - 36, out.height - 36);
    ctx.strokeStyle = 'rgba(110, 92, 66, 0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(26, 26, out.width - 52, out.height - 52);

    // 嵌入手卷实时画面
    ctx.drawImage(src, padX, padY);
    ctx.strokeStyle = '#6E5A40';
    ctx.lineWidth = 2;
    ctx.strokeRect(padX - 1, padY - 1, src.width + 2, src.height + 2);

    // 右侧宣纸落款题跋 + 朱砂印章
    ctx.fillStyle = '#382E25';
    ctx.font = 'bold 24px "Songti SC", "STSong", serif';
    ctx.textAlign = 'center';
    const titleChars = `清明纸卷·${sectionName}`;
    for (let i = 0; i < titleChars.length; i++) {
      ctx.fillText(titleChars[i], out.width - padX * 0.5, padY + 34 + i * 30);
    }

    // 底部印章进度落款
    ctx.font = '16px "Songti SC", "STSong", serif';
    ctx.fillStyle = '#6E5D48';
    ctx.textAlign = 'left';
    ctx.fillText(`《清明上河图》立体纸艺长卷 · 已拓朱砂印 ${sealCount} / ${totalSeals}`, padX, out.height - 24);

    // 朱砂方印
    const sx = out.width - padX * 0.5 - 20;
    const sy = out.height - padY - 46;
    ctx.fillStyle = '#B93E28';
    ctx.fillRect(sx, sy, 40, 40);
    ctx.strokeStyle = 'rgba(250, 240, 220, 0.65)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(sx + 2, sy + 2, 36, 36);
    ctx.fillStyle = '#FAF2DF';
    ctx.font = 'bold 14px serif';
    ctx.textAlign = 'center';
    ctx.fillText('清明', sx + 20, sy + 16);
    ctx.fillText('留影', sx + 20, sy + 33);

    const link = document.createElement('a');
    link.download = `清明纸卷-${sectionName}.png`;
    link.href = out.toDataURL('image/png');
    link.click();
  }

  update(dt, elapsed, focusPos) {
    const step = Math.min(dt, 0.05);

    // 三时辰平滑过渡：0 = 白昼, 1 = 汴京残阳黄昏, 2 = 汴京夜市
    const phaseDiff = this.targetTimePhase - this.timePhase;
    if (Math.abs(phaseDiff) > 0.0005) {
      this.timePhase += phaseDiff * Math.min(1, step * 3.2);
    } else {
      this.timePhase = this.targetTimePhase;
    }

    // 计算白昼→黄昏（0..1）与黄昏→夜市（1..2）权重
    const inNightHalf = this.timePhase > 1.0;
    const segT = inNightHalf ? this.timePhase - 1.0 : this.timePhase;
    this.duskMix = inNightHalf ? Math.max(0, 1 - segT) : this.timePhase;
    this.nightMix = inNightHalf ? segT : 0;

    // 水墨强度平滑过渡
    const inkDiff = this.inkStyle - this.inkMix;
    if (Math.abs(inkDiff) > 0.0005) {
      this.inkMix += inkDiff * Math.min(1, step * 4.2);
    } else {
      this.inkMix = this.inkStyle;
    }

    const day = LIGHTING_PRESETS.day;
    const dusk = LIGHTING_PRESETS.dusk;
    const night = LIGHTING_PRESETS.night;
    const fromP = inNightHalf ? dusk : day;
    const toP = inNightHalf ? night : dusk;
    const toBg = inNightHalf ? this._nightBg : this._duskBg;
    const toFog = inNightHalf ? this._nightFog : this._duskFog;
    const toSun = inNightHalf ? this._nightSun : this._duskSun;
    const toFill = inNightHalf ? this._nightFill : this._duskFill;
    const toHemiSky = inNightHalf ? this._nightHemiSky : this._duskHemiSky;
    const toHemiGnd = inNightHalf ? this._nightHemiGnd : this._duskHemiGnd;
    const toAmb = inNightHalf ? this._nightAmbient : this._duskAmbient;

    this.scene.background.setHex(fromP.bg).lerp(toBg, segT);
    this.scene.fog.color.setHex(fromP.fogColor).lerp(toFog, segT);
    this.scene.fog.near = THREE.MathUtils.lerp(fromP.fogNear, toP.fogNear, segT);
    this.scene.fog.far = THREE.MathUtils.lerp(fromP.fogFar, toP.fogFar, segT);

    this.sunLight.color.setHex(fromP.sunColor).lerp(toSun, segT);
    this.sunLight.intensity = THREE.MathUtils.lerp(fromP.sunIntensity, toP.sunIntensity, segT);

    this.fillLight.color.setHex(fromP.fillColor).lerp(toFill, segT);
    this.fillLight.intensity = THREE.MathUtils.lerp(fromP.fillIntensity, toP.fillIntensity, segT);

    this.hemiLight.color.setHex(fromP.hemiSky).lerp(toHemiSky, segT);
    this.hemiLight.groundColor.setHex(fromP.hemiGround).lerp(toHemiGnd, segT);
    this.hemiLight.intensity = THREE.MathUtils.lerp(fromP.hemiIntensity, toP.hemiIntensity, segT);
    this.ambientLight.color.setHex(fromP.ambientColor).lerp(toAmb, segT);
    this.ambientLight.intensity = THREE.MathUtils.lerp(fromP.ambientIntensity, toP.ambientIntensity, segT);

    const sunOffX = THREE.MathUtils.lerp(fromP.sunPos[0], toP.sunPos[0], segT);
    const sunOffY = THREE.MathUtils.lerp(fromP.sunPos[1], toP.sunPos[1], segT);
    const sunOffZ = THREE.MathUtils.lerp(fromP.sunPos[2], toP.sunPos[2], segT);
    this.sunLight.target.position.set(focusPos.x, 0, focusPos.z);
    this.sunLight.position.set(focusPos.x + sunOffX, sunOffY, focusPos.z + sunOffZ);

    // 黄昏时灯笼先微微亮起（0.42），入夜后华灯璀璨（1.0）
    const glowLevel = Math.min(1, this.duskMix * 0.42 + this.nightMix * 1.0);
    this.glowLevel = glowLevel;
    for (let i = 0; i < this.glowMaterials.length; i++) {
      this.glowMaterials[i].emissiveIntensity = glowLevel * 1.8;
    }

    const tmpWorld = this._tmpWorld;
    for (let i = 0; i < this.lanternLights.length; i++) {
      const l = this.lanternLights[i];
      if (glowLevel <= 0.01) {
        l.light.intensity = 0;
        l.light.visible = false;
      } else {
        l.light.getWorldPosition(tmpWorld);
        const dist = Math.hypot(tmpWorld.x - focusPos.x, tmpWorld.z - focusPos.z);
        if (dist > 34) {
          l.light.intensity = 0;
          l.light.visible = false;
        } else {
          l.light.visible = true;
          const distFade = THREE.MathUtils.smoothstep(34 - dist, 0, 10);
          const flicker = 0.93 + 0.07 * Math.sin(elapsed * 4.5 + l.phase);
          l.light.intensity = glowLevel * distFade * l.maxIntensity * flicker;
        }
      }
    }

    this.postMaterial.uniforms.uNightMix.value = this.nightMix;
    this.postMaterial.uniforms.uDuskMix.value = this.duskMix;
    this.postMaterial.uniforms.uInkMix.value = this.inkMix;
    this.postMaterial.uniforms.uRainMix.value = this.rainMix || 0;
    this.postMaterial.uniforms.uTime.value = elapsed;
  }

  setRainMix(mix) {
    this.rainMix = mix;
  }

  render() {
    this.renderer.setRenderTarget(this.renderTarget);
    this.renderer.render(this.scene, this.camera);
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.postScene, this.postCamera);
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.dpr = Math.min(window.devicePixelRatio || 1, 1.25);

    this.camera.aspect = this.width / this.height;
    this.camera.updateProjectionMatrix();

    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, false);

    const rtW = Math.max(1, Math.floor(this.width * this.dpr));
    const rtH = Math.max(1, Math.floor(this.height * this.dpr));
    this.renderTarget.setSize(rtW, rtH);
    this.postMaterial.uniforms.uResolution.value.set(rtW, rtH);
  }
}
