import { WORLD_CONFIG, SCROLL_CHAPTERS } from '../config/palette.js';
import { SCROLL_SPOTS } from '../world/collectibles.js';

/**
 * 第三阶段宋风宣纸 UI 控制器：
 * - 三段快览卷签、工笔/浓墨水墨切换（I）、自动展卷导览（G）、一键古绢明信片留影（P）
 * - 12 枚《清明寻画录》诗词考据短注与全卷集齐题跋礼赞
 * - 移动端触控摇杆适配
 */
export class UIController {
  constructor({
    onStart,
    onToggleMode,
    onToggleBoat,
    onSelectCostume,
    onToggleNight,
    onToggleInk,
    onToggleRain,
    onToggleTour,
    onExportPostcard,
    onToggleAudio,
    onToggleAtlas,
    onJumpToSpot,
    onSelectChapter,
    onAdvanceDialogue,
  } = {}) {
    this.onStart = onStart;
    this.onToggleMode = onToggleMode;
    this.onToggleBoat = onToggleBoat;
    this.onSelectCostume = onSelectCostume;
    this.onToggleNight = onToggleNight;
    this.onToggleInk = onToggleInk;
    this.onToggleRain = onToggleRain;
    this.onToggleTour = onToggleTour;
    this.onExportPostcard = onExportPostcard;
    this.onToggleAudio = onToggleAudio;
    this.onToggleAtlas = onToggleAtlas;
    this.onJumpToSpot = onJumpToSpot;
    this.onSelectChapter = onSelectChapter;
    this.onAdvanceDialogue = onAdvanceDialogue;

    this.atlasOpen = false;
    this.wardrobeOpen = false;
    this.toastTimer = null;
    this.poetryTimer = null;
    this.activeChapterId = 'bridge';
    this.currentSectionName = '东岸柳林码头';

    this.els = {
      introOverlay: document.getElementById('intro-overlay'),
      startBtn: document.getElementById('btn-start'),
      sectionBadge: document.getElementById('section-name'),
      sealCounter: document.getElementById('seal-counter'),
      btnMode: document.getElementById('btn-mode'),
      btnBoat: document.getElementById('btn-boat'),
      btnCostume: document.getElementById('btn-costume'),
      btnNight: document.getElementById('btn-night'),
      btnInk: document.getElementById('btn-ink'),
      btnRain: document.getElementById('btn-rain'),
      btnTour: document.getElementById('btn-tour'),
      btnPostcard: document.getElementById('btn-postcard'),
      btnAudio: document.getElementById('btn-audio'),
      btnAtlas: document.getElementById('btn-atlas'),
      wardrobeDrawer: document.getElementById('wardrobe-drawer'),
      costumeBtns: document.querySelectorAll('.costume-btn'),
      streetCryBubble: document.getElementById('street-cry-bubble'),
      streetCryRole: document.getElementById('street-cry-role'),
      streetCryText: document.getElementById('street-cry-text'),
      chapterBtns: document.querySelectorAll('.chapter-btn'),
      controlsHint: document.getElementById('controls-hint'),
      questSlip: document.getElementById('quest-slip'),
      questTitle: document.getElementById('quest-title'),
      questProgress: document.getElementById('quest-progress'),
      questHint: document.getElementById('quest-hint'),
      poetrySlip: document.getElementById('poetry-slip'),
      poetrySeal: document.getElementById('poetry-seal'),
      poetryText: document.getElementById('poetry-text'),
      toast: document.getElementById('discovery-toast'),
      toastTitle: document.getElementById('toast-title'),
      toastSection: document.getElementById('toast-section'),
      toastQuote: document.getElementById('toast-quote'),
      toastDesc: document.getElementById('toast-desc'),
      toastSeal: document.getElementById('toast-seal'),
      atlasModal: document.getElementById('atlas-modal'),
      atlasClose: document.getElementById('btn-atlas-close'),
      atlasCanvas: document.getElementById('atlas-map-canvas'),
      atlasList: document.getElementById('atlas-seal-list'),
      atlasProgress: document.getElementById('atlas-progress'),
      atlasCompleteBanner: document.getElementById('atlas-complete-banner'),
      btnAtlasPostcard: document.getElementById('btn-atlas-postcard'),
      bargeAlert: document.getElementById('barge-alert'),
      npcBox: document.getElementById('npc-dialogue-box'),
      npcShopTag: document.getElementById('npc-shop-tag'),
      npcName: document.getElementById('npc-name'),
      npcPage: document.getElementById('npc-page'),
      npcText: document.getElementById('npc-text'),
    };

    this.bindEvents();
  }

