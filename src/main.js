import './style.css';
import { CREATURES, STORAGE_KEY, SIGN_IN_REWARD, initialState, normalizeState, drawCreature, feedCreature, equipOutfit, signIn, localDate } from './state.js';
import { CHRONICLE, DISTRICTS, OUTFIT_PRICE, TOWN } from './chronicle.js';
import { icon } from './art.js';
import { mountPlazaLighting, PLAZA_TIMES, readPlazaTheme } from './plaza-lighting.js';

const $ = (selector) => document.querySelector(selector);
const byId = Object.fromEntries(CREATURES.map(creature => [creature.id, creature]));
const districtById = Object.fromEntries(DISTRICTS.map(district => [district.id, district]));
const assets = import.meta.glob('./assets/*.webp', {
  eager: true,
  import: 'default',
  query: '?url',
});
const asset = (filename) => assets[`./assets/${filename}`];
const escape = (text) => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));

let storageAvailable = true;
function readSave() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw === null) return null;
    return normalizeState(JSON.parse(raw));
  } catch (error) {
    if (!(error instanceof SyntaxError)) storageAvailable = false;
    return null;
  }
}

let state = readSave() || initialState();
let filter = 'all';
let spinning = false;
let toastTimer;
let confettiTimer;
let lastFocus;
let modalView;
let audio;
let machine;
let districtScene;
const plazaTheme = readPlazaTheme();

function residentArt(id, outfitId, className = '', loading = 'lazy') {
  const outfit = CHRONICLE[id].outfits.find(item => item.id === outfitId);
  const image = outfit?.image || `${id}-base.webp`;
  return `<img class="resident-art ${className}" src="${asset(image)}" alt="" width="448" height="448" loading="${loading}" decoding="async" draggable="false">`;
}

