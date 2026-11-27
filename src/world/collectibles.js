import * as THREE from 'three';
import { SONG_PALETTE } from '../config/palette.js';

const STORAGE_KEY = 'qingming_papertrails_seals_v2';

/**
 * 12 处《清明上河图》三段全卷经典原画彩蛋打卡点（每段 4 枚，共 12 枚朱砂篆印）
 */
export const SCROLL_SPOTS = [
  // === 第一段 · 东郊踏青（4 枚） ===
  {
    id: 'east_donkey',
    title: '运炭驴队',
    seal: '东郊驮炭',
    section: '东郊踏青',
    x: 70.0,
    z: 2.0,
    quote: '「十里春风踏青路，一溪新绿入东京。」',
    desc: '开卷处东郊麦田起伏，庄院谷仓掩映松柏间，赶驴农夫驮着木炭与农货沿着乡间土路入城赶集。',
  },
  {
    id: 'creek_bridge',
    title: '溪桥踏青',
    seal: '清明踏青',
    section: '东郊踏青',
    x: 56.0,
    z: 1.8,
    quote: '「轿顶插柳春意满，溪桥人语落花间。」',
    desc: '东郊清溪横跨乡间圆木小桥，插柳软轿与游春仕女跨桥西行，凉亭桃花与牧羊黄牛相映成趣。',
  },
  {
    id: 'willow_dock',
    title: '柳岸停舟',
    seal: '柳岸泊舟',
    section: '东岸柳林',
    x: 11.8,
    z: -6.8,
    quote: '「汴水春深绿柳垂，轻舟稳泊木栈矶。」',
    desc: '清明时节汴河东岸垂柳抽芽，木栈码头堆满货箱酒桶、泊着轻舟，水陆商旅由此交会。',
  },
  {
    id: 'teahouse_rest',
    title: '清茗茶坊',
    seal: '清茗听风',
    section: '东岸茶肆',
    x: 14.8,
    z: -2.0,
    quote: '「一盏清茶听棹歌，紫藤花影落宣罗。」',
    desc: '临河茶肆悬起青布茶幌，紫藤花架掩映庭院，往来脚夫与踏青游人小坐歇脚，远望汴水千帆。',
  },

  // === 第二段 · 汴河虹桥（4 枚） ===
  {
    id: 'rainbow_mast',
    title: '虹桥放桅',
    seal: '虹桥放桅',
    section: '汴河虹桥',
    x: 0.0,
    z: 0.4,
    quote: '《东京梦华录》：「其桥无柱，皆以巨木虚架，饰以丹艧，宛如飞虹。」',
    desc: '全卷最高潮名场面：木构无柱虹桥飞跨汴河，急流中大漕船临近桥洞，船夫齐力放倒桅杆穿桥而过。',
  },
  {
    id: 'bridge_market',
    title: '桥头市集',
    seal: '桥市烟火',
    section: '汴河虹桥',
    x: -5.4,
    z: 0.4,
    quote: '「伞影连云百货陈，虹桥南北总喧春。」',
    desc: '宋代“破坊为市”，商贩将油纸大伞一直支到虹桥两侧，茶饮、刀剪、杂货与往来行人摩肩接踵。',
  },
  {
    id: 'shiqian_tavern',
    title: '十千脚店',
    seal: '彩楼欢门',
    section: '西岸闹市',
    x: -15.4,
    z: -1.4,
    quote: '「彩楼欢门迎客至，新酒十千醉东风。」',
    desc: '西岸酒楼门前高搭竹木彩绸「彩楼欢门」，酒旗高挑“新酒”二字，入夜灯火通明、丝竹盈耳。',
  },
  {
    id: 'fortune_corner',
    title: '街角神卦',
    seal: '问卜神卦',
    section: '西岸闹市',
    x: -21.4,
    z: -1.4,
    quote: '「一幅神卦悬街角，半城烟火入画来。」',
    desc: '汴河西岸十字街口支起「神卦」白布幡，周遭布铺、香饮子坊与挑担货郎错落，满是北宋市井百态。',
  },

  // === 第三段 · 城门与孙羊正店闹市（4 枚） ===
  {
    id: 'bianjing_gate',
    title: '汴京城门',
    seal: '东京瓮城',
    section: '城门闹市',
    x: -46.0,
    z: 1.2,
    quote: '「高城雉堞接晴云，百道车书入帝阍。」',
    desc: '巍峨夯土砖石城墙与重檐歇山敌楼雄踞御道，城外设税关、城门洞敞开迎纳八方商旅车马。',
  },
  {
    id: 'camel_caravan',
    title: '驼队出城',
    seal: '西域驼铃',
    section: '城门闹市',
    x: -51.5,
    z: 1.2,
    quote: '「胡商络绎驼铃脆，万里丝香出汴门。」',
    desc: '北宋东京乃万国商都，满载丝绸香药的西域骆驼商队穿行汴京城门洞，见证大宋陆上商贸繁盛。',
  },
  {
    id: 'sunyang_tavern',
    title: '孙羊正店',
    seal: '正店华灯',
    section: '城门闹市',
    x: -63.0,
    z: -1.4,
    quote: '《东京梦华录》：「凡京师酒店，门首皆缚彩楼欢门，惟任店、孙羊最盛。」',
    desc: '城内御街最负盛名的七十二家正店之一「孙羊正店」，彩楼欢门巍峨，彩旗招展、酒坛林立，昼夜不绝。',
  },
  {
    id: 'zhao_pharmacy',
    title: '赵太丞家',
    seal: '太丞医铺',
    section: '城门闹市',
    x: -72.8,
    z: -1.4,
    quote: '「丸散丹青传古意，长卷尽处梦华长。」',
    desc: '全卷收尾处的北宋名医馆「赵太丞家」，专治酒所伤与四时杂症，与邻近书肆、质库共同勾勒东京梦华。',
  },
];