  bindEvents() {
    this.els.startBtn?.addEventListener('click', () => {
      this.hideIntro();
      this.onStart?.();
    });

    this.els.btnMode?.addEventListener('click', () => this.onToggleMode?.());
    this.els.btnBoat?.addEventListener('click', () => this.onToggleBoat?.());
    this.els.btnCostume?.addEventListener('click', () => this.toggleWardrobe());
    this.els.btnNight?.addEventListener('click', () => this.onToggleNight?.());
    this.els.btnInk?.addEventListener('click', () => this.onToggleInk?.());
    this.els.btnRain?.addEventListener('click', () => this.onToggleRain?.());
    this.els.btnTour?.addEventListener('click', () => this.onToggleTour?.());

    this.els.costumeBtns?.forEach((btn) => {
      btn.addEventListener('click', () => {
        const roleId = btn.dataset.role;
        if (roleId) {
          this.onSelectCostume?.(roleId);
          this.updateCostumeUI(roleId);
          this.setWardrobeOpen(false);
        }
      });
    });
    this.els.btnPostcard?.addEventListener('click', () => this.onExportPostcard?.());
    this.els.btnAtlasPostcard?.addEventListener('click', () => {
      this.setAtlasOpen(false);
      setTimeout(() => this.onExportPostcard?.(), 120);
    });
    this.els.btnAudio?.addEventListener('click', () => this.onToggleAudio?.());
    this.els.btnAtlas?.addEventListener('click', () => this.onToggleAtlas?.());
    this.els.atlasClose?.addEventListener('click', () => this.setAtlasOpen(false));

    this.els.chapterBtns?.forEach((btn) => {
      btn.addEventListener('click', () => {
        const chapterId = btn.dataset.chapter;
        const ch = SCROLL_CHAPTERS.find((c) => c.id === chapterId);
        if (ch) this.onSelectChapter?.(ch);
      });
    });

    this.els.atlasModal?.addEventListener('click', (e) => {
      if (e.target === this.els.atlasModal) {
        this.setAtlasOpen(false);
      }
    });

    this.els.npcBox?.addEventListener('click', () => {
      this.onAdvanceDialogue?.();
    });
  }

  hideIntro() {
    if (this.els.introOverlay) {
      this.els.introOverlay.classList.add('is-hidden');
    }
  }

  isIntroVisible() {
    return this.els.introOverlay && !this.els.introOverlay.classList.contains('is-hidden');
  }

  updateModeUI(mode) {
    const isScroll = mode === 'scroll';
    if (this.els.btnMode) {
      this.els.btnMode.textContent = isScroll ? '展卷·V' : '游画·V';
      this.els.btnMode.classList.toggle('is-active', isScroll);
    }
    if (this.els.controlsHint) {
      this.els.controlsHint.textContent = isScroll
        ? '拖拽/滚轮/A·D 展卷 · B 登舟 · C 扮相 · Y 细雨 · N 时辰 · I 水墨 · P 留影'
        : 'WASD 或点击漫步/点路人吆喝 · B 登舟穿桥 · C 换装 · N 昼/昏/夜 · Y 细雨 · 1/2/3 切三段';
    }
  }