$('#app').innerHTML = `
  <a class="skip-link" href="#lab">跳到主要内容</a>
  <header class="site-header">
    <div class="header-inner section-wrap">
      <a class="brand" href="#lab" aria-label="奇物扭蛋社首页">
        <span class="brand-mark">${icon('sparkle')}</span>
        <span>奇物扭蛋社<small>ODD LITTLE CLUB</small></span>
      </a>
      <nav class="main-nav" aria-label="主导航">
        <a href="#lab" data-nav="lab" aria-current="location">扭蛋广场</a>
        <a href="#collection" data-nav="collection">角色图鉴 <span class="nav-count" data-owned-count>1</span></a>
        <a href="#town" data-nav="town">奇物镇</a>
      </nav>
      <div class="header-tools">
        <span class="joy-wallet" aria-label="我的快乐值">${icon('sparkle')}<strong id="joy-value">80</strong></span>
        <button class="sound-toggle icon-button" data-action="sound" aria-label="开启音效" aria-pressed="false">${icon('mute')}</button>
        <button class="sign-in-nav" data-action="check-in">${icon('calendar')}<span id="nav-check-in-label">每日签到</span><span class="notification-dot" id="check-in-dot" aria-hidden="true"></span></button>
      </div>
    </div>
  </header>

  <main>
    <section class="hero" id="lab" aria-labelledby="hero-title" data-plaza-theme="${plazaTheme}">
      <div class="hero-landscape" aria-hidden="true">
        ${PLAZA_TIMES.map(({ id }) => `<picture data-plaza-frame="${id}">
          <source media="(max-width: 700px)" ${id === plazaTheme ? `srcset="${asset(`plaza-${id}-small.webp`)}"` : ''}>
          <img ${id === plazaTheme ? `src="${asset(`plaza-${id}.webp`)}" fetchpriority="high"` : ''} alt="" decoding="async">
        </picture>`).join('')}
      </div>
      <div class="plaza-light" aria-hidden="true"></div>
      <div class="plaza-themes" role="group" aria-label="广场时间">
        ${PLAZA_TIMES.map(({ id, label, icon: symbol }) => `<button data-plaza="${id}" aria-pressed="${id === plazaTheme}">${icon(symbol)} ${label}</button>`).join('')}
      </div>
      <div class="hero-frame section-wrap">
        <div class="hero-copy">
          <a class="hero-story-link" href="#town">${icon('mail')} 奇物镇来信</a>
          <h1 id="hero-title"><span>奇物镇的</span><strong>第十三声钟</strong></h1>
          <p>钟楼多响了一声，八封没写地址的信落进了扭蛋机。转动机关，看看今晚是谁在等你。</p>
          <div class="hero-actions">
            <button class="button button-gold" data-action="draw">转动扭蛋机 ${icon('arrow')}</button>
            <a class="hero-text-link" href="#collection">认识镇上的伙伴 ${icon('diagonal')}</a>
          </div>
        </div>
        <div class="machine-stage">
          <div class="machine-orbit" aria-hidden="true"></div>
          <div class="machine-view">
            <button class="machine-turn" data-action="draw" aria-label="点击扭蛋机抽取" aria-describedby="machine-instructions">
              <img class="machine-fallback" src="${asset('machine-showcase.webp')}" alt="" width="782" height="866" decoding="async" draggable="false">
              <canvas class="machine-canvas" aria-hidden="true"></canvas>
            </button>
          </div>
          <div class="stage-bottom">
            <p class="machine-status" id="machine-instructions" aria-live="polite">免费扭蛋 · 每次获得 10 快乐</p>
            <div class="stage-controls">
              <button class="machine-showcase" type="button" aria-pressed="false" aria-label="扭蛋机旋转 360 度">${icon('orbit')} <span>转一圈</span></button>
              <span class="machine-bearing" aria-hidden="true">000°</span>
              <button class="machine-reset" aria-label="重置扭蛋机视角，可用左右方向键旋转">${icon('refresh')} <span>归位</span></button>
              <button class="machine-help" data-action="how">怎么玩 ${icon('diagonal')}</button>
            </div>
          </div>
        </div>
      </div>
    </section>

    <section class="welcome-strip section-wrap" aria-labelledby="check-in-title">
      <div class="check-in-decoration" aria-hidden="true">${icon('calendar')}</div>
      <div class="check-in-intro"><h2 id="check-in-title">每日签到</h2><p id="check-in-status" aria-live="polite">今天来镇上坐坐，领 ${SIGN_IN_REWARD} 快乐。</p></div>
      <button class="button button-plum" data-action="claim-check-in" id="check-in-button">签到 · +${SIGN_IN_REWARD} 快乐 ${icon('arrow')}</button>
    </section>

    <section class="collection-section section-wrap" id="collection" aria-labelledby="collection-title">
      <div class="section-heading">
        <div><h2 id="collection-title">奇物镇图鉴</h2><p>翻一翻他们的来信，试试每位伙伴的专属服装。</p></div>
        <div class="collection-progress"><span>已结识 <strong><span data-owned-count>1</span> / ${CREATURES.length}</strong></span><progress id="collection-progress" value="1" max="${CREATURES.length}" aria-label="角色收集进度"></progress></div>
      </div>
      <div class="collection-toolbar">
        <div class="filter-tabs" role="group" aria-label="筛选角色">
          <button data-filter="all" aria-pressed="true">全部 <span>${CREATURES.length}</span></button>
          <button data-filter="owned" aria-pressed="false">已结识 <span data-owned-count>1</span></button>
          <button data-filter="missing" aria-pressed="false">待邂逅 <span id="missing-count">7</span></button>
        </div>
      </div>
      <div class="creature-grid" id="creature-grid"></div>
    </section>

    <section class="town-section" id="town" aria-labelledby="town-title">
      <div class="section-wrap">
        <div class="section-heading town-heading">
          <div><span class="section-kicker">奇物镇来信</span><h2 id="town-title">走进奇物镇</h2><p>选一处街区，沿着路走。每个地方都有两位伙伴的故事。</p></div>
          <button class="button button-town" data-action="prologue">${icon('book')} 阅读序章 ${icon('arrow')}</button>
        </div>
        <div class="district-grid">
          ${DISTRICTS.map(district => `<button class="district-card" data-district="${district.id}">
            <img src="${asset(district.image)}" width="704" height="450" alt="" loading="lazy" decoding="async">
            <span class="district-caption"><strong>${district.name}</strong><span>进入街区 ${icon('diagonal')}</span></span>
          </button>`).join('')}
        </div>
      </div>
    </section>
  </main>

  <footer class="site-footer section-wrap">
    <a class="footer-brand" href="#lab">${icon('sparkle')} 奇物扭蛋社</a>
    <div><button data-action="about">关于小社</button><a class="icon-button back-top" href="#lab" aria-label="回到顶部">${icon('up')}</a></div>
  </footer>

  <dialog class="modal" id="modal" aria-labelledby="modal-title"></dialog>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <div class="confetti-layer" id="confetti" aria-hidden="true"></div>
`;

function persist() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    if (storageAvailable) toast('浏览器未允许保存，刷新后进度可能丢失。');
    storageAvailable = false;
  }
}

function updateSave(update) {
  const apply = () => {
    const result = update(readSave() || state);
    if (result.state) {
      state = result.state;
      persist();
    }
    return result;
  };
  // Serialize balance and outfit changes when two tabs interact at the same time.
  return navigator.locks?.request(STORAGE_KEY, apply) ?? Promise.resolve(apply());
}

function toast(message) {
  clearTimeout(toastTimer);
  const region = $('#modal').open ? $('#modal .dialog-toast') : $('#toast');
  if (!region) return;
  document.querySelectorAll('.toast.visible').forEach(item => item.classList.remove('visible'));
  region.textContent = message;
  region.classList.add('visible');
  toastTimer = setTimeout(() => region.classList.remove('visible'), 3300);
}

