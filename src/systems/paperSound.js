/**
 * 宋韵程序化音景与纸张物理拟音系统（参考 paper-sound.js）
 * 全程 Web Audio API 实时合成，零外部音频资源依赖：
 * - 纸张翻折沙沙拟音（带通滤波白噪脉冲）
 * - 五声音阶古筝/琵琶雅乐散音（宫商角徵羽 D 大调五声）
 * - 汴河流水微澜（随距离汴河远近动态混音）
 * - 朱砂木印盖章声与古雅提示磬音
 */
export class PaperSoundSystem {
  constructor() {
    this.ctx = null;
    this.masterGain = null;
    this.riverGain = null;
    this.rainGain = null;
    this.enabled = false;
    this.unlocked = false;
    this.musicTimer = null;
    this.noiseBuffer = null;

    // 宋韵五声音阶频率（D4, E4, F#4, A4, B4, D5, E5, F#5, A5）
    this.pentatonic = [293.66, 329.63, 369.99, 440.0, 493.88, 587.33, 659.25, 739.99, 880.0];
  }

  init() {
    if (this.ctx) {
      if (this.ctx.state === 'suspended') this.ctx.resume();
      return;
    }

    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;

    this.ctx = new AudioCtx();
    this.masterGain = this.ctx.createGain();
    this.masterGain.gain.value = 0.0;
    this.masterGain.connect(this.ctx.destination);

    // 生成 2 秒循环噪声缓冲区（供纸张拟音与汴河水流共用）
    const sr = this.ctx.sampleRate;
    const len = sr * 2;
    this.noiseBuffer = this.ctx.createBuffer(1, len, sr);
    const data = this.noiseBuffer.getChannelData(0);
    let last = 0;
    for (let i = 0; i < len; i++) {
      const white = Math.random() * 2 - 1;
      last = (last + 0.08 * white) / 1.08;
      data[i] = last * 2.2;
    }

    // 持续轻柔汴河水声通道
    const waterSrc = this.ctx.createBufferSource();
    waterSrc.buffer = this.noiseBuffer;
    waterSrc.loop = true;

    const waterFilter = this.ctx.createBiquadFilter();
    waterFilter.type = 'bandpass';
    waterFilter.frequency.value = 460;
    waterFilter.Q.value = 0.9;

    this.riverGain = this.ctx.createGain();
    this.riverGain.gain.value = 0.04;

    waterSrc.connect(waterFilter);
    waterFilter.connect(this.riverGain);
    this.riverGain.connect(this.masterGain);
    waterSrc.start();

    // 清明细雨丝丝雨声通道（高频带通滤波柔噪，随雨势淡入淡出）
    const rainSrc = this.ctx.createBufferSource();
    rainSrc.buffer = this.noiseBuffer;
    rainSrc.loop = true;
    const rainFilter = this.ctx.createBiquadFilter();
    rainFilter.type = 'bandpass';
    rainFilter.frequency.value = 1850;
    rainFilter.Q.value = 0.65;
    this.rainGain = this.ctx.createGain();
    this.rainGain.gain.value = 0.0;
    rainSrc.connect(rainFilter);
    rainFilter.connect(this.rainGain);
    this.rainGain.connect(this.masterGain);
    rainSrc.start();

    this.unlocked = true;
    this.setEnabled(true);
  }

  setEnabled(on) {
    if (on && !this.ctx) this.init();
    this.enabled = Boolean(on);
    if (!this.ctx || !this.masterGain) return;

    const now = this.ctx.currentTime;
    this.masterGain.gain.cancelScheduledValues(now);
    this.masterGain.gain.setTargetAtTime(this.enabled ? 0.55 : 0.0, now, 0.18);

    if (this.enabled) {
      this.startPentatonicLoop();
    } else if (this.musicTimer) {
      clearTimeout(this.musicTimer);
      this.musicTimer = null;
    }
  }

  toggle() {
    this.setEnabled(!this.enabled);
    return this.enabled;
  }