  updateBoatUI(inBoat) {
    if (this.els.btnBoat) {
      this.els.btnBoat.textContent = inBoat ? '登岸·B' : '登舟·B';
      this.els.btnBoat.classList.toggle('is-active', inBoat);
    }
    if (inBoat && this.els.controlsHint) {
      this.els.controlsHint.textContent = '乌篷游舟中：W/S 逆/顺流穿行汴河虹桥 · A/D 调航道 · 按 B 靠岸登陆';
    }
  }

  toggleWardrobe() {
    this.setWardrobeOpen(!this.wardrobeOpen);
    return this.wardrobeOpen;
  }

  setWardrobeOpen(open) {
    this.wardrobeOpen = Boolean(open);
    this.els.wardrobeDrawer?.classList.toggle('is-open', this.wardrobeOpen);
    this.els.btnCostume?.classList.toggle('is-active', this.wardrobeOpen);
  }

  updateCostumeUI(roleId) {
    this.els.costumeBtns?.forEach((btn) => {
      btn.classList.toggle('is-active', btn.dataset.role === roleId);
    });
  }

  updateTimeUI(timeMode) {
    document.body.classList.toggle('is-dusk', timeMode === 'dusk');
    document.body.classList.toggle('is-night', timeMode === 'night');
    if (this.els.btnNight) {
      const label = timeMode === 'night' ? '夜市·N' : timeMode === 'dusk' ? '黄昏·N' : '白昼·N';
      this.els.btnNight.textContent = label;
      this.els.btnNight.classList.toggle('is-active', timeMode !== 'day');
    }
  }

  updateNightUI(isNight) {
    this.updateTimeUI(isNight ? 'night' : 'day');
  }

  updateInkUI(isDeepInk) {
    if (this.els.btnInk) {
      this.els.btnInk.textContent = isDeepInk ? '浓墨·I' : '青绿·I';
      this.els.btnInk.classList.toggle('is-active', isDeepInk);
    }
  }

  updateRainUI(isRaining) {
    if (this.els.btnRain) {
      this.els.btnRain.textContent = isRaining ? '细雨·Y' : '晴朗·Y';
      this.els.btnRain.classList.toggle('is-active', isRaining);
    }
  }

  updateTourUI(isTouring) {
    if (this.els.btnTour) {
      this.els.btnTour.textContent = isTouring ? '巡卷·G' : '导览·G';
      this.els.btnTour.classList.toggle('is-active', isTouring);
    }
  }

  updateAudioUI(enabled) {
    if (this.els.btnAudio) {
      this.els.btnAudio.textContent = enabled ? '雅乐开·M' : '雅乐·M';
      this.els.btnAudio.classList.toggle('is-active', enabled);
    }
  }

  showStreetCry(roleLabel, text) {
    if (!this.els.streetCryBubble) return;
    if (this.els.streetCryRole) this.els.streetCryRole.textContent = roleLabel;
    if (this.els.streetCryText) this.els.streetCryText.textContent = text;
    this.els.streetCryBubble.classList.add('is-visible');
  }

  hideStreetCry() {
    this.els.streetCryBubble?.classList.remove('is-visible');
  }

  updateStreetCryPosition(sx, sy, inView) {
    const el = this.els.streetCryBubble;
    if (!el) return;
    if (!inView) {
      el.style.visibility = 'hidden';
      return;
    }
    el.style.visibility = 'visible';
    const cx = Math.max(120, Math.min(window.innerWidth - 120, sx));
    const cy = Math.max(82, Math.min(window.innerHeight - 96, sy));
    el.style.left = `${cx}px`;
    el.style.top = `${cy}px`;
  }