function sound(type = 'pop') {
  if (!state.sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume().catch(() => {});
    const notes = { win: [523.25, 659.25, 783.99, 1046.5], feed: [392, 523.25], pop: [440, 587.33] }[type];
    notes.forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + index * .09;
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(.06, start + .02);
      gain.gain.exponentialRampToValueAtTime(.001, start + .25);
      oscillator.connect(gain);
      gain.connect(audio.destination);
      oscillator.start(start);
      oscillator.stop(start + .26);
    });
  } catch { /* The game can run without audio. */ }
}

function updateSoundButton() {
  const button = $('[data-action="sound"]');
  button.innerHTML = icon(state.sound ? 'volume' : 'mute');
  button.setAttribute('aria-label', state.sound ? '关闭音效' : '开启音效');
  button.setAttribute('aria-pressed', state.sound);
}

function renderCheckIn() {
  const checked = hasCheckedIn();
  const button = $('#check-in-button');
  button.disabled = checked;
  button.innerHTML = checked ? `${icon('check')} 今日已签到` : `签到 · +${SIGN_IN_REWARD} 快乐 ${icon('arrow')}`;
  $('#check-in-status').textContent = checked
    ? `累计签到 ${state.checkIn.total} 天，明天还能来领取。`
    : `今天来镇上坐坐，领 ${SIGN_IN_REWARD} 快乐。`;
  $('#nav-check-in-label').textContent = checked ? '今日已签到' : '每日签到';
  $('#check-in-dot').hidden = checked;
}

function hasCheckedIn() {
  const { lastDate } = state.checkIn;
  return lastDate !== null && lastDate >= localDate();
}

function creatureCard(creature) {
  const entry = state.owned[creature.id];
  const story = CHRONICLE[creature.id];
  const name = entry?.nickname || creature.name;
  return `<button class="creature-card ${entry ? 'is-owned' : 'is-missing'}" data-creature="${creature.id}" style="--scene-tint:${creature.color}" aria-label="查看${escape(name)}的档案，${entry ? '已结识' : '待邂逅'}">
    <span class="art-stage">
      <span class="card-district">${districtById[story.district].name}</span>
      ${residentArt(creature.id, entry ? entry.outfit : story.outfits[0].id)}
      <span class="art-status">${icon(entry ? 'check' : 'lock')} ${entry ? '已结识' : '待邂逅'}</span>
    </span>
    <span class="card-info">
      <span class="card-name">${escape(name)}${creature.rarity !== '普通' ? `<span class="rarity">${creature.rarity}</span>` : ''}</span>
      <span class="card-role">${story.title}</span>
      <span class="card-link">查看故事与服装 ${icon('arrow')}</span>
    </span>
  </button>`;
}

function renderCollection() {
  const count = Object.keys(state.owned).length;
  const focusedId = document.activeElement?.dataset.creature;
  document.querySelectorAll('[data-owned-count]').forEach(element => { element.textContent = count; });
  $('#missing-count').textContent = CREATURES.length - count;
  $('#collection-progress').value = count;
  const shown = CREATURES.filter(creature => {
    if (filter === 'all') return true;
    return Boolean(state.owned[creature.id]) === (filter === 'owned');
  });
  $('#creature-grid').innerHTML = shown.length ? shown.map(creatureCard).join('') : `
    <div class="empty-state">${icon('sparkle')}<p>八位小伙伴都在你的图鉴里啦。</p><button class="button button-plum" data-action="show-owned">查看已结识角色 ${icon('arrow')}</button></div>`;
  document.querySelectorAll('[data-filter]').forEach(button => button.setAttribute('aria-pressed', button.dataset.filter === filter));
  if (focusedId) $(`[data-creature="${focusedId}"]`)?.focus({ preventScroll: true });
}

function refresh({ collection = true } = {}) {
  $('#joy-value').textContent = state.joy;
  renderCheckIn();
  updateSoundButton();
  if (collection) renderCollection();
}

const plazaLighting = mountPlazaLighting($('#lab'), asset, value => machine?.setLighting(value),
  () => toast('这个时段暂时无法加载，请再试一次。'));

function leaveDistrict() {
  districtScene?.destroy();
  districtScene = undefined;
}

function openModal(contents, type, view = null, focus = null, keepScroll = false) {
  const modal = $('#modal');
  leaveDistrict();
  const scroll = keepScroll ? modal.scrollTop : 0;
  if (!modal.open) lastFocus = document.activeElement;
  modalView = view;
  modal.className = `modal ${type}`;
  modal.innerHTML = `<div class="modal-shell">
    <button class="modal-close icon-button" data-action="close" aria-label="关闭弹窗">${icon('close')}</button>
    ${contents}
    <div class="dialog-toast toast" role="status" aria-live="polite"></div>
  </div>`;
  document.body.classList.add('dialog-open');
  if (!modal.open) modal.showModal();
  modal.scrollTop = scroll;
  (focus && modal.querySelector(focus) || modal.querySelector('.modal-close')).focus({ preventScroll: true });
}

