import './style.css';
import * as THREE from 'three';
import { WORLD_CONFIG, SCROLL_CHAPTERS } from './config/palette.js';
import { PaperRenderer } from './engine/paperRenderer.js';
import { PaperMotionSystem } from './engine/paperMotion.js';
import { RiverSystem } from './world/riverSystem.js';
import { BargeSystem } from './world/bargeSystem.js';
import { ScrollWorld } from './world/scrollWorld.js';
import { CollectiblesSystem, SCROLL_SPOTS } from './world/collectibles.js';
import { PlayerController } from './systems/playerController.js';
import { PaperSoundSystem } from './systems/paperSound.js';
import { UIController } from './systems/uiController.js';
import { NPCDialogueSystem } from './systems/npcDialogue.js';
import { WeatherSystem } from './systems/weatherSystem.js';
import { QuestSystem } from './systems/questSystem.js';
import { papertrailsAssets } from './art/papertrailsAtlas.js';

/**
 * 《清明上河图 · 三段立体纸艺长卷》完整版主程序（阶段 3 完成版）
 * 支持：游画漫步、展卷拖拽、自动巡卷导览（G）、工笔/浓墨水墨切换（I）、
 *       汴京夜市（N）、一键留影明信片（P）、十二朱砂印图录（Tab）、移动端触控摇杆与双指缩放
 */
class QingmingPaperTrailsApp {
  constructor() {
    this.canvas = document.getElementById('game-canvas');
    this.mode = 'roam'; // 'roam' | 'scroll'
    this.autoTour = false;
    this.cameraZoom = 1.0;
    this.dialogueZoom = 1.0;

    this.scrollFocus = new THREE.Vector3(6.0, 0.8, 0.8);
    this.scrollTargetX = 6.0;
    this.scrollTargetZ = 0.8;

    this.camLookAt = new THREE.Vector3(12.5, 0.5, 1.2);
    this.focusPos = new THREE.Vector3(15.2, 0, 1.4);
    this.prevFocusX = 15.2;
    this._desiredLookAt = new THREE.Vector3();
    this._desiredPos = new THREE.Vector3();
    this._cryProjVec = new THREE.Vector3();

    // 沿街路人随机/点击市井吆喝气泡状态
    this.activeCry = null;
    this.cryAmbientTimer = 3.8;

    this.pointerDown = false;
    this.pointerMoved = false;
    this.lastPointerX = 0;
    this.lastPointerY = 0;
    this.pinchDist = 0;
    this.raycaster = new THREE.Raycaster();
    this.pointerNDC = new THREE.Vector2();

    this.clock = new THREE.Clock();
    this.elapsed = 0;

    this.init();
  }

