const QUEST_STORAGE_KEY = 'qingming_papertrails_quests_v1';

/**
 * 《清明奇遇记》3 个北宋市井轻叙事互动任务：
 * 1. 点茶递香：陆茶博士 -> 虹桥老梢公
 * 2. 寻猫护药：赵太丞 -> 安抚三花猫 -> 回报赵太丞
 * 3. 飞虹留影：虹桥漕船放桅穿洞瞬间留影（按 P）
 */
export const QUEST_DEFS = [
  {
    id: 'quest_tea',
    title: '点茶递香',
    seal: '茶香虹桥',
    hintStart: '前往东岸「清茗茶坊」与陆茶博士交谈',
    hintActive: '携龙团春茶前往「汴河虹桥」赠予老梢公',
    desc: '陆茶博士托付的一盏建溪龙团春茶已送达虹桥老梢公手中，茶香伴着汴河棹歌飘散桥头。',
    quote: '「一盏春茶酬棹客，虹桥风暖水悠悠。」',
  },
  {
    id: 'quest_cat',
    title: '寻猫护药',
    seal: '杏林三花',
    hintStart: '前往城内「赵太丞家」与赵太丞交谈',
    hintActive: '在「赵太丞家」门前街巷走近三花猫安抚它',
    hintReturn: '已找到贪玩的三花猫，回「赵太丞家」告知老先生',
    desc: '帮赵太丞寻回偷跑晒太阳的药铺三花猫，老先生笑赠一囊清明避瘴香丸。',
    quote: '「药香满院狸奴卧，笑语声中春昼长。」',
  },
  {
    id: 'quest_barge',
    title: '飞虹留影',
    seal: '飞虹绝景',
    hintStart: '在「汴河虹桥」待漕船放倒桅杆瞬间按 P 留影',
    hintActive: '在「汴河虹桥」待漕船放倒桅杆瞬间按 P 留影',
    desc: '于千石漕船放倒高桅、惊险穿行无柱虹桥的一瞬定格丹青，得张择端笔下最传神之奇景！',
    quote: '「急流放桅惊鸿影，一纸明信寄东京。」',
  },
];

export class QuestSystem {
  constructor({ onQuestToast = null, onStateChange = null } = {}) {
    this.onQuestToast = onQuestToast;
    this.onStateChange = onStateChange;
    // 状态: 'idle' | 'active' | 'return' | 'done'
    this.state = {
      quest_tea: 'idle',
      quest_cat: 'idle',
      quest_barge: 'active', // 飞虹留影随时可触发
    };
    this.load();
  }

  load() {
    try {
      const raw = localStorage.getItem(QUEST_STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      if (saved && typeof saved === 'object') {
        for (const q of QUEST_DEFS) {
          if (saved[q.id]) this.state[q.id] = saved[q.id];
        }
      }
    } catch {
      // 忽略存储限制
    }
  }

  save() {
    try {
      localStorage.setItem(QUEST_STORAGE_KEY, JSON.stringify(this.state));
    } catch {
      // 忽略存储限制
    }
  }

  emitChange() {
    this.save();
    if (this.onStateChange) this.onStateChange(this.getSummary());
  }

  completeQuest(questId) {
    if (this.state[questId] === 'done') return false;
    this.state[questId] = 'done';
    this.emitChange();
    const def = QUEST_DEFS.find((q) => q.id === questId);
    if (def && this.onQuestToast) {
      this.onQuestToast({
        title: `奇遇功成 · ${def.title}`,
        section: '清明市井奇遇',
        seal: def.seal,
        quote: def.quote,
        desc: def.desc,
      });
    }
    return true;
  }

  /**
   * 与店铺 NPC 交谈时自动推进奇遇剧情，并返回可选追加台词
   */
  onTalkToNpc(npcId) {
    if (npcId === 'npc_east_teahouse' && this.state.quest_tea === 'idle') {
      this.state.quest_tea = 'active';
      this.emitChange();
      return '【奇遇·点茶递香】劳烦公子顺路将这盏温热的龙团春茶，捎给虹桥上的老梢公解解乏！';
    }
    if (npcId === 'npc_rainbow_boatman' && this.state.quest_tea === 'active') {
      this.completeQuest('quest_tea');
      return '【奇遇功成】多谢陆茶博士惦记，也劳烦公子跑这一趟！这口清明春茶真解渴！';
    }
    if (npcId === 'npc_zhao_pharmacy' && this.state.quest_cat === 'idle') {
      this.state.quest_cat = 'active';
      this.emitChange();
      return '【奇遇·寻猫护药】哎呀，铺里那只贪玩的三花猫溜到街边晒太阳去了，公子若瞧见帮老夫唤它一声！';
    }
    if (npcId === 'npc_zhao_pharmacy' && this.state.quest_cat === 'return') {
      this.completeQuest('quest_cat');
      return '【奇遇功成】哈哈，那小狸奴果然就在门前巷口！多谢公子费心，这囊清明香丸请收好！';
    }
    return null;
  }

  /**
   * 每帧检测主角是否走近三花猫
   */
  update(playerPos, world) {
    const needCat = this.state.quest_cat === 'active';
    world.setCatQuestHighlight(needCat);
    if (needCat && playerPos) {
      const catPos = world.getCalicoCatPosition();
      if (catPos && Math.hypot(playerPos.x - catPos.x, playerPos.z - catPos.z) < 2.5) {
        this.state.quest_cat = 'return';
        world.setCatQuestHighlight(false);
        this.emitChange();
        if (this.onQuestToast) {
          this.onQuestToast({
            title: '寻得药铺三花猫',
            section: '清明市井奇遇',
            seal: '狸奴归家',
            quote: '「喵呜一声摇尾起，快回告知赵太丞。」',
            desc: '三花猫蹭了蹭你的袍角，快回旁边的「赵太丞家」告知老先生吧！',
          });
        }
      }
    }
  }

  /**
   * 留影明信片（P）时若恰逢虹桥漕船放桅，自动解锁「飞虹留影」奇遇！
   */
  onPostcardCaptured(isBridgeBargeLowering) {
    if (isBridgeBargeLowering && this.state.quest_barge !== 'done') {
      this.completeQuest('quest_barge');
    }
  }

  getSummary() {
    let doneCount = 0;
    const items = QUEST_DEFS.map((q) => {
      const st = this.state[q.id];
      if (st === 'done') doneCount++;
      let hint = q.hintStart;
      if (st === 'active') hint = q.hintActive;
      else if (st === 'return') hint = q.hintReturn || q.hintActive;
      else if (st === 'done') hint = '已完成 · ' + q.seal;
      return { ...q, status: st, hint };
    });
    const current =
      items.find((it) => it.status === 'return') ||
      items.find((it) => it.status === 'active' && it.id !== 'quest_barge') ||
      items.find((it) => it.status !== 'done') ||
      null;
    return { items, doneCount, total: QUEST_DEFS.length, current };
  }
}