function closeModal() {
  if (!$('#modal').open) return;
  leaveDistrict();
  $('#modal').close();
  modalView = null;
  document.body.classList.remove('dialog-open');
  const target = lastFocus?.isConnected && !lastFocus.disabled ? lastFocus : $('[data-action="check-in"]');
  target?.focus({ preventScroll: true });
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#bda2e7', '#e7b1c1', '#ebcd7d', '#a7bf9f', '#f8f2df'];
  const layer = $('#modal').open ? $('#modal .modal-shell') : $('#confetti');
  const previous = layer.querySelector('.confetti-particles');
  previous?.remove();
  const particles = document.createElement('div');
  particles.className = 'confetti-particles';
  particles.setAttribute('aria-hidden', 'true');
  particles.innerHTML = Array.from({ length: 30 }, (_, index) => `<i style="--x:${Math.random() * 100}%;--drift:${(Math.random() - .5) * 190}px;--r:${Math.random() * 720}deg;--delay:${Math.random() * .3}s;--duration:${1.4 + Math.random()}s;background:${colors[index % colors.length]}"></i>`).join('');
  layer.append(particles);
  clearTimeout(confettiTimer);
  confettiTimer = setTimeout(() => particles.remove(), 2900);
}

async function spin() {
  if (spinning) return;
  spinning = true;
  closeModal();
  const drawButtons = document.querySelectorAll('[data-action="draw"]');
  drawButtons.forEach(button => { button.disabled = true; });
  const stage = $('.machine-stage');
  stage.classList.add('is-spinning');
  const viewButtons = stage.querySelectorAll('.machine-showcase, .machine-reset');
  viewButtons.forEach(button => { button.disabled = true; });
  machine?.turn();
  $('.machine-status').textContent = '扭蛋正在滚出来…';
  const motion = !matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (innerWidth <= 700) stage.scrollIntoView({ behavior: motion ? 'smooth' : 'instant', block: 'center' });
  sound();
  await new Promise(resolve => setTimeout(resolve, motion ? 1450 : 220));

  const { creature, isNew } = await updateSave(drawCreature);
  refresh();
  machine?.finish();
  stage.classList.remove('is-spinning');
  viewButtons.forEach(button => { button.disabled = false; });
  $('.machine-status').textContent = '免费扭蛋 · 每次获得 10 快乐';
  drawButtons.forEach(button => { button.disabled = false; });
  spinning = false;
  sound('win');

  const { id, name, bg } = creature;
  openModal(`<div class="reveal-content" style="--portrait-bg:${bg}">
    <span class="section-kicker">${isNew ? '新伙伴来报到' : '又见面了'}</span>
    <div class="reveal-art">${residentArt(id, state.owned[id].outfit, '', 'eager')}</div>
    <h2 id="modal-title">${escape(state.owned[id].nickname || name)}</h2>
    <p>“${CHRONICLE[id].line}”</p>
    <div class="reveal-reward">${icon('sparkle')} 快乐 +10${isNew ? ` · 获得「${CHRONICLE[id].outfits[0].name}」` : ` · 已相遇 ${state.owned[id].count} 次`}</div>
    <div class="reveal-actions">
      <button class="button button-plum" data-profile="${id}">查看角色档案 ${icon('arrow')}</button>
      <button class="button button-outline" data-action="draw">再扭一次 ${icon('refresh')}</button>
    </div>
  </div>`, 'reveal-modal');
  confetti();
}

function profileSummary(creature, story, entry) {
  return `<div class="profile-description">
    <blockquote>“${story.line}”</blockquote><p>${creature.bio}</p>
    <dl class="profile-facts"><div><dt>最爱零食</dt><dd>${creature.food}</dd></div><div><dt>隐藏技能</dt><dd>${creature.talent}</dd></div></dl>
  </div>
  ${entry ? `<div class="friendship"><span>${icon('heart')} 亲密值 <strong>${entry.feeds}</strong></span><span>收藏 ×${entry.count}</span></div>
      <button class="button button-plum profile-primary" data-feed="${creature.id}">${icon('cookie')} 喂它吃${creature.food} <span>−5 快乐</span></button>`
    : `<button class="button button-plum profile-primary" data-action="draw">去扭一个小快乐 ${icon('arrow')}</button>`}`;
}

function profileStory(story, chapterIndex) {
  const chapter = story.chapters[chapterIndex];
  return `<div class="story-chapters" role="group" aria-label="选择故事章节">
    ${story.chapters.map(({ title }, index) => `<button data-chapter="${index}" aria-pressed="${index === chapterIndex}">第 ${index + 1} 章<span>${title}</span></button>`).join('')}
  </div>
  <article class="chapter"><h3>${chapter.title}</h3><p>${chapter.text}</p></article>
  <div class="story-bonds"><h3>它认识的伙伴</h3>${story.bonds.map(bond => `<button class="bond-link" data-profile="${bond.id}" data-profile-pane="story">
    ${residentArt(bond.id, CHRONICLE[bond.id].outfits[0].id, '', 'eager')}<span><strong>${byId[bond.id].name}</strong><small>${bond.text}</small></span>${icon('arrow')}
  </button>`).join('')}</div>`;
}