export class CollectiblesSystem {
  constructor(scene, riverSystem, { onDiscover = null } = {}) {
    this.scene = scene;
    this.riverSystem = riverSystem;
    this.onDiscover = onDiscover;

    this.discovered = new Set(this.loadSaved());
    this.markers = [];
    this.clickableMeshes = [];
  }

  loadSaved() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY) || localStorage.getItem('qingming_papertrails_seals_v1');
      if (!raw) return [];
      const arr = JSON.parse(raw);
      if (!Array.isArray(arr)) return [];
      const validIds = new Set(SCROLL_SPOTS.map((s) => s.id));
      const cleaned = [...new Set(arr.filter((id) => validIds.has(id)))];
      if (cleaned.length !== arr.length) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(cleaned));
      }
      return cleaned;
    } catch {
      return [];
    }
  }

  save() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify([...this.discovered]));
    } catch {
      // 忽略隐私模式限制
    }
  }

  build() {
    const diamondGeo = new THREE.OctahedronGeometry(0.32, 0);
    const ringGeo = new THREE.RingGeometry(0.55, 0.72, 24);

    for (const spot of SCROLL_SPOTS) {
      const baseY = this.riverSystem.getSurfaceHeight(spot.x, spot.z);
      const group = new THREE.Group();
      group.position.set(spot.x, baseY, spot.z);

      const gemMat = new THREE.MeshLambertMaterial({
        color: SONG_PALETTE.gamboge,
        emissive: new THREE.Color('#D98B2B'),
        emissiveIntensity: 0.45,
      });
      const gem = new THREE.Mesh(diamondGeo, gemMat);
      gem.position.y = 1.68;
      gem.scale.set(0.85, 1.3, 0.85);
      gem.userData.spotId = spot.id;
      group.add(gem);

      const ringMat = new THREE.MeshBasicMaterial({
        color: SONG_PALETTE.cinnabar,
        transparent: true,
        opacity: 0.65,
        side: THREE.DoubleSide,
      });
      const ring = new THREE.Mesh(ringGeo, ringMat);
      ring.rotation.x = -Math.PI * 0.5;
      ring.position.y = 0.08;
      ring.userData.spotId = spot.id;
      group.add(ring);

      this.scene.add(group);
      this.clickableMeshes.push(gem, ring);

      const marker = { spot, group, gem, ring, phase: Math.random() * Math.PI * 2 };
      this.applyMarkerStyle(marker);
      this.markers.push(marker);
    }
  }

  applyMarkerStyle(marker) {
    const found = this.discovered.has(marker.spot.id);
    if (found) {
      marker.gem.material.color.set(SONG_PALETTE.cinnabar);
      marker.gem.material.emissive.set('#9E2D1A');
      marker.gem.material.emissiveIntensity = 0.25;
      marker.ring.material.color.set(SONG_PALETTE.cinnabar);
      marker.ring.material.opacity = 0.28;
      marker.gem.scale.set(0.55, 0.8, 0.55);
    } else {
      marker.gem.material.color.set(SONG_PALETTE.gamboge);
      marker.gem.material.emissive.set('#E29B35');
      marker.gem.material.emissiveIntensity = 0.5;
      marker.ring.material.color.set(SONG_PALETTE.gamboge);
      marker.ring.material.opacity = 0.72;
      marker.gem.scale.set(0.85, 1.3, 0.85);
    }
  }

  discover(spotId, allowReopen = false) {
    const marker = this.markers.find((m) => m.spot.id === spotId);
    if (!marker) return false;

    const isNew = !this.discovered.has(spotId);
    if (!isNew && !allowReopen) return false;

    if (isNew) {
      this.discovered.add(spotId);
      this.save();
      this.applyMarkerStyle(marker);
    }

    if (this.onDiscover) {
      this.onDiscover(marker.spot, isNew, this.discovered.size, SCROLL_SPOTS.length);
    }
    return isNew;
  }

  update(elapsed, playerPos, isRoamMode) {
    for (let i = 0; i < this.markers.length; i++) {
      const m = this.markers[i];
      const found = this.discovered.has(m.spot.id);
      m.gem.rotation.y = elapsed * (found ? 0.7 : 1.8) + m.phase;
      m.gem.position.y = (found ? 1.35 : 1.68) + Math.sin(elapsed * 2.6 + m.phase) * 0.18;

      const pulse = 1 + Math.sin(elapsed * 3.0 + m.phase) * 0.14;
      m.ring.scale.setScalar(found ? 0.85 : pulse);

      if (isRoamMode && !found) {
        const dist = Math.hypot(playerPos.x - m.spot.x, playerPos.z - m.spot.z);
        if (dist < 2.6) {
          this.discover(m.spot.id, false);
        }
      }
    }
  }

  getDiscoveredIds() {
    return new Set(this.discovered);
  }
}