  /**
   * 纸张弹起/折叠细腻拟音（Paper Foley）
   */
  playPaperFold(type = 'open', distanceNorm = 0.4) {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;

    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'bandpass';
    const baseFreq = type === 'open' ? 1650 : 1120;
    filter.frequency.setValueAtTime(baseFreq, now);
    filter.frequency.exponentialRampToValueAtTime(
      type === 'open' ? 2450 : 780,
      now + 0.09
    );
    filter.Q.value = 2.4;

    const gain = this.ctx.createGain();
    const peak = Math.max(0.025, 0.11 * (1 - distanceNorm * 0.5));
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(peak, now + 0.015);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.12);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random() * 1.2, 0.14);
  }

  /**
   * 轻柔纸步声（踩在卷面或木桥上的细微质感）
   */
  playFootstep() {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    const src = this.ctx.createBufferSource();
    src.buffer = this.noiseBuffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 620 + Math.random() * 180;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.065);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);
    src.start(now, Math.random(), 0.08);
  }

  /**
   * 拨弦古筝散音（单个五声音符）
   */
  playGuzhengNote(freq, volume = 0.085, duration = 2.6) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    const oscHarm = this.ctx.createOscillator();
    osc.type = 'triangle';
    oscHarm.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);
    oscHarm.frequency.setValueAtTime(freq * 2.0, now);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(2800, now);
    filter.frequency.exponentialRampToValueAtTime(420, now + duration);

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(volume, now + 0.012);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    const harmGain = this.ctx.createGain();
    harmGain.gain.value = 0.25;

    osc.connect(filter);
    oscHarm.connect(harmGain);
    harmGain.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    oscHarm.start(now);
    osc.stop(now + duration + 0.05);
    oscHarm.stop(now + duration + 0.05);
  }

  /**
   * 发现彩蛋并加盖朱砂印章的音效（沉稳木印声 + 清越五声双音）
   */
  playSealStamp() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    // 沉闷木印压纸声
    const thud = this.ctx.createOscillator();
    const thudGain = this.ctx.createGain();
    thud.type = 'sine';
    thud.frequency.setValueAtTime(140, now);
    thud.frequency.exponentialRampToValueAtTime(52, now + 0.11);
    thudGain.gain.setValueAtTime(0.24, now);
    thudGain.gain.exponentialRampToValueAtTime(0.001, now + 0.14);
    thud.connect(thudGain);
    thudGain.connect(this.masterGain);
    thud.start(now);
    thud.stop(now + 0.15);

    // 清越古筝双音和弦
    setTimeout(() => this.playGuzhengNote(587.33, 0.12, 2.8), 60);
    setTimeout(() => this.playGuzhengNote(880.0, 0.09, 3.1), 170);
  }

  /**
   * 宋韵洞箫悠远长音（第三阶段氛围和声，柔缓气息颤音）
   */
  playXiaoBreath(freq, duration = 4.2) {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;

    const osc = this.ctx.createOscillator();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // 柔和气声颤音 LFO
    const lfo = this.ctx.createOscillator();
    const lfoGain = this.ctx.createGain();
    lfo.frequency.value = 4.2;
    lfoGain.gain.value = freq * 0.008;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.value = 920;

    const gain = this.ctx.createGain();
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.036, now + 1.1);
    gain.gain.setValueAtTime(0.032, now + duration - 1.2);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + duration);

    osc.connect(filter);
    filter.connect(gain);
    gain.connect(this.masterGain);

    osc.start(now);
    lfo.start(now);
    osc.stop(now + duration + 0.05);
    lfo.stop(now + duration + 0.05);
  }

  /**
   * 穿行汴京城门时的古雅钟磬提示音
   */
  playGateChime() {
    if (!this.enabled || !this.ctx) return;
    this.playGuzhengNote(293.66, 0.09, 3.2);
    setTimeout(() => this.playGuzhengNote(440.0, 0.07, 3.0), 180);
  }

  /**
   * 清明郊野鸟鸣轻音（仅在东郊踏青段偶发点缀）
   */
  playBirdChirp() {
    if (!this.enabled || !this.ctx) return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = 'sine';
    const base = 1760 + Math.random() * 520;
    osc.frequency.setValueAtTime(base, now);
    osc.frequency.exponentialRampToValueAtTime(base * 1.28, now + 0.07);
    osc.frequency.exponentialRampToValueAtTime(base * 0.92, now + 0.16);
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.028, now + 0.025);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.18);
    osc.connect(gain);
    gain.connect(this.masterGain);
    osc.start(now);
    osc.stop(now + 0.2);
  }

  /**
   * 城内闹市竹板/说书惊堂木轻响（仅在城门孙羊正店闹市偶发点缀）
   */
  playMarketClapper() {
    if (!this.enabled || !this.ctx || !this.noiseBuffer) return;
    const now = this.ctx.currentTime;
    [0, 0.14].forEach((offset, idx) => {
      const src = this.ctx.createBufferSource();
      src.buffer = this.noiseBuffer;
      const f = this.ctx.createBiquadFilter();
      f.type = 'bandpass';
      f.frequency.value = idx === 0 ? 1480 : 1960;
      f.Q.value = 5.5;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.0001, now + offset);
      g.gain.linearRampToValueAtTime(0.045, now + offset + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.065);
      src.connect(f);
      f.connect(g);
      g.connect(this.masterGain);
      src.start(now + offset, Math.random() * 0.8, 0.08);
    });
  }

  startPentatonicLoop() {
    if (this.musicTimer) clearTimeout(this.musicTimer);
    let phraseCount = 0;
    const scheduleNext = () => {
      if (!this.enabled) return;
      phraseCount += 1;
      const idx = Math.floor(Math.random() * this.pentatonic.length);
      this.playGuzhengNote(this.pentatonic[idx], 0.06 + Math.random() * 0.03, 2.8);

      // 每隔数拍叠入一声悠远洞箫长音，营造宋画雅乐层次
      if (phraseCount % 4 === 0) {
        const xiaoFreq = this.pentatonic[idx % 5];
        this.playXiaoBreath(xiaoFreq, 4.4);
      }

      if (this.currentZone === 'east' && Math.random() < 0.45) {
        setTimeout(() => this.playBirdChirp(), 420);
      } else if (this.currentZone === 'city' && Math.random() < 0.28) {
        setTimeout(() => this.playMarketClapper(), 360);
      } else if (Math.random() < (this.currentZone === 'city' ? 0.46 : 0.30) && idx + 2 < this.pentatonic.length) {
        setTimeout(() => {
          if (this.enabled) this.playGuzhengNote(this.pentatonic[idx + 2], 0.045, 2.4);
        }, 260);
      }

      const nextDelay = this.currentZone === 'city' ? 1250 + Math.random() * 1700 : 1700 + Math.random() * 2300;
      this.musicTimer = setTimeout(scheduleNext, nextDelay);
    };
    this.musicTimer = setTimeout(scheduleNext, 650);
  }

  /**
   * 三段空间动态混音：东郊风鸟 → 汴河/溪涧流水 → 城门闹市繁音 + 清明细雨雨声
   */
  updateAmbience(focusX, rainMix = 0) {
    this.currentZone = focusX > 22 ? 'east' : focusX < -22 ? 'city' : 'bridge';
    if (!this.enabled || !this.ctx || !this.riverGain) return;
    const distMain = Math.abs(focusX);
    const distCreek = Math.abs(focusX - 56);
    const waterProx = Math.max(
      Math.max(0, 1 - distMain / 26),
      Math.max(0, 1 - distCreek / 14) * 0.65
    );
    const targetVol = 0.022 + waterProx * 0.115;
    this.riverGain.gain.setTargetAtTime(targetVol, this.ctx.currentTime, 0.25);
    if (this.rainGain) {
      this.rainGain.gain.setTargetAtTime(rainMix * 0.095, this.ctx.currentTime, 0.35);
    }
  }
}