function profileWardrobe(id, story, entry, selected) {
  const choices = [{ id: null, name: '原本的样子', description: '第一次相遇时的模样。' }, ...story.outfits];
  const choice = choices.find(item => item.id === selected);
  const owned = !selected || entry?.wardrobe.includes(selected);
  const equipped = Boolean(entry && entry.outfit === selected);
  let button;
  if (!entry) {
    button = `<p class="wardrobe-message">${icon('lock')} 结识这位伙伴后，就能保存造型。</p>`;
  } else if (equipped) {
    button = `<p class="wardrobe-message equipped-message" tabindex="-1" data-equipped>${icon('check')} 正在穿这套</p>`;
  } else {
    button = `<button class="button button-plum profile-primary" data-action="equip" data-purchase="${!owned}">
      ${icon(owned ? 'hanger' : 'sparkle')} ${owned ? '穿上这套' : `解锁并穿上 · ${OUTFIT_PRICE} 快乐`}
    </button>`;
  }
  return `<div class="outfit-picker" role="group" aria-label="选择试穿服装">
    ${choices.map(item => {
      const hasOutfit = item.id === null || entry?.wardrobe.includes(item.id);
      let status = '试穿';
      if (entry) status = entry.outfit === item.id ? '穿着中' : hasOutfit ? '已拥有' : `${OUTFIT_PRICE} 快乐`;
      return `<button class="outfit-option" data-outfit="${item.id || ''}" aria-pressed="${item.id === selected}" style="--portrait-bg:${byId[id].bg}">
        <span class="outfit-thumbnail">${residentArt(id, item.id, '', 'eager')}</span><strong>${item.name}</strong><small>${status}</small>
      </button>`;
    }).join('')}
  </div>
  <div class="outfit-copy" aria-live="polite"><h3>${choice.name}</h3><p>${choice.description}</p></div>
  ${button}`;
}

function openCreature(id, options = {}) {
  const creature = byId[id];
  if (!creature) return;
  const entry = state.owned[id];
  const story = CHRONICLE[id];
  const name = entry?.nickname || creature.name;
  const { pane = 'summary', chapter = 0, fed = false, focus = null, keepScroll = false } = options;
  const preview = Object.hasOwn(options, 'preview') ? options.preview : entry ? entry.outfit : story.outfits[0].id;
  const shownOutfit = pane === 'wardrobe' ? preview : entry ? entry.outfit : story.outfits[0].id;
  const outfitName = story.outfits.find(item => item.id === shownOutfit)?.name || '原本的样子';
  const tabs = [['summary', '档案', 'book'], ['story', '故事', 'mail'], ['wardrobe', '衣橱', 'hanger']];
  const tabIndex = tabs.findIndex(([key]) => key === pane);
  const content = pane === 'story' ? profileStory(story, chapter)
    : pane === 'wardrobe' ? profileWardrobe(id, story, entry, preview)
      : profileSummary(creature, story, entry);

  openModal(`<div class="profile-layout">
    <div class="profile-portrait ${fed ? 'just-fed' : ''}" style="--portrait-bg:${creature.bg}">
      <img class="portrait-landscape" src="${asset(districtById[story.district].image)}" alt="" decoding="async">
      <span class="portrait-place">${icon('pin')} ${districtById[story.district].name}</span>
      <div class="portrait-stage" role="img" aria-label="${escape(name)}穿着${outfitName}">${residentArt(id, shownOutfit, '', 'eager')}</div>
      <span class="portrait-caption">${pane === 'wardrobe' && shownOutfit !== entry?.outfit ? '试穿 · ' : ''}${outfitName}</span>
      ${fed ? '<span class="fed-bubble">好吃！♡</span>' : ''}
    </div>
    <div class="profile-content">
      <div class="profile-heading"><span class="section-kicker">${story.title} · ${creature.rarity}</span>
        <h2 id="modal-title"><span>${escape(name)}</span>${entry ? `<button class="rename-button icon-button" data-rename="${id}" aria-label="给${escape(name)}改名">${icon('edit')}</button>` : ''}</h2>
        ${entry?.nickname ? `<span class="original-name">原名 · ${creature.name}</span>` : ''}
      </div>
      <div class="profile-tabs" role="tablist" aria-label="角色档案栏目">
        ${tabs.map(([key, label, glyph], index) => `<button id="profile-tab-${index}" role="tab" data-pane="${key}" aria-selected="${key === pane}" aria-controls="profile-panel-${index}" tabindex="${key === pane ? 0 : -1}">${icon(glyph)} ${label}</button>`).join('')}
      </div>
      ${tabs.map(([key], index) => `<div class="profile-panel" id="profile-panel-${index}" role="tabpanel" aria-labelledby="profile-tab-${index}" ${index === tabIndex ? '' : 'hidden'}>${key === pane ? content : ''}</div>`).join('')}
    </div>
  </div>`, 'profile-modal', { type: 'profile', id, pane, chapter, preview }, focus, keepScroll);
}

