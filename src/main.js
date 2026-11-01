import './style.css';
import { CREATURES, STORAGE_KEY, initialState, normalizeState, drawCreature, feedCreature, claimReward, dailyTasks, localDate } from './state.js';
import { creatureArt, icon, machineArt } from './art.js';

const $ = (selector) => document.querySelector(selector);
const escape = (text) => String(text).replace(/[&<>"']/g, char => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char]));
let storageAvailable = true;
let state;
try { state = normalizeState(JSON.parse(localStorage.getItem(STORAGE_KEY))); } catch { state = initialState(); storageAvailable = false; }
let filter = 'all';
let spinning = false;
let toastTimer;
let lastFocus;
let audio;
const date = new Date();

$('#app').innerHTML = `
  <header class="site-header">
    <div class="header-inner">
      <a class="brand" href="#lab" aria-label="奇物扭蛋社首页"><span class="brand-mark">${icon('sparkle')}</span><span class="brand-name">奇物扭蛋社<small>ODD LITTLE CLUB</small></span></a>
      <nav class="main-nav" aria-label="主导航"><a class="active" href="#lab" data-nav="lab">扭蛋实验室</a><a href="#collection" data-nav="collection">我的小图鉴<span class="nav-count" data-owned-count>1</span></a><button data-action="daily">每日小任务<span class="notification-dot" data-daily-dot></span></button></nav>
      <button class="sound-toggle" data-action="sound" aria-label="开启音效" aria-pressed="false">${icon('mute')}<span>声音已关</span></button>
    </div>
  </header>

  <main>
    <section class="hero section-wrap" id="lab" aria-labelledby="hero-title">
      <div class="hero-copy">
        <div class="welcome-tag">${icon('sun')} 一点点奇怪，一大点可爱</div>
        <h1 id="hero-title">把无聊，<br>扭成<span class="happy-word">小快乐<svg viewBox="0 0 290 18" aria-hidden="true"><path d="M4 10Q135-1 281 6M14 16Q141 5 277 12"/></svg></span>。<svg class="title-spark" viewBox="0 0 50 62" aria-hidden="true"><path d="m25 3 4 19 17 8-18 5-6 21-4-22L3 28l17-6z"/></svg></h1>
        <p class="hero-description">生活不一定每天都有惊喜，<br>但这里有。扭一下，遇见一个古怪的新朋友。</p>
        <div class="hero-actions"><button class="button button-dark" data-action="draw">扭一个小快乐 ${icon('arrow')}</button><a class="text-link" href="#collection">看看小家伙们 ${icon('diagonal')}</a></div>
        <div class="friends-note"><div class="tiny-friends"><span>${creatureArt('potato')}</span><span>${creatureArt('jelly')}</span><span>${creatureArt('octopus')}</span></div><p>8 只小家伙，8 种不正经的可爱<br><span>不花钱，不内卷，只管开心。</span></p><svg class="note-arrow" viewBox="0 0 65 42" aria-hidden="true"><path d="M59 4c-3 32-33 31-51 22m8-4-9 4 6 9"/></svg></div>
        <div class="hero-footnote"><span class="green-dot"></span>今日快乐，正常营业 <span class="footnote-line"></span><span class="mono">EST. 2026 · JUST FOR FUN</span></div>
      </div>

      <div class="machine-stage">
        <div class="stage-top"><span><span class="green-dot"></span> 快乐制造现场</span><span class="mono">VOL. 001</span></div>
        <div class="stage-grid" aria-hidden="true"></div>
        <div class="stage-quote" aria-hidden="true">内含 100%<br><strong>无用的可爱</strong><span>♡</span></div>
        <svg class="stage-spark spark-one" viewBox="0 0 50 50" aria-hidden="true"><path d="m25 3 6 16 16 6-16 6-6 16-6-16L3 25l16-6z"/></svg>
        <svg class="stage-spark spark-two" viewBox="0 0 50 50" aria-hidden="true"><path d="m25 3 6 16 16 6-16 6-6 16-6-16L3 25l16-6z"/></svg>
        <div class="orbit-dots" aria-hidden="true"><span></span><span></span><span></span></div>
        <div class="machine-wrap">${machineArt()}</div>
        <span class="machine-sticker" aria-hidden="true">HAVE A<br><strong>WEIRD DAY!</strong></span>
        <div class="stage-bottom"><p class="machine-status" aria-live="polite">今天会遇见谁呢<span>？</span></p><button class="machine-turn" data-action="draw" aria-label="转动扭蛋机">${icon('refresh')}</button></div>
        <div class="stage-caption"><span>每扭一次，快乐 +10</span><button data-action="how">怎么玩 ${icon('diagonal')}</button></div>
      </div>
    </section>

    <section class="benefits section-wrap" aria-label="这里的小美好">
      <div><span class="benefit-icon purple">${icon('sparkle')}</span><p>随机的，才有惊喜<small>下一只是谁？扭了才知道。</small></p><span class="benefit-number">01</span></div>
      <div><span class="benefit-icon pink">${icon('heart')}</span><p>古怪的，也很可爱<small>每个小家伙，都有自己的小脾气。</small></p><span class="benefit-number">02</span></div>
      <div><span class="benefit-icon green">${icon('book')}</span><p>小小的，值得收藏<small>收集快乐，给日常留一点柔软。</small></p><span class="benefit-number">03</span></div>
    </section>

    <section class="collection-section" id="collection" aria-labelledby="collection-title">
      <div class="section-wrap">
        <div class="collection-heading"><div><span class="eyebrow">THE LITTLE WEIRDOS</span><h2 id="collection-title">小家伙，大可爱<span class="heading-star">${icon('sparkle')}</span></h2><p>不完美，没关系。它们和你一样，独一无二。</p></div><div class="collection-progress"><span class="progress-label">我的收集进度 <strong><span data-owned-count>1</span><span> / 8</span></strong></span><div class="progress-track"><span id="collection-progress-bar"></span></div></div></div>
        <div class="collection-toolbar"><div class="filter-tabs" role="group" aria-label="筛选图鉴"><button class="selected" data-filter="all" aria-pressed="true">所有小家伙 <span>8</span></button><button data-filter="owned" aria-pressed="false">已结识 <span data-owned-count>1</span></button><button data-filter="missing" aria-pressed="false">待邂逅 <span id="missing-count">7</span></button></div><span class="collection-tip">${icon('cookie')} 点击已结识的小家伙，可以投喂哦</span></div>
        <div class="creature-grid" id="creature-grid"></div>
        <div class="collection-end"><span></span><p>所有相遇，都是生活偷偷送的糖。${icon('heart')}</p><span></span></div>
      </div>
    </section>

    <section class="daily-banner section-wrap"><div class="daily-art" aria-hidden="true">${icon('gift')}<span>✦</span></div><div><span class="eyebrow">A TINY DAILY RITUAL</span><h2>每天来，领一份小开心。</h2><p>领取今日快乐补给，和小家伙们一起做点没用的快乐小事。</p></div><button class="button button-light" data-action="daily">领取今日补给 ${icon('diagonal')}</button></section>
  </main>

  <footer class="site-footer section-wrap"><a class="footer-brand" href="#lab">${icon('sparkle')}奇物扭蛋社</a><p>认真生活，偶尔不正经。<span>© ${date.getFullYear()} ODD LITTLE CLUB</span></p><div><button data-action="about">关于小社</button><a class="back-top" href="#lab" aria-label="回到顶部">${icon('up')}</a></div></footer>

  <aside class="joy-wallet" aria-label="快乐值"><span>${icon('sparkle')}</span><div><small>我的快乐值</small><strong id="joy-value">80</strong></div><button data-action="daily" aria-label="领取快乐值补给">+</button></aside>
  <dialog class="modal" id="modal" aria-labelledby="modal-title"></dialog>
  <div class="toast" id="toast" role="status" aria-live="polite"></div>
  <div class="confetti-layer" id="confetti" aria-hidden="true"></div>
`;

function persist() {
  try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); }
  catch { if (storageAvailable) toast('浏览器未允许保存，本次快乐仍然有效，刷新后进度可能丢失。'); storageAvailable = false; }
}

