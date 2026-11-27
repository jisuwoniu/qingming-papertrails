import * as THREE from 'three';
import { SONG_PALETTE, WORLD_CONFIG } from '../config/palette.js';

/**
 * Canvas 2D 程序化「宋代界画」与手作裁切贴图库（全面丰富版）
 * 涵盖：
 * - 明亮古绢长卷底图（青碧汴河、石砌驳岸、青石街市、草坡花径）
 * - 8 种形态与色相各异的宋画植物/山石（垂柳x2、桃花、杏花、古松、古槐、修竹、芦苇山石）
 * - 宋代市井车马道具（踏青软轿、独轮货车、运炭毛驴、茶桌、酒坛、神卦摊、牌坊、竹篱笆）
 * - 曲线折纸水浪纹、青石桥面纹理、远景青绿山水叠层
 */

const textureCache = new Map();

function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return c;
}

function finalizeTexture(canvas, { repeat = false, srgb = true } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.anisotropy = 8;
  if (repeat) {
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
  }
  tex.needsUpdate = true;
  return tex;
}

function paintSilkBase(ctx, w, h, baseColor = SONG_PALETTE.silkBase) {
  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, w, h);
  ctx.fillStyle = 'rgba(155, 134, 98, 0.04)';
  for (let y = 0; y < h; y += 3) ctx.fillRect(0, y, w, 1);
  for (let x = 0; x < w; x += 4) ctx.fillRect(x, 0, 1, h);
}

function drawVerticalText(ctx, text, cx, startY, stepY, font, fill = '#30261D') {
  ctx.save();
  ctx.font = font;
  ctx.fillStyle = fill;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < text.length; i++) {
    ctx.fillText(text[i], cx, startY + i * stepY);
  }
  ctx.restore();
}

/**
 * 1. 《清明上河图 · 完整三段长卷》4096x1024 手绘水彩纸艺底图（精准对标参考图 1 暖麦卡纸地面 + 参考图 2 剪纸白边翡翠水彩水面）
 */
export function createScrollGroundTexture(riverCenterFn, creekCenterFn = null) {
  const w = 4096;
  const h = 1024;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // 确定性伪随机，保证每次加载水彩纸肌理自然细腻
  let seed = 109823;
  const rand = () => {
    seed = (seed * 1664525 + 1013904223) >>> 0;
    return seed / 4294967296;
  };

  // 1. 暖麦金冷压水彩纸底色（参考图 1 标志性温润旧卡纸色调 #D1BD80）
  paintSilkBase(ctx, w, h, '#D1BD80');

  // 大面积柔和棉浆水彩晕染云斑（暖亮麦黄 + 柔赭纸影，营造真水彩纸起伏感）
  for (let i = 0; i < 240; i++) {
    const gx = rand() * w;
    const gy = rand() * h;
    const gr = 55 + rand() * 185;
    const grad = ctx.createRadialGradient(gx, gy, 6, gx, gy, gr);
    const kind = i % 3;
    if (kind === 0) {
      grad.addColorStop(0, 'rgba(232, 217, 162, 0.28)');
      grad.addColorStop(1, 'rgba(232, 217, 162, 0)');
    } else if (kind === 1) {
      grad.addColorStop(0, 'rgba(182, 154, 92, 0.22)');
      grad.addColorStop(1, 'rgba(182, 154, 92, 0)');
    } else {
      grad.addColorStop(0, 'rgba(158, 138, 84, 0.16)');
      grad.addColorStop(1, 'rgba(158, 138, 84, 0)');
    }
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(gx, gy, gr, 0, Math.PI * 2);
    ctx.fill();
  }

  // 细腻水彩纸纤维细纹（极淡斜向纤维划痕，复刻图 1 纸面触感）
  ctx.save();
  for (let i = 0; i < 420; i++) {
    const fx = rand() * w;
    const fy = rand() * h;
    const len = 10 + rand() * 34;
    const ang = (rand() - 0.5) * 1.6;
    ctx.strokeStyle = rand() > 0.5 ? 'rgba(248, 240, 212, 0.18)' : 'rgba(136, 114, 68, 0.12)';
    ctx.lineWidth = 0.8 + rand() * 0.7;
    ctx.beginPath();
    ctx.moveTo(fx, fy);
    ctx.lineTo(fx + Math.cos(ang) * len, fy + Math.sin(ang) * len);
    ctx.stroke();
  }
  ctx.restore();

  const minX = WORLD_CONFIG.scrollMinX;
  const maxX = WORLD_CONFIG.scrollMaxX;
  const minZ = WORLD_CONFIG.scrollMinZ;
  const maxZ = WORLD_CONFIG.scrollMaxZ;
  const toU = (wx) => ((wx - minX) / (maxX - minX)) * w;
  const toV = (wz) => ((wz - minZ) / (maxZ - minZ)) * h;

  // 2. 第一段：东郊暖绿水彩草坡与柔润麦田（+8 ~ +92）
  const eastGrad = ctx.createLinearGradient(toU(8), 0, toU(92), 0);
  eastGrad.addColorStop(0, 'rgba(166, 174, 112, 0.14)');
  eastGrad.addColorStop(0.5, 'rgba(156, 170, 108, 0.22)');
  eastGrad.addColorStop(1, 'rgba(182, 174, 110, 0.18)');
  ctx.fillStyle = eastGrad;
  ctx.fillRect(toU(8), 26, w - toU(8), h - 52);

  // 东郊金色麦田（柔和手绘水彩田埂，无生硬黑线）
  const fields = [
    [64, -15, 22, 10],
    [66, 6.5, 20, 9],
    [36, -15.5, 14, 7.5],
    [38, 8.5, 13, 7],
  ];
  fields.forEach(([fx, fz, fw, fd]) => {
    const x0 = toU(fx);
    const y0 = toV(fz);
    const pw = toU(fx + fw) - x0;
    const ph = toV(fz + fd) - y0;
    const fg = ctx.createLinearGradient(x0, y0, x0 + pw, y0 + ph);
    fg.addColorStop(0, 'rgba(218, 192, 116, 0.42)');
    fg.addColorStop(1, 'rgba(192, 168, 96, 0.36)');
    ctx.fillStyle = fg;
    ctx.fillRect(x0, y0, pw, ph);

    ctx.strokeStyle = 'rgba(146, 120, 72, 0.40)';
    ctx.lineWidth = 2.4;
    ctx.strokeRect(x0, y0, pw, ph);

    for (let ry = y0 + 10; ry < y0 + ph - 5; ry += 10) {
      ctx.strokeStyle = 'rgba(154, 128, 74, 0.28)';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.moveTo(x0 + 4, ry);
      for (let rx = x0 + 22; rx < x0 + pw - 4; rx += 24) {
        ctx.lineTo(rx, ry + (rand() - 0.5) * 3.0);
      }
      ctx.stroke();
    }
  });

  // 3. 第三段：西岸与汴京城内柔和暖石板坊市（-92 ~ -8，低对比融入纸艺底色）
  const westGrad = ctx.createLinearGradient(toU(-8), 0, toU(-92), 0);
  westGrad.addColorStop(0, 'rgba(210, 192, 146, 0.16)');
  westGrad.addColorStop(1, 'rgba(194, 180, 142, 0.28)');
  ctx.fillStyle = westGrad;
  ctx.fillRect(0, 26, toU(-8), h - 52);

  const stoneW = 28;
  const stoneH = 20;
  const cityStartU = 18;
  const cityEndU = toU(-10);
  for (let sy = 36; sy < h - 36; sy += stoneH) {
    const rowIdx = Math.floor(sy / stoneH);
    const stagger = (rowIdx % 2) * (stoneW * 0.5);
    for (let sx = cityStartU + stagger; sx < cityEndU; sx += stoneW) {
      const shade = rand();
      if (shade > 0.66) {
        ctx.fillStyle = 'rgba(246, 236, 206, 0.14)';
        ctx.fillRect(sx + 1, sy + 1, stoneW - 2, stoneH - 2);
      } else if (shade < 0.24) {
        ctx.fillStyle = 'rgba(148, 128, 92, 0.11)';
        ctx.fillRect(sx + 1, sy + 1, stoneW - 2, stoneH - 2);
      }
      ctx.strokeStyle = 'rgba(128, 110, 78, 0.14)';
      ctx.lineWidth = 0.85;
      ctx.strokeRect(sx, sy, stoneW, stoneH);
    }
  }

  // 4. 参考图 1 手绘毛边奶油土路（柔和有机水彩边缘 + 零星浅米碎石，彻底去掉生硬黑虚线车辙！）
  const roadZAtX = (wx) => {
    if (wx >= 56) return 1.8 + ((wx - 56) / 34) * 0.6;
    if (wx >= 8) return 0.4 + ((wx - 8) / 48) * 1.4;
    if (wx >= -8) return 0.4;
    if (wx >= -46) return 0.4 + ((-8 - wx) / 38) * 0.8;
    return 1.2;
  };

  // 先绘路缘极柔和的浅赭水彩过渡晕边
  ctx.save();
  for (let wx = -90; wx <= 90; wx += 0.45) {
    const px = toU(wx);
    const py = toV(roadZAtX(wx)) + (rand() - 0.5) * 7;
    const rad = 40 + Math.sin(wx * 0.42) * 5 + rand() * 8;
    ctx.fillStyle = 'rgba(196, 166, 108, 0.22)';
    ctx.beginPath();
    ctx.arc(px, py, rad, 0, Math.PI * 2);
    ctx.fill();
  }
  // 再绘主奶油暖沙土路（参考图 1 左侧的 #EED6A3 ~ #F4DFB4 手绘毛边质感！）
  for (let wx = -90; wx <= 90; wx += 0.38) {
    const px = toU(wx);
    const py = toV(roadZAtX(wx)) + (rand() - 0.5) * 6;
    const rx = 28 + rand() * 11;
    const ry = 32 + Math.sin(wx * 0.55) * 4 + rand() * 7;
    ctx.fillStyle = rand() > 0.45 ? 'rgba(239, 215, 163, 0.72)' : 'rgba(246, 226, 180, 0.68)';
    ctx.beginPath();
    ctx.ellipse(px, py, rx, ry, (rand() - 0.5) * 0.4, 0, Math.PI * 2);
    ctx.fill();
  }
  // 城内南北向毛边暖沙支街
  [-21.8, -62.5, -76.5].forEach((sx) => {
    for (let wz = -15.5; wz <= 15.5; wz += 0.42) {
      const px = toU(sx) + (rand() - 0.5) * 6;
      const py = toV(wz);
      const rad = (sx === -62.5 ? 28 : 22) + rand() * 6;
      ctx.fillStyle = 'rgba(241, 219, 170, 0.65)';
      ctx.beginPath();
      ctx.arc(px, py, rad, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  // 东岸码头暖沙小径
  for (let t = 0; t <= 1; t += 0.03) {
    const wx = 13.5 - t * 4.3;
    const wz = 1.2 - t * 8.4;
    ctx.fillStyle = 'rgba(238, 213, 162, 0.65)';
    ctx.beginPath();
    ctx.arc(toU(wx) + (rand() - 0.5) * 4, toV(wz) + (rand() - 0.5) * 4, 16 + rand() * 5, 0, Math.PI * 2);
    ctx.fill();
  }

  // 孙羊正店暖青石同心圆广场
  const plX = toU(-62.5);
  const plY = toV(1.2);
  ctx.fillStyle = 'rgba(242, 224, 182, 0.85)';
  ctx.beginPath();
  ctx.arc(plX, plY, 72, 0, Math.PI * 2);
  ctx.fill();
  [28, 52, 70].forEach((rad) => {
    ctx.strokeStyle = 'rgba(148, 126, 86, 0.30)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.arc(plX, plY, rad, 0, Math.PI * 2);
    ctx.stroke();
  });

  // 路缘与路面零星散落的浅米白小碎石（参考图 1 路边精致亮点）
  for (let i = 0; i < 260; i++) {
    const wx = -88 + rand() * 176;
    if (Math.abs(wx) < 8.2) continue;
    const zc = roadZAtX(wx);
    const side = (rand() > 0.5 ? 1 : -1) * (1.2 + rand() * 1.4);
    const px = toU(wx);
    const py = toV(zc + side);
    ctx.fillStyle = rand() > 0.35 ? 'rgba(250, 244, 224, 0.68)' : 'rgba(180, 152, 102, 0.38)';
    ctx.beginPath();
    ctx.ellipse(px, py, 2.2 + rand() * 2.0, 1.3 + rand() * 1.2, rand() * Math.PI, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // 参考图 1 同款：草地与河岸散落清淡柔和的三叶小草芽（V/W 笔触）与精致小白花！
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < 360; i++) {
    const wx = -88 + rand() * 176;
    const wz = -17 + rand() * 34;
    if (Math.abs(wx) < 8.4 || Math.abs(wx - 56) < 3.4) continue;
    if (Math.abs(wz - roadZAtX(wx)) < 2.2) continue;
    const gx = toU(wx);
    const gy = toV(wz);

    if (i % 15 === 0) {
      // 参考图 1 右上角同款精致小白花（5 瓣暖白 + 金黄花蕊）
      ctx.fillStyle = 'rgba(252, 248, 236, 0.85)';
      for (let p = 0; p < 5; p++) {
        const a = (p / 5) * Math.PI * 2;
        ctx.beginPath();
        ctx.arc(gx + Math.cos(a) * 3.0, gy + Math.sin(a) * 3.0, 2.0, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#E5B44B';
      ctx.beginPath();
      ctx.arc(gx, gy, 1.8, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // 参考图 1 同款极柔和半透明橄榄绿三叶草芽
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(122, 142, 82, 0.34)' : 'rgba(142, 156, 94, 0.28)';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx - 5, gy - 9);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 0.5, gy - 11);
      ctx.moveTo(gx, gy);
      ctx.lineTo(gx + 5.5, gy - 8.5);
      ctx.stroke();
    }
  }
  ctx.restore();

  // 5. 参考图 2 立体书「乳白剪纸厚边 + 翡翠青碧水彩水面 + 顺流乳白水丝 + 橙黄落花/锦鲤」
  const drawWatercolorRiver = (centerFn, halfW, isMain) => {
    const steps = 84;
    const leftEdge = [];
    const rightEdge = [];
    for (let i = 0; i <= steps; i++) {
      const wz = minZ + (i / steps) * (maxZ - minZ);
      const cx = centerFn(wz);
      leftEdge.push([toU(cx - halfW), toV(wz)]);
      rightEdge.push([toU(cx + halfW), toV(wz)]);
    }

    const traceRiverPoly = (expand = 0) => {
      ctx.beginPath();
      leftEdge.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x - expand, y) : ctx.lineTo(x - expand, y)));
      for (let i = rightEdge.length - 1; i >= 0; i--) ctx.lineTo(rightEdge[i][0] + expand, rightEdge[i][1]);
      ctx.closePath();
    };

    ctx.save();
    // 5.1 陆地外缘淡淡的浅褐收口阴影（凸显剪纸卡纸厚度）
    traceRiverPoly(6);
    ctx.strokeStyle = 'rgba(130, 108, 72, 0.38)';
    ctx.lineWidth = 10;
    ctx.stroke();

    // 5.2 立体书剪纸陆地乳白裁切厚边（参考图 2 河岸最惊艳的纸艺白边！）
    traceRiverPoly(2);
    ctx.strokeStyle = '#F5EFE2';
    ctx.lineWidth = isMain ? 11 : 9;
    ctx.lineJoin = 'round';
    ctx.stroke();

    // 5.3 翡翠青碧水彩主体（边缘清浅薄荷青 -> 中泓浓郁松石翡翠绿）
    traceRiverPoly(0);
    const cxMid = centerFn(0);
    const riverGrad = ctx.createLinearGradient(toU(cxMid - halfW), 0, toU(cxMid + halfW), 0);
    riverGrad.addColorStop(0.0, '#80C4B4');
    riverGrad.addColorStop(0.14, '#56A99D');
    riverGrad.addColorStop(0.36, '#358E87');
    riverGrad.addColorStop(0.50, isMain ? '#297D78' : '#358E88');
    riverGrad.addColorStop(0.64, '#358E87');
    riverGrad.addColorStop(0.86, '#56A99D');
    riverGrad.addColorStop(1.0, '#80C4B4');
    ctx.fillStyle = riverGrad;
    ctx.fill();

    // 裁剪在河道内绘制丰富的水彩云状晕染、顺流乳白水丝与温暖橙黄点缀！
    ctx.clip();

    // 紧贴白纸岸边落入水面的柔和卡纸立体投影（增强纸层浮雕深度！）
    ctx.strokeStyle = 'rgba(20, 68, 66, 0.34)';
    ctx.lineWidth = 14;
    ctx.beginPath();
    leftEdge.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x + 4, y) : ctx.lineTo(x + 4, y)));
    ctx.stroke();
    ctx.beginPath();
    rightEdge.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x - 4, y) : ctx.lineTo(x - 4, y)));
    ctx.stroke();

    // 水彩晕染斑驳（浅薄荷水晕与深碧水底暗斑交错）
    const blobCount = isMain ? 110 : 52;
    for (let i = 0; i < blobCount; i++) {
      const wz = minZ + rand() * (maxZ - minZ);
      const cx = toU(centerFn(wz) + (rand() - 0.5) * halfW * 1.8);
      const cy = toV(wz);
      const rx = (isMain ? 24 : 12) + rand() * (isMain ? 48 : 22);
      const ry = 32 + rand() * 88;
      const g = ctx.createRadialGradient(cx, cy, 4, cx, cy, Math.max(rx, ry));
      if (i % 2 === 0) {
        g.addColorStop(0, 'rgba(138, 206, 192, 0.24)');
        g.addColorStop(1, 'rgba(138, 206, 192, 0)');
      } else {
        g.addColorStop(0, 'rgba(22, 88, 86, 0.24)');
        g.addColorStop(1, 'rgba(22, 88, 86, 0)');
      }
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 顺流而下的浅碧水带与纤细乳白水流高光丝（复刻图 2 标志性水彩水丝！）
    ctx.lineCap = 'round';
    const streamLines = isMain ? 46 : 20;
    for (let i = 0; i < streamLines; i++) {
      const laneRatio = (rand() - 0.5) * 1.78;
      const zStart = minZ + rand() * (maxZ - minZ - 4);
      const zLen = 2.6 + rand() * 5.8;
      const isHighlight = i % 2 === 0;
      ctx.strokeStyle = isHighlight
        ? `rgba(232, 245, 238, ${0.26 + rand() * 0.28})`
        : `rgba(20, 74, 72, ${0.18 + rand() * 0.16})`;
      ctx.lineWidth = isHighlight ? 1.4 + rand() * 1.8 : 2.2 + rand() * 2.2;
      ctx.beginPath();
      for (let k = 0; k <= 10; k++) {
        const wz = zStart + (k / 10) * zLen;
        const px = toU(centerFn(wz) + laneRatio * halfW);
        const py = toV(wz);
        if (k === 0) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      ctx.stroke();
    }

    // 参考图 2 灵动点睛：顺流零星飘浮的温暖橙黄花瓣 / 小锦鲤色点
    const dotCount = isMain ? 28 : 12;
    for (let i = 0; i < dotCount; i++) {
      const wz = minZ + 2 + rand() * (maxZ - minZ - 4);
      const lane = (rand() - 0.5) * halfW * 1.45;
      const dx = toU(centerFn(wz) + lane);
      const dy = toV(wz);
      ctx.fillStyle = rand() > 0.4 ? 'rgba(232, 152, 68, 0.82)' : 'rgba(242, 182, 86, 0.78)';
      ctx.beginPath();
      ctx.ellipse(dx, dy, 4.2 + rand() * 2.4, 2.8 + rand() * 1.6, rand() * Math.PI, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();

    // 河岸剪纸白边最外缘极细的纸片收口描线（让白边锐利精致）
    ctx.strokeStyle = 'rgba(132, 114, 82, 0.34)';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    leftEdge.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x - 6, y) : ctx.lineTo(x - 6, y)));
    ctx.stroke();
    ctx.beginPath();
    rightEdge.forEach(([x, y], i) => (i === 0 ? ctx.moveTo(x + 6, y) : ctx.lineTo(x + 6, y)));
    ctx.stroke();
  };

  drawWatercolorRiver(riverCenterFn, WORLD_CONFIG.riverHalfWidth, true);
  if (creekCenterFn) {
    drawWatercolorRiver(creekCenterFn, WORLD_CONFIG.creekHalfWidth, false);
  }

  // 东岸木栈码头绘制（带旧木年轮与钉眼）
  const dockX = toU(riverCenterFn(-7.2) + WORLD_CONFIG.riverHalfWidth);
  ctx.fillStyle = '#C79B68';
  ctx.strokeStyle = '#5C3D22';
  ctx.lineWidth = 2;
  ctx.fillRect(dockX - 24, toV(-9.4), 56, toV(-4.8) - toV(-9.4));
  ctx.strokeRect(dockX - 24, toV(-9.4), 56, toV(-4.8) - toV(-9.4));
  for (let py = toV(-9.2); py < toV(-4.9); py += 9) {
    ctx.beginPath();
    ctx.moveTo(dockX - 24, py);
    ctx.lineTo(dockX + 32, py);
    ctx.stroke();
  }

  // 上下古绢装裱绫边与双细墨界线
  ctx.fillStyle = '#C9B585';
  ctx.fillRect(0, 0, w, 26);
  ctx.fillRect(0, h - 26, w, 26);
  ctx.strokeStyle = '#7E6A4B';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(0, 27); ctx.lineTo(w, 27);
  ctx.moveTo(0, h - 27); ctx.lineTo(w, h - 27);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(92, 76, 54, 0.45)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 32); ctx.lineTo(w, 32);
  ctx.moveTo(0, h - 32); ctx.lineTo(w, h - 32);
  ctx.stroke();

  // 卷首（右）与卷尾（左）朱砂篆刻印
  [
    { x: w - 92, top: '清明', bot: '纸卷' },
    { x: 56, top: '东京', bot: '梦华' },
  ].forEach((s) => {
    ctx.fillStyle = 'rgba(186, 62, 42, 0.78)';
    ctx.fillRect(s.x, 46, 38, 38);
    ctx.strokeStyle = 'rgba(248, 238, 214, 0.55)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(s.x + 2, 48, 34, 34);
    ctx.fillStyle = '#FAF3E2';
    ctx.font = 'bold 14px serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(s.top, s.x + 19, 58);
    ctx.fillText(s.bot, s.x + 19, 74);
  });

  return finalizeTexture(canvas);
}

