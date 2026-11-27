import * as THREE from 'three';
import { SONG_PALETTE, WORLD_CONFIG } from '../config/palette.js';
import { createPaperMaterial, createAtlasCutoutCard } from '../engine/paperMaterial.js';
import {
  createAtlasSlottedTree,
  createAtlasProp,
  createSlottedTree,
  createSongHouse,
  createMarketStall,
  createPaperProp,
  createArticulatedPaperPerson,
  animatePaperPuppet,
  createArticulatedPaperQuadruped,
  animatePaperQuadruped,
  createSpinningWoodWheel,
} from '../engine/paperStructures.js';
import {
  createScrollGroundTexture,
  createHouseFacadeTexture,
  createHouseSideTexture,
  createRoofTileTexture,
  createCailouTexture,
  createBannerTexture,
  createTreeTexture,
  createStallTextures,
  createPersonTexture,
  createVehicleTexture,
  createCarrierTexture,
  createPropTexture,
  createInkCloudTexture,
} from '../art/songCanvasArt.js';
import { papertrailsAssets } from '../art/papertrailsAtlas.js';
import { buildRainbowBridge } from './rainbowBridge.js';
import { buildCityGate, buildCreekFootbridge } from './cityGate.js';

/**
 * 《清明上河图》完整三段式立体纸艺长卷世界编排器（第二阶段）
 * 1. 第一段 · 东郊踏青（+22 ~ +92）：乡间溪涧小木桥、金黄麦田、清明游园凉亭、桃花林、牧羊黄牛鹿群、轿队驴队
 * 2. 第二段 · 汴河虹桥（-22 ~ +22）：柳岸码头、汴河曲波与野鸭、木构大拱虹桥、三艘放桅漕船、虹桥市坊与十千脚店
 * 3. 第三段 · 城门闹市（-92 ~ -22）：北宋汴京城门敌楼与瓮城、税关兵丁、穿城骆驼商队、孙羊正店彩楼欢门、赵太丞家医铺与东京繁市
 */
export class ScrollWorld {
  constructor(scene, renderer, motionSystem, riverSystem) {
    this.scene = scene;
    this.renderer = renderer;
    this.motionSystem = motionSystem;
    this.riverSystem = riverSystem;

    this.pedestrians = [];
    this.vehicles = [];
    this.ducks = [];
    this.animals = [];
    this.smokePuffs = [];
    this.petals = [];
    this.burstPetals = [];
    this.blossomTrees = [];
    this.swallows = [];
    this.trackers = [];
    this.anglers = [];
    this.washeActors = [];
    this.riverLanterns = [];
    this.skyLanterns = [];
    this.inkFish = [];
    this.inkClouds = [];
    this.calicoCat = null;
    this.catQuestRing = null;
    this.groundMesh = null;
    this.cloudShadow = null;
  }

  build() {
    this.buildScrollBase();
    this.buildHorizonHills();
    this.buildMajorLandmarks();
    this.buildArchitecture();
    this.buildBotanicalAndRocks();
    this.buildRailingsPropsAndStalls();
    this.buildLivingEcosystem();
    this.buildFolkSpectaclesAndInkElements();
    this.buildAmbientLife();
  }