function toast(message) {
  clearTimeout(toastTimer);
  $('#toast').textContent = message;
  $('#toast').classList.add('visible');
  toastTimer = setTimeout(() => $('#toast').classList.remove('visible'), 3500);
}

function sound(type = 'pop') {
  if (!state.sound) return;
  try {
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    audio.resume().catch(() => {});
    const notes = type === 'win' ? [523.25, 659.25, 783.99, 1046.5] : type === 'feed' ? [392, 523.25] : [440, 587.33];
    notes.forEach((frequency, index) => {
      const oscillator = audio.createOscillator();
      const gain = audio.createGain();
      const start = audio.currentTime + index * 0.09;
      oscillator.type = 'sine';
      oscillator.frequency.setValueAtTime(frequency, start);
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.06, start + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.001, start + 0.25);
      oscillator.connect(gain); gain.connect(audio.destination);
      oscillator.start(start); oscillator.stop(start + 0.26);
    });
  } catch { /* Audio is optional; unsupported browsers remain fully playable. */ }
}

function renderCollection() {
  const count = Object.keys(state.owned).length;
  document.querySelectorAll('[data-owned-count]').forEach(el => { el.textContent = count; });
  $('#missing-count').textContent = 8 - count;
  $('#collection-progress-bar').style.width = `${count / 8 * 100}%`;
  $('#joy-value').textContent = state.joy;
  const shown = CREATURES.filter(creature => filter === 'all' || (filter === 'owned' ? !!state.owned[creature.id] : !state.owned[creature.id]));
  $('#creature-grid').innerHTML = shown.length ? shown.map((creature) => {
    const entry = state.owned[creature.id];
    const name = entry?.nickname || creature.name;
    return `<button class="creature-card ${entry ? 'is-owned' : 'is-missing'}" data-creature="${creature.id}" style="--card-bg:${creature.bg};--creature-color:${creature.color}" aria-label="${escape(name)}，${entry ? `已结识，拥有 ${entry.count} 只，查看档案` : '尚未结识，查看介绍'}"><span class="card-topline"><span class="creature-type">${creature.type}</span><span class="ownership-label">${entry ? `${icon('check')} 已结识` : `${icon('lock')} 待邂逅`}</span></span><span class="art-stage">${creatureArt(creature.id)}<span class="art-spark">✧</span></span><span class="card-info"><span class="creature-title">${escape(name)}${creature.rarity !== '普通' ? `<span class="rarity rarity-${creature.rarity === '稀有' ? 'rare' : 'special'}">${creature.rarity}</span>` : ''}</span><span class="creature-quote">“${creature.line}”</span></span><span class="card-footer"><span>${entry ? `我的小伙伴 · ×${entry.count}` : '等一个刚刚好的相遇'}</span>${icon(entry ? 'arrow' : 'lock')}</span></button>`;
  }).join('') : `<div class="empty-state">${icon('sparkle')}<h3>全员集结，快乐满格！</h3><p>八位小伙伴都来到了你的图鉴，去给它们喂点小零食吧。</p><button class="button button-dark" data-action="show-owned">看看我的小伙伴 ${icon('arrow')}</button></div>`;
  document.querySelectorAll('[data-filter]').forEach(button => {
    const selected = button.dataset.filter === filter;
    button.classList.toggle('selected', selected);
    button.setAttribute('aria-pressed', selected);
  });
  updateSoundButton();
  updateDailyDot();
}