  async init() {
    await papertrailsAssets.load();

    this.paperRenderer = new PaperRenderer(this.canvas);
    const { scene } = this.paperRenderer;

    this.sound = new PaperSoundSystem();

    this.motion = new PaperMotionSystem({
      onPopSound: (type, distNorm) => this.sound.playPaperFold(type, distNorm),
    });

    this.river = new RiverSystem();
    this.river.buildWaterRipples(scene);

    this.world = new ScrollWorld(scene, this.paperRenderer, this.motion, this.river);
    this.world.build();

    this.barges = new BargeSystem(this.river, this.paperRenderer);
    this.barges.init(scene);

    this.weather = new WeatherSystem(scene, this.river);

    this.player = new PlayerController(scene, this.river, {
      onStepSound: () => this.sound.playFootstep(),
    });

    this.quests = new QuestSystem({
      onQuestToast: (spot) => {
        this.sound.playSealStamp();
        this.ui?.showDiscoveryToast(spot, true);
      },
      onStateChange: (summary) => this.ui?.updateQuestSlip(summary),
    });

    this.collectibles = new CollectiblesSystem(scene, this.river, {
      onDiscover: (spot, isNew, count, total) => {
        if (isNew) this.sound.playSealStamp();
        else this.sound.playGuzhengNote(587.33, 0.08, 2.2);
        this.ui.updateSealCounter(count, total);
        this.ui.showDiscoveryToast(spot, isNew);
      },
    });
    this.collectibles.build();

    this.npcDialogue = new NPCDialogueSystem(scene, this.river, {
      onDialogueChange: (payload) => this.ui.updateNPCDialogue(payload),
      onDialogueAnchor: (sx, sy, inView) => this.ui.updateNPCDialoguePosition(sx, sy, inView),
      onSpeakSound: () => this.sound.playGuzhengNote(523.25, 0.055, 1.5),
      onNpcTalk: (npcId) => this.quests.onTalkToNpc(npcId),
    });
    this.npcDialogue.build();

    this.ui = new UIController({
      onStart: () => {
        this.sound.init();
        this.ui.updateAudioUI(this.sound.enabled);
        this.ui.showPoetrySlip(this.ui.activeChapterId);
      },
      onToggleMode: () => this.toggleMode(),
      onToggleBoat: () => this.toggleBoat(),
      onSelectCostume: (roleId) => this.selectCostume(roleId),
      onToggleNight: () => this.toggleNight(),
      onToggleInk: () => this.toggleInkStyle(),
      onToggleRain: () => this.toggleRain(),
      onToggleTour: () => this.toggleAutoTour(),
      onExportPostcard: () => this.exportPostcard(),
      onToggleAudio: () => {
        const on = this.sound.toggle();
        this.ui.updateAudioUI(on);
      },
      onToggleAtlas: () => {
        this.ui.setWardrobeOpen(false);
        this.ui.toggleAtlas(
          this.collectibles.getDiscoveredIds(),
          this.player.position,
          this.player.visitedTrail
        );
      },
      onJumpToSpot: (spot) => this.jumpToSpot(spot),
      onSelectChapter: (chapter) => this.jumpToSpot(chapter),
      onAdvanceDialogue: () => this.npcDialogue.advanceLine(),
    });

    this.ui.updateModeUI(this.mode);
    this.ui.updateBoatUI(false);
    this.ui.updateCostumeUI(this.player.role);
    this.ui.updateTimeUI('day');
    this.ui.updateInkUI(false);
    this.ui.updateRainUI(false);
    this.ui.updateTourUI(false);
    this.ui.updateAudioUI(false);
    this.ui.updateQuestSlip(this.quests.getSummary());
    this.ui.updateSealCounter(this.collectibles.getDiscoveredIds().size, SCROLL_SPOTS.length);

    this.bindInteractions();
    this.bindMobileTouchControls();

    this.motion.update(0.016, 0, this.player.position, WORLD_CONFIG.popupRadiusNear, WORLD_CONFIG.popupRadiusFar);
    this.animate();
  }

  toggleMode(forceMode = null) {
    const next = forceMode || (this.mode === 'roam' ? 'scroll' : 'roam');
    if (next !== 'scroll' && this.autoTour) {
      this.setAutoTour(false);
    }
    this.mode = next;
    if (this.mode === 'scroll') {
      this.scrollTargetX = this.focusPos.x;
      this.scrollTargetZ = this.focusPos.z;
      this.scrollFocus.copy(this.focusPos);
      this.player.clearTarget();
    }
    this.sound.playPaperFold('open', 0.2);
    this.ui.updateModeUI(this.mode);
  }

  toggleNight() {
    const mode = this.paperRenderer.cycleTimeMode();
    this.ui.updateTimeUI(mode);
    const freq = mode === 'night' ? 329.63 : mode === 'dusk' ? 440.0 : 587.33;
    this.sound.playGuzhengNote(freq, 0.09, 2.6);
  }

  toggleBoat() {
    if (this.mode !== 'roam') this.toggleMode('roam');
    this.ui.setWardrobeOpen(false);
    const boarded = this.player.toggleBoat();
    this.ui.updateBoatUI(boarded);
    if (!boarded) this.ui.updateModeUI(this.mode);
    this.sound.playPaperFold('open', 0.16);
    this.sound.playGuzhengNote(boarded ? 587.33 : 493.88, 0.08, 2.0);
    if (boarded) {
      this.weather.spawnRipple(this.player.position.x, this.player.position.z, 2.5, 1.4);
    }
  }