/**
 * 1B. 宋代汴京城墙砖石纹理（夯土底 + 错缝大青砖 + 岁月苔痕）
 */
export function createCityWallTexture() {
  const key = 'song_city_wall_brick';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 256;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  paintSilkBase(ctx, w, h, '#B2A998');

  // 底部岁月苔色微染
  const g = ctx.createLinearGradient(0, h * 0.6, 0, h);
  g.addColorStop(0, 'rgba(116, 128, 108, 0)');
  g.addColorStop(1, 'rgba(104, 118, 98, 0.24)');
  ctx.fillStyle = g;
  ctx.fillRect(0, h * 0.6, w, h * 0.4);

  // 宋代大城砖错缝勾勒
  const rowH = 24;
  const colW = 48;
  ctx.strokeStyle = 'rgba(82, 74, 62, 0.42)';
  ctx.lineWidth = 2;
  for (let r = 0; r < h / rowH; r++) {
    const y = r * rowH;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();

    const offset = (r % 2) * (colW * 0.5);
    for (let x = offset; x < w; x += colW) {
      if ((r + Math.floor(x / colW)) % 3 === 0) {
        ctx.fillStyle = 'rgba(136, 128, 114, 0.24)';
        ctx.fillRect(x + 1, y + 1, colW - 2, rowH - 2);
      }
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + rowH);
      ctx.stroke();
    }
  }

  const tex = finalizeTexture(canvas, { repeat: true });
  tex.repeat.set(2, 1.5);
  textureCache.set(key, tex);
  return tex;
}

/**
 * 2. 宋代界画建筑立面（温润粉墙 + 暖木梁柱 + 夜间灯火 EmissiveMap）
 */
export function createHouseFacadeTexture({
  variant = 'tavern',
  plaque = '十千脚店',
  stories = 1,
} = {}) {
  const key = `facade_v2_${variant}_${plaque}_${stories}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 512;
  const h = stories >= 2 ? 512 : 320;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  const eCanvas = makeCanvas(w, h);
  const eCtx = eCanvas.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  const wallColors = {
    tavern: '#F5EFE0',
    teahouse: '#F7F3E6',
    shop: '#F2E9D4',
    cottage: '#E8D7B4',
  };
  paintSilkBase(ctx, w, h, wallColors[variant] || '#F4ECDA');

  // 淡青砖墙裙
  ctx.fillStyle = '#8FA0A4';
  ctx.fillRect(0, h - 46, w, 46);
  ctx.strokeStyle = '#534A40';
  ctx.lineWidth = 2.5;
  ctx.strokeRect(2, h - 46, w - 4, 44);

  // 暖木柱梁（不发黑，呈现温润杉木/朱漆木）
  const woodColor = variant === 'tavern' ? '#924D36' : '#966A45';
  const beamH = 22;
  ctx.fillStyle = woodColor;
  const cols = [14, w * 0.28, w * 0.72, w - 14];
  cols.forEach((cx) => {
    ctx.fillRect(cx - 10, 0, 20, h);
    ctx.strokeStyle = '#4B3729';
    ctx.lineWidth = 1.8;
    ctx.strokeRect(cx - 10, 0, 20, h);
  });

  const floorHeight = h / stories;
  for (let s = 0; s < stories; s++) {
    const topY = s * floorHeight;
    ctx.fillStyle = woodColor;
    ctx.fillRect(0, topY, w, beamH);
    ctx.fillStyle = '#6C4930';
    for (let dx = 36; dx < w - 30; dx += 44) {
      ctx.fillRect(dx, topY + beamH, 16, 12);
    }
  }

  const drawLatticeWindow = (x, y, ww, wh) => {
    ctx.fillStyle = '#F7ECCF';
    ctx.fillRect(x, y, ww, wh);
    eCtx.fillStyle = '#FFD480';
    eCtx.fillRect(x + 4, y + 4, ww - 8, wh - 8);

    ctx.strokeStyle = '#6B4830';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(x, y, ww, wh);
    ctx.lineWidth = 1.8;
    const vCount = Math.max(3, Math.floor(ww / 22));
    for (let i = 1; i < vCount; i++) {
      const lx = x + (ww / vCount) * i;
      ctx.beginPath();
      ctx.moveTo(lx, y);
      ctx.lineTo(lx, y + wh);
      ctx.stroke();
      eCtx.fillStyle = '#2B180A';
      eCtx.fillRect(lx - 1.5, y, 3, wh);
    }
    for (let j = 1; j <= 2; j++) {
      const ly = y + (wh / 3) * j;
      ctx.beginPath();
      ctx.moveTo(x, ly);
      ctx.lineTo(x + ww, ly);
      ctx.stroke();
      eCtx.fillStyle = '#2B180A';
      eCtx.fillRect(x, ly - 1.5, ww, 3);
    }
  };

  const groundTop = (stories - 1) * floorHeight;
  const doorW = 148;
  const doorH = floorHeight - 72;
  const doorX = (w - doorW) * 0.5;
  const doorY = h - doorH - 10;

  ctx.fillStyle = '#533E30';
  ctx.fillRect(doorX, doorY, doorW, doorH);
  eCtx.fillStyle = '#F0A84E';
  eCtx.fillRect(doorX + 12, doorY + 24, doorW - 24, doorH - 30);

  const curtainColor = variant === 'teahouse' ? '#6D9282' : '#56788C';
  ctx.fillStyle = curtainColor;
  ctx.fillRect(doorX + 8, doorY + 4, doorW - 16, 52);
  ctx.strokeStyle = '#3B322A';
  ctx.lineWidth = 2;
  ctx.strokeRect(doorX + 8, doorY + 4, doorW - 16, 52);
  ctx.beginPath();
  ctx.moveTo(doorX + doorW * 0.5, doorY + 18);
  ctx.lineTo(doorX + doorW * 0.5, doorY + 56);
  ctx.stroke();

  drawLatticeWindow(38, groundTop + 76, 92, 98);
  drawLatticeWindow(w - 130, groundTop + 76, 92, 98);

  if (stories >= 2) {
    drawLatticeWindow(42, 62, 118, 116);
    drawLatticeWindow(190, 62, 132, 116);
    drawLatticeWindow(352, 62, 118, 116);

    const railY = floorHeight - 54;
    ctx.fillStyle = '#B26046';
    ctx.fillRect(14, railY, w - 28, 10);
    ctx.fillRect(14, railY + 34, w - 28, 10);
    for (let rx = 28; rx < w - 24; rx += 28) ctx.fillRect(rx, railY, 6, 44);
  }

  if (plaque) {
    const pw = 178;
    const ph = 44;
    const px = (w - pw) * 0.5;
    const py = groundTop + 26;
    ctx.fillStyle = variant === 'tavern' ? '#B84D38' : '#3E5358';
    ctx.fillRect(px, py, pw, ph);
    ctx.strokeStyle = '#E6C274';
    ctx.lineWidth = 3.5;
    ctx.strokeRect(px + 3, py + 3, pw - 6, ph - 6);

    ctx.fillStyle = '#FBF0CC';
    ctx.font = 'bold 26px "Songti SC", "STSong", "Noto Serif SC", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(plaque, w * 0.5, py + ph * 0.52);
  }

  ctx.strokeStyle = 'rgba(64, 56, 46, 0.42)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const result = {
    map: finalizeTexture(canvas),
    emissiveMap: finalizeTexture(eCanvas, { srgb: false }),
  };
  textureCache.set(key, result);
  return result;
}

/**
 * 3. 山墙侧墙纹理
 */
export function createHouseSideTexture(isWarm = false) {
  const key = `side_v2_${isWarm}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 256;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  paintSilkBase(ctx, w, h, isWarm ? '#EADAB8' : '#F4ECE0');

  ctx.fillStyle = '#92A0A2';
  ctx.fillRect(0, h - 40, w, 40);

  ctx.fillStyle = '#8F6441';
  ctx.fillRect(0, 0, 14, h);
  ctx.fillRect(w - 14, 0, 14, h);
  ctx.fillRect(0, 0, w, 16);

  ctx.fillStyle = '#E8D9B6';
  ctx.fillRect(w * 0.36, 72, w * 0.28, 54);
  ctx.strokeStyle = '#6B4830';
  ctx.lineWidth = 3;
  ctx.strokeRect(w * 0.36, 72, w * 0.28, 54);

  ctx.strokeStyle = 'rgba(64,56,46,0.38)';
  ctx.lineWidth = 4;
  ctx.strokeRect(2, 2, w - 4, h - 4);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}


/**
 * 4. 写实宋代阴阳筒瓦 / 青灰瓦 / 茅草捆扎屋顶纹理（512x512，带瓦当滴水与岁月苔痕）
 */
