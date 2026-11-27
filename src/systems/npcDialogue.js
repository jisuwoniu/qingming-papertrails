import * as THREE from 'three';
import { createArticulatedPaperPerson, animatePaperPuppet } from '../engine/paperStructures.js';

/**
 * 全卷 16 位店铺掌柜与市井 NPC 对话数据（严格贴合对应商铺招牌与《东京梦华录》宋代风物）
 * 书生走近店铺门前自动触发宋风纸卷对白，支持按 E / 点击切换多句，夜市模式下更有专属台词！
 */
export const SHOP_NPCS = [
  // === 第一段：东郊踏青 ===
  {
    id: 'npc_east_farm',
    shop: '东郊庄院',
    name: '张老农',
    role: 'peddler',
    x: 69.2,
    z: -2.4,
    lines: [
      '官人早啊！清明雨后麦苗正旺，俺刚打发骡马驮了几筐好木炭往东京城里送去。',
      '再往西过了溪桥，便是汴河东岸的柳林与虹桥，一路春色好着呢！',
    ],
    nightLines: [
      '天色晚了，庄院里刚温好一壶村酒，官人若不急着进城，不妨歇歇脚。',
    ],
  },
  {
    id: 'npc_creek_tea',
    shop: '溪桥茶亭',
    name: '春茶娘子',
    role: 'veiled_lady',
    x: 45.8,
    z: -2.4,
    lines: [
      '客官踏青辛苦，请坐下喝一盏明前新炒的建溪春茶！',
      '方才好几乘插满柳枝的暖轿打溪桥上过去，都是城里大户人家郊游回来的。',
    ],
    nightLines: [
      '晚风吹过溪桥桃花，茶亭点起灯笼，静听溪水潺潺别有一番雅趣。',
    ],
  },
  {
    id: 'npc_village_wine',
    shop: '清明酒舍',
    name: '村酒老翁',
    role: 'townsperson',
    x: 33.4,
    z: -2.4,
    lines: [
      '“借问酒家何处有”，老汉这儿虽不及城里正店阔气，自家酿的桃花村酒却醇厚得很！',
      '农闲时节，过路脚夫与赶驴汉子总爱来打上半角解乏。',
    ],
  },

  // === 第二段：汴河虹桥与两岸闹市 ===
  {
    id: 'npc_east_teahouse',
    shop: '清茗茶坊',
    name: '陆茶博士',
    role: 'literati',
    x: 15.0,
    z: -2.3,
    lines: [
      '请进请进！紫藤花架下正好凉快，小店备有龙团凤饼与点茶七汤，最宜凭栏观汴河千帆。',
      '往前几步便是大宋一绝「汴河虹桥」，常能瞧见大漕船放倒桅杆穿桥而过的奇景！',
    ],
    nightLines: [
      '入夜后汴河渔火连成一片星河，来一盏清茶听棹歌，胜却人间无数。',
    ],
  },
  {
    id: 'npc_east_noodle',
    shop: '桥东食店',
    name: '面食王掌柜',
    role: 'delivery',
    x: 15.0,
    z: 4.5,
    lines: [
      '热腾腾的羊肉丝面、新出笼的汴京炊饼！客官要来一碗垫垫肚子么？',
      '过了虹桥就是西岸十千脚店与十字街市，越往西越是人声鼎沸！',
    ],
  },
  {
    id: 'npc_rainbow_boatman',
    shop: '汴河虹桥',
    name: '老梢公',
    role: 'boatman',
    x: 4.8,
    z: -1.1,
    lines: [
      '快看桥下！江淮来的千石漕船到了，伙计们正齐声喊号子放倒高桅杆呢！',
      '这虹桥全用巨木贯卯叠梁架成，河心半根柱子也没有，正是为了方便咱南北大船昼夜通行。',
    ],
    nightLines: [
      '夜行汴河全凭桥头与船首这几盏红灯笼引航，波光粼粼煞是好看！',
    ],
  },
  {
    id: 'npc_shiqian_tavern',
    shop: '十千脚店',
    name: '酒保小二',
    role: 'delivery',
    x: -15.2,
    z: -2.1,
    lines: [
      '客官里边请！咱家“十千脚店”门前新扎了五色彩楼欢门，今日新酒刚开封，香飘半条街！',
      '“新丰美酒斗十千”，二楼临窗雅座正对虹桥，喝两盅小酒看市井百态，最是惬意！',
    ],
    nightLines: [
      '东京夜市无宵禁！咱十千脚店通宵达旦灯火通明，丝竹管弦正起，客官快上二楼！',
    ],
  },
  {
    id: 'npc_riverside_tea',
    shop: '临河茶楼',
    name: '说茶老先生',
    role: 'literati',
    x: -13.6,
    z: 4.4,
    lines: [
      '这位公子好雅兴！老朽在这临河茶楼听了三十年汴河涛声，见惯了四海客商云集。',
      '瞧那十字街角，还有位王半仙支着「神卦」幡子给人拆字算前程呢。',
    ],
  },
  {
    id: 'npc_fortune_teller',
    shop: '街角神卦',
    name: '王半仙',
    role: 'taoist',
    x: -21.2,
    z: -1.6,
    lines: [
      '这位贵人请留步！贫道观你眉宇清朗，今日游画必能觅得良辰美景。',
      '悄悄奉送一卦：全卷藏有十二处风物朱砂印，多去东郊溪桥、虹桥与孙羊正店细细寻访，定有大吉！',
    ],
  },
  {
    id: 'npc_silk_shop',
    shop: '汴京丝绸',
    name: '苏绣娘',
    role: 'veiled_lady',
    x: -20.8,
    z: 5.2,
    lines: [
      '官人请看！这批苏杭湖丝与蜀锦昨儿才从汴河码头卸船，轻如蝉翼、色如春霞。',
      '清明踏青裁一身天青罗衫，走在御街上最显风流雅致！',
    ],
  },
  {
    id: 'npc_cold_drink',
    shop: '香饮子坊',
    name: '饮子娘子',
    role: 'lady',
    x: -29.2,
    z: 4.6,
    lines: [
      '紫苏饮子、甘草冰雪凉水、砂糖冷元子！大宋汴京最消暑的香饮子全在咱家！',
      '逛累了喝上一盏冰镇酸梅香饮，保准神清气爽，再逛十里御街都不累！',
    ],
  },
  {
    id: 'npc_city_guard',
    shop: '汴京城门',
    name: '守城军校',
    role: 'guard',
    x: -43.0,
    z: -0.9,
    lines: [
      '前方乃大宋东京汴梁城门！城外设税关查验商货，游人书生可径直穿门洞入城。',
      '方才一队满载西域香药与丝绸的骆驼商队刚出城门，咱汴京真是万国来朝的繁华帝都！',
    ],
    nightLines: [
      '夜色虽深，城门灯火如昼。东京夜游繁盛，进城后去孙羊正店瞧瞧吧！',
    ],
  },

  // === 第三段：城内孙羊正店与御街繁市 ===
  {
    id: 'npc_sunyang_tavern',
    shop: '孙羊正店',
    name: '孙大掌柜',
    role: 'townsperson',
    x: -63.0,
    z: -2.2,
    lines: [
      '欢迎光临「孙羊正店」！京师七十二家正店，惟任店与咱孙羊彩楼欢门最盛！',
      '咱店自有官许酿酒坊，羊羔美酒配水晶脍、炙羊头，便是朝中名士也常来雅集题诗。',
    ],
    nightLines: [
      '夜幕一落，咱孙羊正店门前华灯齐明、丝竹竞奏，直至五更天明不散，方是「东京梦华」！',
    ],
  },
  {
    id: 'npc_storyteller',
    shop: '东京说书楼',
    name: '评话柳先生',
    role: 'literati',
    x: -64.0,
    z: 4.8,
    lines: [
      '啪！惊堂木一拍——诸位看官，今日咱不说三国五代，单表这幅《清明上河图》的百里烟火！',
      '对面是孙羊正店，往西是赵太丞家医铺与文房书肆，一步一景，尽显大宋风华！',
    ],
  },
  {
    id: 'npc_zhao_pharmacy',
    shop: '赵太丞家',
    name: '赵太丞',
    role: 'literati',
    x: -72.8,
    z: -2.3,
    lines: [
      '老夫赵太丞，专精「治酒所伤真方集香丸」与四时风寒丸散，全城皆知！',
      '隔壁孙羊正店饮酒贪杯的客官，次日多半要来老夫这儿抓两剂醒酒健脾汤药，哈哈！',
    ],
    nightLines: [
      '医者仁心，夜间亦留一盏青灯候诊。夜风微凉，公子游画切记添衣保暖。',
    ],
  },
  {
    id: 'npc_bookstore',
    shop: '文房书肆',
    name: '书坊陈掌柜',
    role: 'literati',
    x: -82.0,
    z: 4.2,
    lines: [
      '公子来得巧！小店新到澄心堂宣纸、徽州松烟墨，还有活字精印的宋词选本与经史典籍。',
      '行至此处便是长卷尽头，不妨按 P 键留影一张装裱古绢明信片，将今日游画雅趣收入囊中！',
    ],
  },
];