function updateSoundButton() {
  const button = $('[data-action="sound"]');
  button.innerHTML = `${icon(state.sound ? 'volume' : 'mute')}<span>声音已${state.sound ? '开' : '关'}</span>`;
  button.setAttribute('aria-label', `${state.sound ? '关闭' : '开启'}音效`);
  button.setAttribute('aria-pressed', state.sound);
}

function refreshDate() {
  if (state.daily.date !== localDate()) { state = normalizeState(state); persist(); }
}

function updateDailyDot() {
  refreshDate();
  const available = !state.daily.claimed.includes('gift') || dailyTasks(state).some(task => task.progress >= task.target && !state.daily.claimed.includes(task.id));
  $('[data-daily-dot]').hidden = !available;
}

const closeButton = () => `<button class="modal-close" data-action="close" aria-label="关闭弹窗">${icon('close')}</button>`;
function openModal(contents, type = '') {
  const modal = $('#modal');
  const wasOpen = modal.open;
  if (!wasOpen) lastFocus = document.activeElement;
  modal.className = `modal ${type}`;
  modal.innerHTML = `<div class="modal-shell">${closeButton()}${contents}</div>`;
  document.body.classList.add('dialog-open');
  if (!wasOpen) modal.showModal();
  else modal.querySelector('.modal-close').focus({ preventScroll: true });
}

function closeModal() {
  $('#modal').close();
  document.body.classList.remove('dialog-open');
  if (lastFocus?.isConnected && !lastFocus.disabled) lastFocus.focus({ preventScroll: true });
}