  selectCostume(roleId) {
    this.player.setRole(roleId);
    this.sound.playPaperFold('open', 0.1);
    this.sound.playGuzhengNote(659.25, 0.07, 1.8);
  }

  triggerPedestrianCry(ped) {
    if (!ped) return;
    const BANK = {
      peddler: { label: '货郎', lines: ['热腾腾的汴京炊饼咧！', '紫苏饮子、冰雪冷元子！', '新摘洞庭霜橘，甜着呢！'] },
      official: { label: '宋官', lines: ['今日汴河漕运颇顺，甚善！', '清明踏青人潮如织，各安其道！'] },
      veiled_lady: { label: '仕女', lines: ['虹桥上的桃花开得真盛呀！', '去王家罗锦瞧瞧新到的湖丝～'] },
      literati: { label: '雅士', lines: ['此情此景，当浮一大白！', '汴水春波，真乃画中游！'] },
      taoist: { label: '道长', lines: ['无量天尊，清风朗日好游画。', '福生无量，前面虹桥气韵非凡。'] },
      monk: { label: '禅僧', lines: ['阿弥陀佛，东京真乃人间胜景。', '善哉善哉，一花一叶皆是禅机。'] },
      merchant_hu: { label: '胡商', lines: ['西域上等乳香、苏合油！', '万里驼队刚进汴京城门！'] },
      delivery: { label: '伙计', lines: ['借过借过！十千脚店热菜送到！', '孙羊正店羊羔美酒刚开封！'] },
      boatman: { label: '船夫', lines: ['嘿哟！备好长篙，准备过桥！', '江淮千石漕粮今日抵汴！'] },
      lady: { label: '女客', lines: ['瞧那瓦舍木偶戏演得多热闹！', '清明插柳，岁岁平安！'] },
      townsperson: { label: '百姓', lines: ['听说虹桥下又有大船放桅啦！', '今晚孙羊正店彩楼定是灯火通明！'] },
    };
    const entry = BANK[ped.role] || BANK.townsperson;
    const text = entry.lines[Math.floor(Math.random() * entry.lines.length)];
    this.activeCry = { ped, ttl: 2.85 };
    this.ui.showStreetCry(entry.label, text);
  }

  toggleInkStyle() {
    const deepInk = this.paperRenderer.toggleInkStyle();
    this.ui.updateInkUI(deepInk);
    this.sound.playPaperFold('open', 0.12);
  }

  toggleRain() {
    const isRaining = this.weather.toggleRain();
    this.ui.updateRainUI(isRaining);
    this.sound.playPaperFold('open', 0.15);
  }

  setAutoTour(on) {
    this.autoTour = Boolean(on);
    if (this.autoTour) {
      if (this.mode !== 'scroll') this.toggleMode('scroll');
      if (this.scrollTargetX < -76) {
        this.scrollTargetX = 76;
      }
      this.scrollTargetZ = 1.0;
    }
    this.ui.updateTourUI(this.autoTour);
  }

  toggleAutoTour() {
    this.setAutoTour(!this.autoTour);
    this.sound.playGuzhengNote(this.autoTour ? 659.25 : 440.0, 0.08, 2.2);
  }

  exportPostcard() {
    this.sound.playSealStamp();
    const nearBridge = Math.abs(this.focusPos.x) < 13.5;
    const anyLowering = this.barges.barges.some((b) => b.isLoweringMast);
    this.quests?.onPostcardCaptured(nearBridge && anyLowering);
    this.paperRenderer.exportScrollPostcard({
      sectionName: this.ui.currentSectionName,
      sealCount: this.collectibles.getDiscoveredIds().size,
      totalSeals: SCROLL_SPOTS.length,
    });
  }

