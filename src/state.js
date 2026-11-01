export const CREATURES = [
  { id: 'potato', name: '发呆土豆', en: 'DAYDREAM POTATO', type: '放空系', rarity: '普通', weight: 22, color: '#f6dda0', bg: '#f6f0df', line: '今天的计划：没有计划。', bio: '一颗把发呆练到满级的土豆。它相信，偶尔什么都不做，也是一件很了不起的事。', food: '黄油小饼干', habit: '在阳光里待机', talent: '把五分钟发呆延长成一下午' },
  { id: 'jelly', name: '摸鱼水母', en: 'OFF-DUTY JELLY', type: '松弛系', rarity: '普通', weight: 18, color: '#c6b1ed', bg: '#eee8f7', line: '随波逐流，也是一种方向。', bio: '一只永远不赶时间的水母。它没有骨头，也没有任何必须完成的 KPI。', food: '海盐软糖', habit: '在周一假装掉线', talent: '精准感知下午茶时间' },
  { id: 'rice', name: '暴躁饭团', en: 'GRUMPY ONIGIRI', type: '嘴硬系', rarity: '普通', weight: 16, color: '#f2c4a8', bg: '#f7ede5', line: '才、才不是特地等你！', bio: '外表气鼓鼓，内心软乎乎。嘴上说着别靠近，海苔口袋里却总给你留一颗糖。', food: '芝麻小脆片', habit: '生气三秒后心软', talent: '一边吐槽一边照顾你' },
  { id: 'cloud', name: '社恐小云', en: 'SHY LITTLE CLOUD', type: '慢热系', rarity: '普通', weight: 15, color: '#b6d5df', bg: '#e8f0f1', line: '可以……和你一起飘吗？', bio: '遇见陌生人就会下起小小的太阳雨。多陪它待一会儿，你就会发现它藏着一整片晴天。', food: '棉花糖', habit: '躲在蓝天的角落', talent: '把委屈变成彩虹' },
  { id: 'ghost', name: '咖啡幽灵', en: 'ESPRESSO SPIRIT', type: '夜猫系', rarity: '特别', weight: 8, color: '#d8c6a9', bg: '#efece4', line: '再喝一杯，就去睡。', bio: '一只靠咖啡因维持半透明状态的幽灵。它不是在熬夜，只是对明天有一点点舍不得。', food: '提拉米苏', habit: '凌晨两点突发奇想', talent: '隔着三条街闻到咖啡香' },
  { id: 'pudding', name: '布丁星人', en: 'PUDDING PLANET', type: '甜心系', rarity: '普通', weight: 12, color: '#efd28b', bg: '#faf0d9', line: '晃一晃，烦恼就散啦。', bio: '来自一颗由焦糖构成的小行星。它表达喜欢的方式，是努力把自己晃成一颗爱心。', food: '焦糖小星星', habit: '听到音乐就摇摆', talent: '让周围的空气变甜' },
  { id: 'cactus', name: '随缘仙人掌', en: 'WHATEVER CACTUS', type: '佛系', rarity: '普通', weight: 12, color: '#afc8a7', bg: '#edf0e5', line: '问题不大，先开个花。', bio: '长着一身小刺，却特别擅长安慰人。生活偶尔扎手的时候，它会送你一朵粉色小花。', food: '露水小果冻', habit: '晒太阳，等风来', talent: '在不可能的地方开花' },
  { id: 'octopus', name: '灵感章鱼', en: 'IDEA OCTOPUS', type: '脑洞系', rarity: '稀有', weight: 4, color: '#e5aebc', bg: '#f8e8ed', line: '有了！虽然不知道有什么用。', bio: '八只小手，八百个不着边际的点子。听说遇见它的人，今天都会冒出一个奇妙的想法。', food: '跳跳糖', habit: '收集没用但有趣的东西', talent: '同时做八场白日梦' },
];