export function createRoofTileTexture(style = 'tile') {
  const key = `roof_v3_${style}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 512;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');

  // 确定性随机，保证每片瓦/草束都有自然老化色差
  let s = style === 'dark' ? 419 : style === 'thatch' ? 733 : 197;
  const rnd = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  if (style === 'thatch') {
    paintSilkBase(ctx, w, h, '#CBB078');
    // 多层交错铺叠的农舍干茅草层（5 层叠压）
    const layers = 6;
    const layerH = h / layers;
    for (let ly = 0; ly < layers; ly++) {
      const y0 = ly * layerH;
      const g = ctx.createLinearGradient(0, y0, 0, y0 + layerH);
      g.addColorStop(0, 'rgba(92, 68, 36, 0.34)');
      g.addColorStop(0.22, 'rgba(218, 192, 134, 0.28)');
      g.addColorStop(0.85, 'rgba(186, 156, 98, 0.20)');
      g.addColorStop(1, 'rgba(74, 52, 26, 0.44)');
      ctx.fillStyle = g;
      ctx.fillRect(0, y0, w, layerH);

      // 密实草秆纹理
      for (let x = 0; x < w; x += 3) {
        const tone = rnd();
        ctx.strokeStyle =
          tone > 0.6
            ? 'rgba(236, 214, 158, 0.55)'
            : tone < 0.3
            ? 'rgba(110, 82, 42, 0.52)'
            : 'rgba(166, 134, 78, 0.44)';
        ctx.lineWidth = 1.2 + rnd() * 1.1;
        ctx.beginPath();
        ctx.moveTo(x + (rnd() - 0.5) * 2, y0 - 4);
        ctx.lineTo(x + (rnd() - 0.5) * 5, y0 + layerH + 3);
        ctx.stroke();
      }
      // 压草横竹篾绳
      ctx.strokeStyle = 'rgba(84, 58, 28, 0.52)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(0, y0 + layerH * 0.72);
      ctx.lineTo(w, y0 + layerH * 0.72);
      ctx.stroke();
    }
  } else {
    // 写实宋代青灰筒瓦 / 板瓦阴阳合瓦
    const isDark = style === 'dark';
    const baseHex = isDark ? '#546874' : '#6F8691';
    paintSilkBase(ctx, w, h, baseHex);

    const colW = 32; // 每列筒瓦宽 32px（共 16 列，清晰逼真）
    const rowH = 32; // 每排瓦片叠压高 32px

    // 先铺底排板瓦瓦沟与每片瓦的细微老化色差
    for (let x = 0; x < w; x += colW) {
      // 瓦沟（板瓦凹槽）
      const troughGrad = ctx.createLinearGradient(x, 0, x + colW, 0);
      troughGrad.addColorStop(0.0, 'rgba(22, 30, 36, 0.52)');
      troughGrad.addColorStop(0.26, 'rgba(34, 44, 52, 0.24)');
      troughGrad.addColorStop(0.50, 'rgba(230, 238, 240, 0.10)');
      troughGrad.addColorStop(0.74, 'rgba(34, 44, 52, 0.22)');
      troughGrad.addColorStop(1.0, 'rgba(22, 30, 36, 0.52)');
      ctx.fillStyle = troughGrad;
      ctx.fillRect(x, 0, colW, h);

      // 逐排绘制叠压的板瓦阴影与岁月色斑
      for (let y = 0; y < h - 34; y += rowH) {
        const delta = (rnd() - 0.5) * 24;
        if (Math.abs(delta) > 4) {
          ctx.fillStyle =
            delta > 0
              ? `rgba(225, 232, 228, ${delta / 180})`
              : `rgba(26, 36, 42, ${-delta / 140})`;
          ctx.fillRect(x + 3, y + 2, colW - 6, rowH - 3);
        }
        // 瓦片下缘弧形叠压暗影
        ctx.strokeStyle = 'rgba(24, 34, 40, 0.55)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(x + 2, y + rowH - 2);
        ctx.quadraticCurveTo(x + colW * 0.5, y + rowH + 4, x + colW - 2, y + rowH - 2);
        ctx.stroke();

        // 瓦片上缘微亮反光
        ctx.strokeStyle = 'rgba(235, 242, 240, 0.20)';
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x + 4, y + 3);
        ctx.quadraticCurveTo(x + colW * 0.5, y + 7, x + colW - 4, y + 3);
        ctx.stroke();
      }
    }

    // 纵向凸起圆弧筒瓦脊（骑缝筒瓦，营造强烈 3D 瓦垄立体感！）
    for (let x = 0; x <= w; x += colW) {
      const ridgeW = 11;
      const rg = ctx.createLinearGradient(x - ridgeW * 0.5, 0, x + ridgeW * 0.5, 0);
      rg.addColorStop(0.0, 'rgba(20, 28, 34, 0.65)');
      rg.addColorStop(0.32, isDark ? '#788E9B' : '#96AEB8');
      rg.addColorStop(0.56, isDark ? '#607683' : '#7C94A0');
      rg.addColorStop(1.0, 'rgba(18, 26, 32, 0.62)');
      ctx.fillStyle = rg;
      ctx.fillRect(x - ridgeW * 0.5, 0, ridgeW, h - 18);

      // 筒瓦分段接缝
      ctx.strokeStyle = 'rgba(24, 32, 38, 0.52)';
      ctx.lineWidth = 1.6;
      for (let y = rowH * 0.5; y < h - 22; y += rowH) {
        ctx.beginPath();
        ctx.moveTo(x - ridgeW * 0.5, y);
        ctx.lineTo(x + ridgeW * 0.5, y + 2);
        ctx.stroke();
      }
    }

    // 轻微青苔点缀（古瓦雨痕）
    for (let m = 0; m < 45; m++) {
      ctx.fillStyle = `rgba(98, 122, 92, ${0.10 + rnd() * 0.14})`;
      ctx.beginPath();
      ctx.ellipse(rnd() * w, rnd() * (h - 40), 6 + rnd() * 14, 3 + rnd() * 6, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // 底部檐口：深青滴水瓦 + 圆形雕花莲花瓦当
    ctx.fillStyle = isDark ? '#3B4B55' : '#4E626E';
    ctx.fillRect(0, h - 24, w, 24);
    for (let x = 0; x < w; x += colW) {
      // 滴水尖角
      ctx.fillStyle = isDark ? '#465864' : '#5D7480';
      ctx.beginPath();
      ctx.moveTo(x + 6, h - 20);
      ctx.lineTo(x + colW * 0.5, h - 2);
      ctx.lineTo(x + colW - 6, h - 20);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = 'rgba(22, 30, 36, 0.6)';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      // 圆形瓦当（坐落筒瓦尽头）
      ctx.fillStyle = isDark ? '#7B909C' : '#94AAB4';
      ctx.beginPath();
      ctx.arc(x, h - 14, 7.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#26323A';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      ctx.fillStyle = '#E8DFCA';
      ctx.beginPath();
      ctx.arc(x, h - 14, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = finalizeTexture(canvas, { repeat: true });
  textureCache.set(key, tex);
  return tex;
}

/**
 * 5. 宋代「彩楼欢门」裁切立片
 */
export function createCailouTexture() {
  const key = 'cailou_arch_v2';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 384;
  const h = 384;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const drawStructure = (strokeWidth, colorOverride = null) => {
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    ctx.strokeStyle = colorOverride || '#9D5338';
    ctx.lineWidth = strokeWidth + 12;
    ctx.beginPath();
    ctx.moveTo(64, h - 10);
    ctx.lineTo(64, 54);
    ctx.moveTo(w - 64, h - 10);
    ctx.lineTo(w - 64, 54);
    ctx.moveTo(32, 118);
    ctx.lineTo(w - 32, 118);
    ctx.moveTo(46, 76);
    ctx.lineTo(w - 46, 76);
    ctx.moveTo(78, 42);
    ctx.lineTo(w - 78, 42);
    ctx.stroke();

    ctx.strokeStyle = colorOverride || '#CF654B';
    ctx.lineWidth = strokeWidth + 7;
    ctx.beginPath();
    ctx.moveTo(64, 152);
    ctx.lineTo(132, 118);
    ctx.moveTo(w - 64, 152);
    ctx.lineTo(w - 132, 118);
    ctx.stroke();

    if (!colorOverride) {
      ctx.fillStyle = '#CE6248';
      ctx.fillRect(76, 82, w - 152, 30);
      ctx.fillStyle = '#E5BA60';
      for (let x = 92; x < w - 92; x += 40) {
        ctx.beginPath();
        ctx.arc(x, 122, 12, 0, Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = '#B94934';
      ctx.fillRect(w * 0.5 - 52, 46, 104, 34);
      ctx.strokeStyle = '#F7DF9D';
      ctx.lineWidth = 3;
      ctx.strokeRect(w * 0.5 - 50, 48, 100, 30);
      ctx.fillStyle = '#FDF4D6';
      ctx.font = 'bold 20px "Songti SC", serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('新酒欢门', w * 0.5, 64);

      [64, w - 64].forEach((lx) => {
        ctx.fillStyle = '#D96449';
        ctx.beginPath();
        ctx.arc(lx, 146, 14, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#E8BE65';
        ctx.lineWidth = 2;
        ctx.stroke();
      });
    }
  };

  drawStructure(12, SONG_PALETTE.silkEdge);
  drawStructure(0, null);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}


/**
 * 6. 宋代酒旗 / 茶幌
 */
export function createBannerTexture(text = '新酒', bgColor = '#DFB158') {
  const key = `banner_v2_${text}_${bgColor}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 128;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  ctx.fillStyle = SONG_PALETTE.silkEdge;
  ctx.fillRect(10, 6, w - 20, h - 18);

  ctx.fillStyle = bgColor;
  ctx.fillRect(16, 12, w - 32, h - 38);

  ctx.beginPath();
  ctx.moveTo(16, h - 26);
  ctx.lineTo(36, h - 10);
  ctx.lineTo(64, h - 24);
  ctx.lineTo(92, h - 10);
  ctx.lineTo(w - 16, h - 26);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#4B3C2E';
  ctx.lineWidth = 2.6;
  ctx.strokeRect(22, 18, w - 44, h - 50);

  const stepY = text.length <= 2 ? 62 : 42;
  const startY = text.length <= 2 ? 84 : 62;
  drawVerticalText(
    ctx,
    text,
    w * 0.5,
    startY,
    stepY,
    `bold ${text.length <= 2 ? 42 : 30}px "Songti SC", "STSong", serif`,
    '#2E241C'
  );

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}


/**
 * 7. 8 种形态与色相各异的宋画立体纸艺植物与山石（彻底告别树木雷同！）
 * species:
 *  - 'willow_grace'     临水斜倚老柳（石绿+嫩黄柳幕）
 *  - 'willow_young'     亭亭嫩春柳（高挑鹅黄新枝）
 *  - 'peach_blossom'    清明灼灼桃花（粉霞点染，桃红柳绿）
 *  - 'apricot_blossom'  暖白春杏花树（曲枝云瓣）
 *  - 'pine_gnarled'     宋画盘曲古松（石青苍绿松云）
 *  - 'scholar_tree'     市井荫庇古槐（宽冠暖橄榄绿）
 *  - 'bamboo_grove'     茶坊翠竹丛（劲节青竹叶簇）
 *  - 'reeds_rock'       水岸太湖山石与芦苇花丛
 */