  jumpToSpot(spot) {
    if (this.autoTour) this.setAutoTour(false);
    if (this.player.inBoat) this.toggleBoat();
    if (this.mode === 'scroll') {
      this.scrollTargetX = spot.x;
      this.scrollTargetZ = spot.z;
    } else {
      const safeX = this.river.isWalkable(spot.x, spot.z) ? spot.x : spot.x >= 0 ? 11.2 : -11.2;
      const safeZ = this.river.isWalkable(safeX, spot.z) ? spot.z : 1.2;
      this.player.teleportTo(safeX, safeZ);
    }
    this.sound.playPaperFold('open', 0.15);
  }

  bindMobileTouchControls() {
    // 移动端触屏方向键绑定
    const bindPadBtn = (id, keyName) => {
      const btn = document.getElementById(id);
      if (!btn) return;
      const onDown = (e) => {
        e.preventDefault();
        if (this.autoTour) this.setAutoTour(false);
        this.player.keys[keyName] = true;
      };
      const onUp = (e) => {
        e.preventDefault();
        this.player.keys[keyName] = false;
      };
      btn.addEventListener('pointerdown', onDown);
      btn.addEventListener('pointerup', onUp);
      btn.addEventListener('pointerleave', onUp);
      btn.addEventListener('pointercancel', onUp);
    };
    bindPadBtn('pad-up', 'w');
    bindPadBtn('pad-down', 's');
    bindPadBtn('pad-left', 'a');
    bindPadBtn('pad-right', 'd');

    // 双指捏合缩放镜头
    this.canvas.addEventListener(
      'touchstart',
      (e) => {
        if (e.touches.length === 2) {
          this.pinchDist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
        }
      },
      { passive: true }
    );

    this.canvas.addEventListener(
      'touchmove',
      (e) => {
        if (e.touches.length === 2 && this.pinchDist > 0) {
          const dist = Math.hypot(
            e.touches[0].clientX - e.touches[1].clientX,
            e.touches[0].clientY - e.touches[1].clientY
          );
          const delta = (this.pinchDist - dist) * 0.0025;
          this.cameraZoom = THREE.MathUtils.clamp(this.cameraZoom + delta, 0.72, 1.38);
          this.pinchDist = dist;
        }
      },
      { passive: true }
    );
  }