  updateQuestSlip(summary) {
    if (!summary || !this.els.questSlip) return;
    if (this.els.questProgress) {
      this.els.questProgress.textContent = `${summary.doneCount}/${summary.total}`;
    }
    if (summary.current) {
      if (this.els.questTitle) this.els.questTitle.textContent = summary.current.title;
      if (this.els.questHint) this.els.questHint.textContent = summary.current.hint;
    } else {
      if (this.els.questTitle) this.els.questTitle.textContent = '三段奇遇皆成';
      if (this.els.questHint) this.els.questHint.textContent = '茶香虹桥、杏林三花、飞虹绝景已尽收囊中';
    }
  }

  showPoetrySlip(chapterId) {
    if (!this.els.poetrySlip || this.isIntroVisible()) return;
    const poems = {
      east: { seal: '踏青', text: '十里春风踏青路，一溪新绿入东京' },
      bridge: { seal: '飞虹', text: '飞虹卧波千帆过，伞影连云百货陈' },
      city: { seal: '梦华', text: '彩楼欢门华灯起，万国商旅入汴京' },
    };
    const p = poems[chapterId];
    if (!p) return;
    if (this.els.poetrySeal) this.els.poetrySeal.textContent = p.seal;
    if (this.els.poetryText) this.els.poetryText.textContent = p.text;
    this.els.poetrySlip.classList.add('is-visible');
    if (this.poetryTimer) clearTimeout(this.poetryTimer);
    this.poetryTimer = setTimeout(() => {
      this.els.poetrySlip?.classList.remove('is-visible');
    }, 4600);
  }

  updateSectionByX(x) {
    let name = '汴河虹桥';
    let chapterId = 'bridge';

    if (x > 62) {
      name = '东郊麦田庄院';
      chapterId = 'east';
    } else if (x > 26) {
      name = '东郊溪桥踏青';
      chapterId = 'east';
    } else if (x > 9.5) {
      name = '东岸柳林码头';
      chapterId = 'bridge';
    } else if (x >= -9.5) {
      name = '汴河虹桥';
      chapterId = 'bridge';
    } else if (x > -38) {
      name = '西岸十千闹市';
      chapterId = 'bridge';
    } else if (x > -52) {
      name = '汴京城门瓮城';
      chapterId = 'city';
    } else {
      name = '孙羊正店御街';
      chapterId = 'city';
    }

    this.currentSectionName = name;
    if (this.els.sectionBadge && this.els.sectionBadge.textContent !== name) {
      this.els.sectionBadge.textContent = name;
    }

    if (chapterId !== this.activeChapterId) {
      this.activeChapterId = chapterId;
      this.els.chapterBtns?.forEach((btn) => {
        btn.classList.toggle('is-active', btn.dataset.chapter === chapterId);
      });
      this.showPoetrySlip(chapterId);
    }
  }

  updateBargeAlert(show) {
    if (this.els.bargeAlert) {
      this.els.bargeAlert.classList.toggle('is-visible', show);
    }
  }

  updateNPCDialogue(payload) {
    if (!this.els.npcBox) return;
    if (!payload) {
      this.els.npcBox.classList.remove('is-visible');
      return;
    }
    this.els.npcShopTag.textContent = payload.shop;
    this.els.npcName.textContent = payload.name;
    this.els.npcPage.textContent = `${payload.index + 1}/${payload.total}`;
    this.els.npcText.textContent = payload.text;
    // 切换人物或翻页时触发轻盈折纸翻页弹跳
    this.els.npcBox.classList.remove('is-pop');
    void this.els.npcBox.offsetWidth;
    this.els.npcBox.classList.add('is-visible', 'is-pop');
  }

  updateNPCDialoguePosition(screenX, screenY, inView) {
    const box = this.els.npcBox;
    if (!box) return;
    if (!inView) {
      box.style.visibility = 'hidden';
      return;
    }
    box.style.visibility = 'visible';
    const marginX = 165;
    const clampedX = Math.max(marginX, Math.min(window.innerWidth - marginX, screenX));
    const clampedY = Math.max(150, Math.min(window.innerHeight - 108, screenY));
    box.style.left = `${clampedX}px`;
    box.style.top = `${clampedY}px`;
  }