function openRename(id) {
  const creature = byId[id];
  const entry = state.owned[id];
  if (!creature || !entry) return;
  openModal(`<div class="compact-modal rename-content">
    <div class="rename-art">${residentArt(id, entry.outfit, '', 'eager')}</div>
    <h2 id="modal-title">给小伙伴起个名字</h2>
    <form id="rename-form" data-id="${id}">
      <label for="nickname">昵称 <small>1–12 个字</small></label>
      <input id="nickname" name="nickname" type="text" maxlength="24" value="${escape(entry.nickname || creature.name)}" autocomplete="off" required>
      <button class="button button-plum" type="submit">保存昵称 ${icon('check')}</button>
    </form>
    <button class="text-button" data-profile="${id}">返回角色档案</button>
  </div>`, 'compact-dialog', null, '#nickname');
  $('#nickname').select();
}

function openCheckIn() {
  const checked = hasCheckedIn();
  const today = new Intl.DateTimeFormat('zh-CN', { month: 'long', day: 'numeric', weekday: 'long' }).format(new Date());
  const content = checked
    ? `<p>累计签到 ${state.checkIn.total} 天。明天还能来领一份小礼物。</p><button class="button button-plum" data-action="close">知道啦 ${icon('check')}</button>`
    : `<p>在镇上留个脚印，就能领取 ${SIGN_IN_REWARD} 快乐。每天可领一次。</p><button class="button button-plum" data-action="claim-check-in">签到 · +${SIGN_IN_REWARD} 快乐 ${icon('arrow')}</button>`;
  openModal(`<div class="compact-modal check-in-content">
    <span class="check-in-medallion">${icon(checked ? 'check' : 'calendar')}</span>
    <span class="section-kicker">${today}</span>
    <h2 id="modal-title">${checked ? '今日已签到' : '每日签到'}</h2>
    ${content}
  </div>`, 'compact-dialog', { type: 'check-in' });
}

async function claimCheckIn() {
  const result = await updateSave(signIn);
  refresh({ collection: false });
  openCheckIn();
  if (result.reward) {
    sound('win');
    confetti();
    toast(`签到成功，快乐 +${result.reward}`);
  }
}

async function openDistrict(id) {
  const district = districtById[id];
  if (!district) return;
  const route = { type: 'district', id };
  const controls = [
    ['forward', '前进', 'up'], ['turn-left', '左转', 'arrow'],
    ['backward', '后退', 'up'], ['turn-right', '右转', 'arrow'],
  ];
  openModal(`<div class="district-explorer" data-render="loading">
    <div class="district-viewport" tabindex="0" aria-label="${district.name} 3D 视角" aria-describedby="district-guide">
      <img class="district-fallback" src="${asset(district.image)}" alt="${district.name}插画" width="704" height="450" decoding="async">
      <canvas class="district-canvas" aria-hidden="true"></canvas>
      <div class="district-loading" role="status">正在打开街区…</div>
      <div class="district-position" aria-hidden="true">${icon('compass')} ${district.name}</div>
      <button class="district-expand" aria-expanded="true" aria-controls="district-info">${icon('compass')} <span>收起地图</span></button>
      <dialog class="district-letter" aria-labelledby="letter-sender">
        <div><h3 id="letter-sender"></h3><button aria-label="收起信件">${icon('close')}</button></div>
        <article class="chapter"><h3></h3><p></p></article>
        <nav aria-label="章节"><button>上一章</button><span></span><button>下一章</button></nav>
      </dialog>
      <button hidden class="district-talk">${icon('mail')} <span></span><kbd>E</kbd></button>
      <div class="district-dpad" role="group" aria-label="场景移动">
        ${controls.map(([move, label, symbol]) => `<button data-move="${move}" aria-label="${label}">${icon(symbol)}</button>`).join('')}
      </div>
    </div>
    <div class="district-panel" id="district-info">
      <h2 id="modal-title">${district.name}</h2><p class="district-description">${district.detail}</p>
      <div class="district-navigation">
        <h3>去哪里</h3>
        <div class="district-viewpoints">
          ${district.places.map((place, index) => `<button data-viewpoint="${index}">${icon('pin')} ${place} ${icon('arrow')}</button>`).join('')}
          <button data-viewpoint="start">${icon('refresh')} 回到入口</button>
        </div>
      </div>
      <h3>街区来信</h3>
      <div class="district-residents">${district.residents.map(resident => `<button class="bond-link" data-profile="${resident}" data-profile-pane="story">
        ${residentArt(resident, CHRONICLE[resident].outfits[0].id, '', 'eager')}
        <span><strong>${byId[resident].name}</strong><small>${CHRONICLE[resident].title}</small></span>${icon('arrow')}
      </button>`).join('')}</div>
      <p id="district-guide"><span class="district-desktop-guide">WASD 移动 · 拖动环顾 · 靠近居民按 E 读信</span><span class="district-mobile-guide">按住箭头移动 · 拖动环顾 · 靠近居民读信</span></p>
      <p class="district-fallback-message" hidden>当前浏览器无法显示 3D，可以继续阅读来信。</p>
    </div>
  </div>`, 'district-explorer-dialog', route, '.district-viewport');
  const view = $('#modal .district-explorer');
  const fallback = () => {
    if (modalView !== route) return;
    view.classList.remove('district-wide');
    view.dataset.render = 'fallback';
    view.querySelector('.district-fallback-message').hidden = false;
    districtScene = undefined;
  };
  try {
    const { mountDistrict, loadDistrictArt } = await import('./district-explorer.js');
    if (modalView !== route) return;
    const residents = district.residents.map(resident => {
      const entry = state.owned[resident];
      const outfits = CHRONICLE[resident].outfits;
      const outfit = entry ? outfits.find(item => item.id === entry.outfit) : outfits[0];
      return { name: entry?.nickname || byId[resident].name, chapters: CHRONICLE[resident].chapters, file: outfit?.image || resident + '-base.webp' };
    });
    const art = await loadDistrictArt(id, asset, residents);
    if (modalView !== route || !view.isConnected) return;
    districtScene = mountDistrict(view, id, fallback, art);
    if (!districtScene) fallback();
  } catch (error) {
    console.warn('街区加载失败', error);
    fallback();
  }
}