export function createTreeTexture(species = 'willow_grace') {
  const key = `botanical_${species}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 420;
  const h = 480;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const drawPass = (isOutline) => {
    const pad = isOutline ? 10 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (species === 'willow_grace') {
      // 临水斜倚老垂柳（双叉曲干 + 长垂柔条）
      ctx.strokeStyle = col('#7D5C40');
      ctx.lineWidth = 24 + pad * 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.44, h - 12);
      ctx.quadraticCurveTo(w * 0.48, h * 0.62, w * 0.60, h * 0.34);
      ctx.stroke();

      ctx.lineWidth = 14 + pad * 1.6;
      ctx.beginPath();
      ctx.moveTo(w * 0.50, h * 0.54);
      ctx.quadraticCurveTo(w * 0.34, h * 0.42, w * 0.24, h * 0.30);
      ctx.moveTo(w * 0.57, h * 0.40);
      ctx.quadraticCurveTo(w * 0.72, h * 0.30, w * 0.80, h * 0.24);
      ctx.stroke();

      const crowns = [
        [w * 0.58, h * 0.22, 98, 62, '#7FA274'],
        [w * 0.28, h * 0.30, 74, 50, '#96B476'],
        [w * 0.76, h * 0.27, 74, 52, '#698D6C'],
        [w * 0.44, h * 0.16, 72, 46, '#A9BE79'],
      ];
      crowns.forEach(([cx, cy, rx, ry, c]) => {
        ctx.fillStyle = col(c);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + pad, ry + pad, -0.1, 0, Math.PI * 2);
        ctx.fill();
      });

      // 丝绦垂柳幕
      for (let i = 0; i < 16; i++) {
        const t = i / 15;
        const sx = w * 0.15 + t * w * 0.72;
        const sy = h * 0.24 + Math.abs(t - 0.52) * 48;
        const len = 135 + Math.sin(i * 2.1) * 44;
        ctx.strokeStyle = col(i % 3 === 0 ? '#5C8166' : i % 3 === 1 ? '#87A874' : '#AFC27B');
        ctx.lineWidth = isOutline ? 13 : 4.2;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx + 16, sy + len * 0.52, sx + 8, sy + len);
        ctx.stroke();
      }
    } else if (species === 'willow_young') {
      // 亭亭鹅黄新柳（细长直干 + 轻盈伞状嫩柳冠）
      ctx.strokeStyle = col('#8B6B4A');
      ctx.lineWidth = 16 + pad * 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.52, h - 12);
      ctx.quadraticCurveTo(w * 0.49, h * 0.58, w * 0.46, h * 0.26);
      ctx.stroke();

      const crowns = [
        [w * 0.48, h * 0.20, 86, 56, '#A8BE73'],
        [w * 0.34, h * 0.27, 64, 44, '#92AE72'],
        [w * 0.64, h * 0.26, 66, 46, '#B8CA82'],
        [w * 0.48, h * 0.12, 58, 36, '#C3D18E'],
      ];
      crowns.forEach(([cx, cy, rx, ry, c]) => {
        ctx.fillStyle = col(c);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + pad, ry + pad, 0, 0, Math.PI * 2);
        ctx.fill();
      });

      for (let i = 0; i < 12; i++) {
        const t = i / 11;
        const sx = w * 0.24 + t * w * 0.52;
        const sy = h * 0.22 + Math.abs(t - 0.5) * 34;
        const len = 110 + Math.cos(i * 1.7) * 32;
        ctx.strokeStyle = col(i % 2 === 0 ? '#A4BC70' : '#7E9E70');
        ctx.lineWidth = isOutline ? 12 : 3.8;
        ctx.beginPath();
        ctx.moveTo(sx, sy);
        ctx.quadraticCurveTo(sx - 10, sy + len * 0.5, sx - 4, sy + len);
        ctx.stroke();
      }
    } else if (species === 'peach_blossom' || species === 'apricot_blossom') {
      // 清明桃花 / 春杏花树（曲折古枝 + 云霞花团）
      const isPeach = species === 'peach_blossom';
      const c1 = isPeach ? '#E59D8F' : '#F3E0C2';
      const c2 = isPeach ? '#F2C1B4' : '#FAF0DC';
      const c3 = isPeach ? '#D68376' : '#E7CBA6';

      ctx.strokeStyle = col('#6A4939');
      ctx.lineWidth = 20 + pad * 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h - 12);
      ctx.quadraticCurveTo(w * 0.46, h * 0.64, w * 0.54, h * 0.42);
      ctx.stroke();

      ctx.lineWidth = 11 + pad * 1.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.50, h * 0.54);
      ctx.lineTo(w * 0.24, h * 0.34);
      ctx.moveTo(w * 0.52, h * 0.46);
      ctx.lineTo(w * 0.78, h * 0.30);
      ctx.moveTo(w * 0.52, h * 0.44);
      ctx.lineTo(w * 0.44, h * 0.20);
      ctx.stroke();

      const clouds = [
        [w * 0.26, h * 0.34, 68, 48, c3],
        [w * 0.75, h * 0.32, 72, 50, c1],
        [w * 0.46, h * 0.20, 82, 56, c2],
        [w * 0.60, h * 0.26, 66, 46, c1],
        [w * 0.36, h * 0.28, 62, 44, c2],
        [w * 0.52, h * 0.36, 56, 38, c3],
      ];
      clouds.forEach(([cx, cy, rx, ry, c]) => {
        ctx.fillStyle = col(c);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + pad, ry + pad, 0, 0, Math.PI * 2);
        ctx.fill();
        if (!isOutline) {
          ctx.strokeStyle = 'rgba(130, 82, 72, 0.22)';
          ctx.lineWidth = 1.6;
          ctx.stroke();
        }
      });

      // 点缀精细花蕊与嫩叶芽
      if (!isOutline) {
        for (let k = 0; k < 42; k++) {
          const fx = w * 0.18 + ((k * 67) % (w * 0.66));
          const fy = h * 0.14 + ((k * 43) % (h * 0.28));
          ctx.fillStyle = k % 4 === 0 ? '#9AB478' : k % 2 === 0 ? '#FFF7EE' : '#D96D5D';
          ctx.beginPath();
          ctx.arc(fx, fy, k % 4 === 0 ? 4.5 : 3.4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    } else if (species === 'pine_gnarled') {
      // 宋画苍劲盘松（S形红褐松干 + 层叠平展松针云盘）
      ctx.strokeStyle = col('#744C36');
      ctx.lineWidth = 22 + pad * 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.52, h - 12);
      ctx.bezierCurveTo(w * 0.38, h * 0.72, w * 0.64, h * 0.52, w * 0.48, h * 0.22);
      ctx.stroke();

      ctx.lineWidth = 11 + pad * 1.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.48, h * 0.58);
      ctx.lineTo(w * 0.22, h * 0.50);
      ctx.moveTo(w * 0.54, h * 0.42);
      ctx.lineTo(w * 0.80, h * 0.36);
      ctx.moveTo(w * 0.49, h * 0.28);
      ctx.lineTo(w * 0.26, h * 0.22);
      ctx.stroke();

      const pads = [
        [w * 0.48, h * 0.14, 78, 28, '#537E6C'],
        [w * 0.26, h * 0.23, 74, 24, '#446D5E'],
        [w * 0.74, h * 0.35, 82, 26, '#4D7766'],
        [w * 0.48, h * 0.38, 72, 24, '#5B8773'],
        [w * 0.24, h * 0.49, 78, 25, '#3E6557'],
      ];
      pads.forEach(([cx, cy, rx, ry, c]) => {
        ctx.fillStyle = col(c);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + pad, ry + pad, 0, 0, Math.PI * 2);
        ctx.fill();
        if (!isOutline) {
          // 宋画松针扇形墨线
          ctx.strokeStyle = 'rgba(32, 52, 44, 0.42)';
          ctx.lineWidth = 1.6;
          for (let a = -5; a <= 5; a++) {
            const px = cx + a * (rx * 0.15);
            ctx.beginPath();
            ctx.moveTo(px, cy + 4);
            ctx.lineTo(px + a * 2, cy - ry * 0.78);
            ctx.stroke();
          }
        }
      });
    } else if (species === 'scholar_tree') {
      // 街巷高大古槐 / 梧桐（宽阔层叠阔叶冠，暖橄榄绿与秋金微染）
      ctx.strokeStyle = col('#74573D');
      ctx.lineWidth = 26 + pad * 2;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h - 12);
      ctx.lineTo(w * 0.5, h * 0.44);
      ctx.stroke();

      ctx.lineWidth = 13 + pad * 1.5;
      ctx.beginPath();
      ctx.moveTo(w * 0.5, h * 0.52);
      ctx.lineTo(w * 0.28, h * 0.34);
      ctx.moveTo(w * 0.5, h * 0.50);
      ctx.lineTo(w * 0.72, h * 0.32);
      ctx.stroke();

      const foliage = [
        [w * 0.50, h * 0.26, 118, 74, '#7E9162'],
        [w * 0.28, h * 0.34, 82, 56, '#6B8258'],
        [w * 0.72, h * 0.34, 84, 56, '#8FA16E'],
        [w * 0.42, h * 0.16, 78, 48, '#A5B278'],
        [w * 0.62, h * 0.18, 72, 46, '#95A670'],
      ];
      foliage.forEach(([cx, cy, rx, ry, c]) => {
        ctx.fillStyle = col(c);
        ctx.beginPath();
        ctx.ellipse(cx, cy, rx + pad, ry + pad, 0, 0, Math.PI * 2);
        ctx.fill();
        if (!isOutline) {
          ctx.strokeStyle = 'rgba(56, 66, 44, 0.28)';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      });
    } else if (species === 'bamboo_grove') {
      // 临水修竹丛（5 根错落劲竹 + 墨点尖竹叶）
      const stalks = [
        { x0: w * 0.32, x1: w * 0.24, top: h * 0.16 },
        { x0: w * 0.44, x1: w * 0.40, top: h * 0.10 },
        { x0: w * 0.52, x1: w * 0.56, top: h * 0.14 },
        { x0: w * 0.62, x1: w * 0.70, top: h * 0.20 },
        { x0: w * 0.70, x1: w * 0.80, top: h * 0.28 },
      ];
      stalks.forEach((st, idx) => {
        ctx.strokeStyle = col(idx % 2 === 0 ? '#6A946E' : '#80A87A');
        ctx.lineWidth = 9 + pad * 1.4;
        ctx.beginPath();
        ctx.moveTo(st.x0, h - 12);
        ctx.quadraticCurveTo((st.x0 + st.x1) * 0.5, h * 0.55, st.x1, st.top);
        ctx.stroke();

        // 竹节与个字形竹叶簇
        for (let k = 0; k < 4; k++) {
          const t = 0.2 + k * 0.22;
          const lx = st.x0 + (st.x1 - st.x0) * (1 - t);
          const ly = st.top + (h - 12 - st.top) * t * 0.55;
          const dir = (idx + k) % 2 === 0 ? 1 : -1;
          ctx.fillStyle = col(k % 2 === 0 ? '#5C8765' : '#85AD7E');
          for (let leaf = -1; leaf <= 1; leaf++) {
            ctx.save();
            ctx.translate(lx, ly);
            ctx.rotate(dir * (0.45 + leaf * 0.35));
            ctx.beginPath();
            ctx.ellipse(dir * 26, 0, 28 + pad * 0.6, 7 + pad * 0.5, 0, 0, Math.PI * 2);
            ctx.fill();
            ctx.restore();
          }
        }
      });
    } else if (species === 'reeds_rock') {
      // 河岸太湖山石 + 芦苇花丛（丰富水岸低矮层次）
      // 太湖山石（青灰石绿晕染）
      ctx.fillStyle = col('#8B9892');
      ctx.beginPath();
      ctx.moveTo(w * 0.22 - pad, h - 14);
      ctx.quadraticCurveTo(w * 0.18 - pad, h * 0.56, w * 0.36, h * 0.48 - pad);
      ctx.quadraticCurveTo(w * 0.58, h * 0.42 - pad, w * 0.66 + pad, h * 0.62);
      ctx.lineTo(w * 0.72 + pad, h - 14);
      ctx.closePath();
      ctx.fill();

      // 岸边芦苇与香蒲
      for (let i = 0; i < 11; i++) {
        const rx = w * 0.16 + i * (w * 0.068);
        const topY = h * 0.22 + (i % 3) * 34;
        const lean = (i - 5) * 8;
        ctx.strokeStyle = col(i % 2 === 0 ? '#7E9F72' : '#9BB278');
        ctx.lineWidth = isOutline ? 12 : 4.5;
        ctx.beginPath();
        ctx.moveTo(rx, h - 12);
        ctx.quadraticCurveTo(rx + lean * 0.5, h * 0.58, rx + lean, topY);
        ctx.stroke();

        // 芦花穗/香蒲棒
        if (i % 3 === 1) {
          ctx.fillStyle = col('#D9C6A0');
          ctx.beginPath();
          ctx.ellipse(rx + lean, topY - 4, 8 + pad * 0.5, 22 + pad * 0.6, lean * 0.01, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      if (!isOutline) {
        // 山石皴法墨线
        ctx.strokeStyle = 'rgba(54, 62, 58, 0.45)';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(w * 0.32, h * 0.62);
        ctx.quadraticCurveTo(w * 0.44, h * 0.58, w * 0.54, h * 0.72);
        ctx.stroke();
      }
    }
  };

  drawPass(true);
  drawPass(false);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}



// 兼容旧接口别名
export function createWillowTexture(variant = 0) {
  return createTreeTexture(variant % 2 === 0 ? 'willow_grace' : 'willow_young');
}
export function createPineTexture() {
  return createTreeTexture('pine_gnarled');
}

/**
 * 8. 写实虹桥叠梁木构纹理、风化木石桥面纹理与宋式寻杖栏杆华板纹理
 */
export function createBridgeTimberTexture() {
  const key = 'bridge_timber_v3';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 512;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  paintSilkBase(ctx, w, h, '#A36D42');

  // 写实老木纤维与沧桑木纹
  for (let i = 0; i < 60; i++) {
    const y = (i / 60) * h;
    ctx.strokeStyle = i % 3 === 0 ? 'rgba(66, 38, 18, 0.25)' : 'rgba(220, 178, 126, 0.14)';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(w * 0.33, y + (i % 2 ? 3 : -3), w * 0.66, y - 2, w, y);
    ctx.stroke();
  }

  // 贯木交叉横木与铁铆钉
  ctx.strokeStyle = '#533018';
  ctx.lineWidth = 3.5;
  for (let y = 18; y < h; y += 26) {
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();
  }
  for (let x = 24; x < w; x += 48) {
    ctx.fillStyle = '#7C4926';
    ctx.fillRect(x, 0, 15, h);
    ctx.strokeStyle = '#3E2210';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, 0, 15, h);
    ctx.fillStyle = '#2F1B0E';
    ctx.beginPath();
    ctx.arc(x + 7.5, 28, 3.8, 0, Math.PI * 2);
    ctx.arc(x + 7.5, 88, 3.8, 0, Math.PI * 2);
    ctx.fill();
  }

  const tex = finalizeTexture(canvas, { repeat: true });
  textureCache.set(key, tex);
  return tex;
}

export function createBridgeDeckTexture() {
  const key = 'bridge_deck_stone_v3';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 512;
  const h = 512;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  paintSilkBase(ctx, w, h, '#D9C59F');

  // 写实老旧铺桥厚木板（每块木板独立色差 + 细密木纹 + 铁钉孔）
  const plankW = 32;
  for (let x = 0; x < w; x += plankW) {
    const shade = ((x * 37) % 19) - 9;
    ctx.fillStyle = `rgb(${214 + shade}, ${192 + shade}, ${152 + shade})`;
    ctx.fillRect(x + 1, 0, plankW - 2, h);

    // 细木纤维纹
    ctx.strokeStyle = 'rgba(116, 86, 52, 0.22)';
    ctx.lineWidth = 1;
    for (let k = 0; k < 4; k++) {
      const lx = x + 5 + k * 7;
      ctx.beginPath();
      ctx.moveTo(lx, 0);
      ctx.bezierCurveTo(lx + 2, h * 0.3, lx - 2, h * 0.7, lx, h);
      ctx.stroke();
    }

    // 板缝暗墨线
    ctx.strokeStyle = 'rgba(72, 54, 36, 0.48)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();

    // 两侧木板铆钉
    ctx.fillStyle = 'rgba(66, 48, 32, 0.55)';
    [36, 140, 372, 476].forEach((ny) => {
      ctx.beginPath();
      ctx.arc(x + 16, ny, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // 桥心防滑石条踏步与长年车马碾压的深色车辙印
  ctx.fillStyle = 'rgba(166, 146, 114, 0.28)';
  ctx.fillRect(0, h * 0.26, w, 28);
  ctx.fillRect(0, h * 0.68, w, 28);
  // 两侧泥尘边缘与护轮暗带
  const edgeTop = ctx.createLinearGradient(0, 0, 0, 56);
  edgeTop.addColorStop(0, 'rgba(98, 76, 52, 0.45)');
  edgeTop.addColorStop(1, 'rgba(98, 76, 52, 0)');
  ctx.fillStyle = edgeTop;
  ctx.fillRect(0, 0, w, 56);

  const edgeBot = ctx.createLinearGradient(0, h, 0, h - 56);
  edgeBot.addColorStop(0, 'rgba(98, 76, 52, 0.45)');
  edgeBot.addColorStop(1, 'rgba(98, 76, 52, 0)');
  ctx.fillStyle = edgeBot;
  ctx.fillRect(0, h - 56, w, 56);

  const tex = finalizeTexture(canvas, { repeat: true });
  textureCache.set(key, tex);
  return tex;
}

/**
 * 8B. 宋式虹桥镂空木栏杆华板纹理（寻杖 + 蜀柱 + 斗子蜀柱镂空雕花）
 */
export function createBridgeBalustradeTexture() {
  const key = 'song_bridge_balustrade';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 256;
  const h = 128;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const drawRail = (isInk) => {
    const c = (hex) => (isInk ? '#442619' : hex);
    const pad = isInk ? 2.5 : 0;

    // 上寻杖扶手与下地栿
    ctx.fillStyle = c('#A8533B');
    ctx.fillRect(0, 12 - pad, w, 16 + pad * 2);
    ctx.fillRect(0, h - 18 - pad, w, 14 + pad * 2);

    // 中腰横枋
    ctx.fillStyle = c('#8A4732');
    ctx.fillRect(0, 52 - pad, w, 10 + pad * 2);

    // 宋式竖向棂条（斗子蜀柱）与镂空华板
    for (let x = 22; x < w; x += 42) {
      ctx.fillStyle = c('#9D4D37');
      ctx.fillRect(x - pad, 24, 10 + pad * 2, h - 40);
    }
    // 寻杖下方宋式云拱小斗
    for (let x = 42; x < w - 16; x += 42) {
      ctx.fillStyle = c('#BA6749');
      ctx.fillRect(x - 8 - pad, 30, 18 + pad * 2, 18);
    }
  };

  drawRail(true);
  drawRail(false);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}


/**
 * 8C. 写实风化青石桥台纹理（叠砌巨石 + 水线苔痕）
 */
export function createAshlarStoneTexture() {
  const key = 'ashlar_bridge_stone';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 256;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  paintSilkBase(ctx, w, h, '#ACA596');

  const rowH = 36;
  const colW = 64;
  for (let r = 0; r < h / rowH; r++) {
    const y = r * rowH;
    const off = (r % 2) * 32;
    for (let x = -32 + off; x < w + 32; x += colW) {
      const shade = ((r * 17 + x * 13) % 24) - 12;
      ctx.fillStyle = `rgb(${168 + shade}, ${160 + shade}, ${144 + shade})`;
      ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
      ctx.strokeStyle = 'rgba(58, 52, 44, 0.56)';
      ctx.lineWidth = 2.4;
      ctx.strokeRect(x + 1, y + 1, colW - 2, rowH - 2);
    }
  }
  // 底部河水浸泡青苔湿痕
  const moss = ctx.createLinearGradient(0, h * 0.55, 0, h);
  moss.addColorStop(0, 'rgba(84, 104, 82, 0)');
  moss.addColorStop(1, 'rgba(72, 92, 72, 0.45)');
  ctx.fillStyle = moss;
  ctx.fillRect(0, h * 0.55, w, h * 0.45);

  const tex = finalizeTexture(canvas, { repeat: true });
  textureCache.set(key, tex);
  return tex;
}

/**
 * 9. 参考图 2 顺流纤细乳白水丝波纹（两端尖细柔和，顺河道纵向漂动！）
 */
export function createWaterWaveTexture() {
  const key = 'song_water_wave_v2';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 64;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // 两道柔和顺流细丝（中段略宽、两端轻尖）
  const g1 = ctx.createLinearGradient(0, 12, 0, h - 12);
  g1.addColorStop(0, 'rgba(244, 248, 240, 0)');
  g1.addColorStop(0.25, 'rgba(244, 248, 240, 0.75)');
  g1.addColorStop(0.75, 'rgba(244, 248, 240, 0.72)');
  g1.addColorStop(1, 'rgba(244, 248, 240, 0)');
  ctx.strokeStyle = g1;
  ctx.lineWidth = 4.5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(26, 16);
  ctx.bezierCurveTo(18, 92, 34, 168, 26, h - 16);
  ctx.stroke();

  const g2 = ctx.createLinearGradient(0, 48, 0, h - 36);
  g2.addColorStop(0, 'rgba(205, 236, 226, 0)');
  g2.addColorStop(0.5, 'rgba(205, 236, 226, 0.55)');
  g2.addColorStop(1, 'rgba(205, 236, 226, 0)');
  ctx.strokeStyle = g2;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(44, 52);
  ctx.quadraticCurveTo(50, 134, 42, h - 42);
  ctx.stroke();

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}


/**
 * 10. 写实宋代汴河漕船贴图（桐油杉木船板+吃水线苔渍+木格花窗+人字编织竹席乌篷）
 */
export function createBoatTextures() {
  const key = 'barge_textures_v3';
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 512;
  const h = 256;
  const c = makeCanvas(w, h);
  const ctx = c.getContext('2d');
  const ec = makeCanvas(w, h);
  const eCtx = ec.getContext('2d');
  eCtx.fillStyle = '#000000';
  eCtx.fillRect(0, 0, w, h);

  // 桐油老木船舷（纵向厚杉木长板拼缝+船钉+防撞木带）
  paintSilkBase(ctx, w, h, '#9E683D');
  const plankH = 26;
  for (let y = 0; y < h; y += plankH) {
    const shade = ((y * 19) % 21) - 10;
    ctx.fillStyle = `rgb(${156 + shade}, ${103 + Math.round(shade * 0.7)}, ${60 + Math.round(shade * 0.5)})`;
    ctx.fillRect(0, y + 1, w, plankH - 2);

    // 木纹流线
    ctx.strokeStyle = 'rgba(72, 42, 20, 0.24)';
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(0, y + plankH * 0.45);
    ctx.bezierCurveTo(w * 0.35, y + plankH * 0.2, w * 0.7, y + plankH * 0.75, w, y + plankH * 0.4);
    ctx.stroke();

    // 船板填缝沥青黑线
    ctx.strokeStyle = '#4B2B15';
    ctx.lineWidth = 2.6;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(w, y);
    ctx.stroke();

    // 错缝板头与铜钉
    const jointOff = ((y / plankH) % 2) * 80;
    for (let x = 40 + jointOff; x < w; x += 140) {
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x, y + plankH);
      ctx.stroke();
      ctx.fillStyle = '#331D0E';
      ctx.beginPath();
      ctx.arc(x - 7, y + plankH * 0.5, 2.2, 0, Math.PI * 2);
      ctx.arc(x + 7, y + plankH * 0.5, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  // 船舷顶部朱漆护舷饰带
  ctx.fillStyle = '#A84832';
  ctx.fillRect(0, 8, w, 18);
  ctx.strokeStyle = '#4E2216';
  ctx.lineWidth = 2;
  ctx.strokeRect(0, 8, w, 18);

  // 底部吃水线暗青水浸与水苔痕
  const waterLine = ctx.createLinearGradient(0, h * 0.68, 0, h);
  waterLine.addColorStop(0, 'rgba(42, 54, 48, 0)');
  waterLine.addColorStop(0.5, 'rgba(38, 52, 46, 0.36)');
  waterLine.addColorStop(1, 'rgba(26, 38, 36, 0.65)');
  ctx.fillStyle = waterLine;
  ctx.fillRect(0, h * 0.68, w, h * 0.32);

  // 船舱雕花木格窗（夜间透出暖灯火）
  for (let wx = 74; wx <= 400; wx += 80) {
    ctx.fillStyle = '#F3E3BD';
    ctx.fillRect(wx, 48, 44, 38);
    ctx.strokeStyle = '#4F2F18';
    ctx.lineWidth = 3;
    ctx.strokeRect(wx, 48, 44, 38);
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(wx + 22, 48); ctx.lineTo(wx + 22, 86);
    ctx.moveTo(wx, 67); ctx.lineTo(wx + 44, 67);
    ctx.stroke();

    eCtx.fillStyle = '#FFBE58';
    eCtx.fillRect(wx + 4, 52, 36, 30);
    eCtx.fillStyle = '#331A08';
    eCtx.fillRect(wx + 20.5, 50, 3, 34);
    eCtx.fillRect(wx + 2, 65.5, 40, 3);
  }

  // 写实宋代竹席编织乌篷纹理（人字编织纹 + 深竹弓箍筋）
  const cw = 256;
  const ch = 256;
  const cc = makeCanvas(cw, ch);
  const cCtx = cc.getContext('2d');
  paintSilkBase(cCtx, cw, ch, '#CFB077');

  // 细密人字竹篾编织斜纹
  for (let y = 0; y < ch; y += 10) {
    for (let x = 0; x < cw; x += 12) {
      const alt = ((x / 12 + y / 10) % 2 === 0);
      cCtx.fillStyle = alt ? 'rgba(154, 118, 66, 0.28)' : 'rgba(236, 214, 162, 0.25)';
      cCtx.fillRect(x, y, 11, 9);
    }
  }
  // 纵向竹篾缝
  cCtx.strokeStyle = 'rgba(98, 70, 36, 0.42)';
  cCtx.lineWidth = 1.4;
  for (let x = 0; x < cw; x += 12) {
    cCtx.beginPath();
    cCtx.moveTo(x, 0);
    cCtx.lineTo(x, ch);
    cCtx.stroke();
  }
  // 横向粗竹弓与黑漆压条
  for (let y = 24; y < ch; y += 46) {
    cCtx.fillStyle = '#6E4C28';
    cCtx.fillRect(0, y, cw, 7);
    cCtx.strokeStyle = '#3A2512';
    cCtx.lineWidth = 1.5;
    cCtx.strokeRect(0, y, cw, 7);
  }

  // 宋代竹篾肋条硬帆纹理
  const sw = 256;
  const sh = 256;
  const sc = makeCanvas(sw, sh);
  const sCtx = sc.getContext('2d');
  paintSilkBase(sCtx, sw, sh, '#EFE4CA');
  for (let y = 24; y < sh; y += 34) {
    sCtx.fillStyle = '#875D36';
    sCtx.fillRect(0, y, sw, 5);
    sCtx.strokeStyle = 'rgba(72, 48, 24, 0.35)';
    sCtx.lineWidth = 1.2;
    sCtx.beginPath();
    sCtx.moveTo(0, y + 10);
    sCtx.lineTo(sw, y + 10);
    sCtx.stroke();
  }
  sCtx.strokeStyle = 'rgba(130, 108, 76, 0.38)';
  sCtx.lineWidth = 2;
  for (let x = 42; x < sw; x += 42) {
    sCtx.beginPath();
    sCtx.moveTo(x, 0);
    sCtx.lineTo(x, sh);
    sCtx.stroke();
  }

  const res = {
    hullMap: finalizeTexture(c),
    hullEmissive: finalizeTexture(ec, { srgb: false }),
    canopyMap: finalizeTexture(cc, { repeat: true }),
    sailMap: finalizeTexture(sc),
  };
  textureCache.set(key, res);
  return res;
}

/**
 * 11. 多样化宋代市井摊位与油纸大伞纹理（支持 6 种差异化货摊：茶饮/绫罗/瓷器/炊饼/字画/药材）
 */
export function createStallTextures(accentColor = '#CF6E54', goodsType = 'food') {
  const key = `stall_v3_${accentColor}_${goodsType}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const sw = 256;
  const sh = 176;
  const sc = makeCanvas(sw, sh);
  const sCtx = sc.getContext('2d');
  sCtx.clearRect(0, 0, sw, sh);

  // 裁切白边
  sCtx.fillStyle = SONG_PALETTE.silkEdge;
  sCtx.fillRect(8, 22, sw - 16, sh - 24);

  // 木质摊柜与案板
  sCtx.fillStyle = '#A07046';
  sCtx.fillRect(16, 78, sw - 32, 86);
  sCtx.fillStyle = '#C99E6C';
  sCtx.fillRect(12, 68, sw - 24, 16);
  sCtx.strokeStyle = '#4B3420';
  sCtx.lineWidth = 2.6;
  sCtx.strokeRect(16, 78, sw - 32, 86);
  sCtx.strokeRect(12, 68, sw - 24, 16);

  // 摊前招牌垂布与宋代市井品类字样
  const labelMap = {
    tea: '香饮',
    silk: '绫罗',
    pottery: '钧瓷',
    food: '炊饼',
    books: '字画',
    herbs: '药材',
  };
  sCtx.fillStyle = accentColor;
  sCtx.fillRect(28, 86, sw - 56, 48);
  sCtx.strokeStyle = '#F5E7C6';
  sCtx.lineWidth = 2;
  sCtx.strokeRect(33, 91, sw - 66, 38);
  sCtx.fillStyle = '#FAF2DE';
  sCtx.font = 'bold 26px "Songti SC", "STSong", serif';
  sCtx.textAlign = 'center';
  sCtx.textBaseline = 'middle';
  sCtx.fillText(labelMap[goodsType] || '百货', sw * 0.5, 111);

  // 桌面特色陈列货品（6 种完全不同！）
  if (goodsType === 'tea') {
    // 青瓷茶壶 + 一排茶碗 + 冰饮大铜壶
    sCtx.fillStyle = '#7DA29A';
    sCtx.beginPath();
    sCtx.arc(64, 52, 16, 0, Math.PI * 2);
    sCtx.fill();
    sCtx.stroke();
    sCtx.fillStyle = '#D9AA52';
    sCtx.fillRect(166, 32, 34, 36);
    sCtx.strokeRect(166, 32, 34, 36);
    for (let x = 104; x <= 148; x += 22) {
      sCtx.fillStyle = '#F3ECE0';
      sCtx.beginPath();
      sCtx.arc(x, 58, 9, 0, Math.PI);
      sCtx.fill();
      sCtx.stroke();
    }
  } else if (goodsType === 'silk') {
    // 卷筒彩色丝绸布匹堆叠
    const rolls = ['#C85E48', '#DFB256', '#5F8794', '#7B9E78', '#D68A76'];
    rolls.forEach((rc, i) => {
      sCtx.fillStyle = rc;
      sCtx.fillRect(30 + i * 38, 36 + (i % 2) * 8, 32, 32 - (i % 2) * 8);
      sCtx.strokeRect(30 + i * 38, 36 + (i % 2) * 8, 32, 32 - (i % 2) * 8);
    });
  } else if (goodsType === 'pottery') {
    // 青白瓷瓶与粗陶坛
    const pots = [
      [52, 48, 14, 20, '#8FAEA8'],
      [96, 42, 12, 26, '#F0ECE0'],
      [142, 46, 16, 22, '#7D9AA4'],
      [194, 48, 15, 20, '#A0704E'],
    ];
    pots.forEach(([px, py, rx, ry, col]) => {
      sCtx.fillStyle = col;
      sCtx.beginPath();
      sCtx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.stroke();
    });
  } else if (goodsType === 'books') {
    // 线装书摞 + 展开折扇 + 卷轴筒
    sCtx.fillStyle = '#4B6374';
    sCtx.fillRect(32, 44, 52, 24);
    sCtx.strokeRect(32, 44, 52, 24);
    sCtx.fillStyle = '#F5ECD4';
    sCtx.fillRect(36, 48, 44, 6);
    sCtx.fillStyle = '#FAF2DC';
    sCtx.beginPath();
    sCtx.moveTo(132, 66);
    sCtx.arc(132, 66, 32, -2.5, -0.6);
    sCtx.closePath();
    sCtx.fill();
    sCtx.stroke();
    sCtx.fillStyle = '#B87C4C';
    sCtx.fillRect(184, 34, 34, 34);
    sCtx.strokeRect(184, 34, 34, 34);
  } else if (goodsType === 'herbs') {
    // 药材竹簸箕 + 药葫芦 + 小称
    [56, 114, 172].forEach((bx, idx) => {
      sCtx.fillStyle = '#D8B77C';
      sCtx.beginPath();
      sCtx.ellipse(bx, 58, 22, 11, 0, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.stroke();
      sCtx.fillStyle = idx === 0 ? '#6E8C5A' : idx === 1 ? '#B87246' : '#C9A858';
      sCtx.beginPath();
      sCtx.ellipse(bx, 55, 14, 6, 0, 0, Math.PI * 2);
      sCtx.fill();
    });
    sCtx.fillStyle = '#C98A42';
    sCtx.beginPath();
    sCtx.arc(212, 54, 11, 0, Math.PI * 2);
    sCtx.arc(212, 38, 7, 0, Math.PI * 2);
    sCtx.fill();
    sCtx.stroke();
  } else {
    // 宋代热气蒸笼与金黄炊饼果子篮
    sCtx.fillStyle = '#D5B272';
    sCtx.fillRect(34, 36, 54, 32);
    sCtx.strokeRect(34, 36, 54, 32);
    sCtx.beginPath();
    sCtx.moveTo(34, 52);
    sCtx.lineTo(88, 52);
    sCtx.stroke();
    for (let x = 112; x <= 204; x += 28) {
      sCtx.fillStyle = '#EBC67A';
      sCtx.beginPath();
      sCtx.arc(x, 56, 12, 0, Math.PI * 2);
      sCtx.fill();
      sCtx.stroke();
    }
  }

  // 油纸大伞纹理（带伞骨与宋式滚边花纹）
  const uw = 256;
  const uh = 256;
  const uc = makeCanvas(uw, uh);
  const uCtx = uc.getContext('2d');
  paintSilkBase(uCtx, uw, uh, accentColor);
  uCtx.strokeStyle = 'rgba(62, 42, 26, 0.48)';
  uCtx.lineWidth = 2.6;
  for (let x = 0; x < uw; x += 32) {
    uCtx.beginPath();
    uCtx.moveTo(x, 0);
    uCtx.lineTo(x, uh);
    uCtx.stroke();
  }
  uCtx.fillStyle = 'rgba(250, 240, 214, 0.78)';
  uCtx.fillRect(0, uh - 30, uw, 14);
  uCtx.strokeStyle = 'rgba(72, 48, 30, 0.5)';
  uCtx.lineWidth = 2;
  uCtx.beginPath();
  uCtx.moveTo(0, uh - 30); uCtx.lineTo(uw, uh - 30);
  uCtx.moveTo(0, uh - 16); uCtx.lineTo(uw, uh - 16);
  uCtx.stroke();

  const res = {
    stallMap: finalizeTexture(sc),
    umbrellaMap: finalizeTexture(uc),
  };
  textureCache.set(key, res);
  return res;
}

/**
 * 12. 宋代纸片人物立牌（明润矿物色 + 精细裁切白边）
 */
export function createPersonTexture(role = 'scholar') {
  const key = `person_v2_${role}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 192;
  const h = 288;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const palette = {
    scholar: { robe: '#5B8494', trim: '#F4ECDA', hat: '#36302A', accent: '#CE6248' },
    peddler: { robe: '#C49664', trim: '#7E5734', hat: '#E0BE74', accent: '#6E9172' },
    townsperson: { robe: '#8C9D84', trim: '#5B6656', hat: '#403932', accent: '#C68854' },
    lady: { robe: '#D97E6B', trim: '#F8EED8', hat: '#382F29', accent: '#E2B660' },
    boatman: { robe: '#A37E5B', trim: '#5B432E', hat: '#6A5846', accent: '#D6B372' },
    guard: { robe: '#B8543E', trim: '#3D352E', hat: '#5C646B', accent: '#E2B85E' },
    delivery: { robe: '#F2E7CE', trim: '#5E7C88', hat: '#463C32', accent: '#C86446' },
  }[role] || { robe: '#658594', trim: '#F0E6CE', hat: '#36302A', accent: '#CE6248' };

  const drawFigure = (isOutline) => {
    const pad = isOutline ? 9 : 0;
    const fill = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);

    ctx.fillStyle = fill('#453B32');
    ctx.beginPath();
    ctx.ellipse(w * 0.43, h - 18, 12 + pad * 0.5, 7 + pad * 0.5, 0, 0, Math.PI * 2);
    ctx.ellipse(w * 0.57, h - 18, 12 + pad * 0.5, 7 + pad * 0.5, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fill(palette.robe);
    ctx.beginPath();
    ctx.moveTo(w * 0.34 - pad, h - 22);
    ctx.quadraticCurveTo(w * 0.30 - pad, h * 0.55, w * 0.38 - pad, h * 0.36);
    ctx.lineTo(w * 0.62 + pad, h * 0.36);
    ctx.quadraticCurveTo(w * 0.70 + pad, h * 0.55, w * 0.66 + pad, h - 22);
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.ellipse(w * 0.31, h * 0.50, 16 + pad * 0.7, 28 + pad * 0.6, 0.25, 0, Math.PI * 2);
    ctx.ellipse(w * 0.69, h * 0.50, 16 + pad * 0.7, 28 + pad * 0.6, -0.25, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fill('#F6E6CA');
    ctx.beginPath();
    ctx.arc(w * 0.5, h * 0.26, 21 + pad * 0.7, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = fill(palette.hat);
    if (role === 'peddler') {
      ctx.beginPath();
      ctx.moveTo(w * 0.22 - pad, h * 0.22);
      ctx.lineTo(w * 0.5, h * 0.11 - pad);
      ctx.lineTo(w * 0.78 + pad, h * 0.22);
      ctx.closePath();
      ctx.fill();
    } else if (role === 'scholar') {
      ctx.fillRect(w * 0.39 - pad * 0.6, h * 0.11 - pad * 0.6, w * 0.22 + pad * 1.2, 28 + pad);
    } else {
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.21, 21 + pad * 0.6, Math.PI, Math.PI * 2);
      ctx.fill();
    }

    if (!isOutline) {
      ctx.strokeStyle = '#382E26';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(w * 0.42, h * 0.37);
      ctx.lineTo(w * 0.56, h * 0.50);
      ctx.moveTo(w * 0.58, h * 0.37);
      ctx.lineTo(w * 0.49, h * 0.45);
      ctx.stroke();

      ctx.fillStyle = palette.accent;
      ctx.fillRect(w * 0.36, h * 0.53, w * 0.28, 10);

      if (role === 'scholar') {
        ctx.fillStyle = '#FAF3DF';
        ctx.beginPath();
        ctx.moveTo(w * 0.72, h * 0.54);
        ctx.arc(w * 0.72, h * 0.54, 24, -1.2, 0.2);
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = '#624A34';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (role === 'lady') {
        ctx.fillStyle = '#F7EBD0';
        ctx.beginPath();
        ctx.arc(w * 0.74, h * 0.48, 16, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#C4624B';
        ctx.lineWidth = 2;
        ctx.stroke();
      } else if (role === 'peddler') {
        ctx.strokeStyle = '#7C5634';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(18, h * 0.40);
        ctx.lineTo(w - 18, h * 0.44);
        ctx.stroke();
      }

      ctx.fillStyle = '#362C24';
      ctx.beginPath();
      ctx.arc(w * 0.45, h * 0.27, 2.2, 0, Math.PI * 2);
      ctx.arc(w * 0.55, h * 0.27, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawFigure(true);
  drawFigure(false);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}


/**
 * 13. 宋代市井车马行旅立片（踏青轿队、独轮货车、运炭毛驴）
 */
export function createVehicleTexture(type = 'sedan') {
  const key = `vehicle_${type}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 384;
  const h = 256;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const drawPass = (isOutline) => {
    const pad = isOutline ? 9 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (type === 'sedan') {
      // 宋代插柳踏青轿队（前后轿夫 + 竹木青帘暖轿）
      // 长轿杆
      ctx.strokeStyle = col('#8B5F3B');
      ctx.lineWidth = 10 + pad * 1.4;
      ctx.beginPath();
      ctx.moveTo(46, h * 0.58);
      ctx.lineTo(w - 46, h * 0.58);
      ctx.stroke();

      // 轿厢主体
      ctx.fillStyle = col('#5E808E');
      ctx.fillRect(136 - pad, 86 - pad, 112 + pad * 2, 108 + pad * 2);
      // 轿顶青瓦布蓬与清明插柳枝
      ctx.fillStyle = col('#C9644C');
      ctx.beginPath();
      ctx.moveTo(124 - pad, 90);
      ctx.lineTo(192, 54 - pad);
      ctx.lineTo(260 + pad, 90);
      ctx.closePath();
      ctx.fill();

      // 轿顶春柳点缀
      ctx.strokeStyle = col('#7EA270');
      ctx.lineWidth = 5 + pad * 0.8;
      ctx.beginPath();
      ctx.moveTo(192, 56);
      ctx.quadraticCurveTo(166, 26, 146, 46);
      ctx.moveTo(192, 56);
      ctx.quadraticCurveTo(216, 24, 236, 44);
      ctx.stroke();

      // 前后轿夫剪影
      [74, w - 74].forEach((bx) => {
        ctx.fillStyle = col('#B2895E');
        ctx.fillRect(bx - 16 - pad * 0.6, 118 - pad * 0.6, 32 + pad * 1.2, 92 + pad);
        ctx.fillStyle = col('#F4E2C2');
        ctx.beginPath();
        ctx.arc(bx, 98, 16 + pad * 0.6, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = col('#453B32');
        ctx.beginPath();
        ctx.arc(bx, 90, 15 + pad * 0.5, Math.PI, Math.PI * 2);
        ctx.fill();
      });

      if (!isOutline) {
        // 轿窗绣帘
        ctx.fillStyle = '#F2E5C8';
        ctx.fillRect(160, 108, 64, 52);
        ctx.strokeStyle = '#3B2F24';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(160, 108, 64, 52);
      }
    } else if (type === 'wheelbarrow') {
      // 独轮手推货车 + 货夫
      // 大木轮
      ctx.strokeStyle = col('#7A5232');
      ctx.lineWidth = 10 + pad * 1.4;
      ctx.beginPath();
      ctx.arc(148, 186, 44, 0, Math.PI * 2);
      ctx.stroke();

      // 车架与满载麻袋布匹
      ctx.fillStyle = col('#A47348');
      ctx.fillRect(92 - pad, 148 - pad, 142 + pad * 2, 22 + pad);
      ctx.fillStyle = col('#DFC798');
      ctx.beginPath();
      ctx.ellipse(150, 128, 56 + pad, 34 + pad, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col('#C86B52');
      ctx.fillRect(126 - pad * 0.5, 92 - pad * 0.5, 48 + pad, 26 + pad);

      // 推车货夫
      ctx.fillStyle = col('#7C8F7C');
      ctx.fillRect(250 - pad * 0.6, 114 - pad * 0.6, 36 + pad * 1.2, 98 + pad);
      ctx.fillStyle = col('#F4E2C2');
      ctx.beginPath();
      ctx.arc(268, 92, 17 + pad * 0.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col('#DFBA6C');
      ctx.beginPath();
      ctx.moveTo(240 - pad, 84);
      ctx.lineTo(268, 64 - pad);
      ctx.lineTo(296 + pad, 84);
      ctx.closePath();
      ctx.fill();
    } else if (type === 'donkey') {
      // 运炭小毛驴与赶驴农夫
      // 驴身与四腿
      ctx.fillStyle = col('#9B8B7A');
      ctx.beginPath();
      ctx.ellipse(146, 152, 48 + pad, 28 + pad, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = col('#7E7062');
      ctx.lineWidth = 10 + pad;
      ctx.beginPath();
      ctx.moveTo(116, 168); ctx.lineTo(110, 224);
      ctx.moveTo(132, 172); ctx.lineTo(130, 224);
      ctx.moveTo(168, 172); ctx.lineTo(166, 224);
      ctx.moveTo(182, 168); ctx.lineTo(188, 224);
      ctx.stroke();

      // 驴头长耳
      ctx.fillStyle = col('#8C7E6E');
      ctx.beginPath();
      ctx.ellipse(90, 118, 22 + pad * 0.6, 14 + pad * 0.6, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(96, 106); ctx.lineTo(106, 74 - pad); ctx.lineTo(112, 108);
      ctx.fill();

      // 驴背竹篓炭筐
      ctx.fillStyle = col('#C8A26A');
      ctx.fillRect(118 - pad * 0.5, 112 - pad * 0.5, 58 + pad, 34 + pad);

      // 身后牵驴赶路人
      ctx.fillStyle = col('#8B987C');
      ctx.fillRect(244 - pad * 0.6, 114 - pad * 0.6, 36 + pad * 1.2, 106 + pad);
      ctx.fillStyle = col('#F4E2C2');
      ctx.beginPath();
      ctx.arc(262, 92, 17 + pad * 0.6, 0, Math.PI * 2);
      ctx.fill();
    }
  };

  drawPass(true);
  drawPass(false);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}



/**
 * 14. 市井微场景道具（茶桌、酒坛堆、神卦摊、牌坊、竹篱笆、远景青绿叠山）
 */
export function createPropTexture(type = 'tea_table') {
  const key = `prop_${type}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const isWide = type === 'hill_layer' || type === 'archway' || type === 'fence';
  const w = isWide ? 512 : 256;
  const h = type === 'hill_layer' ? 220 : isWide ? 320 : 220;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  if (type === 'hill_layer') {
    // 远景青绿山水立体书折纸层（带柔和纸白切边与宋画石青晕染）
    const drawHill = (isOutline) => {
      const lift = isOutline ? 10 : 0;
      ctx.beginPath();
      ctx.moveTo(8, h);
      ctx.bezierCurveTo(64, h * 0.35 - lift, 148, h * 0.14 - lift, 224, h * 0.42 - lift);
      ctx.bezierCurveTo(286, h * 0.64 - lift, 342, h * 0.12 - lift, 418, h * 0.34 - lift);
      ctx.bezierCurveTo(466, h * 0.48 - lift, 492, h * 0.72 - lift, w - 8, h);
      ctx.closePath();

      if (isOutline) {
        ctx.fillStyle = SONG_PALETTE.silkEdge;
        ctx.fill();
      } else {
        const g = ctx.createLinearGradient(0, 20, 0, h);
        g.addColorStop(0, '#84A89F');
        g.addColorStop(0.55, '#AAC1A8');
        g.addColorStop(1, '#E2D9BE');
        ctx.fillStyle = g;
        ctx.fill();

        // 山脊淡淡的淡墨披麻皴
        ctx.strokeStyle = 'rgba(72, 96, 88, 0.32)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(132, h * 0.30);
        ctx.quadraticCurveTo(160, h * 0.48, 194, h * 0.64);
        ctx.moveTo(366, h * 0.28);
        ctx.quadraticCurveTo(384, h * 0.48, 418, h * 0.68);
        ctx.stroke();
      }
    };
    drawHill(true);
    drawHill(false);
    const tex = finalizeTexture(canvas);
    textureCache.set(key, tex);
    return tex;
  }

  const drawPass = (isOutline) => {
    const pad = isOutline ? 8 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);

    if (type === 'tea_table') {
      // 茶桌与两张长条木凳 + 青瓷茶壶
      ctx.fillStyle = col('#9E6D43');
      ctx.fillRect(68 - pad, 108 - pad, 120 + pad * 2, 18 + pad);
      ctx.fillRect(78 - pad * 0.5, 124, 14 + pad, 82);
      ctx.fillRect(164 - pad * 0.5, 124, 14 + pad, 82);
      // 左右条凳
      ctx.fillStyle = col('#B8885A');
      ctx.fillRect(16 - pad, 146 - pad, 44 + pad * 2, 14 + pad);
      ctx.fillRect(24, 158, 10, 48);
      ctx.fillRect(46, 158, 10, 48);
      ctx.fillRect(196 - pad, 146 - pad, 44 + pad * 2, 14 + pad);
      ctx.fillRect(204, 158, 10, 48);
      ctx.fillRect(226, 158, 10, 48);
      // 青瓷茶壶与茶杯
      ctx.fillStyle = col('#89ABA4');
      ctx.beginPath();
      ctx.arc(128, 92, 16 + pad * 0.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col('#F2ECE0');
      ctx.fillRect(92, 96, 14, 12);
      ctx.fillRect(152, 96, 14, 12);
    } else if (type === 'wine_jars') {
      // 堆叠的大陶酒坛（红布封口）
      const jars = [
        [72, 162, 34, 42],
        [136, 164, 34, 42],
        [192, 166, 30, 38],
        [104, 104, 30, 36],
        [164, 108, 28, 34],
      ];
      jars.forEach(([jx, jy, rx, ry]) => {
        ctx.fillStyle = col('#8D6445');
        ctx.beginPath();
        ctx.ellipse(jx, jy, rx + pad, ry + pad, 0, 0, Math.PI * 2);
        ctx.fill();
        // 红布封口
        ctx.fillStyle = col('#C85842');
        ctx.fillRect(jx - 16 - pad * 0.4, jy - ry - 4 - pad * 0.4, 32 + pad * 0.8, 14 + pad * 0.4);
      });
    } else if (type === 'fortune_stall') {
      // 街角「神卦」算命摊
      ctx.fillStyle = col('#9B6B42');
      ctx.fillRect(36 - pad, 126 - pad, 136 + pad * 2, 82 + pad);
      ctx.fillStyle = col('#5C7D8A');
      ctx.fillRect(46, 136, 116, 48);
      // 算命长竹竿与白布卦幡
      ctx.fillStyle = col('#7D5533');
      ctx.fillRect(188 - pad * 0.4, 14 - pad, 10 + pad * 0.8, 196 + pad);
      ctx.fillStyle = col('#F7F1E2');
      ctx.fillRect(160 - pad, 28 - pad, 66 + pad * 2, 116 + pad * 2);
      if (!isOutline) {
        ctx.strokeStyle = '#4B3E32';
        ctx.lineWidth = 2.5;
        ctx.strokeRect(164, 32, 58, 108);
        drawVerticalText(ctx, '神卦', 193, 66, 42, 'bold 30px "Songti SC", serif', '#342A22');
      }
    } else if (type === 'archway') {
      // 宋式木牌坊（坊门地标，增强西岸入口仪式感）
      ctx.fillStyle = col('#9E543B');
      ctx.fillRect(76 - pad, 86 - pad, 28 + pad * 2, 224 + pad);
      ctx.fillRect(w - 104 - pad, 86 - pad, 28 + pad * 2, 224 + pad);
      ctx.fillRect(54 - pad, 106 - pad, w - 108 + pad * 2, 26 + pad);
      ctx.fillRect(72 - pad, 152 - pad, w - 144 + pad * 2, 18 + pad);
      // 青瓦飞檐顶
      ctx.fillStyle = col('#627B87');
      ctx.beginPath();
      ctx.moveTo(26 - pad, 106);
      ctx.quadraticCurveTo(w * 0.5, 42 - pad, w - 26 + pad, 106);
      ctx.closePath();
      ctx.fill();
      if (!isOutline) {
        ctx.fillStyle = '#B84B36';
        ctx.fillRect(w * 0.5 - 64, 114, 128, 36);
        ctx.strokeStyle = '#F2D28B';
        ctx.lineWidth = 3;
        ctx.strokeRect(w * 0.5 - 62, 116, 124, 32);
        ctx.fillStyle = '#FAF0CE';
        ctx.font = 'bold 24px "Songti SC", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('虹桥市坊', w * 0.5, 133);
      }
    } else if (type === 'fence') {
      // 东岸田园竹篱笆
      ctx.strokeStyle = col('#B99A66');
      ctx.lineWidth = 10 + pad;
      for (let x = 28; x < w - 20; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, h - 14);
        ctx.lineTo(x + (x % 96 === 28 ? 8 : -8), 94);
        ctx.stroke();
      }
      ctx.beginPath();
      ctx.moveTo(16, 146); ctx.lineTo(w - 16, 146);
      ctx.moveTo(16, 212); ctx.lineTo(w - 16, 212);
      ctx.stroke();
    } else if (type === 'rockery_taihu' || type === 'rockery_garden') {
      // 宋代园林「瘦皱漏透」水墨太湖石假山（附青苔、矮松与石座！）
      const isGarden = type === 'rockery_garden';
      // 叠石主峰轮廓
      ctx.fillStyle = col(isGarden ? '#8D938B' : '#858B86');
      ctx.beginPath();
      ctx.moveTo(34 - pad, h - 14);
      ctx.quadraticCurveTo(22 - pad, h * 0.62, 56 - pad, h * 0.44);
      ctx.quadraticCurveTo(72 - pad, h * 0.16 - pad, 126, 24 - pad);
      ctx.quadraticCurveTo(176 + pad, h * 0.14 - pad, 188 + pad, h * 0.42);
      ctx.quadraticCurveTo(226 + pad, h * 0.52, 224 + pad, h - 14);
      ctx.closePath();
      ctx.fill();

      // 旁侧叠峰
      ctx.fillStyle = col('#747B77');
      ctx.beginPath();
      ctx.moveTo(148 - pad, h - 14);
      ctx.quadraticCurveTo(156, h * 0.48 - pad, 206 + pad, h * 0.42 - pad);
      ctx.quadraticCurveTo(240 + pad, h * 0.65, 238 + pad, h - 14);
      ctx.closePath();
      ctx.fill();

      if (!isOutline) {
        // 宋画斧劈皴与水墨明暗面
        ctx.fillStyle = 'rgba(232, 228, 214, 0.42)';
        ctx.beginPath();
        ctx.moveTo(64, h * 0.48);
        ctx.quadraticCurveTo(96, h * 0.20, 130, 36);
        ctx.lineTo(136, h * 0.62);
        ctx.closePath();
        ctx.fill();

        // 干笔淡墨山石皴纹
        ctx.strokeStyle = 'rgba(46, 52, 48, 0.56)';
        ctx.lineWidth = 2.4;
        ctx.beginPath();
        ctx.moveTo(66, h * 0.54); ctx.quadraticCurveTo(104, h * 0.40, 126, h * 0.24);
        ctx.moveTo(92, h * 0.78); ctx.quadraticCurveTo(124, h * 0.58, 166, h * 0.46);
        ctx.moveTo(158, h * 0.80); ctx.quadraticCurveTo(188, h * 0.64, 212, h * 0.56);
        ctx.stroke();

        // 太湖石标志性「透漏」石洞
        ctx.save();
        ctx.globalCompositeOperation = 'destination-out';
        ctx.beginPath();
        ctx.ellipse(124, h * 0.48, 16, 20, 0.25, 0, Math.PI * 2);
        ctx.fill();
        if (!isGarden) {
          ctx.beginPath();
          ctx.ellipse(86, h * 0.70, 11, 12, -0.2, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.restore();

        // 石洞边缘墨线勾勒
        ctx.strokeStyle = '#3E433E';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.ellipse(124, h * 0.48, 16, 20, 0.25, 0, Math.PI * 2);
        ctx.stroke();

        // 石峰间点缀青苔、一株小迎客松/红花灌丛
        const mossSpots = [
          [78, h * 0.42, 14, 7],
          [156, h * 0.34, 16, 8],
          [56, h * 0.82, 18, 8],
          [194, h * 0.76, 16, 8],
        ];
        mossSpots.forEach(([mx, my, rx, ry]) => {
          ctx.fillStyle = isGarden ? '#6C906A' : '#5F8466';
          ctx.beginPath();
          ctx.ellipse(mx, my, rx, ry, 0.15, 0, Math.PI * 2);
          ctx.fill();
        });

        // 石缝小青松枝或庭院盆梅
        ctx.strokeStyle = '#5C4028';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(156, h * 0.36);
        ctx.quadraticCurveTo(184, h * 0.22, 208, h * 0.26);
        ctx.stroke();
        ctx.fillStyle = isGarden ? '#DF8B7B' : '#4E7358';
        ctx.beginPath();
        ctx.ellipse(202, h * 0.23, 22, 11, -0.1, 0, Math.PI * 2);
        ctx.ellipse(180, h * 0.27, 16, 9, 0.15, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  drawPass(true);
  drawPass(false);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}


/**
 * 12B. 宋代「纯正侧影平行薄剪纸片拼合」人物部件贴图库（参考原版 papertrails 俯视多片卡纸立面架构）
 * 所有侧影部件统一朝右绘制（对应局部 +Z 前进方向）：
 *   - 东西向行进时：严格呈纯正左/右侧面剪影，告别横着走！
 *   - 南北向行进时：呈现清晰纵向多张并排薄卡纸立面 + 头顶圆斗笠/冠帽俯视顶片！
 */
export function createPuppetPartTextures(role = 'townsperson') {
  const key = `puppet_profile_song_v2_${role}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const palettes = {
    scholar: { robe: '#54889C', robeDark: '#3A6678', inner: '#F7EFE0', sash: '#C95E45', pants: '#3E535E', hat: '#E5BF64', hatType: 'bamboo_hat', prop: 'fan', hasPack: true },
    peddler: { robe: '#C9985E', robeDark: '#996D3C', inner: '#F3E8D0', sash: '#6E9172', pants: '#5E4B38', hat: '#E4BF68', hatType: 'bamboo_hat', prop: 'staff', hasPack: false },
    townsperson: { robe: '#7F9B7A', robeDark: '#5A7356', inner: '#F4ECDA', sash: '#C6854E', pants: '#4E574A', hat: '#3C362E', hatType: 'soft_cap', prop: 'none', hasPack: false },
    lady: { robe: '#DF806E', robeDark: '#B85A4B', inner: '#FAF1DD', sash: '#E5B75C', pants: '#C96F62', hat: '#2E2620', hatType: 'hair_bun', prop: 'round_fan', hasPack: false },
    boatman: { robe: '#B38559', robeDark: '#825C38', inner: '#F2E7CF', sash: '#5F848E', pants: '#4C3D2E', hat: '#E2BE66', hatType: 'bamboo_hat', prop: 'staff', hasPack: false },
    guard: { robe: '#657882', robeDark: '#455660', inner: '#C4684B', sash: '#D9AD52', pants: '#3E464A', hat: '#5A6870', hatType: 'song_helm', prop: 'spear', hasPack: false },
    delivery: { robe: '#F2E6CC', robeDark: '#CBB998', inner: '#5D7E8A', sash: '#5D7E8A', pants: '#4E4438', hat: '#EFE8D8', hatType: 'headscarf', prop: 'tray', hasPack: false },
    // 新增 6 套高辨识度北宋俯视冠帽与装束
    official: { robe: '#B84735', robeDark: '#8C3022', inner: '#FBF3E2', sash: '#E7C873', pants: '#3B2F28', hat: '#242321', hatType: 'official_wings', prop: 'hu_tablet', hasPack: false },
    literati: { robe: '#5C7C85', robeDark: '#3E5962', inner: '#FAF2E1', sash: '#C9984E', pants: '#3A464C', hat: '#2A2724', hatType: 'dongpo', prop: 'fan', hasPack: false },
    veiled_lady: { robe: '#94AD86', robeDark: '#6B855E', inner: '#FBF4E4', sash: '#DF8874', pants: '#738C69', hat: '#E2CA8E', hatType: 'weimao', prop: 'round_fan', hasPack: false },
    taoist: { robe: '#647C88', robeDark: '#465B66', inner: '#EFE7D2', sash: '#E7DEC4', pants: '#3B4850', hat: '#3A3229', hatType: 'taoist_crown', prop: 'whisk', hasPack: false },
    monk: { robe: '#C98A46', robeDark: '#9A642B', inner: '#EEDAB8', sash: '#7E4D29', pants: '#6E4C2E', hat: '#F4DFBE', hatType: 'monk_shaved', prop: 'beads', hasPack: false },
    merchant_hu: { robe: '#8C4E5A', robeDark: '#66343E', inner: '#F4E5C8', sash: '#E2B454', pants: '#4B3A35', hat: '#7A3E30', hatType: 'hu_felt_hat', prop: 'staff', hasPack: false },
  };
  const pal = palettes[role] || palettes.townsperson;

  const makePart = (w, h, drawFn) => {
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    drawFn(ctx, w, h, true);
    drawFn(ctx, w, h, false);
    return finalizeTexture(c);
  };

  // 1. 纯正侧影头部 + 宋代冠帽（人物面朝右 +X，对应前进方向 +Z！）
  const headMap = makePart(160, 160, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 7 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    const cx = w * 0.48;
    const cy = h * 0.62;

    // 侧脸轮廓（右侧略带微挺鼻尖与柔和下颌）
    ctx.fillStyle = col('#F7E5C4');
    ctx.beginPath();
    ctx.arc(cx, cy, 30 + pad * 0.7, 0, Math.PI * 2);
    ctx.fill();
    // 鼻尖侧影
    ctx.beginPath();
    ctx.moveTo(cx + 22, cy - 6);
    ctx.lineTo(cx + 35 + pad * 0.5, cy + 4);
    ctx.lineTo(cx + 24, cy + 12);
    ctx.closePath();
    ctx.fill();

    // 脑后黑发髻/发辫（僧侣为光头不画黑发）
    if (pal.hatType !== 'monk_shaved') {
      ctx.fillStyle = col('#2E2620');
      ctx.beginPath();
      ctx.arc(cx - 12, cy - 6, 26 + pad * 0.5, Math.PI * 0.55, Math.PI * 1.75);
      ctx.fill();
    }

    // 宋代侧影冠帽
    if (pal.hatType === 'bamboo_hat' || pal.hatType === 'weimao') {
      ctx.fillStyle = col(pal.hat);
      ctx.beginPath();
      ctx.moveTo(14 - pad, cy - 10);
      ctx.quadraticCurveTo(cx + 2, 22 - pad, w - 12 + pad, cy - 10);
      ctx.quadraticCurveTo(cx, cy + 2 + pad * 0.4, 14 - pad, cy - 10);
      ctx.closePath();
      ctx.fill();
      if (!isOutline) {
        ctx.strokeStyle = '#7E5E32';
        ctx.lineWidth = 2.4;
        ctx.stroke();
      }
    } else if (pal.hatType === 'official_wings') {
      // 宋代展脚幞头侧影
      ctx.fillStyle = col('#242321');
      ctx.beginPath();
      ctx.roundRect(cx - 24 - pad * 0.5, 34 - pad * 0.5, 48 + pad, 34 + pad * 0.6, 8);
      ctx.fill();
    } else if (pal.hatType === 'dongpo') {
      // 北宋文人东坡巾侧影 + 脑后飘带
      ctx.fillStyle = col(pal.hat);
      ctx.beginPath();
      ctx.roundRect(cx - 26 - pad * 0.5, 24 - pad * 0.5, 50 + pad, 46 + pad * 0.6, 10);
      ctx.fill();
      ctx.fillRect(cx - 38 - pad * 0.4, cy - 18, 22, 10 + pad * 0.3);
    } else if (pal.hatType === 'taoist_crown') {
      // 宋代混元莲花道冠侧影 + 玉簪
      ctx.fillStyle = col('#3A3229');
      ctx.beginPath();
      ctx.roundRect(cx - 18 - pad * 0.4, 24 - pad * 0.5, 34 + pad * 0.8, 36 + pad * 0.5, 8);
      ctx.fill();
      if (!isOutline) {
        ctx.strokeStyle = '#E5D9B5';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 26, 40); ctx.lineTo(cx + 22, 42);
        ctx.stroke();
      }
    } else if (pal.hatType === 'monk_shaved') {
      // 游方僧侣光头（微点戒疤）
      if (!isOutline) {
        ctx.fillStyle = '#9D7B5A';
        ctx.beginPath();
        ctx.arc(cx + 12, cy - 18, 2.2, 0, Math.PI * 2);
        ctx.arc(cx + 5, cy - 21, 2.2, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pal.hatType === 'hu_felt_hat') {
      // 西域胡商尖顶卷檐毡帽侧影
      ctx.fillStyle = col('#7A3E30');
      ctx.beginPath();
      ctx.moveTo(cx - 32 - pad, cy - 12);
      ctx.lineTo(cx - 4, 16 - pad);
      ctx.lineTo(cx + 30 + pad, cy - 12);
      ctx.closePath();
      ctx.fill();
      if (!isOutline) {
        ctx.strokeStyle = '#E2B454';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(cx - 30, cy - 12); ctx.lineTo(cx + 28, cy - 12);
        ctx.stroke();
      }
    } else if (pal.hatType === 'hair_bun') {
      ctx.fillStyle = col(pal.hat);
      ctx.beginPath();
      ctx.ellipse(cx - 14, 42, 20 + pad * 0.5, 16 + pad * 0.5, -0.2, 0, Math.PI * 2);
      ctx.fill();
      if (!isOutline) {
        ctx.strokeStyle = '#EAB84E';
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.moveTo(cx - 36, 36); ctx.lineTo(cx + 12, 46);
        ctx.stroke();
        ctx.fillStyle = '#E87664';
        ctx.beginPath();
        ctx.arc(cx - 4, 44, 6, 0, Math.PI * 2);
        ctx.fill();
      }
    } else if (pal.hatType === 'song_helm') {
      ctx.fillStyle = col('#526068');
      ctx.beginPath();
      ctx.moveTo(26 - pad, cy - 12);
      ctx.quadraticCurveTo(cx, 22 - pad, w - 24 + pad, cy - 10);
      ctx.lineTo(w - 28 + pad, cy - 2);
      ctx.lineTo(28 - pad, cy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = col('#C84D38');
      ctx.beginPath();
      ctx.arc(cx - 2, 26, 8 + pad * 0.4, 0, Math.PI * 2);
      ctx.fill();
    } else if (pal.hatType === 'headscarf') {
      ctx.fillStyle = col(pal.hat);
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 12, 31 + pad * 0.5, Math.PI * 0.85, Math.PI * 2.02);
      ctx.fill();
      ctx.fillRect(cx - 40 - pad * 0.4, cy - 14, 18, 12);
    } else {
      ctx.fillStyle = col(pal.hat);
      ctx.beginPath();
      ctx.arc(cx - 2, cy - 10, 31 + pad * 0.5, Math.PI * 0.9, Math.PI * 2.02);
      ctx.fill();
    }

    if (!isOutline) {
      // 单侧眉眼（朝右看，呈现纯正侧脸！）
      ctx.fillStyle = '#2E241C';
      ctx.beginPath();
      ctx.arc(cx + 14, cy - 1, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3E3228';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + 8, cy - 10); ctx.lineTo(cx + 20, cy - 9);
      ctx.stroke();
      ctx.fillStyle = 'rgba(218, 124, 106, 0.36)';
      ctx.beginPath();
      ctx.arc(cx + 10, cy + 8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8A5644';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 16, cy + 14); ctx.lineTo(cx + 24, cy + 12);
      ctx.stroke();
    }
  });

  // 1C. 无帽清爽侧影头部（撑油纸伞时自动切换，绝不在伞下重复戴帽！）
  const headNoHatMap = makePart(160, 160, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 7 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    const cx = w * 0.48;
    const cy = h * 0.62;
    ctx.fillStyle = col('#F7E5C4');
    ctx.beginPath();
    ctx.arc(cx, cy, 30 + pad * 0.7, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(cx + 22, cy - 6);
    ctx.lineTo(cx + 35 + pad * 0.5, cy + 4);
    ctx.lineTo(cx + 24, cy + 12);
    ctx.closePath();
    ctx.fill();
    if (pal.hatType !== 'monk_shaved') {
      // 清爽宋式束发乌发顶与脑后发髻（无任何冠帽）
      ctx.fillStyle = col('#2E2620');
      ctx.beginPath();
      ctx.arc(cx - 6, cy - 8, 29 + pad * 0.6, Math.PI * 0.75, Math.PI * 1.98);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(cx - 18, cy - 22, 13 + pad * 0.4, 10 + pad * 0.4, -0.25, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!isOutline) {
      ctx.fillStyle = '#2E241C';
      ctx.beginPath();
      ctx.arc(cx + 14, cy - 1, 3.3, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#3E3228';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx + 8, cy - 10); ctx.lineTo(cx + 20, cy - 9);
      ctx.stroke();
      ctx.fillStyle = 'rgba(218, 124, 106, 0.36)';
      ctx.beginPath();
      ctx.arc(cx + 10, cy + 8, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8A5644';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 16, cy + 14); ctx.lineTo(cx + 24, cy + 12);
      ctx.stroke();
    }
  });

  // 1B. 水平顶视圆盘冠帽贴图（复刻用户参考图：俯视/背影看到一顶精美的圆斗笠或宋帽顶面！）
  const hatTopMap = makePart(144, 144, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 6 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    const cx = w * 0.5;
    const cy = h * 0.5;
    if (pal.hatType === 'bamboo_hat') {
      // 参考图同款大圆金黄编织草帽/竹斗笠顶面！
      ctx.fillStyle = col('#E6BE62');
      ctx.beginPath();
      ctx.arc(cx, cy, 58 + pad, 0, Math.PI * 2);
      ctx.fill();
      if (!isOutline) {
        ctx.strokeStyle = '#A67834';
        ctx.lineWidth = 2.6;
        ctx.stroke();
        // 朱红帽带圈 + 斗笠中央圆顶
        ctx.strokeStyle = '#C9543B';
        ctx.lineWidth = 6;
        ctx.beginPath();
        ctx.arc(cx, cy, 30, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = '#DFB252';
        ctx.beginPath();
        ctx.arc(cx, cy, 26, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#9C702E';
        ctx.lineWidth = 2;
        ctx.stroke();
        // 竹篾放射细线
        ctx.strokeStyle = 'rgba(138, 98, 42, 0.35)';
        ctx.lineWidth = 1.4;
        for (let a = 0; a < 12; a++) {
          const ang = (a / 12) * Math.PI * 2;
          ctx.beginPath();
          ctx.moveTo(cx + Math.cos(ang) * 28, cy + Math.sin(ang) * 28);
          ctx.lineTo(cx + Math.cos(ang) * 56, cy + Math.sin(ang) * 56);
          ctx.stroke();
        }
      }
    } else if (pal.hatType === 'song_helm') {
      ctx.fillStyle = col('#526068');
      ctx.beginPath();
      ctx.arc(cx, cy, 44 + pad, 0, Math.PI * 2);
      ctx.fill();
      if (!isOutline) {
        ctx.strokeStyle = '#333C42';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = '#C84D38';
        ctx.beginPath();
        ctx.arc(cx, cy, 12, 0, Math.PI * 2);
        ctx.fill();
      }
    } else {
      // 文人东坡巾 / 软帽 / 发髻精致圆顶
      ctx.fillStyle = col(pal.hat);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 34 + pad, 30 + pad, 0, 0, Math.PI * 2);
      ctx.fill();
      if (!isOutline && pal.hatType === 'hair_bun') {
        ctx.strokeStyle = '#EAB84E';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 42, cy); ctx.lineTo(cx + 42, cy);
        ctx.stroke();
      }
    }
  });

  // 2. 侧影宋袍躯干剪纸片（面朝右 +X，衣摆自然向后微扬，极富宋画动感！）
  const torsoMap = makePart(144, 192, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 7 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    const cx = w * 0.5;

    ctx.fillStyle = col(pal.robe);
    ctx.beginPath();
    ctx.moveTo(cx - 24 - pad, 16 - pad * 0.4);
    ctx.lineTo(cx + 26 + pad, 16 - pad * 0.4);
    ctx.quadraticCurveTo(cx + 36 + pad, h * 0.52, cx + 42 + pad, h - 14 + pad * 0.4);
    ctx.quadraticCurveTo(cx - 4, h - 8 + pad * 0.4, cx - 44 - pad, h - 14 + pad * 0.4);
    ctx.quadraticCurveTo(cx - 34 - pad, h * 0.54, cx - 24 - pad, 16 - pad * 0.4);
    ctx.closePath();
    ctx.fill();

    if (!isOutline) {
      const g = ctx.createLinearGradient(cx - 40, 0, cx + 40, 0);
      g.addColorStop(0, 'rgba(38, 28, 18, 0.16)');
      g.addColorStop(0.65, 'rgba(255, 250, 236, 0.10)');
      g.addColorStop(1, 'rgba(255, 250, 236, 0.22)');
      ctx.fillStyle = g;
      ctx.fill();

      // 侧影前襟亮边
      ctx.strokeStyle = pal.inner;
      ctx.lineWidth = 6;
      ctx.beginPath();
      ctx.moveTo(cx + 18, 20);
      ctx.quadraticCurveTo(cx + 26, h * 0.5, cx + 32, h - 18);
      ctx.stroke();

      if (role === 'guard') {
        ctx.fillStyle = '#4B5960';
        ctx.fillRect(cx - 24, 34, 48, 62);
        ctx.strokeStyle = '#D9B66C';
        ctx.lineWidth = 1.6;
        for (let ry = 44; ry < 92; ry += 12) {
          ctx.beginPath();
          ctx.moveTo(cx - 22, ry); ctx.lineTo(cx + 22, ry);
          ctx.stroke();
        }
      } else if (role === 'delivery') {
        ctx.fillStyle = '#597986';
        ctx.fillRect(cx - 8, 92, 38, 80);
      }

      // 丝绦腰带（带身后微飘带尾）
      ctx.fillStyle = pal.sash;
      ctx.fillRect(cx - 30, 90, 62, 14);
      ctx.strokeStyle = '#3B2D22';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 30, 90, 62, 14);

      ctx.strokeStyle = '#433529';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 24, 16);
      ctx.lineTo(cx + 26, 16);
      ctx.quadraticCurveTo(cx + 36, h * 0.52, cx + 42, h - 14);
      ctx.quadraticCurveTo(cx - 4, h - 8, cx - 44, h - 14);
      ctx.quadraticCurveTo(cx - 34, h * 0.54, cx - 24, 16);
      ctx.stroke();
    }
  });

  // 3. 侧影宽袖臂剪纸片（手臂微向前弯朝右，右臂附带折扇/团扇/食盘！）
  const makeArmTex = (isRight) =>
    makePart(112, 160, (ctx, w, h, isOutline) => {
      const pad = isOutline ? 6 : 0;
      const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
      const cx = w * 0.44;

      ctx.fillStyle = col(pal.robeDark);
      ctx.beginPath();
      ctx.moveTo(cx - 12 - pad * 0.5, 14 - pad * 0.5);
      ctx.quadraticCurveTo(cx + 14 + pad * 0.5, 16, cx + 26 + pad, 102);
      ctx.quadraticCurveTo(cx + 4, 120 + pad * 0.5, cx - 18 - pad, 104);
      ctx.closePath();
      ctx.fill();

      // 向前伸出的小手
      ctx.fillStyle = col('#F7E5C4');
      ctx.beginPath();
      ctx.arc(cx + 12, 114, 10 + pad * 0.4, 0, Math.PI * 2);
      ctx.fill();

      if (isRight && pal.prop === 'fan') {
        ctx.fillStyle = col('#FAF3DF');
        ctx.beginPath();
        ctx.moveTo(cx + 14, 116);
        ctx.arc(cx + 14, 116, 30 + pad * 0.4, -0.7, 0.85);
        ctx.closePath();
        ctx.fill();
        if (!isOutline) {
          ctx.strokeStyle = '#6E5034';
          ctx.lineWidth = 2;
          ctx.stroke();
        }
      } else if (isRight && pal.prop === 'round_fan') {
        ctx.fillStyle = col('#FBF2DA');
        ctx.beginPath();
        ctx.arc(cx + 26, 116, 19 + pad * 0.4, 0, Math.PI * 2);
        ctx.fill();
        if (!isOutline) {
          ctx.strokeStyle = '#C96A54';
          ctx.lineWidth = 2.2;
          ctx.stroke();
        }
      } else if (isRight && pal.prop === 'tray') {
        ctx.fillStyle = col('#B4563E');
        ctx.fillRect(cx + 2, 106 - pad * 0.3, 46 + pad * 0.6, 12 + pad * 0.4);
      } else if (isRight && pal.prop === 'hu_tablet') {
        // 官员手执象牙笏板
        ctx.fillStyle = col('#FAF3DF');
        ctx.fillRect(cx + 12, 74 - pad * 0.3, 12 + pad * 0.4, 42 + pad * 0.5);
      } else if (isRight && pal.prop === 'whisk') {
        // 道士手执白马尾拂尘
        ctx.strokeStyle = col('#7D5532');
        ctx.lineWidth = 5 + pad * 0.5;
        ctx.beginPath();
        ctx.moveTo(cx + 12, 118); ctx.lineTo(cx + 28, 86);
        ctx.stroke();
        ctx.fillStyle = col('#FAF4E4');
        ctx.beginPath();
        ctx.ellipse(cx + 32, 76, 12 + pad * 0.4, 18 + pad * 0.4, 0.3, 0, Math.PI * 2);
        ctx.fill();
      } else if (isRight && pal.prop === 'beads') {
        // 僧侣手持木念珠
        if (!isOutline) {
          ctx.strokeStyle = '#6E4524';
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(cx + 18, 122, 10, 0, Math.PI * 2);
          ctx.stroke();
        }
      }

      if (!isOutline) {
        ctx.strokeStyle = '#3E3228';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.moveTo(cx - 12, 14);
        ctx.quadraticCurveTo(cx + 14, 16, cx + 26, 102);
        ctx.quadraticCurveTo(cx + 4, 118, cx - 18, 104);
        ctx.closePath();
        ctx.stroke();
      }
    });

  // 4. 侧影裤腿与朝右布鞋剪纸片（鞋尖明确朝右 = 前进方向！）
  const legMap = makePart(72, 128, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 6 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    const cx = w * 0.42;

    ctx.fillStyle = col(pal.pants);
    ctx.beginPath();
    ctx.roundRect(cx - 12 - pad * 0.4, 10 - pad * 0.4, 24 + pad * 0.8, 86 + pad * 0.8, 8);
    ctx.fill();

    // 鞋尖朝右的宋代翘头布鞋
    ctx.fillStyle = col('#3B3129');
    ctx.beginPath();
    ctx.ellipse(cx + 10, 104, 20 + pad * 0.4, 10 + pad * 0.4, 0, 0, Math.PI * 2);
    ctx.fill();

    if (!isOutline) {
      ctx.strokeStyle = '#2E251E';
      ctx.lineWidth = 2;
      ctx.stroke();
    }
  });

  // 5. 正/背面宽幅宋袍剪纸片（沿 XY 平面与侧影身片十字正交插接，让南北向正/背视角身体饱满立体！）
  const torsoFrontMap = makePart(160, 192, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 7 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    const cx = w * 0.5;

    ctx.fillStyle = col(pal.robe);
    ctx.beginPath();
    ctx.moveTo(cx - 34 - pad, 16 - pad * 0.4);
    ctx.lineTo(cx + 34 + pad, 16 - pad * 0.4);
    ctx.quadraticCurveTo(cx + 50 + pad, h * 0.54, cx + 54 + pad, h - 14 + pad * 0.4);
    ctx.quadraticCurveTo(cx, h - 6 + pad * 0.4, cx - 54 - pad, h - 14 + pad * 0.4);
    ctx.quadraticCurveTo(cx - 50 - pad, h * 0.54, cx - 34 - pad, 16 - pad * 0.4);
    ctx.closePath();
    ctx.fill();

    if (!isOutline) {
      const g = ctx.createLinearGradient(0, 16, 0, h - 14);
      g.addColorStop(0, 'rgba(255, 250, 236, 0.16)');
      g.addColorStop(1, 'rgba(42, 30, 18, 0.16)');
      ctx.fillStyle = g;
      ctx.fill();

      // 宋式交领右衽领口
      ctx.strokeStyle = pal.inner;
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(cx - 18, 18); ctx.lineTo(cx + 10, 62);
      ctx.moveTo(cx + 18, 18); ctx.lineTo(cx - 2, 48);
      ctx.stroke();
      ctx.strokeStyle = '#3E3228';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      if (role === 'guard') {
        ctx.fillStyle = '#4B5960';
        ctx.fillRect(cx - 30, 38, 60, 62);
        ctx.strokeStyle = '#D9B66C';
        ctx.lineWidth = 1.6;
        for (let ry = 48; ry < 96; ry += 12) {
          ctx.beginPath();
          ctx.moveTo(cx - 28, ry); ctx.lineTo(cx + 28, ry);
          ctx.stroke();
        }
      } else if (role === 'delivery') {
        ctx.fillStyle = '#597986';
        ctx.fillRect(cx - 26, 92, 52, 82);
      }

      // 腰带
      ctx.fillStyle = pal.sash;
      ctx.fillRect(cx - 40, 92, 80, 14);
      ctx.strokeStyle = '#3B2D22';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 40, 92, 80, 14);

      ctx.strokeStyle = '#433529';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 34, 16);
      ctx.lineTo(cx + 34, 16);
      ctx.quadraticCurveTo(cx + 50, h * 0.54, cx + 54, h - 14);
      ctx.quadraticCurveTo(cx, h - 6, cx - 54, h - 14);
      ctx.quadraticCurveTo(cx - 50, h * 0.54, cx - 34, 16);
      ctx.stroke();
    }
  });

  // 5B. 背面宽幅宋袍剪纸片（朝北行走背影展示整洁宋袍后背与腰带，不穿帮显示前领口！）
  const torsoBackMap = makePart(160, 192, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 7 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    const cx = w * 0.5;

    ctx.fillStyle = col(pal.robe);
    ctx.beginPath();
    ctx.moveTo(cx - 34 - pad, 16 - pad * 0.4);
    ctx.lineTo(cx + 34 + pad, 16 - pad * 0.4);
    ctx.quadraticCurveTo(cx + 50 + pad, h * 0.54, cx + 54 + pad, h - 14 + pad * 0.4);
    ctx.quadraticCurveTo(cx, h - 6 + pad * 0.4, cx - 54 - pad, h - 14 + pad * 0.4);
    ctx.quadraticCurveTo(cx - 50 - pad, h * 0.54, cx - 34 - pad, 16 - pad * 0.4);
    ctx.closePath();
    ctx.fill();

    if (!isOutline) {
      const g = ctx.createLinearGradient(0, 16, 0, h - 14);
      g.addColorStop(0, 'rgba(255, 250, 236, 0.14)');
      g.addColorStop(1, 'rgba(42, 30, 18, 0.20)');
      ctx.fillStyle = g;
      ctx.fill();

      // 后领圆缘与中缝衣褶
      ctx.strokeStyle = pal.inner;
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, 18, 16, 0.15, Math.PI - 0.15);
      ctx.stroke();

      ctx.strokeStyle = 'rgba(52, 38, 26, 0.26)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx, 28); ctx.lineTo(cx, h - 16);
      ctx.stroke();

      // 后腰带与垂带结
      ctx.fillStyle = pal.sash;
      ctx.fillRect(cx - 40, 92, 80, 14);
      ctx.strokeStyle = '#3B2D22';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 40, 92, 80, 14);
      ctx.fillStyle = pal.sash;
      ctx.fillRect(cx - 8, 104, 16, 28);
      ctx.strokeRect(cx - 8, 104, 16, 28);

      ctx.strokeStyle = '#433529';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.moveTo(cx - 34, 16);
      ctx.lineTo(cx + 34, 16);
      ctx.quadraticCurveTo(cx + 50, h * 0.54, cx + 54, h - 14);
      ctx.quadraticCurveTo(cx, h - 6, cx - 54, h - 14);
      ctx.quadraticCurveTo(cx - 50, h * 0.54, cx - 34, 16);
      ctx.stroke();
    }
  });

  // 6. 正脸温润面容剪纸片（与侧脸十字插槽，朝南正面走时可见端正五官！）
  const headFrontMap = makePart(144, 144, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 7 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    const cx = w * 0.5;
    const cy = h * 0.58;
    ctx.fillStyle = col('#F7E5C4');
    ctx.beginPath();
    ctx.arc(cx, cy, 32 + pad * 0.7, 0, Math.PI * 2);
    ctx.fill();
    // 两侧鬓发
    ctx.fillStyle = col('#2E2620');
    ctx.beginPath();
    ctx.arc(cx, cy - 10, 32 + pad * 0.6, Math.PI * 0.95, Math.PI * 2.05);
    ctx.fill();
    if (!isOutline) {
      ctx.strokeStyle = '#3E3228';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(cx, cy, 32, 0.15, Math.PI - 0.15);
      ctx.stroke();
      ctx.fillStyle = '#2E241C';
      ctx.beginPath();
      ctx.arc(cx - 11, cy + 2, 3.2, 0, Math.PI * 2);
      ctx.arc(cx + 11, cy + 2, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = 'rgba(218, 124, 106, 0.34)';
      ctx.beginPath();
      ctx.arc(cx - 18, cy + 10, 5, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy + 10, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#8A5644';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(cx, cy + 12, 6, 0.2, Math.PI - 0.2);
      ctx.stroke();
    }
  });

  // 6B. 后脑黑发剪纸片（朝北行走背影展示墨黑发髻与后颈，不透出五官！）
  const headBackMap = makePart(144, 144, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 7 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    const cx = w * 0.5;
    const cy = h * 0.58;
    // 略露一点后颈肤色
    ctx.fillStyle = col('#F1DCBA');
    ctx.beginPath();
    ctx.arc(cx, cy + 10, 22 + pad * 0.5, 0, Math.PI * 2);
    ctx.fill();
    // 饱满墨发后脑勺
    ctx.fillStyle = col('#2E2620');
    ctx.beginPath();
    ctx.arc(cx, cy - 2, 32 + pad * 0.7, 0, Math.PI * 2);
    ctx.fill();
    if (!isOutline) {
      ctx.strokeStyle = 'rgba(92, 78, 66, 0.45)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.arc(cx, cy - 4, 22, Math.PI * 0.15, Math.PI * 0.85);
      ctx.stroke();
    }
  });

  // 7. 宋式圆锥竹编斗笠纹理（自然竹黄底色 + 细密放射竹篾与编织纬圈 + 深竹青/深褐锁边）
  const bambooConeMap = makePart(256, 128, (ctx, w, h, isOutline) => {
    if (isOutline) return;
    const isScholar = role === 'scholar';
    paintSilkBase(ctx, w, h, isScholar ? '#DFC178' : '#E3B95D');
    // 柔和顶部至笠檐明暗渐变（增强圆锥立体光影）
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0.0, 'rgba(255, 246, 214, 0.26)');
    g.addColorStop(0.55, 'rgba(218, 178, 92, 0.06)');
    g.addColorStop(1.0, 'rgba(116, 82, 34, 0.28)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, w, h);

    // 细密竹编同心纬圈
    for (let y = 10; y < h - 12; y += 11) {
      ctx.strokeStyle = y % 22 === 10 ? 'rgba(148, 106, 44, 0.36)' : 'rgba(252, 238, 188, 0.32)';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(w, y);
      ctx.stroke();
    }
    // 放射竹篾骨架经线
    ctx.strokeStyle = 'rgba(112, 78, 30, 0.40)';
    ctx.lineWidth = 1.6;
    for (let x = 0; x < w; x += 16) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, h);
      ctx.stroke();
    }
    // 宋式斗笠收口包边（书生配黛青细布收边，市井货郎配深褐竹圈收边）
    ctx.fillStyle = isScholar ? '#45616A' : '#8F622C';
    ctx.fillRect(0, h - 10, w, 10);
    ctx.strokeStyle = '#3B2C1B';
    ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(0, h - 10);
    ctx.lineTo(w, h - 10);
    ctx.stroke();
  });

  const result = {
    headMap,
    headNoHatMap,
    headFrontMap,
    headBackMap,
    hatTopMap,
    bambooConeMap,
    hatType: pal.hatType,
    hasPack: Boolean(pal.hasPack),
    torsoMap,
    torsoFrontMap,
    torsoBackMap,
    armLMap: makeArmTex(false),
    armRMap: makeArmTex(true),
    legMap,
    prop: pal.prop,
  };
  textureCache.set(key, result);
  return result;
}