  updateSealCounter(count, total) {
    const safeCount = Math.min(count, total);
    if (this.els.sealCounter) {
      this.els.sealCounter.textContent = `印章 ${safeCount} / ${total}`;
    }
    if (this.els.atlasProgress) {
      this.els.atlasProgress.textContent = `已拓朱砂印 ${safeCount} / ${total}`;
    }
    if (this.els.atlasCompleteBanner) {
      this.els.atlasCompleteBanner.classList.toggle('is-visible', safeCount >= total);
    }
  }

  showDiscoveryToast(spot, isNew) {
    if (!this.els.toast) return;
    this.els.toastTitle.textContent = spot.title;
    this.els.toastSection.textContent = `${spot.section}${isNew ? ' · 新拓朱印' : ' · 寻画雅鉴'}`;
    if (this.els.toastQuote) {
      this.els.toastQuote.textContent = spot.quote || '';
    }
    this.els.toastDesc.textContent = spot.desc;
    this.els.toastSeal.textContent = spot.seal;

    this.els.toast.classList.remove('is-visible');
    void this.els.toast.offsetWidth;
    this.els.toast.classList.add('is-visible');

    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastTimer = setTimeout(() => {
      this.els.toast.classList.remove('is-visible');
    }, 6200);
  }

  toggleAtlas(discoveredSet, playerPos, trail) {
    this.setAtlasOpen(!this.atlasOpen, discoveredSet, playerPos, trail);
    return this.atlasOpen;
  }

  setAtlasOpen(open, discoveredSet = null, playerPos = null, trail = null) {
    this.atlasOpen = open;
    if (!this.els.atlasModal) return;
    this.els.atlasModal.classList.toggle('is-open', open);
    if (open && discoveredSet && playerPos) {
      this.renderAtlas(discoveredSet, playerPos, trail || []);
    }
  }