function openPrologue() {
  openModal(`<div class="district-modal-art"><img src="${asset('clock.webp')}" alt="" width="704" height="450" decoding="async"></div>
    <article class="compact-modal prologue-content"><span class="section-kicker">奇物镇来信 · 序章</span><h2 id="modal-title">${TOWN.title}</h2>
      <p>${TOWN.summary}</p><p>${TOWN.introduction}</p>
      <button class="button button-plum" data-action="read-first-letter">读邮差的来信 ${icon('arrow')}</button>
    </article>`, 'compact-dialog district-dialog');
}

function openHelp() {
  openModal(`<div class="compact-modal help-content"><h2 id="modal-title">怎么玩</h2>
    <ul>
      <li>点击扭蛋机免费抽取，每次获得 10 快乐。横向拖动可以自由转动，也可以点「转一圈」看完整的 360°。</li>
      <li>点进角色图鉴就能读故事、预览服装。结识伙伴时会收到第一套专属服装。</li>
      <li>在「奇物镇」选一个街区，进入后可以走动、环顾，或直接前往景点。靠近居民后点读信按钮，或按 E 键就能阅读来信。</li>
      <li>每天签到可领 ${SIGN_IN_REWARD} 快乐，用来投喂或解锁衣橱里的另一套衣服。</li>
    </ul>
    <p>收藏和造型会保存在当前浏览器。</p>
    <button class="button button-plum" data-action="draw">扭一个小快乐 ${icon('arrow')}</button>
  </div>`, 'compact-dialog');
}

async function changeOutfit(view, purchase) {
  if (view?.type !== 'profile' || view.pane !== 'wardrobe') return;
  const result = await updateSave(latest => equipOutfit(latest, view.id, view.preview, purchase));
  if (result.error) { toast(result.error); return; }
  refresh();
  if (modalView === view) openCreature(view.id, { ...view, focus: '[data-equipped]', keepScroll: true });
  sound();
  toast(result.outfit ? `已穿上「${result.outfit.name}」` : '已换回原本的样子');
}

async function feed(id) {
  const view = modalView;
  const result = await updateSave(latest => feedCreature(latest, id));
  if (result.error) { toast(result.error); return; }
  refresh({ collection: false });
  if (modalView === view) openCreature(id, { fed: true, focus: '[data-feed]', keepScroll: true });
  sound('feed');
  toast('好吃！亲密值 +1 ♡');
}

async function toggleSound() {
  await updateSave(latest => ({ state: { ...latest, sound: !latest.sound } }));
  updateSoundButton();
  sound();
  toast(state.sound ? '音效已开启' : '音效已关闭');
}