function confetti() {
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const colors = ['#bda2e7', '#e7b1c1', '#ebcd7d', '#a7bf9f', '#f8f2df'];
  $('#confetti').innerHTML = Array.from({ length: 45 }, (_, i) => `<i style="--x:${Math.random() * 100}vw;--drift:${(Math.random() - .5) * 300}px;--r:${Math.random() * 720}deg;--delay:${Math.random() * .35}s;--duration:${1.5 + Math.random()}s;background:${colors[i % colors.length]};border-radius:${i % 3 === 0 ? '50%' : '2px'}"></i>`).join('');
  setTimeout(() => { $('#confetti').innerHTML = ''; }, 3000);
}

async function spin() {
  if (spinning) return;
  spinning = true;
  if ($('#modal').open) closeModal();
  document.querySelectorAll('[data-action="draw"]').forEach(button => { button.disabled = true; });
  const stage = $('.machine-stage');
  stage.classList.add('is-spinning');
  $('.machine-status').textContent = '小快乐正在赶来的路上…';
  if (window.innerWidth < 760) stage.scrollIntoView({ behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth', block: 'center' });
  sound();
  await new Promise(resolve => setTimeout(resolve, matchMedia('(prefers-reduced-motion: reduce)').matches ? 250 : 1550));
  const result = drawCreature(state);
  state = result.state;
  persist();
  renderCollection();
  stage.classList.remove('is-spinning');
  $('.machine-status').innerHTML = '小快乐已送达，接好咯<span>！</span>';
  document.querySelectorAll('[data-action="draw"]').forEach(button => { button.disabled = false; });
  spinning = false;
  sound('win');
  const { creature, isNew } = result;
  openModal(`<div class="reveal-content" style="--reveal-bg:${creature.bg}"><span class="reveal-kicker">${icon('sparkle')} ${isNew ? '叮！新朋友来报到' : '是熟悉的小可爱！'} ${icon('sparkle')}</span><div class="reveal-art">${creatureArt(creature.id)}<span class="reveal-ring"></span><span class="reveal-star s1">✦</span><span class="reveal-star s2">✧</span></div><span class="type-tag">${creature.type} · ${creature.rarity}</span><h2 id="modal-title">${creature.name}</h2><p class="reveal-quote">“${creature.line}”</p><p class="reveal-note">${isNew ? '已经悄悄住进你的图鉴啦。' : `这是遇见它的第 ${state.owned[creature.id].count} 次，快乐加倍。`} <span>快乐 +10</span></p><div class="reveal-actions"><button class="button button-dark" data-profile="${creature.id}">和它打个招呼 ${icon('heart')}</button><button class="button button-outline" data-action="draw">再扭一次 ${icon('refresh')}</button></div><button class="modal-text-button" data-action="close">先收下这份小快乐</button></div>`, 'reveal-modal');
  confetti();
}

function openCreature(id, fed = false) {
  const creature = CREATURES.find(item => item.id === id);
  if (!creature) return;
  const entry = state.owned[id];
  const name = entry?.nickname || creature.name;
  openModal(`<div class="profile-art ${fed ? 'just-fed' : ''}" style="background:${creature.bg}"><span class="profile-serial mono">NO. ${String(CREATURES.indexOf(creature) + 1).padStart(3, '0')}</span>${creatureArt(id)}${fed ? `<span class="fed-bubble">好吃！♡</span>` : ''}<span class="profile-rarity">${creature.rarity} · ${creature.type}</span></div><div class="profile-content"><span class="eyebrow">${creature.en}</span><h2 id="modal-title">${escape(name)}${entry ? `<button class="rename-button" data-rename="${id}" aria-label="给${escape(name)}改名">${icon('edit')}</button>` : ''}</h2>${entry?.nickname ? `<p class="original-name">原名：${creature.name}</p>` : ''}<p class="profile-bio">${creature.bio}</p><dl class="profile-facts"><div><dt>最爱零食</dt><dd>${creature.food}</dd></div><div><dt>日常爱好</dt><dd>${creature.habit}</dd></div><div><dt>隐藏技能</dt><dd>${creature.talent}</dd></div></dl>${entry ? `<div class="friendship"><span>${icon('heart')} 亲密值 ${entry.feeds}<small>已投喂 ${entry.feeds} 次</small></span><div class="friendship-track"><span style="width:${Math.min(100,entry.feeds * 10)}%"></span></div></div><button class="button button-dark profile-primary" data-feed="${id}">${icon('cookie')} 喂它吃${creature.food}<span>−5 快乐</span></button><p class="profile-bottom-note">拥有 ${entry.count} 只 · ${entry.feeds >= 10 ? '已经是超级好朋友啦 ♡' : '每一次陪伴，都会被好好记住。'}</p>` : `<p class="locked-note">${icon('lock')} 你们还没正式认识，下一次也许就遇见啦。</p><button class="button button-dark profile-primary" data-action="draw">去扭一个小快乐 ${icon('arrow')}</button>`}</div>`, 'profile-modal');
  if (fed) $('[data-feed]')?.focus({ preventScroll: true });
}

function openDaily() {
  refreshDate();
  const date = new Date();
  const day = ['SUNDAY', 'MONDAY', 'TUESDAY', 'WEDNESDAY', 'THURSDAY', 'FRIDAY', 'SATURDAY'][date.getDay()];
  const giftClaimed = state.daily.claimed.includes('gift');
  openModal(`<div class="daily-modal-heading"><span class="eyebrow">${String(date.getMonth() + 1).padStart(2, '0')}.${String(date.getDate()).padStart(2, '0')} / ${day}</span><h2 id="modal-title">今日份，小开心 ${icon('sun')}</h2><p>不赶进度，做一点点就很好。</p></div><div class="daily-gift"><span class="daily-gift-icon">${icon('gift')}</span><div><strong>今日快乐补给</strong><p>送你 30 点快乐，今天也要好好的。</p></div><button class="small-button" data-claim="gift" ${giftClaimed ? 'disabled' : ''}>${giftClaimed ? `${icon('check')} 已领取` : '领取 +30'}</button></div><div class="task-list">${dailyTasks(state).map((task, i) => {
    const claimed = state.daily.claimed.includes(task.id);
    const completed = task.progress >= task.target;
    return `<div class="task-row"><span class="task-icon">${icon(['refresh', 'cookie', 'book'][i])}</span><div class="task-info"><strong>${task.title}</strong><p>${task.text} <span>${Math.min(task.target, task.progress)}/${task.target}</span></p></div><button class="task-button ${completed ? 'complete' : ''}" ${claimed ? 'disabled' : ''} ${completed ? `data-claim="${task.id}"` : `data-go="${task.id}"`}>${claimed ? '已领取' : completed ? `领取 +${task.reward}` : '去完成 ↗'}</button></div>`;
  }).join('')}</div><p class="daily-reset">${icon('refresh')} 小任务和补给，每天 00:00 按当地时间刷新。</p>`, 'daily-modal');
}

function openRename(id) {
  const creature = CREATURES.find(item => item.id === id);
  if (!creature || !state.owned[id]) return;
  openModal(`<div class="rename-content"><div class="rename-art">${creatureArt(id)}</div><h2 id="modal-title">给小伙伴起个名字</h2><p>一个只属于你们的称呼。</p><form id="rename-form" data-id="${id}"><label for="nickname">小伙伴的昵称 <span>最多 12 个字</span></label><input id="nickname" name="nickname" type="text" maxlength="24" value="${escape(state.owned[id].nickname || creature.name)}" placeholder="${creature.name}" autocomplete="off" required aria-describedby="rename-hint"><p id="rename-hint" class="input-hint">好听也好，奇奇怪怪也好，它都会喜欢。</p><button class="button button-dark" type="submit">就叫这个 ${icon('check')}</button></form><button class="modal-text-button" data-profile="${id}">还是原来的名字可爱</button></div>`, 'rename-modal');
  $('#nickname').focus();
  $('#nickname').select();
}

function openHow() {
  openModal(`<div class="info-content"><span class="info-doodle">${icon('refresh')}</span><span class="eyebrow">YOUR GUIDE TO LITTLE JOYS</span><h2 id="modal-title">快乐其实，很简单。</h2><ol class="how-list"><li><span>01</span><div><strong>扭一下，遇见新朋友</strong><p>每次随机遇见一只小家伙，免费扭蛋，还能获得 10 点快乐。重复遇见也会计入收藏。</p></div></li><li><span>02</span><div><strong>收进图鉴，慢慢认识</strong><p>共有 8 种小家伙，稀有的会更害羞一点。已经送你一只发呆土豆，记得去打招呼。</p></div></li><li><span>03</span><div><strong>喂点零食，聊点小事</strong><p>在图鉴点击小伙伴，花 5 点快乐投喂，还能给它取一个专属昵称。每天也有免费快乐补给。</p></div></li></ol><p class="info-note">${icon('lock')} 进度自动保存在当前浏览器。清除网站数据会清空收藏。</p><button class="button button-dark" data-action="draw">知道啦，扭一个！ ${icon('arrow')}</button></div>`, 'info-modal');
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('button, a');
  if (!target) return;
  const { action, creature, profile, feed, rename, claim, go } = target.dataset;
  if (target.disabled) return;
  if (target.dataset.filter) { filter = target.dataset.filter; renderCollection(); }
  if (creature || profile) openCreature(creature || profile);
  if (rename) openRename(rename);
  if (feed) {
    const result = feedCreature(state, feed);
    if (result.error) toast(result.error);
    else { state = result.state; persist(); renderCollection(); openCreature(feed, true); sound('feed'); toast(`${state.owned[feed].nickname || CREATURES.find(item => item.id === feed).name}：好吃！亲密值 +1 ♡`); }
  }
  if (claim) {
    const result = claimReward(state, claim);
    if (result.error) toast(result.error);
    else { state = result.state; persist(); renderCollection(); openDaily(); sound('win'); toast(`收到今日份小开心，快乐 +${result.reward}！`); }
  }
  if (go) {
    closeModal();
    if (go === 'draw') spin();
    else { if (go === 'feed') { filter = 'owned'; renderCollection(); toast('点击一位小伙伴，喂它吃点喜欢的零食。'); } $('#collection').scrollIntoView({ behavior: 'smooth' }); }
  }
  if (action === 'draw') spin();
  if (action === 'close') closeModal();
  if (action === 'sound') { state.sound = !state.sound; persist(); updateSoundButton(); sound(); toast(state.sound ? '音效已开启，快乐也有声音了。' : '音效已关闭，安安静静也很好。'); }
  if (action === 'daily') openDaily();
  if (action === 'how') openHow();
  if (action === 'show-owned') { filter = 'owned'; renderCollection(); }
  if (action === 'about') openModal(`<div class="info-content about-content"><span class="info-doodle">${icon('sparkle')}</span><span class="eyebrow">A LITTLE WEIRD. A LOT OF JOY.</span><h2 id="modal-title">欢迎加入，奇物扭蛋社。</h2><p>这是互联网上的一小块快乐自留地。<br>没有排行榜，不用打卡，也没有必须完成的事。</p><p>我们相信：发呆的土豆、摸鱼的水母，还有偶尔觉得无聊的你，都有自己可爱的地方。</p><p>所以，来这里扭一下吧。<br>愿你带走一点点没来由的开心。</p><span class="about-signature">保持古怪，保持可爱。♡</span><button class="button button-dark" data-action="close">收到了这份小心意 ${icon('heart')}</button></div>`, 'info-modal');
});

document.addEventListener('submit', (event) => {
  if (event.target.id !== 'rename-form') return;
  event.preventDefault();
  const name = $('#nickname').value.trim();
  if (!name || Array.from(name).length > 12) { toast('名字要有 1 到 12 个字哦。'); $('#nickname').focus(); return; }
  const id = event.target.dataset.id;
  state.owned[id].nickname = name;
  persist(); renderCollection(); openCreature(id); toast(`名字记住啦，以后就叫「${name}」！`);
});

$('#modal').addEventListener('click', event => { if (event.target === $('#modal')) closeModal(); });
$('#modal').addEventListener('cancel', event => { event.preventDefault(); closeModal(); });
$('#modal').addEventListener('close', () => document.body.classList.remove('dialog-open'));
window.addEventListener('storage', event => {
  if (event.key !== STORAGE_KEY) return;
  try { state = normalizeState(JSON.parse(event.newValue)); renderCollection(); if ($('#modal').open) { closeModal(); toast('收藏已与另一个标签页同步。'); } } catch { /* Ignore invalid external storage updates. */ }
});
document.addEventListener('visibilitychange', () => { if (!document.hidden) { refreshDate(); renderCollection(); } });

const observer = new IntersectionObserver(entries => {
  for (const entry of entries) {
    if (!entry.isIntersecting) continue;
    document.querySelectorAll('[data-nav]').forEach(link => link.classList.toggle('active', link.dataset.nav === entry.target.id));
  }
}, { rootMargin: '-20% 0px -55% 0px' });
observer.observe($('#lab')); observer.observe($('#collection'));

renderCollection();
persist();
if (!storageAvailable) toast('浏览器未允许保存，当前进度会在刷新后丢失。');