  renderAtlas(discoveredSet, playerPos, trail) {
    this.updateSealCounter(discoveredSet.size, SCROLL_SPOTS.length);

    const canvas = this.els.atlasCanvas;
    if (canvas) {
      const ctx = canvas.getContext('2d');
      const w = canvas.width;
      const h = canvas.height;

      ctx.fillStyle = '#EAE0C6';
      ctx.fillRect(0, 0, w, h);

      ctx.strokeStyle = '#9D8964';
      ctx.lineWidth = 2;
      ctx.strokeRect(8, 8, w - 16, h - 16);

      const mapX = (wx) =>
        18 + ((wx - WORLD_CONFIG.scrollMinX) / (WORLD_CONFIG.scrollMaxX - WORLD_CONFIG.scrollMinX)) * (w - 36);
      const mapY = (wz) =>
        22 + ((wz - WORLD_CONFIG.scrollMinZ) / (WORLD_CONFIG.scrollMaxZ - WORLD_CONFIG.scrollMinZ)) * (h - 44);

      ctx.fillStyle = 'rgba(130, 160, 114, 0.24)';
      ctx.fillRect(mapX(10), 10, w - 10 - mapX(10), h - 20);

      ctx.fillStyle = 'rgba(104, 148, 146, 0.55)';
      ctx.fillRect(mapX(53.2), 10, mapX(58.8) - mapX(53.2), h - 20);

      ctx.fillStyle = 'rgba(84, 130, 136, 0.62)';
      ctx.beginPath();
      for (let z = WORLD_CONFIG.scrollMinZ; z <= WORLD_CONFIG.scrollMaxZ; z += 1.5) {
        const cx = Math.sin(z * 0.085) * 1.45;
        const px = mapX(cx - WORLD_CONFIG.riverHalfWidth);
        const py = mapY(z);
        if (z === WORLD_CONFIG.scrollMinZ) ctx.moveTo(px, py);
        else ctx.lineTo(px, py);
      }
      for (let z = WORLD_CONFIG.scrollMaxZ; z >= WORLD_CONFIG.scrollMinZ; z -= 1.5) {
        const cx = Math.sin(z * 0.085) * 1.45;
        ctx.lineTo(mapX(cx + WORLD_CONFIG.riverHalfWidth), mapY(z));
      }
      ctx.closePath();
      ctx.fill();

      const gx = mapX(WORLD_CONFIG.cityGateX);
      ctx.fillStyle = '#7C7466';
      ctx.fillRect(gx - 5, 10, 10, mapY(-1.8) - 10);
      ctx.fillRect(gx - 5, mapY(4.2), 10, h - 10 - mapY(4.2));

      ctx.fillStyle = '#B26344';
      ctx.fillRect(mapX(-8.9), mapY(0.4) - 7, mapX(8.9) - mapX(-8.9), 14);
      ctx.fillRect(mapX(51.2), mapY(1.8) - 5, mapX(60.8) - mapX(51.2), 10);

      if (trail.length > 1) {
        ctx.strokeStyle = 'rgba(54, 48, 42, 0.52)';
        ctx.lineWidth = 1.8;
        ctx.setLineDash([4, 3]);
        ctx.beginPath();
        trail.forEach((pt, idx) => {
          const px = mapX(pt.x);
          const py = mapY(pt.z);
          if (idx === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        });
        ctx.stroke();
        ctx.setLineDash([]);
      }

      SCROLL_SPOTS.forEach((s, idx) => {
        const px = mapX(s.x);
        const py = mapY(s.z);
        const found = discoveredSet.has(s.id);

        ctx.fillStyle = found ? '#B93E28' : '#CFA042';
        ctx.beginPath();
        ctx.arc(px, py, found ? 5.5 : 4.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#F7EFE0';
        ctx.lineWidth = 1.3;
        ctx.stroke();

        ctx.fillStyle = '#382E26';
        ctx.font = 'bold 10px "Songti SC", serif';
        ctx.textAlign = 'center';
        const labelY = idx % 2 === 0 ? py - 10 : py + 17;
        ctx.fillText(s.title, px, labelY);
      });

      const ux = mapX(playerPos.x);
      const uy = mapY(playerPos.z);
      ctx.fillStyle = '#2A5C6B';
      ctx.beginPath();
      ctx.arc(ux, uy, 5.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#FFFDF5';
      ctx.lineWidth = 2;
      ctx.stroke();

      ctx.fillStyle = '#6E624F';
      ctx.font = 'bold 11.5px "Songti SC", serif';
      ctx.textAlign = 'left';
      ctx.fillText('第三段 · 汴京城门与孙羊正店', 20, 26);
      ctx.textAlign = 'center';
      ctx.fillText('第二段 · 汴河虹桥', w * 0.5, 26);
      ctx.textAlign = 'right';
      ctx.fillText('第一段 · 东郊溪桥踏青', w - 20, 26);
    }

    if (this.els.atlasList) {
      this.els.atlasList.innerHTML = '';
      SCROLL_SPOTS.forEach((spot) => {
        const found = discoveredSet.has(spot.id);
        const card = document.createElement('button');
        card.type = 'button';
        card.className = `seal-card ${found ? 'is-found' : ''}`;
        card.innerHTML = `
          <div class="seal-stamp ${found ? 'is-stamped' : ''}">
            <span>${found ? spot.seal : '未寻'}</span>
          </div>
          <div class="seal-info">
            <div class="seal-title">${spot.title} <small>${spot.section}</small></div>
            ${found && spot.quote ? `<div class="seal-quote">${spot.quote}</div>` : ''}
            <p class="seal-desc">${found ? spot.desc : '尚待游画寻访（点击可前往此景）'}</p>
          </div>
        `;
        card.addEventListener('click', () => {
          this.setAtlasOpen(false);
          this.onJumpToSpot?.(spot);
        });
        this.els.atlasList.appendChild(card);
      });
    }
  }
}