document.addEventListener('click', event => {
  const target = event.target.closest('button');
  if (!target || target.disabled) return;
  const { action, creature, profile, profilePane, district, plaza, feed: feedId, rename, pane, chapter, outfit, purchase, filter: nextFilter } = target.dataset;
  const view = modalView;

  if (nextFilter) { filter = nextFilter; renderCollection(); return; }
  if (plaza) { plazaLighting.change(plaza); return; }
  if (creature || profile) { openCreature(creature || profile, { pane: profilePane }); return; }
  if (district) { openDistrict(district); return; }
  if (feedId) { feed(feedId); return; }
  if (rename) { openRename(rename); return; }
  if (view?.type === 'profile') {
    if (pane) {
      openCreature(view.id, { ...view, pane, focus: `[data-pane="${pane}"]`, keepScroll: true });
      return;
    }
    if (chapter !== undefined) {
      openCreature(view.id, { ...view, chapter: Number(chapter), focus: `[data-chapter="${chapter}"]`, keepScroll: true });
      return;
    }
    if (outfit !== undefined) {
      openCreature(view.id, { ...view, preview: outfit || null, focus: `[data-outfit="${outfit}"]`, keepScroll: true });
      return;
    }
  }

  switch (action) {
    case 'draw': spin(); break;
    case 'close': closeModal(); break;
    case 'check-in':
      if (hasCheckedIn()) openCheckIn();
      else claimCheckIn();
      break;
    case 'claim-check-in': claimCheckIn(); break;
    case 'equip': changeOutfit(view, purchase === 'true'); break;
    case 'how': openHelp(); break;
    case 'prologue': openPrologue(); break;
    case 'read-first-letter': openCreature('potato', { pane: 'story' }); break;
    case 'show-owned': filter = 'owned'; renderCollection(); $('[data-filter="owned"]').focus(); break;
    case 'sound': toggleSound(); break;
    case 'about':
      openModal(`<div class="compact-modal help-content"><h2 id="modal-title">关于奇物扭蛋社</h2><p>这是一间开在奇物镇钟楼底下的扭蛋小店。你随时可以坐下来、认识一个新朋友，或者听完一封没写完的信。</p><button class="button button-plum" data-action="close">回到镇上 ${icon('arrow')}</button></div>`, 'compact-dialog');
      break;
  }
});

document.addEventListener('submit', async event => {
  if (event.target.id !== 'rename-form') return;
  event.preventDefault();
  const id = event.target.dataset.id;
  const name = $('#nickname').value.trim();
  if (!name || Array.from(name).length > 12) {
    toast('昵称请填 1 到 12 个字。');
    $('#nickname').focus();
    return;
  }
  const result = await updateSave(latest => {
    if (!latest.owned[id]) return { error: '结识这位小伙伴之后，就能给它起昵称。' };
    latest.owned[id].nickname = name;
    return { state: latest };
  });
  if (result.error) { toast(result.error); return; }
  refresh();
  openCreature(id, { focus: '[data-rename]' });
  toast(`以后就叫「${name}」啦`);
});

const modal = $('#modal');
modal.addEventListener('click', event => { if (event.target === modal) closeModal(); });
modal.addEventListener('cancel', event => { event.preventDefault(); closeModal(); });
modal.addEventListener('keydown', event => {
  const tab = event.target.closest('[role="tab"]');
  if (!tab || modalView?.type !== 'profile') return;
  const tabs = [...modal.querySelectorAll('[role="tab"]')];
  let index = tabs.indexOf(tab);
  if (event.key === 'ArrowRight') index = (index + 1) % tabs.length;
  else if (event.key === 'ArrowLeft') index = (index + tabs.length - 1) % tabs.length;
  else if (event.key === 'Home') index = 0;
  else if (event.key === 'End') index = tabs.length - 1;
  else return;
  event.preventDefault();
  tabs[index].click();
});

window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY && event.key !== null) return;
  state = readSave() || initialState();
  refresh();
  if (modalView?.type === 'check-in') openCheckIn();
  else if (modalView?.type === 'profile') openCreature(modalView.id, { ...modalView, keepScroll: true });
});

document.addEventListener('visibilitychange', () => {
  if (document.hidden) return;
  renderCheckIn();
  if (modalView?.type === 'check-in') openCheckIn();
});

const navigation = [...document.querySelectorAll('[data-nav]')].map(link => ({ link, section: document.getElementById(link.dataset.nav) }));
let navFrame;
function updateNavigation() {
  navFrame = null;
  const contentTop = $('.site-header').getBoundingClientRect().bottom + 46;
  let current = navigation[0];
  for (const item of navigation) {
    if (item.section.getBoundingClientRect().top <= contentTop) current = item;
  }
  if (scrollY > 0 && scrollY + innerHeight >= document.documentElement.scrollHeight - 3) current = navigation.at(-1);
  for (const item of navigation) {
    if (item === current) item.link.setAttribute('aria-current', 'location');
    else item.link.removeAttribute('aria-current');
  }
}

function queueNavigationUpdate() {
  navFrame ??= requestAnimationFrame(updateNavigation);
}

window.addEventListener('scroll', queueNavigationUpdate, { passive: true });
window.addEventListener('resize', queueNavigationUpdate);

refresh();
updateNavigation();
if (!storageAvailable) toast('浏览器未允许保存，刷新后进度可能丢失。');

async function prepareScene() {
  const stage = $('.machine-stage');
  try {
    const { mountMachine, setupTownPerspective } = await import('./machine-scene.js');
    machine = mountMachine(stage, plazaLighting.position);
    setupTownPerspective($('#lab'));
    if (spinning) machine?.turn();
  } catch {
    // The same button remains playable with the pre-rendered image.
  }
}

requestAnimationFrame(() => requestAnimationFrame(prepareScene));