  bindInteractions() {
    window.addEventListener('resize', () => this.paperRenderer.resize());

    window.addEventListener('keydown', (e) => {
      if (e.repeat) return;
      const key = e.key.toLowerCase();

      if (key === 'enter' && this.ui.isIntroVisible()) {
        this.ui.hideIntro();
        this.sound.init();
        this.ui.updateAudioUI(this.sound.enabled);
        return;
      }

      if (e.key === 'Tab') {
        e.preventDefault();
        this.ui.toggleAtlas(
          this.collectibles.getDiscoveredIds(),
          this.player.position,
          this.player.visitedTrail
        );
        return;
      }

      if (e.key === 'Escape') {
        if (this.ui.atlasOpen) this.ui.setAtlasOpen(false);
        if (this.ui.wardrobeOpen) this.ui.setWardrobeOpen(false);
        return;
      }

      if (key === 'v') {
        this.toggleMode();
      } else if (key === 'b') {
        this.toggleBoat();
      } else if (key === 'c') {
        this.ui.toggleWardrobe();
        this.sound.playPaperFold('open', 0.12);
      } else if (key === 'e') {
        this.npcDialogue?.advanceLine();
      } else if (key === 'n') {
        this.toggleNight();
      } else if (key === 'i') {
        this.toggleInkStyle();
      } else if (key === 'y') {
        this.toggleRain();
      } else if (key === 'g') {
        this.toggleAutoTour();
      } else if (key === 'p') {
        this.exportPostcard();
      } else if (key === 'm') {
        const on = this.sound.toggle();
        this.ui.updateAudioUI(on);
      } else if (key === '1' || key === '2' || key === '3') {
        const idx = Number(key) - 1;
        if (SCROLL_CHAPTERS[idx]) this.jumpToSpot(SCROLL_CHAPTERS[idx]);
      } else if (key === 'r') {
        if (this.autoTour) this.setAutoTour(false);
        if (this.mode === 'scroll') {
          this.scrollTargetX = 0;
          this.scrollTargetZ = 0.4;
        } else {
          this.player.teleportTo(0, 0.4);
        }
        this.cameraZoom = 1.0;
      }
    });

    this.canvas.addEventListener('pointerdown', (e) => {
      if (e.button !== 0) return;
      this.pointerDown = true;
      this.pointerMoved = false;
      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointermove', (e) => {
      if (!this.pointerDown) return;
      const dx = e.clientX - this.lastPointerX;
      const dy = e.clientY - this.lastPointerY;
      if (Math.hypot(dx, dy) > 4) {
        this.pointerMoved = true;
        if (this.autoTour) this.setAutoTour(false);
      }

      if (this.mode === 'scroll') {
        const panScale = 0.048 * this.cameraZoom;
        this.scrollTargetX = THREE.MathUtils.clamp(
          this.scrollTargetX - dx * panScale,
          WORLD_CONFIG.walkMinX + 2,
          WORLD_CONFIG.walkMaxX - 2
        );
        this.scrollTargetZ = THREE.MathUtils.clamp(
          this.scrollTargetZ - dy * panScale,
          WORLD_CONFIG.walkMinZ + 3,
          WORLD_CONFIG.walkMaxZ - 3
        );
      }

      this.lastPointerX = e.clientX;
      this.lastPointerY = e.clientY;
    });

    window.addEventListener('pointerup', (e) => {
      if (!this.pointerDown) return;
      this.pointerDown = false;
      if (!this.pointerMoved && !this.ui.atlasOpen && !this.ui.isIntroVisible()) {
        this.handleCanvasClick(e.clientX, e.clientY);
      }
    });

    this.canvas.addEventListener(
      'wheel',
      (e) => {
        e.preventDefault();
        if (this.autoTour) this.setAutoTour(false);
        if (this.mode === 'scroll') {
          const delta = Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY;
          this.scrollTargetX = THREE.MathUtils.clamp(
            this.scrollTargetX - delta * 0.025,
            WORLD_CONFIG.walkMinX + 2,
            WORLD_CONFIG.walkMaxX - 2
          );
        } else {
          this.cameraZoom = THREE.MathUtils.clamp(this.cameraZoom + e.deltaY * 0.0006, 0.72, 1.38);
        }
      },
      { passive: false }
    );
  }

  handleCanvasClick(clientX, clientY) {
    const rect = this.canvas.getBoundingClientRect();
    this.pointerNDC.x = ((clientX - rect.left) / rect.width) * 2 - 1;
    this.pointerNDC.y = -((clientY - rect.top) / rect.height) * 2 + 1;

    this.raycaster.setFromCamera(this.pointerNDC, this.paperRenderer.camera);

    const spotHits = this.raycaster.intersectObjects(this.collectibles.clickableMeshes, false);
    if (spotHits.length > 0) {
      const spotId = spotHits[0].object.userData.spotId;
      if (spotId) {
        this.collectibles.discover(spotId, true);
        return;
      }
    }

    if (this.world.groundMesh) {
      const hits = this.raycaster.intersectObject(this.world.groundMesh, false);
      if (hits.length > 0) {
        const pt = hits[0].point;
        // 点击沿街路人弹出市井吆喝极简小纸条！
        const clickedPed = this.world.findNearestPedestrian(pt.x, pt.z, 2.1);
        if (clickedPed) {
          this.triggerPedestrianCry(clickedPed);
          this.sound.playGuzhengNote(587.33, 0.045, 1.1);
          return;
        }
        // 点击汴河或溪涧水面激起一圈水墨涟漪
        if (this.river.isInWater(pt.x, pt.z, 0.25)) {
          this.weather.spawnRipple(pt.x, pt.z, 2.6, 1.35);
          this.sound.playGuzhengNote(659.25, 0.05, 1.4);
        }
        // 点击花树附近震落桃花瓣
        for (let i = 0; i < this.world.blossomTrees.length; i++) {
          const bt = this.world.blossomTrees[i];
          if (Math.hypot(pt.x - bt.x, pt.z - bt.z) < 2.4) {
            this.world.triggerBlossomBurst(bt.x, bt.z, bt.h, 12);
            break;
          }
        }
        if (this.mode === 'roam' && !this.player.inBoat) {
          this.player.setClickTarget(pt);
        }
      }
    }
  }