export const STORAGE_KEY = 'odd-little-club-v1';
export const localDate = (date = new Date()) => `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;
const boundedInt = (n, fallback = 0) => Number.isFinite(n) ? Math.min(999999, Math.max(0, Math.floor(n))) : fallback;
export const initialState = (date = localDate()) => ({ version: 1, joy: 80, draws: 0, sound: false, owned: { potato: { count: 1, nickname: '', feeds: 0, lastFed: 0 } }, daily: { date, draws: 0, feeds: 0, claimed: [] } });

export function normalizeState(raw, date = localDate()) {
  const next = initialState(date);
  if (!raw || raw.version !== 1) return next;
  next.joy = boundedInt(raw.joy, 80);
  next.draws = boundedInt(raw.draws);
  next.sound = raw.sound === true;
  for (const creature of CREATURES) {
    const entry = raw.owned?.[creature.id];
    if (!entry || boundedInt(entry.count) === 0) continue;
    next.owned[creature.id] = { count: boundedInt(entry.count), nickname: typeof entry.nickname === 'string' ? Array.from(entry.nickname).slice(0, 12).join('') : '', feeds: boundedInt(entry.feeds), lastFed: Number.isFinite(entry.lastFed) ? Math.max(0, entry.lastFed) : 0 };
  }
  if (raw.daily?.date === date) {
    next.daily = { date, draws: boundedInt(raw.daily.draws), feeds: boundedInt(raw.daily.feeds), claimed: Array.isArray(raw.daily.claimed) ? [...new Set(raw.daily.claimed.filter(id => ['gift', 'draw', 'feed', 'collect'].includes(id)))] : [] };
  }
  return next;
}

export function drawCreature(state, random = Math.random, date = localDate()) {
  const next = normalizeState(state, date);
  const total = CREATURES.reduce((sum, creature) => sum + creature.weight, 0);
  let point = Math.min(0.999999, Math.max(0, random())) * total;
  const creature = CREATURES.find(item => (point -= item.weight) < 0) || CREATURES.at(-1);
  const isNew = !next.owned[creature.id];
  const entry = next.owned[creature.id] || { count: 0, nickname: '', feeds: 0, lastFed: 0 };
  next.owned[creature.id] = { ...entry, count: entry.count + 1 };
  next.draws += 1;
  next.joy = Math.min(999999, next.joy + 10);
  next.daily.draws += 1;
  return { state: next, creature, isNew };
}

export function feedCreature(state, id, now = Date.now(), date = localDate()) {
  const next = normalizeState(state, date);
  const entry = next.owned[id];
  if (!entry) return { error: '还没遇见它呢，先去扭一扭吧。' };
  if (next.joy < 5) return { error: '快乐值不够啦，扭一次扭蛋就能获得 10 点。' };
  if (entry.lastFed && now - entry.lastFed < 6000) return { error: '小家伙还在嚼呢，等几秒再喂吧。' };
  next.owned[id] = { ...entry, feeds: entry.feeds + 1, lastFed: now };
  next.joy -= 5;
  next.daily.feeds += 1;
  return { state: next };
}

export function dailyTasks(state) {
  return [
    { id: 'draw', title: '给生活一点小惊喜', text: '扭一次扭蛋', progress: state.daily.draws, target: 1, reward: 10 },
    { id: 'feed', title: '好朋友，一起吃点', text: '投喂一只小家伙', progress: state.daily.feeds, target: 1, reward: 15 },
    { id: 'collect', title: '认识一些新朋友', text: '累计收集 3 种小家伙', progress: Object.keys(state.owned).length, target: 3, reward: 20 },
  ];
}

export function claimReward(state, id, date = localDate()) {
  const next = normalizeState(state, date);
  if (next.daily.claimed.includes(id)) return { error: '今天已经领过啦，明天再来吧。' };
  const task = dailyTasks(next).find(item => item.id === id);
  if (id !== 'gift' && (!task || task.progress < task.target)) return { error: '再完成一点点，就能领取啦。' };
  next.daily.claimed.push(id);
  const reward = id === 'gift' ? 30 : task.reward;
  next.joy = Math.min(999999, next.joy + reward);
  return { state: next, reward };
}