/**
 * 店铺 NPC 实体渲染 + 走近自动触发对话管理器
 */
export class NPCDialogueSystem {
  constructor(
    scene,
    riverSystem,
    { onDialogueChange = null, onDialogueAnchor = null, onSpeakSound = null, onNpcTalk = null } = {}
  ) {
    this.scene = scene;
    this.riverSystem = riverSystem;
    this.onDialogueChange = onDialogueChange;
    this.onDialogueAnchor = onDialogueAnchor;
    this.onSpeakSound = onSpeakSound;
    this.onNpcTalk = onNpcTalk;

    this.npcs = [];
    this.activeNpc = null;
    this.activeQuestLine = null;
    this.lineIndex = 0;
    this.isNight = false;
    this.playerRole = 'scholar';
    this._projVec = new THREE.Vector3();
  }

  /**
   * 制作 NPC 头顶柔和悬浮的宋风朱砂「言」字气泡提示标
   */
  createBubbleIconTexture() {
    const c = document.createElement('canvas');
    c.width = 96;
    c.height = 96;
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 96, 96);

    // 宣纸圆润小签牌
    ctx.fillStyle = '#FAF3E1';
    ctx.beginPath();
    ctx.arc(48, 42, 30, 0, Math.PI * 2);
    ctx.fill();
    // 尖角
    ctx.beginPath();
    ctx.moveTo(38, 66);
    ctx.lineTo(48, 84);
    ctx.lineTo(58, 66);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#B93E28';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(48, 42, 28, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#B93E28';
    ctx.font = 'bold 30px "Songti SC", "STSong", serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('谈', 48, 43);