/**
 * 12C. 拆离式纯载具贴图（插柳花轿厢 / 独轮货车车身 / 驮炭小毛驴，搭配独立多关节迈步纸片人！）
 */
export function createCarrierTexture(type = 'sedan_body') {
  const key = `carrier_pure_v1_${type}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const w = 320;
  const h = 240;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const drawPass = (isOutline) => {
    const pad = isOutline ? 8 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';

    if (type === 'sedan_body') {
      // 长轿杆（前后伸出交由两位可动斗笠轿夫抬起！）
      ctx.strokeStyle = col('#8B5F3B');
      ctx.lineWidth = 10 + pad * 1.4;
      ctx.beginPath();
      ctx.moveTo(14, h * 0.62);
      ctx.lineTo(w - 14, h * 0.62);
      ctx.stroke();

      // 青帘暖轿厢
      ctx.fillStyle = col('#5D8494');
      ctx.fillRect(98 - pad, 76 - pad, 124 + pad * 2, 112 + pad * 2);
      // 朱顶与清明插柳枝
      ctx.fillStyle = col('#CE6248');
      ctx.beginPath();
      ctx.moveTo(86 - pad, 82);
      ctx.lineTo(160, 44 - pad);
      ctx.lineTo(234 + pad, 82);
      ctx.closePath();
      ctx.fill();

      ctx.strokeStyle = col('#7EA66E');
      ctx.lineWidth = 5 + pad * 0.7;
      ctx.beginPath();
      ctx.moveTo(160, 48); ctx.quadraticCurveTo(134, 18, 114, 38);
      ctx.moveTo(160, 48); ctx.quadraticCurveTo(186, 18, 208, 38);
      ctx.stroke();

      if (!isOutline) {
        ctx.fillStyle = '#F5E8CA';
        ctx.fillRect(126, 98, 68, 52);
        ctx.strokeStyle = '#3E3024';
        ctx.lineWidth = 2.6;
        ctx.strokeRect(126, 98, 68, 52);
      }
    } else if (type === 'wheelbarrow_body') {
      // 独轮货车车架与满载布匹（车轮由独立 3D 可旋转木辐条大轮实时驱动，此处不画死轮！）
      ctx.fillStyle = col('#A47348');
      ctx.fillRect(68 - pad, 134 - pad, 198 + pad * 2, 20 + pad);
      // 支撑短脚
      ctx.fillStyle = col('#7A5232');
      ctx.fillRect(198 - pad * 0.4, 150, 12 + pad * 0.8, 54);
      // 满载布匹麻袋
      ctx.fillStyle = col('#E2CA96');
      ctx.beginPath();
      ctx.ellipse(128, 112, 58 + pad, 34 + pad, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col('#CE664C');
      ctx.fillRect(102 - pad * 0.5, 76 - pad * 0.5, 52 + pad, 28 + pad);
    } else if (type === 'donkey_body') {
      // 运炭小毛驴（不含人，搭配后方迈步赶驴斗笠老农！）
      ctx.fillStyle = col('#9B8B7A');
      ctx.beginPath();
      ctx.ellipse(158, 144, 52 + pad, 30 + pad, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = col('#7E7062');
      ctx.lineWidth = 10 + pad;
      ctx.beginPath();
      ctx.moveTo(124, 162); ctx.lineTo(118, 220);
      ctx.moveTo(142, 166); ctx.lineTo(140, 220);
      ctx.moveTo(180, 166); ctx.lineTo(178, 220);
      ctx.moveTo(196, 162); ctx.lineTo(202, 220);
      ctx.stroke();

      ctx.fillStyle = col('#8C7E6E');
      ctx.beginPath();
      ctx.ellipse(98, 108, 24 + pad * 0.6, 15 + pad * 0.6, -0.35, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(104, 96); ctx.lineTo(114, 62 - pad); ctx.lineTo(122, 98);
      ctx.fill();

      // 驴背双竹篓炭筐
      ctx.fillStyle = col('#CBA468');
      ctx.fillRect(128 - pad * 0.5, 98 - pad * 0.5, 62 + pad, 38 + pad);
      if (!isOutline) {
        ctx.fillStyle = '#3D3732';
        ctx.beginPath();
        ctx.arc(146, 98, 10, Math.PI, Math.PI * 2);
        ctx.arc(166, 98, 12, Math.PI, Math.PI * 2);
        ctx.fill();
      }
    }
  };

  drawPass(true);
  drawPass(false);

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

/**
 * 12D. 多关节剪纸四足活体牲畜贴图库（北宋黄牛 / 东郊运炭小毛驴，躯干/头部/四腿/尾巴独立剪纸片！）
 */
export function createQuadrupedPartTextures(kind = 'ox') {
  const key = `quadruped_parts_v1_${kind}`;
  if (textureCache.has(key)) return textureCache.get(key);

  const isOx = kind === 'ox';
  const fur = isOx ? '#B98249' : '#958677';
  const furDark = isOx ? '#8A5B2F' : '#736559';
  const belly = isOx ? '#DEC090' : '#C5B8A6';
  const hoof = '#3A2E26';

  const makePart = (w, h, fn) => {
    const c = makeCanvas(w, h);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, w, h);
    fn(ctx, w, h, true);
    fn(ctx, w, h, false);
    return finalizeTexture(c);
  };

  // 1. 躯干剪纸片（面朝右 +X，对应车队自然前进方向！）
  const bodyMap = makePart(224, 144, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 7 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    ctx.fillStyle = col(fur);
    ctx.beginPath();
    ctx.ellipse(w * 0.5, h * 0.54, isOx ? 82 + pad : 68 + pad, isOx ? 42 + pad : 34 + pad, 0, 0, Math.PI * 2);
    ctx.fill();
    if (!isOutline) {
      // 柔和肚腹亮部与脊背暖暗过渡
      ctx.fillStyle = belly;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.72, isOx ? 56 : 46, isOx ? 16 : 13, 0, 0, Math.PI * 2);
      ctx.fill();

      // 黄牛背峰隆起或毛驴织布鞍垫
      if (isOx) {
        ctx.fillStyle = furDark;
        ctx.beginPath();
        ctx.ellipse(w * 0.68, h * 0.30, 26, 16, 0.15, 0, Math.PI * 2);
        ctx.fill();
        // 木轭套环
        ctx.strokeStyle = '#684324';
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.moveTo(w * 0.78, h * 0.24);
        ctx.lineTo(w * 0.72, h * 0.68);
        ctx.stroke();
      } else {
        // 驴背花布鞍垫与双炭篓侧影
        ctx.fillStyle = '#C9634B';
        ctx.fillRect(w * 0.34, h * 0.26, w * 0.32, h * 0.36);
        ctx.fillStyle = '#CBA468';
        ctx.fillRect(w * 0.30, h * 0.18, w * 0.40, h * 0.30);
        ctx.fillStyle = '#38322C';
        ctx.beginPath();
        ctx.arc(w * 0.44, h * 0.18, 12, Math.PI, Math.PI * 2);
        ctx.arc(w * 0.58, h * 0.18, 13, Math.PI, Math.PI * 2);
        ctx.fill();
      }
      ctx.strokeStyle = '#3E2E22';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.ellipse(w * 0.5, h * 0.54, isOx ? 82 : 68, isOx ? 42 : 34, 0, 0, Math.PI * 2);
      ctx.stroke();
    }
  });

  // 2. 头部剪纸片（面朝右 +X，带牛角/长驴耳）
  const headMap = makePart(128, 128, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 6 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    // 颈部衔接
    ctx.fillStyle = col(fur);
    ctx.beginPath();
    ctx.ellipse(38, 74, 28 + pad * 0.5, 22 + pad * 0.5, -0.35, 0, Math.PI * 2);
    ctx.fill();
    // 头部与吻部
    ctx.beginPath();
    ctx.ellipse(72, 66, isOx ? 30 + pad * 0.6 : 26 + pad * 0.6, isOx ? 20 + pad * 0.5 : 16 + pad * 0.5, 0.28, 0, Math.PI * 2);
    ctx.fill();
    if (isOx) {
      // 弯曲水墨牛角
      ctx.strokeStyle = col('#E9DEC2');
      ctx.lineWidth = 7 + pad * 0.7;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(58, 52);
      ctx.quadraticCurveTo(48, 24, 68, 18);
      ctx.stroke();
    } else {
      // 标志性毛驴竖直长耳
      ctx.fillStyle = col(furDark);
      ctx.beginPath();
      ctx.ellipse(54, 30, 8 + pad * 0.4, 22 + pad * 0.5, -0.22, 0, Math.PI * 2);
      ctx.ellipse(66, 32, 7 + pad * 0.4, 20 + pad * 0.5, 0.1, 0, Math.PI * 2);
      ctx.fill();
    }
    if (!isOutline) {
      ctx.fillStyle = '#E8D2B4';
      ctx.beginPath();
      ctx.ellipse(92, 74, 12, 10, 0.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#2B221A';
      ctx.beginPath();
      ctx.arc(76, 60, 3.6, 0, Math.PI * 2);
      ctx.fill();
      // 缰绳鼻环
      ctx.strokeStyle = '#6E4728';
      ctx.lineWidth = 2.4;
      ctx.beginPath();
      ctx.moveTo(56, 54);
      ctx.lineTo(88, 76);
      ctx.stroke();
    }
  });

  // 3. 独立迈步四足剪纸片（带深色蹄子）
  const legMap = makePart(64, 112, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 5 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    const cx = w * 0.5;
    ctx.fillStyle = col(furDark);
    ctx.beginPath();
    ctx.roundRect(cx - 10 - pad * 0.4, 8 - pad * 0.3, 20 + pad * 0.8, 82 + pad * 0.6, 7);
    ctx.fill();
    ctx.fillStyle = col(hoof);
    ctx.beginPath();
    ctx.roundRect(cx - 11 - pad * 0.4, 82, 24 + pad * 0.8, 18 + pad * 0.4, 5);
    ctx.fill();
    if (!isOutline) {
      ctx.strokeStyle = '#382B20';
      ctx.lineWidth = 2;
      ctx.strokeRect(cx - 10, 10, 20, 86);
    }
  });

  // 4. 甩动尾巴剪纸片
  const tailMap = makePart(48, 88, (ctx, w, h, isOutline) => {
    const pad = isOutline ? 4 : 0;
    const col = (c) => (isOutline ? SONG_PALETTE.silkEdge : c);
    ctx.strokeStyle = col(furDark);
    ctx.lineWidth = 6 + pad;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w * 0.55, 10);
    ctx.quadraticCurveTo(w * 0.34, 44, w * 0.42, 70);
    ctx.stroke();
    ctx.fillStyle = col('#3E3024');
    ctx.beginPath();
    ctx.ellipse(w * 0.42, 74, 7 + pad * 0.4, 11 + pad * 0.4, 0.2, 0, Math.PI * 2);
    ctx.fill();
  });

  const result = { bodyMap, headMap, legMap, tailMap };
  textureCache.set(key, result);
  return result;
}

/**
 * 13. 宋画留白飞白水墨卷云贴图（多层视差远空烟岚云片）
 */
export function createInkCloudTexture(variant = 0) {
  const key = `ink_cloud_v1_${variant}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const w = 320;
  const h = 112;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  const baseFill = variant % 2 === 0 ? 'rgba(250, 245, 232, 0.72)' : 'rgba(244, 238, 222, 0.66)';
  ctx.fillStyle = baseFill;
  const puffs = [
    [92, 62, 58, 24],
    [152, 48, 72, 30],
    [220, 58, 62, 24],
    [176, 68, 86, 20],
    [60, 70, 38, 15],
    [264, 68, 36, 14],
  ];
  puffs.forEach(([x, y, rx, ry]) => {
    ctx.beginPath();
    ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
    ctx.fill();
  });

  // 宋画淡青墨勾云气底纹
  ctx.strokeStyle = 'rgba(116, 134, 132, 0.24)';
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(34, 74);
  ctx.quadraticCurveTo(106, 56, 166, 72);
  ctx.quadraticCurveTo(222, 82, 286, 68);
  ctx.stroke();

  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}

/**
 * 14. 清明细雨人物手持油纸伞顶面纹理
 */
export function createRainUmbrellaTexture(color = '#C95E46') {
  const key = `rain_umbrella_v1_${color}`;
  if (textureCache.has(key)) return textureCache.get(key);
  const w = 160;
  const h = 160;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  paintSilkBase(ctx, w, h, color);
  ctx.strokeStyle = 'rgba(255, 246, 224, 0.34)';
  ctx.lineWidth = 2;
  for (let x = 0; x < w; x += 16) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x, h);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(66, 42, 24, 0.38)';
  ctx.fillRect(0, h - 14, w, 14);
  const tex = finalizeTexture(canvas);
  textureCache.set(key, tex);
  return tex;
}