  updateCamera(dt) {
    const step = Math.min(dt, 0.05);

    if (this.mode === 'scroll') {
      if (this.autoTour) {
        // 博物馆手卷影院级自动巡览：在重要地标附近自动放缓速度细品
        const nearLandmark =
          Math.abs(this.scrollTargetX) < 10 ||
          Math.abs(this.scrollTargetX - 56) < 8 ||
          Math.abs(this.scrollTargetX + 46) < 8 ||
          Math.abs(this.scrollTargetX + 63) < 8;
        const speed = nearLandmark ? 2.6 : 4.8;
        this.scrollTargetX -= speed * step;
        if (this.scrollTargetX < WORLD_CONFIG.walkMinX + 6) {
          this.scrollTargetX = WORLD_CONFIG.walkMaxX - 6;
        }
      } else {
        const scrollKeySpeed = 14.5;
        if (this.player.keys.a) this.scrollTargetX -= scrollKeySpeed * step;
        if (this.player.keys.d) this.scrollTargetX += scrollKeySpeed * step;
        if (this.player.keys.w) this.scrollTargetZ -= scrollKeySpeed * 0.6 * step;
        if (this.player.keys.s) this.scrollTargetZ += scrollKeySpeed * 0.6 * step;
      }

      this.scrollTargetX = THREE.MathUtils.clamp(
        this.scrollTargetX,
        WORLD_CONFIG.walkMinX + 2,
        WORLD_CONFIG.walkMaxX - 2
      );
      this.scrollTargetZ = THREE.MathUtils.clamp(
        this.scrollTargetZ,
        WORLD_CONFIG.walkMinZ + 3,
        WORLD_CONFIG.walkMaxZ - 3
      );

      this.scrollFocus.x = THREE.MathUtils.lerp(this.scrollFocus.x, this.scrollTargetX, Math.min(1, step * 7));
      this.scrollFocus.z = THREE.MathUtils.lerp(this.scrollFocus.z, this.scrollTargetZ, Math.min(1, step * 7));
      this.scrollFocus.y = 0.6;
      this.focusPos.copy(this.scrollFocus);
    } else {
      this.focusPos.copy(this.player.position);
    }

    // 对话时镜头柔和微微推近微距特写；登舟游汴河时略微压低俯角，震撼仰望无柱木拱虹桥！
    const targetDialogueZoom = this.mode === 'roam' && this.npcDialogue?.activeNpc ? 0.88 : 1.0;
    this.dialogueZoom += (targetDialogueZoom - this.dialogueZoom) * Math.min(1, step * 4.2);
    const zoom = this.mode === 'scroll' ? 1.18 : this.cameraZoom * this.dialogueZoom;
    const isBoatCam = this.mode === 'roam' && this.player.inBoat;
    const camHeight = (isBoatCam ? 13.6 : 20.5) * zoom;
    const camBackZ = (isBoatCam ? 22.8 : 29.0) * zoom;
    const camSideX = this.mode === 'scroll' ? 0 : isBoatCam ? 2.6 : -1.5;

    this._desiredLookAt.set(
      this.focusPos.x,
      this.focusPos.y * 0.55 + 0.6,
      this.focusPos.z * 0.65
    );
    this.camLookAt.lerp(this._desiredLookAt, Math.min(1, step * 5.2));

    this._desiredPos.set(
      this.camLookAt.x + camSideX,
      camHeight + this.focusPos.y * 0.35,
      this.camLookAt.z + camBackZ
    );

    this.paperRenderer.camera.position.lerp(this._desiredPos, Math.min(1, step * 5.2));
    this.paperRenderer.camera.lookAt(this.camLookAt);
  }