  /**
   * 1. 4096px 巨幅三段古绢长卷基底 + 左右紫檀玉轴 + 东岸码头
   */
  buildScrollBase() {
    const scrollW = WORLD_CONFIG.scrollMaxX - WORLD_CONFIG.scrollMinX;
    const scrollD = WORLD_CONFIG.scrollMaxZ - WORLD_CONFIG.scrollMinZ;

    const groundTex = createScrollGroundTexture(
      (z) => this.riverSystem.getRiverCenterX(z),
      (z) => this.riverSystem.getCreekCenterX(z)
    );
    const groundMat = createPaperMaterial({
      map: groundTex,
      doubleSided: false,
      normalStrength: 0.30,
      isGround: true,
    });

    const groundGeo = new THREE.PlaneGeometry(scrollW, scrollD);
    this.groundMesh = new THREE.Mesh(groundGeo, groundMat);
    this.groundMesh.rotation.x = -Math.PI * 0.5;
    this.groundMesh.receiveShadow = true;
    this.groundMesh.name = 'scrollGround';
    this.scene.add(this.groundMesh);

    // 装裱底板与左右紫檀木玉轴
    const backingMat = createPaperMaterial({ color: '#D3C09A' });
    const backing = new THREE.Mesh(new THREE.BoxGeometry(scrollW + 0.4, 0.35, scrollD + 0.4), backingMat);
    backing.position.y = -0.19;
    this.scene.add(backing);

    const rollerWood = createPaperMaterial({ color: '#643E29' });
    const jadeTip = createPaperMaterial({ color: '#EAE3D0' });
    [WORLD_CONFIG.scrollMinX - 0.5, WORLD_CONFIG.scrollMaxX + 0.5].forEach((rx) => {
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.58, 0.58, scrollD + 2.4, 12), rollerWood);
      rod.rotation.x = Math.PI * 0.5;
      rod.position.set(rx, 0.28, 0);
      rod.castShadow = true;
      this.scene.add(rod);

      [-scrollD * 0.5 - 1.45, scrollD * 0.5 + 1.45].forEach((tz) => {
        const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.5, 0.75, 10), jadeTip);
        cap.rotation.x = Math.PI * 0.5;
        cap.position.set(rx, 0.28, tz);
        this.scene.add(cap);
      });
    });

    // 东岸码头木桩、货箱、酒桶与泊岸乌篷舟
    const dockX = this.riverSystem.getRiverCenterX(-7.2) + WORLD_CONFIG.riverHalfWidth - 0.1;
    const woodMat = createPaperMaterial({ color: SONG_PALETTE.ochreDark });
    for (let i = 0; i < 4; i++) {
      const pile = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.95, 6), woodMat);
      pile.position.set(dockX - 0.45, 0.35, -8.8 + i * 1.15);
      pile.castShadow = true;
      this.scene.add(pile);
    }

    if (papertrailsAssets.loaded) {
      const crates = createAtlasProp({ spriteName: 'crate_stack_0', height: 1.05 });
      if (crates) {
        crates.hingeGroup.position.set(dockX + 1.15, 0, -8.2);
        this.scene.add(crates.hingeGroup);
      }
      const barrels = createAtlasProp({ spriteName: 'barrels_0', height: 0.92 });
      if (barrels) {
        barrels.hingeGroup.position.set(dockX + 1.35, 0, -6.2);
        this.scene.add(barrels.hingeGroup);
      }
    }

    const sampan = new THREE.Group();
    const hull = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.42, 3.2), createPaperMaterial({ color: '#A57044' }));
    hull.position.y = 0.2;
    hull.castShadow = true;
    sampan.add(hull);
    const smallCanopy = new THREE.Mesh(
      new THREE.CylinderGeometry(0.52, 0.55, 1.5, 8, 1, true, 0, Math.PI),
      createPaperMaterial({ color: '#DFC186', doubleSided: true })
    );
    smallCanopy.rotation.z = Math.PI * 0.5;
    smallCanopy.rotation.y = Math.PI * 0.5;
    smallCanopy.position.set(0, 0.4, -0.15);
    sampan.add(smallCanopy);
    sampan.position.set(dockX - 1.35, 0.02, -7.1);
    sampan.rotation.y = 0.08;
    this.scene.add(sampan);
  }

  /**
   * 2. 横贯三段长卷（-86 ~ +86）的青绿手绘远山叠层
   */
  buildHorizonHills() {
    if (!papertrailsAssets.loaded) return;

    const hillDefs = [
      { sprite: 'mountains_rocks_0', x: -80, z: -18.8, h: 5.8, tint: '#cddcd5' },
      { sprite: 'hills_1', x: -64, z: -18.2, h: 4.5, tint: '#d8e3ce' },
      { sprite: 'hills_0', x: -48, z: -18.4, h: 4.9, tint: '#d4e2cf' },
      { sprite: 'mountains_rocks_1', x: -28, z: -18.8, h: 5.5, tint: '#cedcd4' },
      { sprite: 'hills_2', x: -13, z: -17.8, h: 4.2, tint: '#dce5ce' },
      { sprite: 'hills_2', x: 13, z: -17.8, h: 4.5, tint: '#d9e3cc' },
      { sprite: 'mountains_rocks_0', x: 28, z: -18.8, h: 5.6, tint: '#cddbd3' },
      { sprite: 'hills_3', x: 46, z: -18.2, h: 4.7, tint: '#d7e3cc' },
      { sprite: 'mountains_rocks_1', x: 66, z: -18.8, h: 5.8, tint: '#cedcd4' },
      { sprite: 'hills_0', x: 82, z: -18.0, h: 4.9, tint: '#d9e5cc' },
    ];

    hillDefs.forEach((h) => {
      const prop = createAtlasProp({
        spriteName: h.sprite,
        height: h.h,
        tint: h.tint,
        withShadow: false,
      });
      if (!prop) return;
      prop.hingeGroup.position.set(h.x, 0, h.z);
      this.scene.add(prop.hingeGroup);

      this.motionSystem.registerHinge({
        object: prop.hingeGroup,
        worldPos: new THREE.Vector3(h.x, 0, h.z),
        kind: 'card',
        alwaysOpen: true,
      });
    });
  }

  /**
   * 3. 三大叙事地标：东郊溪桥 + 汴河虹桥 + 北宋汴京城门敌楼
   */
  buildMajorLandmarks() {
    // 地标 A：东郊乡间小木桥（X = +56）
    const creekBridge = buildCreekFootbridge(this.riverSystem);
    this.scene.add(creekBridge);
    this.motionSystem.registerHinge({
      object: creekBridge,
      worldPos: new THREE.Vector3(WORLD_CONFIG.creekCenterX, 0, WORLD_CONFIG.creekBridgeCenterZ),
      kind: 'bridge',
      stiffness: 46,
      damping: 7.4,
      radiusBoost: 10,
    });

    // 地标 B：中央木构大拱虹桥（X = 0）
    const bridge = buildRainbowBridge(this.riverSystem, this.renderer);
    this.scene.add(bridge);
    this.motionSystem.registerHinge({
      object: bridge,
      worldPos: new THREE.Vector3(WORLD_CONFIG.bridgeCenterX, 0, WORLD_CONFIG.bridgeCenterZ),
      kind: 'bridge',
      stiffness: 42,
      damping: 7.4,
      radiusBoost: 14,
    });

    // 地标 C：北宋汴京城门楼与瓮城（X = -46）
    const { gateRoot, swayFlags } = buildCityGate(this.renderer);
    this.scene.add(gateRoot);
    this.motionSystem.registerHinge({
      object: gateRoot,
      worldPos: new THREE.Vector3(WORLD_CONFIG.cityGateX, 0, WORLD_CONFIG.cityGateZ),
      kind: 'box',
      stiffness: 38,
      damping: 7.6,
      radiusBoost: 13,
    });
    swayFlags.forEach((flag, idx) => {
      this.motionSystem.registerSway({
        object: flag,
        amplitude: 0.16,
        speed: 2.3,
        phase: idx * 1.4,
        axis: 'y',
      });
    });
  }

  /**
   * 4. 三段长卷宋代建筑群（东郊农舍村落 → 虹桥两岸酒肆 → 城内孙羊正店/赵太丞家繁市）
   */
  buildArchitecture() {
    const sideWarm = createHouseSideTexture(true);
    const sideCool = createHouseSideTexture(false);
    const roofTile = createRoofTileTexture('tile');
    const roofDark = createRoofTileTexture('dark');
    const roofThatch = createRoofTileTexture('thatch');
    const cailouTex = createCailouTexture();

    const buildings = [
      // ================= 第一段：东郊踏青农舍与村落（+24 ~ +84） =================
      {
        x: 25.2, z: -6.8, rotY: 0.14,
        width: 4.0, height: 2.1, depth: 2.8, stories: 1,
        variant: 'cottage', plaque: '柳岸农家',
        roof: roofThatch, hasLanterns: true, smoke: true,
      },
      {
        x: 33.4, z: -5.4, rotY: -0.08,
        width: 4.2, height: 2.15, depth: 2.9, stories: 1,
        variant: 'cottage', plaque: '清明酒舍',
        banner: { text: '村酒', color: '#DFB054' },
        roof: roofThatch, hasLanterns: true, smoke: true,
      },
      {
        x: 28.4, z: 8.6, rotY: Math.PI - 0.12,
        width: 3.8, height: 2.05, depth: 2.6, stories: 1,
        variant: 'cottage', plaque: '',
        roof: roofThatch, hasLanterns: false,
      },
      {
        x: 45.2, z: -6.2, rotY: 0.08,
        width: 4.2, height: 2.1, depth: 2.8, stories: 1,
        variant: 'teahouse', plaque: '溪桥茶亭',
        banner: { text: '春茶', color: '#789E82' },
        roof: roofTile, hasLanterns: true,
      },
      {
        x: 46.8, z: 8.4, rotY: Math.PI + 0.06,
        width: 3.9, height: 2.05, depth: 2.7, stories: 1,
        variant: 'cottage', plaque: '桑麻村舍',
        roof: roofThatch, hasLanterns: false, smoke: true,
      },
      {
        x: 69.5, z: -5.6, rotY: -0.08,
        width: 4.4, height: 2.15, depth: 2.9, stories: 1,
        variant: 'cottage', plaque: '东郊庄院',
        roof: roofThatch, hasLanterns: true, smoke: true,
      },
      {
        x: 78.2, z: 7.8, rotY: Math.PI - 0.1,
        width: 4.0, height: 2.1, depth: 2.8, stories: 1,
        variant: 'cottage', plaque: '炭户农家',
        roof: roofThatch, hasLanterns: false,
      },

      // ================= 第二段：汴河虹桥两岸酒肆（-38 ~ +16） =================
      {
        x: 14.8, z: -5.8, rotY: -0.1,
        width: 4.5, height: 2.3, depth: 3.0, stories: 1,
        variant: 'teahouse', plaque: '清茗茶坊',
        banner: { text: '茶肆', color: '#749B87' },
        roof: roofTile, hasLanterns: true, smoke: true,
      },
      {
        x: 15.0, z: 8.0, rotY: Math.PI + 0.08,
        width: 4.2, height: 2.2, depth: 2.8, stories: 1,
        variant: 'shop', plaque: '桥东食店',
        banner: { text: '面食', color: '#D48C58' },
        roof: roofTile, hasLanterns: true,
      },
      {
        x: -15.4, z: -5.6, rotY: 0.06,
        width: 5.4, height: 2.35, depth: 3.4, stories: 2,
        variant: 'tavern', plaque: '十千脚店',
        banner: { text: '新酒', color: '#E0B45A' },
        roof: roofDark, hasCailou: true, hasLanterns: true, smoke: true,
      },
      {
        x: -24.5, z: -5.9, rotY: -0.04,
        width: 4.8, height: 2.3, depth: 3.2, stories: 2,
        variant: 'tavern', plaque: '汴水酒楼',
        banner: { text: '清酒', color: '#CF6B52' },
        roof: roofDark, hasLanterns: true, smoke: true,
      },
      {
        x: -33.2, z: -5.4, rotY: 0.03,
        width: 4.4, height: 2.35, depth: 3.0, stories: 1,
        variant: 'shop', plaque: '城东税关',
        banner: { text: '税课', color: '#647F8A' },
        roof: roofTile, hasLanterns: true,
      },
      {
        x: -13.6, z: 8.0, rotY: Math.PI - 0.05,
        width: 4.6, height: 2.35, depth: 3.0, stories: 1,
        variant: 'teahouse', plaque: '临河茶楼',
        banner: { text: '香茶', color: '#6E9586' },
        roof: roofTile, hasLanterns: true,
      },
      {
        x: -20.8, z: 9.0, rotY: Math.PI + 0.04,
        width: 4.2, height: 2.25, depth: 2.9, stories: 1,
        variant: 'shop', plaque: '汴京丝绸',
        banner: { text: '绫罗', color: '#D3975C' },
        roof: roofTile, hasLanterns: true,
      },
      {
        x: -29.2, z: 8.2, rotY: Math.PI,
        width: 4.8, height: 2.25, depth: 3.0, stories: 2,
        variant: 'tavern', plaque: '香饮子坊',
        banner: { text: '饮子', color: '#E0B45A' },
        roof: roofDark, hasLanterns: true,
      },
      {
        x: -37.2, z: 7.4, rotY: Math.PI - 0.06,
        width: 4.2, height: 2.2, depth: 2.8, stories: 1,
        variant: 'shop', plaque: '修车木作',
        roof: roofTile, hasLanterns: false,
      },

      // ================= 第三段：汴京城内孙羊正店与御街繁市（-52 ~ -86） =================
      {
        x: -54.5, z: -5.8, rotY: 0.03,
        width: 4.6, height: 2.35, depth: 3.1, stories: 1,
        variant: 'shop', plaque: '王家罗锦',
        banner: { text: '匹帛', color: '#C98A54' },
        roof: roofTile, hasLanterns: true,
      },
      {
        // 全城最华丽地标：孙羊正店三开间大酒楼 + 彩楼欢门！
        x: -63.0, z: -6.4, rotY: 0.0,
        width: 6.4, height: 2.55, depth: 3.8, stories: 2,
        variant: 'tavern', plaque: '孙羊正店',
        banner: { text: '美禄', color: '#D65E44' },
        roof: roofDark, hasCailou: true, hasLanterns: true, smoke: true,
      },
      {
        // 《清明上河图》卷尾经典名店：赵太丞家宋代医铺！
        x: -72.8, z: -5.8, rotY: -0.02,
        width: 4.8, height: 2.4, depth: 3.2, stories: 1,
        variant: 'shop', plaque: '赵太丞家',
        banner: { text: '丸散', color: '#6E9586' },
        roof: roofTile, hasLanterns: true,
      },
      {
        x: -82.0, z: -5.4, rotY: 0.05,
        width: 4.6, height: 2.3, depth: 3.0, stories: 2,
        variant: 'tavern', plaque: '久住王员外',
        banner: { text: '客栈', color: '#DFA94B' },
        roof: roofDark, hasLanterns: true, smoke: true,
      },
      {
        x: -54.8, z: 8.2, rotY: Math.PI + 0.02,
        width: 4.6, height: 2.35, depth: 3.0, stories: 1,
        variant: 'shop', plaque: '刘家香药',
        banner: { text: '香药', color: '#749B87' },
        roof: roofTile, hasLanterns: true,
      },
      {
        x: -64.0, z: 8.8, rotY: Math.PI,
        width: 5.2, height: 2.35, depth: 3.2, stories: 2,
        variant: 'teahouse', plaque: '东京说书楼',
        banner: { text: '评话', color: '#5D8692' },
        roof: roofDark, hasLanterns: true,
      },
      {
        x: -73.2, z: 8.2, rotY: Math.PI - 0.04,
        width: 4.5, height: 2.3, depth: 3.0, stories: 1,
        variant: 'shop', plaque: '解库当铺',
        banner: { text: '质库', color: '#C66A4A' },
        roof: roofTile, hasLanterns: true,
      },
      {
        x: -82.4, z: 7.6, rotY: Math.PI + 0.06,
        width: 4.4, height: 2.25, depth: 2.9, stories: 1,
        variant: 'shop', plaque: '文房书肆',
        banner: { text: '经史', color: '#78929D' },
        roof: roofTile, hasLanterns: true,
      },
    ];

    buildings.forEach((b, idx) => {
      const { map, emissiveMap } = createHouseFacadeTexture({
        variant: b.variant,
        plaque: b.plaque,
        stories: b.stories,
      });

      const house = createSongHouse({
        width: b.width,
        height: b.height,
        depth: b.depth,
        stories: b.stories,
        frontTex: map,
        frontEmissive: emissiveMap,
        sideTex: b.variant === 'cottage' ? sideWarm : sideCool,
        roofTex: b.roof,
        bannerTex: b.banner ? createBannerTexture(b.banner.text, b.banner.color) : null,
        hasLanterns: b.hasLanterns,
        hasCailou: Boolean(b.hasCailou),
        cailouTex: b.hasCailou ? cailouTex : null,
      });

      const wrapper = new THREE.Group();
      wrapper.position.set(b.x, 0, b.z);
      wrapper.rotation.y = b.rotY || 0;
      wrapper.add(house.hingeGroup);
      this.scene.add(wrapper);

      this.renderer.registerGlowMaterials(house.glowMaterials);

      // 二层酒楼与重点商铺加装动态裁剪夜间灯笼光源
      if (b.hasLanterns && (b.stories >= 2 || idx % 4 === 0)) {
        const lPos = house.lanternPositions[0] || new THREE.Vector3(0, 2, b.depth * 0.5 + 0.5);
        const light = new THREE.PointLight(0xffbe60, 0, 14, 1.7);
        light.position.copy(lPos);
        house.hingeGroup.add(light);
        this.renderer.registerLanternLight(light, b.stories >= 2 ? 3.3 : 2.2);
      }

      house.swayTargets.forEach((flag, fi) => {
        this.motionSystem.registerSway({
          object: flag,
          amplitude: 0.14,
          speed: 2.1,
          phase: idx * 1.1 + fi,
          axis: 'x',
        });
      });

      this.motionSystem.registerHinge({
        object: house.hingeGroup,
        worldPos: new THREE.Vector3(b.x, 0, b.z),
        kind: 'box',
        stiffness: 48 + (idx % 3) * 5,
        damping: 7.4,
        radiusBoost: b.stories >= 2 ? 3.5 : 1.0,
      });

      if (b.smoke) {
        this.smokePuffs.push({
          origin: new THREE.Vector3(b.x + 0.6, b.height * b.stories + 1.38, b.z - 0.3),
          particles: [],
        });
      }
    });
  }

  /**
   * 5. 全卷三段 14+ 种手绘树木、花灌木、水岸芦苇与青苔石头
   */
  buildBotanicalAndRocks() {
    const atlasTrees = [
      // === 第一段：东郊踏青桃杏柳松林（+24 ~ +88） ===
      { sprite: 'blossom_tree_1', x: 25.2, z: 5.4, h: 3.6, tint: '#fff5f2' },
      { sprite: 'trees_a_0', x: 28.6, z: -3.0, h: 3.8, tint: '#dce9c8' },
      { sprite: 'trees_b_3', x: 35.8, z: -8.6, h: 4.4, tint: '#e6f0d8' },
      { sprite: 'blossom_tree_white_1', x: 37.4, z: 4.4, h: 3.5, tint: '#fffaf0' },
      { sprite: 'trees_a_3', x: 22.0, z: -10.8, h: 3.5, tint: '#e6edd0' },
      { sprite: 'trees_b_1', x: 32.2, z: 9.8, h: 3.9, tint: '#ebf2dc' },
      { sprite: 'darkpine_2', x: 29.5, z: -11.2, h: 4.0, tint: '#ecf0e2' },
      { sprite: 'blossom_tree_0', x: 42.6, z: 4.6, h: 3.5, tint: '#fff6f2' },
      { sprite: 'trees_a_1', x: 50.4, z: -4.2, h: 3.7, tint: '#e2ecc9' },
      { sprite: 'blossom_tree_white_0', x: 51.2, z: 6.4, h: 3.4, tint: '#fff9ee' },
      { sprite: 'trees_b_0', x: 61.5, z: -8.2, h: 4.3, tint: '#e6f0d8' },
      { sprite: 'blossom_tree_1', x: 62.2, z: 5.8, h: 3.6, tint: '#fff5f2' },
      { sprite: 'trees_a_4', x: 74.5, z: -3.8, h: 3.8, tint: '#e9edce' },
      { sprite: 'darkpine_0', x: 76.0, z: -10.4, h: 4.4, tint: '#ebf0e0' },
      { sprite: 'blossom_tree_0', x: 83.2, z: 4.8, h: 3.6, tint: '#fff4f0' },
      { sprite: 'trees_b_4', x: 85.4, z: -4.4, h: 4.2, tint: '#e5efd6' },
      { sprite: 'trees_a_2', x: 69.0, z: 11.2, h: 3.6, tint: '#eee8cc' },

      // === 第二段：汴河虹桥两岸花木（-42 ~ +22） ===
      { sprite: 'blossom_tree_0', x: 11.4, z: 4.8, h: 3.4, tint: '#ffffff' },
      { sprite: 'blossom_tree_white_0', x: 19.8, z: -3.2, h: 3.2, tint: '#fff9ed' },
      { sprite: 'trees_b_0', x: 18.2, z: 10.4, h: 4.1, tint: '#eef4df' },
      { sprite: 'darkpine_0', x: 13.4, z: -11.4, h: 4.2, tint: '#eef2e4' },
      { sprite: 'blossom_tree_1', x: -10.4, z: -3.0, h: 3.1, tint: '#fff6f4' },
      { sprite: 'trees_a_0', x: -19.4, z: -9.8, h: 3.9, tint: '#d9e7c5' },
      { sprite: 'trees_b_4', x: -27.8, z: -10.0, h: 4.2, tint: '#e5efd6' },
      { sprite: 'blossom_tree_white_0', x: -25.2, z: 11.4, h: 3.4, tint: '#fff8ec' },
      { sprite: 'trees_a_4', x: -34.4, z: 11.2, h: 3.7, tint: '#ece8cc' },
      { sprite: 'blossom_tree_0', x: -35.2, z: -9.6, h: 3.5, tint: '#fff4f0' },
      { sprite: 'darkpine_1', x: -10.8, z: 12.0, h: 4.3, tint: '#ebf0e0' },
      { sprite: 'trees_b_0', x: -41.4, z: -8.6, h: 4.1, tint: '#e4eed4' },
      { sprite: 'blossom_tree_white_1', x: -41.6, z: 9.2, h: 3.4, tint: '#fffaf0' },

      // === 第三段：汴京城内庭院古槐、松柏与杏花（-50 ~ -88） ===
      { sprite: 'trees_a_0', x: -50.8, z: -10.2, h: 4.0, tint: '#d8e7c5' },
      { sprite: 'blossom_tree_0', x: -51.0, z: 9.8, h: 3.3, tint: '#fff4f0' },
      { sprite: 'darkpine_1', x: -58.8, z: -10.8, h: 4.2, tint: '#eaf0e0' },
      { sprite: 'trees_a_3', x: -68.0, z: -10.4, h: 3.9, tint: '#e4edd0' },
      { sprite: 'blossom_tree_white_0', x: -68.6, z: 11.2, h: 3.4, tint: '#fff9ed' },
      { sprite: 'trees_b_3', x: -78.2, z: -10.2, h: 4.2, tint: '#e5efd6' },
      { sprite: 'trees_a_1', x: -78.6, z: 11.0, h: 3.7, tint: '#ebe8cc' },
      { sprite: 'blossom_tree_1', x: -86.2, z: -1.8, h: 3.5, tint: '#fff6f4' },
      { sprite: 'darkpine_2', x: -86.6, z: 5.6, h: 4.1, tint: '#ebf0e0' },
    ];

    if (papertrailsAssets.loaded) {
      atlasTrees.forEach((t, idx) => {
        const res = createAtlasSlottedTree({
          spriteName: t.sprite,
          height: t.h,
          tint: t.tint,
          angleOffset: (idx * 0.63) % Math.PI,
          crossed: true,
        });
        if (!res) return;
        res.hingeGroup.position.set(t.x, 0, t.z);
        this.scene.add(res.hingeGroup);

        if (t.sprite.includes('blossom')) {
          this.blossomTrees.push({
            x: t.x,
            z: t.z,
            h: t.h,
            swayGroup: res.swayGroup,
            cooldown: 0,
            isWhite: t.sprite.includes('white'),
          });
        }

        this.motionSystem.registerHinge({
          object: res.hingeGroup,
          worldPos: new THREE.Vector3(t.x, 0, t.z),
          kind: 'card',
          stiffness: 52 + (idx % 4) * 5,
          damping: 6.8,
        });
        this.motionSystem.registerSway({
          object: res.swayGroup,
          amplitude: t.sprite.includes('pine') ? 0.028 : 0.048,
          speed: 1.3 + (idx % 5) * 0.14,
          phase: idx * 0.9,
          axis: 'z',
        });
      });
    }

    // 宋画专属临水垂柳与庭院翠竹（点缀汴河、东郊清溪与城内书肆）
    const songWillows = [
      { x: 10.6, z: -2.6, sp: 'willow_grace', w: 3.5, h: 4.2 },
      { x: 10.4, z: -10.0, sp: 'willow_young', w: 3.0, h: 3.9 },
      { x: 21.8, z: 5.8, sp: 'willow_grace', w: 3.4, h: 4.1 },
      { x: 10.5, z: 11.0, sp: 'willow_young', w: 3.0, h: 3.8 },
      { x: 52.0, z: -2.2, sp: 'willow_grace', w: 3.4, h: 4.1 },
      { x: 60.4, z: -2.6, sp: 'willow_young', w: 3.1, h: 3.9 },
      { x: 60.8, z: 8.6, sp: 'willow_grace', w: 3.3, h: 4.0 },
      { x: -10.5, z: 5.4, sp: 'willow_grace', w: 3.4, h: 4.0 },
      { x: -10.8, z: -10.4, sp: 'willow_young', w: 3.0, h: 3.8 },
      { x: 17.8, z: -7.8, sp: 'bamboo_grove', w: 2.4, h: 3.4 },
      { x: -17.6, z: 10.8, sp: 'bamboo_grove', w: 2.4, h: 3.4 },
      { x: -59.2, z: 10.6, sp: 'bamboo_grove', w: 2.4, h: 3.4 },
      { x: -77.6, z: -4.2, sp: 'bamboo_grove', w: 2.3, h: 3.2 },
    ];
    songWillows.forEach((sw, idx) => {
      const tex = createTreeTexture(sw.sp);
      const { hingeGroup, swayGroup } = createSlottedTree({
        texture: tex,
        width: sw.w,
        height: sw.h,
        angleOffset: (idx * 0.85) % Math.PI,
      });
      hingeGroup.position.set(sw.x, 0, sw.z);
      this.scene.add(hingeGroup);

      this.motionSystem.registerHinge({
        object: hingeGroup,
        worldPos: new THREE.Vector3(sw.x, 0, sw.z),
        kind: 'card',
        stiffness: 56,
        damping: 6.9,
      });
      this.motionSystem.registerSway({
        object: swayGroup,
        amplitude: 0.068,
        speed: 1.45 + (idx % 3) * 0.15,
        phase: idx * 1.1,
        axis: 'z',
      });
    });

    if (!papertrailsAssets.loaded) return;

    // 花灌木、野花坛与蕨草遍布三段长卷
    const bushPlacements = [
      // 东郊
      { sp: 'bushes_0', x: 82.0, z: -2.0, h: 0.92 },
      { sp: 'flower_bed_0', x: 73.2, z: 4.4, h: 0.86 },
      { sp: 'bushes_2', x: 64.0, z: -3.2, h: 0.90 },
      { sp: 'bushes_4', x: 51.8, z: -6.8, h: 0.88 },
      { sp: 'flower_bed_1', x: 43.2, z: -3.6, h: 0.86 },
      { sp: 'bushes_1', x: 39.4, z: 5.4, h: 0.90 },
      { sp: 'bushes_5', x: 31.2, z: 3.6, h: 0.92 },
      { sp: 'bushes_7', x: 35.4, z: -2.4, h: 0.90 },
      { sp: 'flower_bed_1', x: 28.0, z: -4.2, h: 0.88 },
      { sp: 'bushes_4', x: 24.4, z: 4.0, h: 0.86 },
      { sp: 'bushes_2', x: 22.8, z: -2.2, h: 0.90 },
      // 虹桥段
      { sp: 'bushes_1', x: 12.2, z: -1.4, h: 0.88 },
      { sp: 'bushes_6', x: 13.6, z: 4.2, h: 0.95 },
      { sp: 'flower_bed_0', x: 16.4, z: -3.9, h: 0.85 },
      { sp: 'bushes_0', x: 18.4, z: 3.8, h: 0.92 },
      { sp: 'fern_0', x: 11.2, z: -8.6, h: 0.82 },
      { sp: 'fern_1', x: 11.8, z: 7.4, h: 0.84 },
      { sp: 'bushes_6', x: -11.6, z: -3.6, h: 0.90 },
      { sp: 'flower_bed_0', x: -12.0, z: 6.2, h: 0.86 },
      { sp: 'bushes_1', x: -18.2, z: -4.2, h: 0.88 },
      { sp: 'bushes_2', x: -18.4, z: 5.6, h: 0.88 },
      { sp: 'bushes_5', x: -26.8, z: -4.2, h: 0.92 },
      { sp: 'flower_bed_1', x: -24.0, z: 6.4, h: 0.86 },
      { sp: 'bushes_0', x: -33.2, z: 4.4, h: 0.92 },
      { sp: 'bushes_7', x: -38.8, z: -2.6, h: 0.88 },
      // 城内
      { sp: 'flower_bed_0', x: -51.4, z: -3.2, h: 0.86 },
      { sp: 'bushes_6', x: -51.6, z: 5.2, h: 0.88 },
      { sp: 'flower_bed_1', x: -59.0, z: -3.4, h: 0.88 },
      { sp: 'flower_bed_0', x: -67.2, z: -3.4, h: 0.88 },
      { sp: 'bushes_1', x: -70.0, z: 5.4, h: 0.86 },
      { sp: 'bushes_3', x: -79.4, z: -2.6, h: 0.90 },
      { sp: 'bushes_2', x: -80.2, z: 4.6, h: 0.88 },
    ];

    bushPlacements.forEach((b, idx) => {
      const prop = createAtlasProp({
        spriteName: b.sp,
        height: b.h,
        tint: '#f2f5e6',
        doubleLayer: idx % 4 === 0,
      });
      if (!prop) return;
      prop.hingeGroup.position.set(b.x, 0, b.z);
      prop.hingeGroup.rotation.y = ((idx % 5) - 2) * 0.14;
      this.scene.add(prop.hingeGroup);

      this.motionSystem.registerHinge({
        object: prop.hingeGroup,
        worldPos: new THREE.Vector3(b.x, 0, b.z),
        kind: 'card',
        stiffness: 64,
        damping: 7.4,
      });
    });

    // 汴河两岸 + 东郊溪涧两岸手绘芦苇香蒲
    const reedSpots = [
      // 汴河
      { sp: 'mountains_rocks_6', x: 8.4, z: -4.0, h: 1.55 },
      { sp: 'mountains_rocks_7', x: 8.9, z: -11.6, h: 1.68 },
      { sp: 'mountains_rocks_6', x: 8.2, z: 3.9, h: 1.48 },
      { sp: 'mountains_rocks_7', x: 8.8, z: 8.8, h: 1.62 },
      { sp: 'mountains_rocks_7', x: -8.3, z: -4.5, h: 1.58 },
      { sp: 'mountains_rocks_6', x: -8.8, z: -11.8, h: 1.65 },
      { sp: 'mountains_rocks_7', x: -8.1, z: 4.1, h: 1.52 },
      { sp: 'mountains_rocks_6', x: -8.7, z: 9.5, h: 1.60 },
      // 东郊清溪（X ≈ 56）
      { sp: 'mountains_rocks_6', x: 52.8, z: -4.8, h: 1.45 },
      { sp: 'mountains_rocks_7', x: 59.4, z: -5.4, h: 1.50 },
      { sp: 'mountains_rocks_7', x: 52.6, z: 5.8, h: 1.42 },
      { sp: 'mountains_rocks_6', x: 59.2, z: 6.4, h: 1.48 },
      { sp: 'mountains_rocks_6', x: 53.0, z: -11.6, h: 1.52 },
      { sp: 'mountains_rocks_7', x: 59.0, z: 12.2, h: 1.52 },
    ];

    reedSpots.forEach((r) => {
      const prop = createAtlasProp({
        spriteName: r.sp,
        height: r.h,
        tint: '#f0f2e0',
        doubleLayer: true,
      });
      if (!prop) return;
      prop.hingeGroup.position.set(r.x, 0, r.z);
      this.scene.add(prop.hingeGroup);

      this.motionSystem.registerHinge({
        object: prop.hingeGroup,
        worldPos: new THREE.Vector3(r.x, 0, r.z),
        kind: 'card',
        stiffness: 60,
        damping: 6.8,
      });
    });

    // 全卷手绘石头与青苔大石
    const rockSpots = [
      { sp: 'mossy_boulder_0', x: 52.2, z: -3.2, h: 0.88 },
      { sp: 'mountains_rocks_2', x: 60.2, z: 4.4, h: 0.78 },
      { sp: 'mossy_boulder_1', x: 72.0, z: -8.2, h: 0.92 },
      { sp: 'mountains_rocks_3', x: 40.5, z: -8.6, h: 0.76 },
      { sp: 'mossy_boulder_0', x: 9.8, z: -4.8, h: 0.92 },
      { sp: 'mountains_rocks_2', x: 10.0, z: 3.4, h: 0.78 },
      { sp: 'mossy_boulder_1', x: 9.6, z: -12.4, h: 0.95 },
      { sp: 'mountains_rocks_3', x: 16.5, z: 5.8, h: 0.72 },
      { sp: 'mountains_rocks_4', x: 23.2, z: 7.4, h: 0.85 },
      { sp: 'mountains_rocks_5', x: 29.8, z: -1.6, h: 0.74 },
      { sp: 'mossy_boulder_0', x: -9.5, z: -4.0, h: 0.88 },
      { sp: 'mountains_rocks_3', x: -9.4, z: 3.6, h: 0.74 },
      { sp: 'mossy_boulder_1', x: -9.8, z: 10.6, h: 0.92 },
      { sp: 'mountains_rocks_2', x: -42.4, z: -5.2, h: 0.80 },
      { sp: 'mountains_rocks_5', x: -42.6, z: 6.2, h: 0.82 },
      { sp: 'mossy_boulder_0', x: -85.0, z: -8.4, h: 0.90 },
    ];

    rockSpots.forEach((rk, idx) => {
      const prop = createAtlasProp({
        spriteName: rk.sp,
        height: rk.h,
        tint: '#f6efe0',
        doubleLayer: idx % 2 === 0,
      });
      if (!prop) return;
      prop.hingeGroup.position.set(rk.x, 0, rk.z);
      prop.hingeGroup.rotation.y = ((idx % 3) - 1) * 0.22;
      this.scene.add(prop.hingeGroup);

      this.motionSystem.registerHinge({
        object: prop.hingeGroup,
        worldPos: new THREE.Vector3(rk.x, 0, rk.z),
        kind: 'card',
        stiffness: 68,
        damping: 7.6,
      });
    });
  }

  /**
   * 6. 三段市井与郊野道具群（太湖石假山、多样化宋代摊位、木栏杆、游园凉亭、谷仓、干草垛、石灯笼、彩旗）
   */
  buildRailingsPropsAndStalls() {
    // 22 处多样化宋代油纸伞市集小摊（香饮/绫罗/钧瓷/炊饼/字画/药材，遍布东郊溪桥、虹桥与汴京御街）
    const stalls = [
      // 东郊溪桥踏青小集
      { x: 48.2, z: -2.2, col: '#749A89', goods: 'tea', rotY: 0.12 },
      { x: 50.6, z: 4.8, col: '#DFB158', goods: 'food', rotY: Math.PI - 0.1 },
      { x: 63.2, z: -2.2, col: '#C98558', goods: 'pottery', rotY: -0.08 },
      { x: 65.4, z: 4.8, col: '#CF6E54', goods: 'herbs', rotY: Math.PI + 0.08 },
      { x: 35.8, z: -2.4, col: '#DFB158', goods: 'tea', rotY: 0.06 },
      // 虹桥东岸与西岸十千闹市
      { x: 11.4, z: -1.9, col: '#CF6E54', goods: 'food', rotY: -0.25 },
      { x: 17.2, z: -2.4, col: '#DFB158', goods: 'tea', rotY: 0.12 },
      { x: 19.6, z: 5.4, col: '#69909B', goods: 'pottery', rotY: Math.PI - 0.15 },
      { x: -11.4, z: -2.0, col: '#E0B45A', goods: 'tea', rotY: 0.2 },
      { x: -12.6, z: 4.3, col: '#CF6E54', goods: 'food', rotY: Math.PI + 0.1 },
      { x: -18.8, z: -2.5, col: '#749A89', goods: 'books', rotY: 0.05 },
      { x: -23.6, z: -2.3, col: '#CF6E54', goods: 'silk', rotY: -0.08 },
      { x: -25.4, z: 4.6, col: '#C98558', goods: 'pottery', rotY: Math.PI },
      { x: -30.8, z: -2.3, col: '#DFB158', goods: 'herbs', rotY: -0.1 },
      { x: -35.8, z: 4.5, col: '#69909B', goods: 'food', rotY: Math.PI + 0.08 },
      // 城内孙羊正店与赵太丞家御街繁市
      { x: -53.2, z: -2.4, col: '#CF6E54', goods: 'silk', rotY: 0.12 },
      { x: -56.4, z: 4.8, col: '#DFB158', goods: 'food', rotY: Math.PI - 0.08 },
      { x: -61.2, z: 5.0, col: '#749A89', goods: 'tea', rotY: Math.PI + 0.05 },
      { x: -66.8, z: 5.0, col: '#C98558', goods: 'books', rotY: Math.PI - 0.06 },
      { x: -69.5, z: -2.4, col: '#69909B', goods: 'herbs', rotY: -0.05 },
      { x: -75.8, z: 4.6, col: '#C98558', goods: 'pottery', rotY: Math.PI + 0.1 },
      { x: -80.4, z: -2.3, col: '#DFB158', goods: 'books', rotY: 0.08 },
    ];

    stalls.forEach((st) => {
      const { stallMap, umbrellaMap } = createStallTextures(st.col, st.goods);
      const { hingeGroup } = createMarketStall({
        umbrellaTex: umbrellaMap,
        stallTex: stallMap,
        scale: 0.92,
      });
      hingeGroup.position.set(st.x, 0, st.z);
      hingeGroup.rotation.y = st.rotY;
      this.scene.add(hingeGroup);

      this.motionSystem.registerHinge({
        object: hingeGroup,
        worldPos: new THREE.Vector3(st.x, 0, st.z),
        kind: 'card',
        stiffness: 62,
        damping: 7.2,
      });
    });

    // 宋代专属牌坊、太湖石假山（瘦皱漏透）、茶桌、酒坛、神卦摊
    const songProps = [
      { type: 'archway', x: -10.8, z: 0.6, w: 4.6, h: 3.4, rotY: Math.PI * 0.5 },
      // 8 座宋代园林水墨太湖石假山（溪桥游园、东岸茶坊、西岸茶楼、城门庭院、孙羊正店与书肆）
      { type: 'rockery_taihu', x: 43.2, z: -7.2, w: 2.35, h: 2.25, rotY: 0.12 },
      { type: 'rockery_garden', x: 51.4, z: -8.6, w: 2.15, h: 2.05, rotY: -0.15 },
      { type: 'rockery_taihu', x: 18.8, z: -6.8, w: 2.25, h: 2.15, rotY: 0.18 },
      { type: 'rockery_garden', x: 12.2, z: 7.4, w: 2.05, h: 1.95, rotY: -0.10 },
      { type: 'rockery_taihu', x: -11.8, z: 9.2, w: 2.20, h: 2.10, rotY: 0.08 },
      { type: 'rockery_garden', x: -41.5, z: -4.2, w: 2.15, h: 2.05, rotY: -0.12 },
      { type: 'rockery_taihu', x: -58.4, z: -7.8, w: 2.45, h: 2.35, rotY: 0.10 },
      { type: 'rockery_garden', x: -67.8, z: 8.6, w: 2.25, h: 2.10, rotY: -0.14 },
      { type: 'rockery_taihu', x: -84.6, z: 4.4, w: 2.30, h: 2.20, rotY: 0.16 },
      // 茶桌、酒坛、神卦摊
      { type: 'tea_table', x: 14.2, z: -3.0, w: 1.85, h: 1.25, rotY: 0.08 },
      { type: 'tea_table', x: 45.4, z: -3.6, w: 1.75, h: 1.2, rotY: -0.08 },
      { type: 'tea_table', x: -13.6, z: 5.2, w: 1.85, h: 1.25, rotY: 0.04 },
      { type: 'tea_table', x: -64.0, z: 5.4, w: 1.9, h: 1.25, rotY: 0 },
      { type: 'wine_jars', x: -17.8, z: -3.2, w: 1.65, h: 1.25, rotY: 0.12 },
      { type: 'wine_jars', x: -27.0, z: -3.6, w: 1.65, h: 1.25, rotY: -0.08 },
      { type: 'wine_jars', x: -66.6, z: -3.6, w: 1.75, h: 1.32, rotY: 0.06 },
      { type: 'wine_jars', x: -59.4, z: -3.6, w: 1.65, h: 1.25, rotY: -0.08 },
      { type: 'fortune_stall', x: -21.4, z: -2.4, w: 2.0, h: 2.15, rotY: 0.15 },
      { type: 'fortune_stall', x: -78.6, z: -2.4, w: 2.0, h: 2.15, rotY: -0.1 },
    ];
    songProps.forEach((pr, idx) => {
      const tex = createPropTexture(pr.type);
      const { hingeGroup } = createPaperProp({
        texture: tex,
        width: pr.w,
        height: pr.h,
        thickness: pr.type === 'archway' ? 0.07 : 0.04,
      });
      hingeGroup.position.set(pr.x, 0, pr.z);
      hingeGroup.rotation.y = pr.rotY || 0;
      this.scene.add(hingeGroup);

      this.motionSystem.registerHinge({
        object: hingeGroup,
        worldPos: new THREE.Vector3(pr.x, 0, pr.z),
        kind: 'card',
        stiffness: 58 + (idx % 3) * 4,
        damping: 7.2,
        radiusBoost: pr.type === 'archway' ? 4.0 : 0,
      });
    });

    if (!papertrailsAssets.loaded) return;

    // 深度复用 papertrails 各类田园、桥梁与城镇手绘道具！
    const atlasProps = [
      // === 第一段：东郊踏青游园与田园牧场（+22 ~ +86） ===
      { sp: 'gazebo_0', x: 48.2, z: -8.6, h: 3.1, rotY: 0.06 },         // 东郊清明游园八角凉亭！
      { sp: 'picnic_0', x: 47.4, z: 4.8, h: 1.15, rotY: 0.1 },          // 踏青草地野餐席
      { sp: 'granary_0', x: 74.6, z: -7.8, h: 2.8, rotY: -0.08 },       // 田园谷仓
      { sp: 'hay_bales_0', x: 67.5, z: 5.4, h: 1.1, rotY: 0.05 },       // 金黄干草垛
      { sp: 'hay_bales_0', x: 70.2, z: 6.2, h: 1.0, rotY: -0.1 },
      { sp: 'hay_bales_0', x: 38.6, z: -7.6, h: 1.05, rotY: 0.08 },
      { sp: 'paddock_fence_0', x: 66.5, z: -3.4, h: 0.92, rotY: 0.04 },
      { sp: 'paddock_fence_0', x: 69.8, z: -3.2, h: 0.92, rotY: -0.04 },
      { sp: 'structures_6', x: 75.5, z: 4.8, h: 0.88, rotY: 0.06 },
      { sp: 'structures_7', x: 52.0, z: 4.0, h: 0.85, rotY: -0.06 },
      { sp: 'structures_7', x: 60.2, z: -0.6, h: 0.85, rotY: 0.08 },
      { sp: 'stone_lantern_0', x: 51.8, z: 0.2, h: 1.5, rotY: 0 },
      { sp: 'stone_lantern_0', x: 60.4, z: 3.4, h: 1.5, rotY: 0 },
      { sp: 'woodpile_0', x: 26.8, z: -5.4, h: 0.85, rotY: 0 },
      { sp: 'woodpile_0', x: 72.4, z: -5.6, h: 0.88, rotY: 0.08 },
      { sp: 'structures_6', x: 21.8, z: -4.2, h: 0.88, rotY: 0.08 },
      { sp: 'structures_6', x: 24.4, z: -4.0, h: 0.88, rotY: -0.05 },
      { sp: 'paddock_fence_0', x: 27.6, z: -4.1, h: 0.92, rotY: 0.04 },
      { sp: 'structures_7', x: 24.5, z: 6.4, h: 0.85, rotY: 0.1 },
      { sp: 'paddock_fence_0', x: 27.5, z: 6.6, h: 0.90, rotY: -0.06 },

      // === 第二段：虹桥两岸与西岸门前 ===
      { sp: 'structures_7', x: 11.2, z: -4.2, h: 0.85, rotY: 0.05 },
      { sp: 'wisteria_arch_0', x: 17.6, z: -4.8, h: 2.35, rotY: 0.15 },
      { sp: 'stone_lantern_0', x: 12.8, z: -4.6, h: 1.55, rotY: 0 },
      { sp: 'stone_lantern_0', x: 21.6, z: 3.4, h: 1.50, rotY: 0 },
      { sp: 'stone_lantern_0', x: -13.2, z: -3.0, h: 1.55, rotY: 0 },
      { sp: 'stone_lantern_0', x: -23.8, z: 4.0, h: 1.55, rotY: 0 },
      { sp: 'lamp_post_0', x: 16.0, z: 3.6, h: 2.1, rotY: 0 },
      { sp: 'structures_4', x: -16.8, z: 3.8, h: 2.2, rotY: 0 },
      { sp: 'lamp_post_1', x: -28.6, z: -2.4, h: 2.1, rotY: 0 },
      { sp: 'bench_0', x: 13.4, z: 3.4, h: 0.82, rotY: 0.1 },
      { sp: 'bench_0', x: 22.4, z: -3.0, h: 0.82, rotY: -0.08 },
      { sp: 'bench_0', x: -15.6, z: 4.0, h: 0.82, rotY: 0.05 },
      { sp: 'clay_pots_0', x: -20.2, z: 5.0, h: 0.95, rotY: 0 },
      { sp: 'barrels_0', x: -14.2, z: -3.5, h: 0.92, rotY: 0 },
      { sp: 'crate_stack_0', x: -34.2, z: 4.8, h: 1.05, rotY: 0 },
      { sp: 'awning_stall_0', x: -26.8, z: -2.2, h: 1.75, rotY: 0.06 },
      { sp: 'market_stall_0', x: -32.6, z: 3.6, h: 1.75, rotY: -0.08 },
      { sp: 'structures_7', x: -12.4, z: -4.5, h: 0.84, rotY: 0.06 },
      { sp: 'structures_6', x: -34.2, z: -3.2, h: 0.86, rotY: 0.04 },

      // === 第三段：汴京城内孙羊正店广场与繁市坊巷（-50 ~ -86） ===
      { sp: 'fountain_0', x: -62.5, z: 3.8, h: 1.45, rotY: 0 },          // 孙羊正店御街广场石水台
      { sp: 'bunting_0', x: -58.8, z: -1.8, h: 1.85, rotY: 0.05 },       // 正店欢庆彩旗
      { sp: 'bunting_0', x: -67.2, z: -1.8, h: 1.85, rotY: -0.05 },
      { sp: 'awning_stall_0', x: -58.6, z: 5.2, h: 1.8, rotY: 0.08 },
      { sp: 'market_stall_0', x: -70.6, z: 4.8, h: 1.8, rotY: -0.06 },
      { sp: 'laundry_line_0', x: -77.8, z: -7.8, h: 1.65, rotY: 0.1 },   // 城内烟火巷弄晾衣绳
      { sp: 'laundry_line_0', x: -51.4, z: 11.4, h: 1.65, rotY: -0.08 },
      { sp: 'stone_lantern_0', x: -57.2, z: -2.2, h: 1.6, rotY: 0 },
      { sp: 'stone_lantern_0', x: -68.4, z: -2.2, h: 1.6, rotY: 0 },
      { sp: 'lamp_post_0', x: -53.8, z: 4.2, h: 2.15, rotY: 0 },
      { sp: 'lamp_post_1', x: -74.5, z: -2.0, h: 2.15, rotY: 0 },
      { sp: 'structures_4', x: -81.8, z: 3.8, h: 2.2, rotY: 0 },
      { sp: 'bench_0', x: -60.2, z: 4.6, h: 0.85, rotY: 0.04 },
      { sp: 'bench_0', x: -65.0, z: 4.6, h: 0.85, rotY: -0.04 },
      { sp: 'barrels_0', x: -60.4, z: -4.2, h: 0.96, rotY: 0 },
      { sp: 'clay_pots_0', x: -72.8, z: -3.2, h: 0.95, rotY: 0 },
      { sp: 'crate_stack_0', x: -52.2, z: 4.8, h: 1.05, rotY: 0 },
      { sp: 'guidepost_0', x: -49.5, z: -2.2, h: 1.65, rotY: 0 },        // 城内坊市指路木牌
    ];

    atlasProps.forEach((ap, idx) => {
      const prop = createAtlasProp({
        spriteName: ap.sp,
        height: ap.h,
        tint: '#fcf7ec',
        withShadow: true,
      });
      if (!prop) return;
      prop.hingeGroup.position.set(ap.x, 0, ap.z);
      prop.hingeGroup.rotation.y = ap.rotY || 0;
      this.scene.add(prop.hingeGroup);

      this.motionSystem.registerHinge({
        object: prop.hingeGroup,
        worldPos: new THREE.Vector3(ap.x, 0, ap.z),
        kind: 'card',
        stiffness: 62 + (idx % 3) * 4,
        damping: 7.3,
      });
    });
  }

  /**
   * 7. 全卷活态生态：多关节立体纸偶行人/守卫/车夫、多动作状态机动物群（吃草/迈步/打盹/伸懒腰/蹦跳/啄米）与 3 帧振翅飞鸟！
   */
  buildLivingEcosystem() {
    // 11 类高辨识度北宋装束群像（展脚幞头官服 / 东坡巾雅士 / 垂纱帷帽仕女 / 莲花道冠道士 / 游方僧侣 / 胡商毡帽 / 斗笠 / 高髻 / 白布抹额伙计 / 软脚幞头）
    const roles = [
      'official',
      'literati',
      'veiled_lady',
      'peddler',
      'monk',
      'townsperson',
      'lady',
      'taoist',
      'merchant_hu',
      'delivery',
      'boatman',
    ];
    const umbrellaPalette = ['#C95E46', '#DFA94B', '#5D8692', '#8AA678', '#D67C68'];
    this.staticGuards = [];
    this.caravanCamels = [];

    // 7.1 贯通三段长卷的东西主御道多关节纸偶行人（跨越溪桥、虹桥、穿过汴京城门洞！）
    for (let i = 0; i < 32; i++) {
      const role = roles[i % roles.length];
      const person = createArticulatedPaperPerson({
        role,
        height: 1.08 + (i % 3) * 0.06,
        withRainUmbrella: i % 2 === 0,
        umbrellaColor: umbrellaPalette[i % umbrellaPalette.length],
      });
      const startX = -80 + i * 5.1;
      const laneZ = (startX < -20 ? 1.1 : WORLD_CONFIG.bridgeCenterZ) + (i % 2 === 0 ? -0.68 : 0.68);
      const dir = i % 2 === 0 ? -1 : 1;
      const speed = 1.2 + (i % 4) * 0.24;

      person.position.set(startX, this.riverSystem.getSurfaceHeight(startX, laneZ), laneZ);
      person.rotation.y = dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
      this.scene.add(person);

      this.pedestrians.push({
        mesh: person,
        role,
        mode: 'road',
        x: startX,
        z: laneZ,
        minX: -82,
        maxX: 82,
        dir,
        speed,
        phase: i * 1.3,
      });
    }

    // 7.2 东岸河畔漫步踏青客（垂纱帷帽仕女、东坡巾雅士与僧道）
    const bankRoles = ['veiled_lady', 'literati', 'lady', 'monk', 'official', 'townsperson'];
    for (let i = 0; i < 6; i++) {
      const role = bankRoles[i % bankRoles.length];
      const person = createArticulatedPaperPerson({
        role,
        height: 1.08,
        withRainUmbrella: i % 2 === 0,
        umbrellaColor: umbrellaPalette[(i + 2) % umbrellaPalette.length],
      });
      const z = -10 + i * 3.8;
      const x = this.riverSystem.getRiverCenterX(z) + WORLD_CONFIG.riverHalfWidth + 1.3 + (i % 2) * 0.8;
      person.position.set(x, 0, z);
      this.scene.add(person);

      this.pedestrians.push({
        mesh: person,
        role,
        mode: 'bank',
        bankSide: 1,
        bankOffset: 1.25 + (i % 2) * 0.85,
        x, z, minZ: -11.5, maxZ: 11.5,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.95 + (i % 3) * 0.2,
        phase: i * 1.9,
      });
    }

    // 7.3 西岸支街与孙羊正店繁市南北街客流（含经典送外卖伙计！）
    [-21.8, -62.5].forEach((streetX, sIdx) => {
      for (let i = 0; i < 6; i++) {
        const role = roles[(i * 2 + sIdx * 3) % roles.length];
        const person = createArticulatedPaperPerson({
          role,
          height: 1.10,
          withRainUmbrella: i % 2 === 1,
          umbrellaColor: umbrellaPalette[(i + sIdx) % umbrellaPalette.length],
        });
        const z = -10 + i * 3.8;
        const x = streetX + (i % 2 === 0 ? -0.95 : 0.95);
        person.position.set(x, 0, z);
        this.scene.add(person);

        this.pedestrians.push({
          mesh: person,
          role,
          mode: 'streetZ',
          x, z, minZ: -11, maxZ: 11,
          dir: i % 2 === 0 ? 1 : -1,
          speed: 1.12 + (i % 3) * 0.18,
          phase: i * 0.8 + sIdx,
        });
      }
    });

    // 7.4 汴京城门守城兵丁（地道北宋铁盔札甲步军，持枪侧立迎检）
    [
      [WORLD_CONFIG.cityGateX + 2.8, WORLD_CONFIG.cityGateZ - 2.2, Math.PI * 0.42],
      [WORLD_CONFIG.cityGateX + 2.8, WORLD_CONFIG.cityGateZ + 2.2, Math.PI * 0.58],
      [WORLD_CONFIG.cityGateX - 2.8, WORLD_CONFIG.cityGateZ - 2.2, -Math.PI * 0.42],
      [WORLD_CONFIG.cityGateX - 2.8, WORLD_CONFIG.cityGateZ + 2.2, -Math.PI * 0.58],
    ].forEach(([gx, gz, ry], idx) => {
      const guard = createArticulatedPaperPerson({ role: 'guard', height: 1.20 });
      guard.position.set(gx, 0, gz);
      guard.rotation.y = ry;
      this.scene.add(guard);
      this.staticGuards.push({ mesh: guard, phase: idx * 1.5 });
    });

    // 7.5 宋代车马商队（全部由纯侧面迈步纸片人 + 真实转动木辐条车轮组成！）
    // A. 清明插柳踏青花轿 + 前后两位纯侧面迈步斗笠轿夫纸偶（默认朝左 -X，rotation.y = -PI/2）
    const sedanGroup = new THREE.Group();
    const sedanBody = createPaperProp({
      texture: createCarrierTexture('sedan_body'),
      width: 2.35,
      height: 1.62,
      thickness: 0.04,
    });
    sedanGroup.add(sedanBody.hingeGroup);
    const bearerFront = createArticulatedPaperPerson({ role: 'peddler', height: 1.12 });
    bearerFront.position.set(-1.14, 0, 0.04);
    bearerFront.rotation.y = -Math.PI * 0.5;
    const bearerBack = createArticulatedPaperPerson({ role: 'boatman', height: 1.12 });
    bearerBack.position.set(1.14, 0, 0.04);
    bearerBack.rotation.y = -Math.PI * 0.5;
    sedanGroup.add(bearerFront, bearerBack);
    sedanGroup.position.set(42.0, 0, 1.5);
    this.scene.add(sedanGroup);
    this.vehicles.push({
      mesh: sedanGroup,
      naturalDir: -1,
      puppets: [bearerFront, bearerBack],
      x: 42.0, z: 1.5, minX: 12, maxX: 78, dir: -1, speed: 1.45, phase: 0,
    });

    // B. 东郊驮炭多关节四足迈步小毛驴 + 身后纯侧面迈步赶驴斗笠老农
    const donkeyGroup = new THREE.Group();
    const animDonkey = createArticulatedPaperQuadruped({ kind: 'donkey', height: 1.06 });
    animDonkey.position.set(-0.32, 0, 0);
    animDonkey.rotation.y = Math.PI; // 默认朝 +X，翻转 180° 朝 -X 匹配 naturalDir = -1
    donkeyGroup.add(animDonkey);
    const donkeyDriver = createArticulatedPaperPerson({ role: 'peddler', height: 1.12 });
    donkeyDriver.position.set(0.84, 0, 0.08);
    donkeyDriver.rotation.y = -Math.PI * 0.5;
    donkeyGroup.add(donkeyDriver);
    donkeyGroup.position.set(68.5, 0, 2.0);
    this.scene.add(donkeyGroup);
    this.vehicles.push({
      mesh: donkeyGroup,
      naturalDir: -1,
      puppets: [donkeyDriver],
      quadrupeds: [animDonkey],
      x: 68.5, z: 2.0, minX: 14, maxX: 82, dir: -1, speed: 1.08, phase: 2.1,
    });

    // C. 西岸独轮货车（配真正物理转动的大木辐条独轮！）+ 身后纯侧面迈步推车斗笠货夫
    const wbGroup = new THREE.Group();
    const wbBody = createPaperProp({
      texture: createCarrierTexture('wheelbarrow_body'),
      width: 1.75,
      height: 1.30,
      thickness: 0.04,
    });
    wbBody.hingeGroup.position.set(-0.32, 0, 0);
    wbGroup.add(wbBody.hingeGroup);

    const wbWheel = createSpinningWoodWheel(0.34, 0.075);
    wbWheel.position.set(-0.52, 0.34, 0.04);
    wbGroup.add(wbWheel);

    const wbPusher = createArticulatedPaperPerson({ role: 'boatman', height: 1.10 });
    wbPusher.position.set(0.72, 0, 0.05);
    wbPusher.rotation.y = -Math.PI * 0.5;
    wbGroup.add(wbPusher);
    wbGroup.position.set(-19.5, 0, 1.55);
    this.scene.add(wbGroup);
    this.vehicles.push({
      mesh: wbGroup,
      naturalDir: -1,
      puppets: [wbPusher],
      wheels: [{ mesh: wbWheel, radius: 0.34, spinSign: 1 }],
      x: -19.5, z: 1.55, minX: -41, maxX: 16, dir: 1, speed: 1.15, phase: 4.2,
    });

    if (papertrailsAssets.loaded) {
      const hasMultiPose = Boolean(papertrailsAssets.animalsData && papertrailsAssets.animalsTexture);

      // D. 经典「驼队出城」编队（前方西域尖顶毡帽胡商领队 + 三匹迈步切换 stand/walk 帧的西域骆驼！）
      const caravanGroup = new THREE.Group();
      const guide = createArticulatedPaperPerson({ role: 'merchant_hu', height: 1.16 });
      guide.position.set(3.2, 0, 0.12);
      guide.rotation.y = Math.PI * 0.5;
      caravanGroup.add(guide);

      const caravanAnimCamels = [];
      [1.3, -1.1, -3.5].forEach((offsetX, ci) => {
        if (hasMultiPose) {
          const animCamel = papertrailsAssets.createAnimatedAnimalCard('camel', { height: 1.58 });
          if (animCamel) {
            animCamel.group.position.set(offsetX, 0, ci % 2 === 0 ? -0.08 : 0.08);
            caravanGroup.add(animCamel.group);
            caravanAnimCamels.push({ anim: animCamel, phase: ci * 1.1 });
            return;
          }
        }
        const camel = createAtlasProp({ spriteName: 'camel_0', height: 1.58, tint: '#faf2e4' });
        if (camel) {
          camel.hingeGroup.position.set(offsetX, 0, ci % 2 === 0 ? -0.08 : 0.08);
          caravanGroup.add(camel.hingeGroup);
        }
      });

      caravanGroup.position.set(-46.0, 0, 1.25);
      this.scene.add(caravanGroup);
      this.vehicles.push({
        mesh: caravanGroup,
        naturalDir: 1,
        puppets: [guide],
        animAnimals: caravanAnimCamels,
        x: -46.0, z: 1.25, minX: -76, maxX: -16, dir: 1, speed: 0.96, phase: 1.0,
      });

      // E. 城内「老牛拉草车」完整编队（多关节四足迈步黄牛 + 双木车辕 + 立体满载干草木车厢 + 两只真实转动木辐条大车轮 + 侧面迈步斗笠车夫！）
      const oxCartGroup = new THREE.Group();
      const animOx = createArticulatedPaperQuadruped({ kind: 'ox', height: 1.28 });
      animOx.position.set(1.26, 0, 0);
      oxCartGroup.add(animOx);

      // 立体宋代木板货车车厢与金黄干草包（替代死轮静态图，让左右大木轮真正滚动！）
      const cartWoodMat = createPaperMaterial({ color: '#9C683C' });
      const cartDarkMat = createPaperMaterial({ color: '#6E4627' });
      const hayMat = createPaperMaterial({ color: '#DFB662' });
      const crateMat = createPaperMaterial({ color: '#C6854E' });

      const bed = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.14, 0.86), cartDarkMat);
      bed.position.set(-0.78, 0.50, 0);
      bed.castShadow = true;
      oxCartGroup.add(bed);

      // 车厢四周木护栏板
      [-0.41, 0.41].forEach((sz) => {
        const rail = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.34, 0.06), cartWoodMat);
        rail.position.set(-0.78, 0.72, sz);
        rail.castShadow = true;
        oxCartGroup.add(rail);
      });
      [-1.53, -0.03].forEach((ex) => {
        const endRail = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.34, 0.84), cartWoodMat);
        endRail.position.set(ex, 0.72, 0);
        oxCartGroup.add(endRail);
      });

      // 车上堆叠的金黄干草包与货箱
      const hay1 = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.42, 0.72), hayMat);
      hay1.position.set(-1.10, 0.90, 0);
      hay1.castShadow = true;
      const hay2 = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.38, 0.68), crateMat);
      hay2.position.set(-0.44, 0.88, 0);
      hay2.castShadow = true;
      const hayTop = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.32, 0.60), hayMat);
      hayTop.position.set(-0.80, 1.20, 0);
      oxCartGroup.add(hay1, hay2, hayTop);

      // 左右两只真正物理旋转的大木辐条车轮（带车轴）
      const axle = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.12, 6), cartDarkMat);
      axle.rotation.x = Math.PI * 0.5;
      axle.position.set(-0.78, 0.42, 0);
      oxCartGroup.add(axle);

      const oxWheelFront = createSpinningWoodWheel(0.42, 0.085);
      oxWheelFront.position.set(-0.78, 0.42, 0.50);
      const oxWheelBack = createSpinningWoodWheel(0.42, 0.085);
      oxWheelBack.position.set(-0.78, 0.42, -0.50);
      oxCartGroup.add(oxWheelFront, oxWheelBack);

      // 连接黄牛与车厢的双木车辕
      [-0.22, 0.22].forEach((sz) => {
        const shaft = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.065, 0.065), cartDarkMat);
        shaft.position.set(0.42, 0.56, sz);
        oxCartGroup.add(shaft);
      });

      // 身旁纯侧面迈步的斗笠赶牛车夫
      const driver = createArticulatedPaperPerson({ role: 'peddler', height: 1.10 });
      driver.position.set(0.46, 0, 0.56);
      driver.rotation.y = Math.PI * 0.5;
      oxCartGroup.add(driver);

      oxCartGroup.position.set(-57.5, 0, 1.85);
      this.scene.add(oxCartGroup);
      this.vehicles.push({
        mesh: oxCartGroup,
        naturalDir: 1,
        puppets: [driver],
        quadrupeds: [animOx],
        wheels: [
          { mesh: oxWheelFront, radius: 0.42, spinSign: -1 },
          { mesh: oxWheelBack, radius: 0.42, spinSign: -1 },
        ],
        x: -57.5, z: 1.85, minX: -80, maxX: -50, dir: 1, speed: 1.02, phase: 3.4,
      });

      // 汴河与东郊溪涧游水绿头野鸭（使用 animals.webp 浮水/踱步姿态）
      const duckConfigs = [
        { water: 'main', lane: 4.8, z: -3.2, speed: 0.45 },
        { water: 'main', lane: 5.3, z: -2.4, speed: 0.42 },
        { water: 'main', lane: -5.0, z: 5.5, speed: 0.38 },
        { water: 'creek', lane: 0.4, z: -4.0, speed: 0.44 },
        { water: 'creek', lane: -0.5, z: 6.2, speed: 0.40 },
      ];
      duckConfigs.forEach((dk, idx) => {
        let mesh;
        if (hasMultiPose) {
          const animDuck = papertrailsAssets.createAnimatedAnimalCard('duck', { height: 0.52, castShadow: false });
          if (animDuck) {
            animDuck.setPose('float');
            mesh = animDuck.group;
          }
        }
        if (!mesh) {
          mesh = createAtlasCutoutCard({
            spriteName: idx % 2 === 0 ? 'duck_0' : 'duck_1',
            height: 0.56,
            tint: '#ffffff',
            castShadow: false,
          });
        }
        if (!mesh) return;
        const baseCx = dk.water === 'creek'
          ? this.riverSystem.getCreekCenterX(dk.z)
          : this.riverSystem.getRiverCenterX(dk.z);
        mesh.position.set(baseCx + dk.lane, 0.04, dk.z);
        this.scene.add(mesh);
        this.ducks.push({ mesh, ...dk, phase: idx * 1.6 });
      });

      // 全卷多动作多姿态活态动物群（迈步 / 低头吃草 / 蹦跳 / 啄米 / 坐卧 / 伸懒腰 / 打盹！）
      const animalDefs = [
        { species: 'sheep', fallback: 'sheep_0', x: 66.4, z: -1.8, h: 0.74, roam: 2.2, idlePoses: ['graze', 'stand'], walkPoses: ['walk_a', 'walk_b'] },
        { species: 'lamb', fallback: 'sheep_1', x: 68.8, z: -1.2, h: 0.56, roam: 2.0, idlePoses: ['stand'], walkPoses: ['hop', 'stand'], isHopper: true },
        { species: 'sheep', fallback: 'sheep_0', x: 35.8, z: 7.4, h: 0.74, roam: 2.0, idlePoses: ['graze', 'stand'], walkPoses: ['walk_a', 'walk_b'] },
        { species: 'cow', fallback: 'cow_0', x: 74.2, z: 4.2, h: 1.08, roam: 1.4, idlePoses: ['graze', 'stand'], walkPoses: ['stand'] },
        { species: 'deer', fallback: 'deer_0', x: 43.8, z: -9.8, h: 1.08, roam: 2.2, idlePoses: ['graze', 'stand'], walkPoses: ['walk', 'stand'] },
        { species: 'rabbit', fallback: 'rabbit_0', x: 38.2, z: 3.4, h: 0.44, roam: 1.6, idlePoses: ['sit'], walkPoses: ['hop'], isHopper: true },
        { species: 'hen', fallback: 'hen_0', x: 26.4, z: -4.2, h: 0.46, roam: 1.1, idlePoses: ['peck', 'stand'], walkPoses: ['stand'] },
        { species: 'cat_ginger', fallback: 'cat_0', x: -15.4, z: 4.4, h: 0.48, roam: 1.3, idlePoses: ['sit', 'stretch', 'sleep', 'tail_up'], walkPoses: ['walk_a', 'walk_b'] },
        { species: 'dog', fallback: 'dog_0', x: -60.6, z: 3.2, h: 0.64, roam: 2.0, idlePoses: ['sit', 'stand'], walkPoses: ['walk_a', 'walk_b'] },
        { species: 'cat_calico', fallback: 'cat_0', x: -72.0, z: -3.2, h: 0.48, roam: 1.1, idlePoses: ['sit', 'sleep', 'stretch', 'tail_up'], walkPoses: ['walk_a', 'walk_b'] },
        { species: 'cat_grey_stripe', fallback: 'cat_0', x: 16.6, z: -4.2, h: 0.46, roam: 0.9, idlePoses: ['sleep', 'sit', 'stretch'], walkPoses: ['walk_a', 'walk_b'] },
      ];
      animalDefs.forEach((an, idx) => {
        let mesh = null;
        let anim = null;
        if (hasMultiPose) {
          anim = papertrailsAssets.createAnimatedAnimalCard(an.species, { height: an.h });
          if (anim) mesh = anim.group;
        }
        if (!mesh) {
          const card = createAtlasProp({ spriteName: an.fallback, height: an.h, tint: '#ffffff' });
          if (!card) return;
          mesh = card.hingeGroup;
        }
        mesh.position.set(an.x, 0, an.z);
        this.scene.add(mesh);
        const animalEntry = {
          species: an.species,
          mesh,
          anim,
          baseX: an.x,
          baseZ: an.z,
          x: an.x,
          targetX: an.x,
          roam: an.roam,
          idlePoses: an.idlePoses,
          walkPoses: an.walkPoses,
          isHopper: Boolean(an.isHopper),
          state: idx % 2 === 0 ? 'walk' : 'idle',
          stateTimer: 1.2 + (idx % 4) * 1.1,
          poseIdx: 0,
          facing: 1,
          speed: 0.68 + (idx % 4) * 0.16,
          phase: idx * 1.7,
        };
        this.animals.push(animalEntry);
        if (an.species === 'cat_calico') {
          this.calicoCat = animalEntry;
          const ringMat = new THREE.MeshBasicMaterial({
            color: 0xe6a83e,
            transparent: true,
            opacity: 0.78,
            side: THREE.DoubleSide,
          });
          this.catQuestRing = new THREE.Mesh(new THREE.RingGeometry(0.42, 0.56, 20), ringMat);
          this.catQuestRing.rotation.x = -Math.PI * 0.5;
          this.catQuestRing.position.set(an.x, 0.05, an.z);
          this.catQuestRing.visible = false;
          this.scene.add(this.catQuestRing);
        }
      });
    }
  }

  /**
   * 7B. 北宋市井奇观与国风古画意象：
   * - 汴河西岸拉纤纤夫小队 + 绷紧纤绳
   * - 东郊溪涧与汴河畔垂钓老翁 + 轻颤竹钓竿
   * - 孙羊正店旁「瓦舍杂耍木偶棚」+ 围观官绅僧仕
   * - 夜市专属：汴河/溪涧纸荷花河灯 + 远空升腾孔明灯
   * - 水底水墨游鱼锦鲤 + 高空多层视差飞白卷云 + 花树落英池
   */
  buildFolkSpectaclesAndInkElements() {
    const woodMat = createPaperMaterial({ color: '#6E4728' });
    const ropeMat = createPaperMaterial({ color: '#D2BC8E' });

    // 1. 汴河西岸拉纤纤夫小队（3 位船夫前倾步调一致拉动纤绳入水！）
    const trackerZList = [-5.4, -7.1, -8.8];
    const trackerXList = [];
    trackerZList.forEach((tz, idx) => {
      const tx = this.riverSystem.getRiverCenterX(tz) - WORLD_CONFIG.riverHalfWidth - 0.95;
      trackerXList.push(tx);
      const worker = createArticulatedPaperPerson({ role: 'boatman', height: 1.08 });
      worker.position.set(tx, 0, tz);
      worker.rotation.y = Math.PI; // 朝北 -Z 逆流拉纤发力
      this.scene.add(worker);
      this.trackers.push({ mesh: worker, phase: idx * 0.45 });
    });
    // 连接三位纤夫并斜伸入汴河水面的长纤绳
    const ropePts = [
      new THREE.Vector3(trackerXList[2] + 0.15, 0.72, trackerZList[2]),
      new THREE.Vector3(trackerXList[1] + 0.15, 0.72, trackerZList[1]),
      new THREE.Vector3(trackerXList[0] + 0.15, 0.72, trackerZList[0]),
      new THREE.Vector3(this.riverSystem.getRiverCenterX(-2.2) - 2.6, 0.35, -2.2),
    ];
    const towRope = new THREE.Line(
      new THREE.BufferGeometry().setFromPoints(ropePts),
      new THREE.LineBasicMaterial({ color: 0xc8ae7d })
    );
    this.scene.add(towRope);

    // 2. 东郊溪涧与汴河东岸两位「垂钓老翁」
    const anglerDefs = [
      { x: 52.3, z: 4.7, yaw: Math.PI * 0.5, waterX: 54.4, waterZ: 4.7 },
      { x: 9.2, z: 7.4, yaw: -Math.PI * 0.5, waterX: 6.4, waterZ: 7.4 },
    ];
    anglerDefs.forEach((ag, idx) => {
      const group = new THREE.Group();
      group.position.set(ag.x, 0, ag.z);
      group.rotation.y = ag.yaw;
      const elder = createArticulatedPaperPerson({ role: 'peddler', height: 1.02 });
      elder.position.y = -0.10; // 微坐石墩垂钓姿态
      group.add(elder);

      // 坐石墩
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.30, 7), createPaperMaterial({ color: '#9E9688' }));
      stool.position.set(0, 0.15, -0.06);
      group.add(stool);

      // 弯曲长竹钓竿与钓线
      const rodPivot = new THREE.Group();
      rodPivot.position.set(0.16, 0.62, 0.22);
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.024, 2.25, 5), woodMat);
      rod.rotation.x = Math.PI * 0.34;
      rod.position.set(0, 0.55, 0.96);
      rodPivot.add(rod);
      const lineGeo = new THREE.BufferGeometry().setFromPoints([
        new THREE.Vector3(0, 1.08, 1.92),
        new THREE.Vector3(0, -0.56, 2.02),
      ]);
      const line = new THREE.Line(lineGeo, new THREE.LineBasicMaterial({ color: 0xded5be, transparent: true, opacity: 0.72 }));
      rodPivot.add(line);
      group.add(rodPivot);
      this.scene.add(group);

      // 水面红白鱼漂微澜环
      const bobRing = new THREE.Mesh(
        new THREE.RingGeometry(0.12, 0.20, 14),
        new THREE.MeshBasicMaterial({ color: 0xf8f3e4, transparent: true, opacity: 0.55, side: THREE.DoubleSide })
      );
      bobRing.rotation.x = -Math.PI * 0.5;
      bobRing.position.set(ag.waterX, 0.042, ag.waterZ);
      this.scene.add(bobRing);

      this.anglers.push({ elder, rodPivot, bobRing, phase: idx * 2.1 });
    });

    // 3. 城内汴京城门西侧北广场「瓦舍杂耍木偶戏棚」（朝南无遮挡，一进城门即可全景欣赏！）
    const stageGroup = new THREE.Group();
    stageGroup.position.set(-50.6, 0, -4.6);
    stageGroup.rotation.y = 0;
    const redSilkMat = createPaperMaterial({ color: '#B94632', doubleSided: true });
    const goldMat = createPaperMaterial({ color: '#DFB054', doubleSided: true });
    const stageBase = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.86, 1.25), redSilkMat);
    stageBase.position.y = 0.43;
    stageBase.castShadow = true;
    stageGroup.add(stageBase);
    [-1.12, 1.12].forEach((px) => {
      [-0.56, 0.56].forEach((pz) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.05, 2.35, 6), woodMat);
        post.position.set(px, 1.18, pz);
        stageGroup.add(post);
      });
    });
    const awning = new THREE.Mesh(new THREE.BoxGeometry(2.65, 0.16, 1.5), redSilkMat);
    awning.position.set(0, 2.38, 0);
    awning.rotation.x = 0.08;
    awning.castShadow = true;
    stageGroup.add(awning);
    const valance = new THREE.Mesh(new THREE.BoxGeometry(2.55, 0.22, 0.06), goldMat);
    valance.position.set(0, 2.20, 0.72);
    stageGroup.add(valance);

    // 戏台内两只活泼跳动的杖头木偶小人！
    const miniPuppets = [];
    [-0.42, 0.42].forEach((mx, mi) => {
      const mp = createArticulatedPaperPerson({ role: mi === 0 ? 'official' : 'lady', height: 0.68 });
      mp.position.set(mx, 0.86, 0.18);
      stageGroup.add(mp);
      miniPuppets.push({ mesh: mp, baseY: 0.86, phase: mi * 1.9 });
    });
    this.scene.add(stageGroup);

    // 戏棚前 3 位叫好围观的北宋观众（展脚幞头官服 / 光头僧侣 / 垂纱帷帽仕女）
    const audienceDefs = [
      { role: 'official', x: -49.6, z: -2.4, yaw: Math.PI - 0.18 },
      { role: 'monk', x: -50.6, z: -2.2, yaw: Math.PI },
      { role: 'veiled_lady', x: -51.6, z: -2.5, yaw: Math.PI + 0.22 },
    ];
    audienceDefs.forEach((au, ai) => {
      const sp = createArticulatedPaperPerson({ role: au.role, height: 1.08 });
      sp.position.set(au.x, 0, au.z);
      sp.rotation.y = au.yaw;
      this.scene.add(sp);
      this.washeActors.push({ mesh: sp, isPuppet: false, phase: ai * 1.3 });
    });
    miniPuppets.forEach((mp) => this.washeActors.push({ ...mp, isPuppet: true }));

    // 4. 夜市专属：14 盏飘流「纸荷花河灯」与 8 盏远空升腾「暖光孔明灯」
    const lotusMat = new THREE.MeshBasicMaterial({ color: 0xffb35c, transparent: true, opacity: 0 });
    const lotusCoreMat = new THREE.MeshBasicMaterial({ color: 0xfff2c6, transparent: true, opacity: 0 });
    const petalConeGeo = new THREE.ConeGeometry(0.22, 0.14, 6, 1, true);
    const coreSphereGeo = new THREE.SphereGeometry(0.08, 6, 5);
    for (let i = 0; i < 14; i++) {
      const isCreek = i >= 10;
      const g = new THREE.Group();
      const petals = new THREE.Mesh(petalConeGeo, lotusMat);
      petals.rotation.x = Math.PI;
      petals.position.y = 0.08;
      const core = new THREE.Mesh(coreSphereGeo, lotusCoreMat);
      core.position.y = 0.12;
      g.add(petals, core);
      g.visible = false;
      const z = -15 + (i * 2.4) % 30;
      const lane = isCreek ? ((i % 3) - 1) * 0.9 : (((i % 5) - 2) * 2.1);
      this.scene.add(g);
      this.riverLanterns.push({
        group: g,
        water: isCreek ? 'creek' : 'main',
        z,
        lane,
        speed: 0.45 + (i % 3) * 0.12,
        phase: i * 1.1,
      });
    }
    this._lotusMat = lotusMat;
    this._lotusCoreMat = lotusCoreMat;

    const skyLanternMat = new THREE.MeshBasicMaterial({ color: 0xffc66e, transparent: true, opacity: 0 });
    const skyGeo = new THREE.CylinderGeometry(0.24, 0.16, 0.38, 6);
    for (let i = 0; i < 8; i++) {
      const m = new THREE.Mesh(skyGeo, skyLanternMat);
      const bx = -72 + i * 21;
      const by = 4.5 + (i % 4) * 2.4;
      const bz = -13.5 - (i % 3) * 1.8;
      m.position.set(bx, by, bz);
      m.visible = false;
      this.scene.add(m);
      this.skyLanterns.push({ mesh: m, baseX: bx, y: by, baseZ: bz, speed: 0.34 + (i % 3) * 0.08, phase: i * 1.6 });
    }
    this._skyLanternMat = skyLanternMat;

    // 5. 水底缓慢游弋的「水墨游鱼与朱砂锦鲤」（12 条）
    const fishDarkMat = new THREE.MeshBasicMaterial({ color: 0x26383d, transparent: true, opacity: 0.48, side: THREE.DoubleSide });
    const fishKoiMat = new THREE.MeshBasicMaterial({ color: 0xd9663c, transparent: true, opacity: 0.62, side: THREE.DoubleSide });
    const fishShape = new THREE.Shape();
    fishShape.moveTo(0.22, 0);
    fishShape.quadraticCurveTo(0.05, 0.08, -0.14, 0.02);
    fishShape.lineTo(-0.24, 0.09);
    fishShape.lineTo(-0.20, 0);
    fishShape.lineTo(-0.24, -0.09);
    fishShape.lineTo(-0.14, -0.02);
    fishShape.quadraticCurveTo(0.05, -0.08, 0.22, 0);
    const fishGeo = new THREE.ShapeGeometry(fishShape);
    fishGeo.rotateX(-Math.PI * 0.5);
    for (let i = 0; i < 12; i++) {
      const isCreek = i >= 8;
      const isKoi = i % 3 === 0;
      const mesh = new THREE.Mesh(fishGeo, isKoi ? fishKoiMat : fishDarkMat);
      mesh.scale.setScalar(0.75 + (i % 3) * 0.22);
      const z = -12 + (i * 2.3) % 24;
      const lane = isCreek ? ((i % 3) - 1) * 0.85 : (((i % 5) - 2) * 1.95);
      mesh.position.set(
        (isCreek ? this.riverSystem.getCreekCenterX(z) : this.riverSystem.getRiverCenterX(z)) + lane,
        0.026,
        z
      );
      this.scene.add(mesh);
      this.inkFish.push({
        mesh,
        water: isCreek ? 'creek' : 'main',
        z,
        lane,
        dir: i % 2 === 0 ? 1 : -1,
        speed: 0.55 + (i % 4) * 0.16,
        phase: i * 1.3,
      });
    }

    // 6. 远山天际「多层视差水墨飞白卷云」（8 片，浓墨写意模式下极富古画留白意境）
    const cloudTexA = createInkCloudTexture(0);
    const cloudTexB = createInkCloudTexture(1);
    for (let i = 0; i < 8; i++) {
      const mat = new THREE.MeshBasicMaterial({
        map: i % 2 === 0 ? cloudTexA : cloudTexB,
        transparent: true,
        opacity: 0.46,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      const mesh = new THREE.Mesh(new THREE.PlaneGeometry(11.5 + (i % 3) * 3.5, 4.0 + (i % 2) * 1.1), mat);
      const cx = -82 + i * 24;
      const cy = 6.2 + (i % 3) * 1.6;
      const cz = -16.8 - (i % 2) * 1.6;
      mesh.position.set(cx, cy, cz);
      this.scene.add(mesh);
      this.inkClouds.push({ mesh, speed: 0.42 + (i % 3) * 0.16, baseY: cy, phase: i * 1.4 });
    }

    // 7. 轻触花树落英爆发粒子池（32 片）
    const bGeo = new THREE.PlaneGeometry(0.16, 0.11);
    const bPink = new THREE.MeshBasicMaterial({ color: 0xf4aba0, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    const bWhite = new THREE.MeshBasicMaterial({ color: 0xfef8ec, side: THREE.DoubleSide, transparent: true, opacity: 0.9 });
    for (let i = 0; i < 32; i++) {
      const m = new THREE.Mesh(bGeo, i % 3 === 0 ? bWhite : bPink);
      m.visible = false;
      this.scene.add(m);
      this.burstPetals.push({ mesh: m, vx: 0, vy: 0, vz: 0, age: 2, maxAge: 2 });
    }
  }

  /**
   * 震落花树桃花瓣/杏花瓣（主角擦肩走过或点击花树时触发）
   */
  triggerBlossomBurst(x, z, height = 2.6, count = 10) {
    let spawned = 0;
    for (let i = 0; i < this.burstPetals.length && spawned < count; i++) {
      const bp = this.burstPetals[i];
      if (bp.age >= bp.maxAge) {
        bp.age = 0;
        bp.maxAge = 1.6 + Math.random() * 1.1;
        bp.vx = (Math.random() - 0.5) * 1.4 - 0.35;
        bp.vy = 0.35 + Math.random() * 0.55;
        bp.vz = (Math.random() - 0.5) * 1.2;
        bp.mesh.position.set(
          x + (Math.random() - 0.5) * 1.1,
          height * (0.55 + Math.random() * 0.35),
          z + (Math.random() - 0.5) * 0.8
        );
        bp.mesh.visible = true;
        spawned++;
      }
    }
  }

  getCalicoCatPosition() {
    if (!this.calicoCat) return null;
    return { x: this.calicoCat.x, z: this.calicoCat.baseZ };
  }

  setCatQuestHighlight(active) {
    if (this.catQuestRing) {
      this.catQuestRing.visible = Boolean(active);
    }
  }

  /**
   * 查找距离指定世界坐标最近的沿街行人（用于点击路人触发吆喝小纸条，或自动挑选镜头附近路人吆喝）
   */
  findNearestPedestrian(wx, wz, maxDist = 2.6) {
    let best = null;
    let bestD = maxDist;
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      const d = Math.hypot(p.mesh.position.x - wx, p.mesh.position.z - wz);
      if (d < bestD) {
        bestD = d;
        best = p;
      }
    }
    return best;
  }

  pickRandomNearbyPedestrian(wx, wz, maxDist = 11.5) {
    const candidates = [];
    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      const d = Math.hypot(p.mesh.position.x - wx, p.mesh.position.z - wz);
      if (d > 1.2 && d < maxDist) candidates.push(p);
    }
    if (candidates.length === 0) return null;
    return candidates[Math.floor(Math.random() * candidates.length)];
  }

  /**
   * 8. 全卷生机：卷云炊烟、桃花柳絮与高空手绘飞鸟
   */
  buildAmbientLife() {
    const useAtlasSmoke = papertrailsAssets.loaded;
    const fallbackSmokeMat = new THREE.MeshStandardMaterial({
      color: 0xfaf5ea,
      roughness: 1.0,
      transparent: true,
      opacity: 0.42,
    });
    const puffGeo = new THREE.IcosahedronGeometry(0.24, 0);

    this.smokePuffs.forEach((emitter) => {
      for (let i = 0; i < 3; i++) {
        let mesh;
        if (useAtlasSmoke) {
          mesh = createAtlasCutoutCard({
            spriteName: `smoke_${i % 3}`,
            height: 0.72,
            tint: '#fff9ed',
            castShadow: false,
            receiveShadow: false,
          });
        }
        if (!mesh) mesh = new THREE.Mesh(puffGeo, fallbackSmokeMat.clone());
        mesh.position.copy(emitter.origin);
        this.scene.add(mesh);
        emitter.particles.push({ mesh, age: i / 3, speed: 0.22 + Math.random() * 0.06 });
      }
    });

    const petalGeo = new THREE.PlaneGeometry(0.14, 0.09);
    const whitePetalMat = new THREE.MeshBasicMaterial({
      color: 0xfaf5e8,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.8,
    });
    const pinkPetalMat = new THREE.MeshBasicMaterial({
      color: 0xf4bdb0,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.85,
    });

    for (let i = 0; i < 84; i++) {
      const p = new THREE.Mesh(petalGeo, i % 3 === 0 ? pinkPetalMat : whitePetalMat);
      p.position.set(
        (Math.random() - 0.5) * 168,
        1.2 + Math.random() * 7.5,
        (Math.random() - 0.5) * 28
      );
      p.userData = {
        driftX: -0.45 - Math.random() * 0.45,
        fallY: 0.24 + Math.random() * 0.22,
        phase: Math.random() * Math.PI * 2,
      };
      this.scene.add(p);
      this.petals.push(p);
    }

    // 9 只手绘飞鸟分布于三段长卷上空（3 帧 bird_fly_0..2 实时振翅滑翔！）
    for (let i = 0; i < 9; i++) {
      const bird = new THREE.Group();
      let birdMesh = null;
      if (papertrailsAssets.loaded) {
        const sprite = createAtlasCutoutCard({
          spriteName: `bird_fly_${i % 3}`,
          height: 0.56,
          tint: '#faf3e4',
          pivotBottom: false,
          castShadow: false,
        });
        if (sprite) {
          sprite.rotation.x = -0.35;
          bird.add(sprite);
          birdMesh = sprite.children[0] || null;
        }
      }
      this.scene.add(bird);

      this.swallows.push({
        group: bird,
        birdMesh,
        lastFrame: -1,
        centerX: (i - 4) * 18,
        radiusX: 8.5 + (i % 3) * 2.5,
        radiusZ: 5.5 + (i % 3) * 2.2,
        height: 6.8 + (i % 3) * 1.1,
        speed: 0.34 + (i % 4) * 0.05,
        phase: i * 1.4,
      });
    }

    const cloudGeo = new THREE.CircleGeometry(14, 24);
    const cloudMat = new THREE.MeshBasicMaterial({
      color: 0x627c88,
      transparent: true,
      opacity: 0.048,
      depthWrite: false,
    });
    this.cloudShadow = new THREE.Mesh(cloudGeo, cloudMat);
    this.cloudShadow.rotation.x = -Math.PI * 0.5;
    this.cloudShadow.scale.set(1.8, 0.9, 1);
    this.cloudShadow.position.set(45, 0.042, -2);
    this.scene.add(this.cloudShadow);
  }

  update(dt, elapsed, { raining = false, nightMix = 0, playerPos = null } = {}) {
    const step = Math.min(dt, 0.05);

    for (let i = 0; i < this.pedestrians.length; i++) {
      const p = this.pedestrians[i];
      if (p.mode === 'road') {
        p.x += p.dir * p.speed * step;
        if (p.x > p.maxX) p.dir = -1;
        if (p.x < p.minX) p.dir = 1;
        let zNow = p.z;
        if (Math.abs(p.x - WORLD_CONFIG.cityGateX) < 7) {
          zNow = THREE.MathUtils.lerp(p.z, WORLD_CONFIG.cityGateZ + (i % 2 === 0 ? -0.7 : 0.7), 0.7);
        } else if (Math.abs(p.x - WORLD_CONFIG.creekCenterX) < 6) {
          zNow = THREE.MathUtils.lerp(p.z, WORLD_CONFIG.creekBridgeCenterZ + (i % 2 === 0 ? -0.5 : 0.5), 0.7);
        }
        const groundY = this.riverSystem.getSurfaceHeight(p.x, zNow);
        p.mesh.position.set(p.x, groundY, zNow);
        p.mesh.scale.x = 1;
        // 东西向路人严格呈纯正左右侧面剪影迈步，绝不横着走！
        p.mesh.rotation.y = p.dir > 0 ? Math.PI * 0.5 : -Math.PI * 0.5;
        animatePaperPuppet(p.mesh, {
          moving: true,
          walkCycle: elapsed * (p.speed * 5.2) + p.phase,
          elapsed,
          phase: p.phase,
          raining,
        });
      } else if (p.mode === 'bank') {
        p.z += p.dir * p.speed * step;
        if (p.z > p.maxZ) p.dir = -1;
        if (p.z < p.minZ) p.dir = 1;
        p.x = this.riverSystem.getRiverCenterX(p.z) + p.bankSide * (WORLD_CONFIG.riverHalfWidth + p.bankOffset);
        p.mesh.position.set(p.x, 0, p.z);
        p.mesh.scale.x = 1;
        // 南北向路人严格朝南(+Z 正面)或朝北(-Z 背影多片纵向立面)
        p.mesh.rotation.y = p.dir > 0 ? 0 : Math.PI;
        animatePaperPuppet(p.mesh, {
          moving: true,
          walkCycle: elapsed * (p.speed * 5.0) + p.phase,
          elapsed,
          phase: p.phase,
          raining,
        });
      } else if (p.mode === 'streetZ') {
        p.z += p.dir * p.speed * step;
        if (p.z > p.maxZ) p.dir = -1;
        if (p.z < p.minZ) p.dir = 1;
        p.mesh.position.set(p.x, 0, p.z);
        p.mesh.scale.x = 1;
        p.mesh.rotation.y = p.dir > 0 ? 0 : Math.PI;
        animatePaperPuppet(p.mesh, {
          moving: true,
          walkCycle: elapsed * (p.speed * 5.2) + p.phase,
          elapsed,
          phase: p.phase,
          raining,
        });
      }
    }

    // 城门守卫待机呼吸与左右巡视张望
    if (this.staticGuards) {
      for (let i = 0; i < this.staticGuards.length; i++) {
        const g = this.staticGuards[i];
        animatePaperPuppet(g.mesh, { moving: false, elapsed, phase: g.phase });
      }
    }

    for (let i = 0; i < this.vehicles.length; i++) {
      const v = this.vehicles[i];
      v.x += v.dir * v.speed * step;
      if (v.x > v.maxX) v.dir = -1;
      if (v.x < v.minX) v.dir = 1;

      const groundY = this.riverSystem.getSurfaceHeight(v.x, v.z);
      const yAhead = this.riverSystem.getSurfaceHeight(v.x + 0.65, v.z);
      const yBehind = this.riverSystem.getSurfaceHeight(v.x - 0.65, v.z);
      const archSlope = Math.atan2(yAhead - yBehind, 1.3);
      const bob = Math.abs(Math.sin(elapsed * 4.8 + v.phase)) * 0.036;
      const isNatural = v.dir === v.naturalDir;
      v.mesh.position.set(v.x, groundY + bob, v.z);
      // 用真实 180° Y 轴转向替代负缩放镜像，避免多关节车夫/轿夫单面正背纸片法线翻转穿帮！
      v.mesh.scale.x = 1;
      v.mesh.rotation.y = isNatural ? 0 : Math.PI;
      v.mesh.rotation.z = (isNatural ? archSlope : -archSlope) + Math.sin(elapsed * 4.8 + v.phase) * 0.022;

      // 编队中跟行的多关节车夫 / 轿夫 / 胡商领队同步迈腿摆臂
      if (v.puppets) {
        for (let k = 0; k < v.puppets.length; k++) {
          animatePaperPuppet(v.puppets[k], {
            moving: true,
            walkCycle: elapsed * 5.6 + v.phase + k,
            elapsed,
            phase: v.phase,
          });
        }
      }
      // 真实物理旋转车轮（老牛拉草车双大轮、独轮货车独轮按行进距离滚转！）
      if (v.wheels) {
        for (let k = 0; k < v.wheels.length; k++) {
          const wh = v.wheels[k];
          wh.mesh.rotation.z += wh.spinSign * ((v.speed * step) / wh.radius);
        }
      }
      // 多关节剪纸四足黄牛/毛驴真实迈步、低头拉车与摆尾动画！
      if (v.quadrupeds) {
        for (let k = 0; k < v.quadrupeds.length; k++) {
          animatePaperQuadruped(v.quadrupeds[k], {
            walkCycle: elapsed * (v.speed * 5.0) + v.phase + k,
            elapsed,
            phase: v.phase,
          });
        }
      }
      // 骆驼商队真实 stand / walk 两帧迈步切换！
      if (v.animAnimals) {
        for (let k = 0; k < v.animAnimals.length; k++) {
          const item = v.animAnimals[k];
          const pose = Math.floor(elapsed * 3.2 + item.phase) % 2 === 0 ? 'walk' : 'stand';
          item.anim.setPose(pose);
        }
      }
    }

    for (let i = 0; i < this.ducks.length; i++) {
      const d = this.ducks[i];
      d.z += d.speed * step;
      if (d.z > 14) d.z = -14;
      const baseCx = d.water === 'creek'
        ? this.riverSystem.getCreekCenterX(d.z)
        : this.riverSystem.getRiverCenterX(d.z);
      const x = baseCx + d.lane + Math.sin(elapsed * 0.9 + d.phase) * 0.3;
      d.mesh.position.set(x, 0.03 + Math.sin(elapsed * 3.2 + d.phase) * 0.025, d.z);
      d.mesh.rotation.z = Math.sin(elapsed * 2.8 + d.phase) * 0.08;
    }

    // 多动作动物行为状态机：行走（交替步态帧 / 蹦跳抛物线）↔ 驻足（低头吃草 / 啄米 / 坐卧 / 伸懒腰 / 打盹）
    for (let i = 0; i < this.animals.length; i++) {
      const a = this.animals[i];
      a.stateTimer -= step;
      if (a.stateTimer <= 0) {
        if (a.state === 'walk') {
          a.state = 'idle';
          a.stateTimer = 2.6 + ((i * 7 + Math.floor(elapsed)) % 4) * 1.1;
          a.poseIdx = (a.poseIdx + 1) % a.idlePoses.length;
        } else {
          a.state = 'walk';
          a.stateTimer = 2.2 + ((i * 5 + Math.floor(elapsed)) % 3) * 0.9;
          a.targetX = a.baseX + (Math.sin(elapsed * 1.3 + a.phase) >= 0 ? 1 : -1) * a.roam;
        }
      }

      if (a.state === 'walk') {
        const dx = a.targetX - a.x;
        if (Math.abs(dx) < 0.12) {
          a.state = 'idle';
          a.stateTimer = 2.4;
        } else {
          const dir = dx > 0 ? 1 : -1;
          a.facing = dir;
          a.x += dir * a.speed * step;
          a.mesh.position.x = a.x;
          a.mesh.scale.x = a.facing;
          if (a.isHopper) {
            const hopWave = Math.abs(Math.sin(elapsed * 5.8 + a.phase));
            a.mesh.position.y = hopWave * 0.24;
            if (a.anim) a.anim.setPose(hopWave > 0.28 ? 'hop' : a.idlePoses[0]);
          } else {
            a.mesh.position.y = Math.abs(Math.sin(elapsed * 6.0 + a.phase)) * 0.04;
            if (a.anim) {
              const wf = a.walkPoses[Math.floor(elapsed * 4.2 + a.phase) % a.walkPoses.length];
              a.anim.setPose(wf);
            }
          }
        }
      } else {
        a.mesh.position.y = 0;
        a.mesh.scale.x = a.facing;
        if (a.anim) {
          // 母鸡啄米等动作带节拍切换
          if (a.idlePoses[a.poseIdx] === 'peck') {
            a.anim.setPose(Math.floor(elapsed * 3.4 + a.phase) % 2 === 0 ? 'peck' : 'stand');
          } else {
            a.anim.setPose(a.idlePoses[a.poseIdx]);
          }
        }
      }
    }

    for (let i = 0; i < this.smokePuffs.length; i++) {
      const emitter = this.smokePuffs[i];
      for (let j = 0; j < emitter.particles.length; j++) {
        const pt = emitter.particles[j];
        pt.age += pt.speed * step;
        if (pt.age > 1) pt.age -= 1;
        const a = pt.age;
        pt.mesh.position.set(
          emitter.origin.x - a * 1.4 + Math.sin(elapsed * 1.5 + j) * 0.18,
          emitter.origin.y + a * 2.5,
          emitter.origin.z + Math.cos(elapsed * 1.2 + j) * 0.12
        );
        const sc = Math.sin(a * Math.PI) * 1.15 + 0.15;
        pt.mesh.scale.setScalar(sc);
      }
    }

    for (let i = 0; i < this.petals.length; i++) {
      const p = this.petals[i];
      const u = p.userData;
      p.position.x += u.driftX * step;
      p.position.y -= u.fallY * step;
      p.position.z += Math.sin(elapsed * 1.4 + u.phase) * 0.35 * step;
      p.rotation.x = elapsed * 1.5 + u.phase;
      p.rotation.y = elapsed * 1.2 + u.phase;
      if (p.position.y < 0.12 || p.position.x < WORLD_CONFIG.scrollMinX + 4) {
        p.position.set(
          WORLD_CONFIG.scrollMaxX - 4 - Math.random() * 164,
          6.5 + Math.random() * 3.5,
          (Math.random() - 0.5) * 28
        );
      }
    }

    const birdSeq = ['bird_fly_0', 'bird_fly_1', 'bird_fly_2', 'bird_fly_1'];
    for (let i = 0; i < this.swallows.length; i++) {
      const s = this.swallows[i];
      const ang = elapsed * s.speed + s.phase;
      const nx = s.centerX + Math.cos(ang) * s.radiusX;
      const nz = Math.sin(ang) * s.radiusZ;
      const dx = -Math.sin(ang) * s.radiusX;
      s.group.position.set(nx, s.height + Math.sin(elapsed * 2.2 + s.phase) * 0.35, nz);
      s.group.scale.x = dx >= 0 ? 1 : -1;
      s.group.rotation.z = Math.sin(elapsed * 5.0 + s.phase) * 0.12;
      if (s.birdMesh) {
        const fIdx = Math.floor(elapsed * 6.5 + s.phase) % birdSeq.length;
        if (fIdx !== s.lastFrame) {
          s.lastFrame = fIdx;
          papertrailsAssets.applyAtlasSpriteUV(s.birdMesh.geometry, birdSeq[fIdx]);
        }
      }
    }

    if (this.cloudShadow) {
      this.cloudShadow.position.x -= 0.78 * step;
      if (this.cloudShadow.position.x < WORLD_CONFIG.scrollMinX - 12) {
        this.cloudShadow.position.x = WORLD_CONFIG.scrollMaxX + 12;
      }
    }

    // 三花猫奇遇引导光环跟随
    if (this.catQuestRing && this.calicoCat && this.catQuestRing.visible) {
      this.catQuestRing.position.set(this.calicoCat.x, 0.06, this.calicoCat.baseZ);
      const pulse = 1 + Math.sin(elapsed * 4.5) * 0.16;
      this.catQuestRing.scale.setScalar(pulse);
    }

    // 1. 汴河西岸拉纤纤夫发力步态
    for (let i = 0; i < this.trackers.length; i++) {
      const tr = this.trackers[i];
      animatePaperPuppet(tr.mesh, {
        moving: true,
        walkCycle: elapsed * 3.4 + tr.phase,
        elapsed,
        phase: tr.phase,
        speedFactor: 0.78,
      });
      if (tr.mesh.userData.puppet) {
        tr.mesh.userData.puppet.bodyPivot.rotation.x = 0.42 + Math.sin(elapsed * 3.4 + tr.phase) * 0.08;
      }
    }

    // 2. 垂钓老翁竹竿轻颤与鱼漂微澜
    for (let i = 0; i < this.anglers.length; i++) {
      const ag = this.anglers[i];
      animatePaperPuppet(ag.elder, { moving: false, elapsed, phase: ag.phase });
      const tug = Math.sin(elapsed * 2.2 + ag.phase) * 0.06 + Math.sin(elapsed * 6.5 + ag.phase) * 0.025;
      ag.rodPivot.rotation.x = tug;
      const rs = 0.85 + Math.abs(Math.sin(elapsed * 2.4 + ag.phase)) * 0.7;
      ag.bobRing.scale.setScalar(rs);
      ag.bobRing.material.opacity = 0.55 * (1.2 - rs * 0.5);
    }

    // 3. 瓦舍木偶戏棚演出与围观喝彩
    for (let i = 0; i < this.washeActors.length; i++) {
      const wa = this.washeActors[i];
      animatePaperPuppet(wa.mesh, {
        moving: false,
        talking: true,
        elapsed,
        phase: wa.phase,
        raining: !wa.isPuppet && raining,
      });
      if (wa.isPuppet) {
        wa.mesh.position.y = wa.baseY + Math.abs(Math.sin(elapsed * 5.2 + wa.phase)) * 0.14;
        wa.mesh.rotation.y = Math.sin(elapsed * 3.2 + wa.phase) * 0.48;
      }
    }

    // 4. 夜市纸荷花河灯与远空孔明灯（随 nightMix 平滑显现漂流）
    const lanternAlpha = THREE.MathUtils.smoothstep(nightMix, 0.18, 0.88);
    if (this._lotusMat && this._lotusCoreMat) {
      this._lotusMat.opacity = lanternAlpha * 0.88;
      this._lotusCoreMat.opacity = lanternAlpha * 0.96;
    }
    for (let i = 0; i < this.riverLanterns.length; i++) {
      const rl = this.riverLanterns[i];
      rl.group.visible = lanternAlpha > 0.02;
      if (!rl.group.visible) continue;
      rl.z += rl.speed * step;
      if (rl.z > 15.5) rl.z = -15.5;
      const cx = rl.water === 'creek'
        ? this.riverSystem.getCreekCenterX(rl.z)
        : this.riverSystem.getRiverCenterX(rl.z);
      rl.group.position.set(cx + rl.lane + Math.sin(elapsed * 1.1 + rl.phase) * 0.25, 0.03, rl.z);
      rl.group.rotation.y = elapsed * 0.5 + rl.phase;
    }

    if (this._skyLanternMat) {
      this._skyLanternMat.opacity = lanternAlpha * 0.9;
    }
    for (let i = 0; i < this.skyLanterns.length; i++) {
      const sl = this.skyLanterns[i];
      sl.mesh.visible = lanternAlpha > 0.02;
      if (!sl.mesh.visible) continue;
      sl.y += sl.speed * step;
      if (sl.y > 14.5) sl.y = 3.8;
      sl.mesh.position.set(
        sl.baseX + Math.sin(elapsed * 0.7 + sl.phase) * 1.2,
        sl.y,
        sl.baseZ
      );
    }

    // 5. 水底水墨游鱼与锦鲤滑游
    for (let i = 0; i < this.inkFish.length; i++) {
      const f = this.inkFish[i];
      f.z += f.dir * f.speed * step;
      if (f.z > 13.5) f.dir = -1;
      if (f.z < -13.5) f.dir = 1;
      const cx = f.water === 'creek'
        ? this.riverSystem.getCreekCenterX(f.z)
        : this.riverSystem.getRiverCenterX(f.z);
      const sway = Math.sin(elapsed * 2.6 + f.phase) * 0.35;
      f.mesh.position.set(cx + f.lane + sway, 0.026, f.z);
      f.mesh.rotation.y = (f.dir > 0 ? -Math.PI * 0.5 : Math.PI * 0.5) + Math.sin(elapsed * 6.0 + f.phase) * 0.14;
    }

    // 6. 远山飞白水墨卷云缓慢飘移
    for (let i = 0; i < this.inkClouds.length; i++) {
      const cl = this.inkClouds[i];
      cl.mesh.position.x -= cl.speed * step;
      cl.mesh.position.y = cl.baseY + Math.sin(elapsed * 0.5 + cl.phase) * 0.18;
      if (cl.mesh.position.x < WORLD_CONFIG.scrollMinX - 10) {
        cl.mesh.position.x = WORLD_CONFIG.scrollMaxX + 10;
      }
      cl.mesh.material.opacity = 0.44 * (1 - nightMix * 0.55);
    }

    // 7. 擦肩花树震落桃花瓣 & 更新落英爆发粒子
    if (playerPos) {
      for (let i = 0; i < this.blossomTrees.length; i++) {
        const bt = this.blossomTrees[i];
        if (bt.cooldown > 0) bt.cooldown -= step;
        if (bt.cooldown <= 0 && Math.hypot(playerPos.x - bt.x, playerPos.z - bt.z) < 2.2) {
          bt.cooldown = 3.2;
          this.triggerBlossomBurst(bt.x, bt.z, bt.h, 9);
        }
      }
    }
    for (let i = 0; i < this.burstPetals.length; i++) {
      const bp = this.burstPetals[i];
      if (bp.age < bp.maxAge) {
        bp.age += step;
        bp.vy -= 1.25 * step;
        bp.mesh.position.x += bp.vx * step;
        bp.mesh.position.y = Math.max(0.06, bp.mesh.position.y + bp.vy * step);
        bp.mesh.position.z += bp.vz * step;
        bp.mesh.rotation.x += 2.6 * step;
        bp.mesh.rotation.y += 2.1 * step;
        if (bp.age >= bp.maxAge) bp.mesh.visible = false;
      }
    }
  }
}