    const tex = new THREE.CanvasTexture(c);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  build() {
    const bubbleTex = this.createBubbleIconTexture();
    const bubbleMat = new THREE.MeshBasicMaterial({
      map: bubbleTex,
      transparent: true,
      alphaTest: 0.15,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const bubbleGeo = new THREE.PlaneGeometry(0.56, 0.56);

    for (const cfg of SHOP_NPCS) {
      const person = createArticulatedPaperPerson({ role: cfg.role, height: 1.16 });
      const baseY = this.riverSystem.getSurfaceHeight(cfg.x, cfg.z);
      person.position.set(cfg.x, baseY, cfg.z);

      // 头顶悬浮的「谈」字古风提示标
      const icon = new THREE.Mesh(bubbleGeo, bubbleMat);
      icon.position.set(0, 1.62, 0.08);
      person.add(icon);

      this.scene.add(person);
      this.npcs.push({
        cfg,
        mesh: person,
        icon,
        baseY,
        phase: Math.random() * Math.PI * 2,
      });
    }
  }

  getRoleSalutation() {
    const map = {
      official: '见过大人！',
      veiled_lady: '娘子请留步！',
      literati: '先生好雅兴！',
      taoist: '道长请进！',
      monk: '师父安好！',
    };
    return map[this.playerRole] || '';
  }

  getLinesFor(cfg) {
    const base =
      this.isNight && cfg.nightLines && cfg.nightLines.length > 0
        ? [...cfg.nightLines, ...cfg.lines]
        : cfg.lines;
    const prefix = this.getRoleSalutation();
    const stylized = prefix && base.length > 0 ? [`${prefix}${base[0]}`, ...base.slice(1)] : base;
    if (this.activeNpc?.cfg.id === cfg.id && this.activeQuestLine) {
      return [this.activeQuestLine, ...stylized];
    }
    return stylized;
  }

  emitCurrentDialogue() {
    if (!this.onDialogueChange) return;
    if (!this.activeNpc) {
      this.onDialogueChange(null);
      return;
    }
    const cfg = this.activeNpc.cfg;
    const lines = this.getLinesFor(cfg);
    const idx = this.lineIndex % lines.length;
    this.onDialogueChange({
      id: cfg.id,
      shop: cfg.shop,
      name: cfg.name,
      text: lines[idx],
      index: idx,
      total: lines.length,
    });
  }

  /**
   * 切换到当前 NPC 的下一句对白（按 E 键或点击对话框触发）
   */
  advanceLine() {
    if (!this.activeNpc) return false;
    const lines = this.getLinesFor(this.activeNpc.cfg);
    this.lineIndex = (this.lineIndex + 1) % lines.length;
    this.emitCurrentDialogue();
    if (this.onSpeakSound) this.onSpeakSound();
    return true;
  }

  dismiss() {
    if (this.activeNpc) {
      this.activeNpc = null;
      this.emitCurrentDialogue();
    }
  }

  update(elapsed, playerPos, canTalk, isNight = false, camera = null, playerRole = 'scholar') {
    this.isNight = isNight;
    if (this.playerRole !== playerRole) {
      this.playerRole = playerRole;
      if (this.activeNpc) this.emitCurrentDialogue();
    }

    // 轻盈呼吸与头顶「谈」标上下微浮动画
    let nearest = null;
    let nearestDist = Infinity;

    for (let i = 0; i < this.npcs.length; i++) {
      const n = this.npcs[i];
      const isTalking = this.activeNpc === n;
      animatePaperPuppet(n.mesh, {
        moving: false,
        elapsed,
        phase: n.phase,
        talking: isTalking,
      });
      // 交谈时 NPC 转向书生；平时斜向迎客展示优雅宋代剪影
      const desiredYaw = isTalking
        ? Math.atan2(playerPos.x - n.cfg.x, playerPos.z - n.cfg.z)
        : n.cfg.x >= 0 ? -Math.PI * 0.38 : Math.PI * 0.38;
      let dy = desiredYaw - n.mesh.rotation.y;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      n.mesh.rotation.y += dy * 0.12;
      // 反向抵消 NPC 朝向旋转，确保头顶「谈」字纸签始终正对画卷镜头清晰可读
      n.icon.rotation.y = -n.mesh.rotation.y;
      n.icon.position.y = 1.62 + Math.sin(elapsed * 3.0 + n.phase) * 0.08;

      if (canTalk) {
        const d = Math.hypot(playerPos.x - n.cfg.x, playerPos.z - n.cfg.z);
        if (d < nearestDist) {
          nearestDist = d;
          nearest = n;
        }
      }
    }

    if (!canTalk) {
      if (this.activeNpc) {
        this.activeNpc.icon.visible = true;
        this.activeNpc = null;
        this.emitCurrentDialogue();
      }
      return;
    }

    // 走近（< 3.3 单位）自动在人物头顶展开气泡纸片；离开（> 4.6 单位）自动折回隐藏
    if (nearest && nearestDist < 3.3) {
      if (this.activeNpc !== nearest) {
        if (this.activeNpc) this.activeNpc.icon.visible = true;
        this.activeNpc = nearest;
        this.activeNpc.icon.visible = false;
        this.activeQuestLine = this.onNpcTalk ? this.onNpcTalk(nearest.cfg.id) : null;
        this.lineIndex = 0;
        this.emitCurrentDialogue();
        if (this.onSpeakSound) this.onSpeakSound();
      }
    } else if (this.activeNpc) {
      const curDist = Math.hypot(
        playerPos.x - this.activeNpc.cfg.x,
        playerPos.z - this.activeNpc.cfg.z
      );
      if (curDist > 4.6) {
        this.activeNpc.icon.visible = true;
        this.activeNpc = null;
        this.activeQuestLine = null;
        this.emitCurrentDialogue();
      }
    }

    // 将正在说话的 NPC 头顶 3D 坐标实时投影到屏幕，驱动头顶折纸气泡纸片精准跟随
    if (this.activeNpc && camera && this.onDialogueAnchor) {
      const { cfg, baseY } = this.activeNpc;
      this._projVec.set(cfg.x, baseY + 1.38, cfg.z).project(camera);
      const inView = this._projVec.z >= -1 && this._projVec.z <= 1;
      const sx = (this._projVec.x * 0.5 + 0.5) * window.innerWidth;
      const sy = (-this._projVec.y * 0.5 + 0.5) * window.innerHeight;
      this.onDialogueAnchor(sx, sy, inView);
    }
  }
}