  animate() {
    requestAnimationFrame(() => this.animate());

    const dt = Math.min(this.clock.getDelta(), 0.05);
    this.elapsed += dt;

    const canWalk = this.mode === 'roam' && !this.ui.atlasOpen && !this.ui.isIntroVisible();
    const isRaining = this.weather.isRaining;
    const glowLevel = this.paperRenderer.glowLevel || 0;
    this.player.update(dt, this.elapsed, canWalk, glowLevel, isRaining);

    this.updateCamera(dt);

    // 穿越汴京城门洞时触发清越钟磬声
    const gx = WORLD_CONFIG.cityGateX;
    if ((this.prevFocusX > gx && this.focusPos.x <= gx) || (this.prevFocusX < gx && this.focusPos.x >= gx)) {
      this.sound.playGateChime();
    }
    this.prevFocusX = this.focusPos.x;

    const nearR = this.mode === 'scroll' ? WORLD_CONFIG.popupRadiusNear + 2.5 : WORLD_CONFIG.popupRadiusNear;
    const farR = this.mode === 'scroll' ? WORLD_CONFIG.popupRadiusFar + 2.5 : WORLD_CONFIG.popupRadiusFar;
    this.motion.update(dt, this.elapsed, this.focusPos, nearR, farR);

    this.river.update(dt, this.elapsed, glowLevel);
    this.barges.update(dt, this.elapsed);
    this.weather.update(dt, this.focusPos);
    this.paperRenderer.setRainMix(this.weather.rainMix);
    this.world.update(dt, this.elapsed, {
      raining: isRaining,
      nightMix: Math.max(this.paperRenderer.nightMix, this.paperRenderer.duskMix * 0.45),
      playerPos: this.player.position,
    });
    this.collectibles.update(this.elapsed, this.player.position, this.mode === 'roam');
    this.quests.update(this.player.position, this.world);
    this.npcDialogue.update(
      this.elapsed,
      this.player.position,
      this.mode === 'roam' && !this.player.inBoat && !this.ui.atlasOpen && !this.ui.isIntroVisible(),
      this.paperRenderer.isNightMode(),
      this.paperRenderer.camera,
      this.player.role
    );

    // 驱动沿街路人随机/点击吆喝小纸条气泡定位与淡出
    if (this.activeCry) {
      this.activeCry.ttl -= dt;
      if (this.activeCry.ttl <= 0 || this.npcDialogue.activeNpc || this.ui.atlasOpen) {
        this.activeCry = null;
        this.ui.hideStreetCry();
      } else {
        const pm = this.activeCry.ped.mesh.position;
        this._cryProjVec.set(pm.x, pm.y + 1.46, pm.z).project(this.paperRenderer.camera);
        const inView = this._cryProjVec.z >= -1 && this._cryProjVec.z <= 1;
        const sx = (this._cryProjVec.x * 0.5 + 0.5) * window.innerWidth;
        const sy = (-this._cryProjVec.y * 0.5 + 0.5) * window.innerHeight;
        this.ui.updateStreetCryPosition(sx, sy, inView);
      }
    } else if (!this.npcDialogue.activeNpc && !this.ui.isIntroVisible() && !this.ui.atlasOpen) {
      this.cryAmbientTimer -= dt;
      if (this.cryAmbientTimer <= 0) {
        this.cryAmbientTimer = 6.2 + Math.random() * 3.5;
        const nearby = this.world.pickRandomNearbyPedestrian(this.focusPos.x, this.focusPos.z, 11.5);
        if (nearby) this.triggerPedestrianCry(nearby);
      }
    }

    const nearBridge = Math.abs(this.focusPos.x) < 13.5;
    const anyLowering = this.barges.barges.some((b) => b.isLoweringMast);
    this.ui.updateBargeAlert(nearBridge && anyLowering && !this.ui.isIntroVisible());

    this.ui.updateSectionByX(this.focusPos.x);
    this.sound.updateAmbience(this.focusPos.x, this.weather.rainMix);

    this.paperRenderer.update(dt, this.elapsed, this.focusPos);
    this.paperRenderer.render();
  }
}

new QingmingPaperTrailsApp();
