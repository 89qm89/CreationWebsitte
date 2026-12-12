import * as THREE from 'three';
import { disposeTownScene } from './district-geometry.js';
import { createDistrict } from './district-models.js';

const KEY_MOVES = {
  KeyW: 'forward', ArrowUp: 'forward', KeyS: 'backward', ArrowDown: 'backward',
  KeyA: 'left', KeyD: 'right', ArrowLeft: 'turn-left', ArrowRight: 'turn-right',
};
const RADIUS = .18;
const { clamp } = THREE.MathUtils;

function inBounds(x, z, rect, extra = 0) {
  return x >= rect.minX - extra && x <= rect.maxX + extra && z >= rect.minZ - extra && z <= rect.maxZ + extra;
}

// A small player radius keeps the camera out of railings, counters and walls.
export function canWalk(x, z, scene) {
  if (scene.obstacles.some(rect => inBounds(x, z, rect, RADIUS))) return false;
  return [[-RADIUS, 0], [RADIUS, 0], [0, -RADIUS], [0, RADIUS]].every(([dx, dz]) =>
    scene.walkable.some(rect => inBounds(x + dx, z + dz, rect)),
  );
}

const AREA_ART = {
  clock: ['sunset', 'pavers', 'mosaic', 'grass', 'post', 'villa', 'store', 'roof'],
  tide: ['night', 'timber', 'lighthouse', 'tram-front', 'tram-side', 'store', 'villa', 'roof'],
  lantern: ['sunset', 'pavers', 'mosaic', 'awning', 'cupboard', 'market', 'villa', 'cafe', 'store', 'roof'],
  garden: ['day', 'pavers', 'mosaic', 'grass', 'glass'],
};

export function districtTextures(id) {
  return ['masonry', 'canopy', 'vine', 'flowers', 'fern', ...AREA_ART[id]];
}

// Fetch only the selected district. Keep GPU allocations inside the lifetime of its renderer.
export async function loadDistrictArt(id, asset, residents) {
  const names = districtTextures(id);
  const files = names.map(name => [name, 'world-' + name + '.webp']);
  files.push(...residents.map(({ file }, i) => ['resident' + i, file]));
  const images = await Promise.all(files.map(async ([name, file]) => {
    const image = new Image();
    image.src = asset(file);
    await image.decode();
    return [name, image];
  }));
  return { images: Object.fromEntries(images), residents };
}

export function mountDistrict(view, id, onFallback, art) {
  const viewport = view.querySelector('.district-viewport');
  const canvas = view.querySelector('.district-canvas');
  const context = canvas.getContext('webgl2', { antialias: true, powerPreference: 'low-power' });
  if (!context) return null;

  const renderer = new THREE.WebGLRenderer({ canvas, context, antialias: true, powerPreference: 'low-power' });
  const coarse = matchMedia('(pointer: coarse)').matches;
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, coarse ? 1.16 : 1.4));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .98;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  let world;
  try {
    world = createDistrict(id, coarse ? 1024 : 2048, art.images);
  } catch (error) {
    renderer.dispose();
    renderer.forceContextLoss();
    throw error;
  }

  const smallScreen = matchMedia('(max-width: 700px)');
  const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
  const camera = new THREE.PerspectiveCamera(smallScreen.matches ? 65 : 53, 1, .065, 181);
  const controls = new AbortController();
  const keys = new Set();
  const pointers = new Map();
  const activeButtons = new Map();
  const direction = new THREE.Vector3();
  let x, z, yaw, pitch;
  let viewDrag;
  let frame;
  let previousTime = 0;
  let idleTime = 0;
  let waterTime = 0;
  let needsDraw = true;
  let dead = false;

  function listen(target, event, handler, options) {
    target.addEventListener(event, handler, { ...options, signal: controls.signal });
  }

  function queueDraw() {
    if (dead || document.hidden || frame !== undefined) return;
    frame = requestAnimationFrame(render);
  }

  function refreshView() {
    needsDraw = true;
    queueDraw();
  }

  const panel = view.querySelector('.district-panel');
  const expand = view.querySelector('.district-expand');
  const talk = view.querySelector('.district-talk');
  const letter = view.querySelector('.district-letter');
  const [closeLetter, previousChapter, nextChapter] = letter.querySelectorAll('button');
  let chapter = 0;
  let nearby = -1;

  function setWide(wide) {
    view.classList.toggle('district-wide', wide);
    panel.inert = wide;
    expand.setAttribute('aria-expanded', String(!wide));
    expand.querySelector('span').textContent = wide ? '地图与来信' : '收起地图';
    viewport.focus({ preventScroll: true });
  }

  listen(expand, 'click', () => setWide(!view.classList.contains('district-wide')));

  function showChapter(index) {
    const { chapters, name } = art.residents[nearby];
    chapter = index;
    letter.querySelector('#letter-sender').textContent = name + '的来信';
    letter.querySelector('.chapter h3').textContent = chapters[index].title;
    letter.querySelector('.chapter p').textContent = chapters[index].text;
    letter.querySelector('nav span').textContent = (index + 1) + ' / ' + chapters.length;
    previousChapter.disabled = !index;
    nextChapter.disabled = index === chapters.length - 1;
    letter.scrollTop = 0;
  }

  listen(previousChapter, 'click', () => showChapter(chapter - 1));
  listen(nextChapter, 'click', () => showChapter(chapter + 1));
  listen(talk, 'click', () => {
    if (nearby < 0 || letter.open) return;
    clearControls();
    showChapter(0);
    letter.showModal();
  });
  listen(closeLetter, 'click', () => letter.close());
  listen(letter, 'close', () => {
    viewport.focus({ preventScroll: true });
    refreshView();
  });

  function updateVisitors() {
    let next = -1;
    let range = 3.55;
    world.visitors.forEach(({ position }, i) => {
      const dx = position.x - x, dz = position.z - z;
      const distance = Math.hypot(dx, dz);
      if (distance >= range || (-dx * Math.sin(yaw) - dz * Math.cos(yaw)) < .72 * distance) return;
      next = i;
      range = distance;
    });
    if (nearby === next) return;
    nearby = next;
    talk.hidden = nearby < 0;
    if (nearby >= 0) talk.querySelector('span').textContent = '读' + art.residents[nearby].name + '的信';
  }

  function jump(position) {
    const portrait = matchMedia('(orientation: portrait)').matches;
    const entry = portrait && position === world.spawn ? world.portraitSpawn : null;
    [x, z, yaw, pitch = .08] = entry || position;
    updateVisitors();
    refreshView();
  }

  function turn(horizontal, vertical = 0) {
    yaw = THREE.MathUtils.euclideanModulo(yaw + horizontal + Math.PI, Math.PI * 2) - Math.PI;
    pitch = clamp(pitch + vertical, -.66, .69);
    refreshView();
  }

  function move(forward, sideways, seconds) {
    const scale = seconds * 3.55 / Math.max(1, Math.hypot(forward, sideways));
    const nx = x + (Math.cos(yaw) * sideways - Math.sin(yaw) * forward) * scale;
    const nz = z - (Math.sin(yaw) * sideways + Math.cos(yaw) * forward) * scale;
    if (canWalk(nx, z, world)) x = nx;
    if (canWalk(x, nz, world)) z = nz;
  }

  function render(time) {
    frame = undefined;
    if (dead || document.hidden || letter.open) return;
    const seconds = previousTime ? clamp((time - previousTime) / 1000, 0, .053) : .016;
    previousTime = time;
    const input = new Set([...keys].map(key => KEY_MOVES[key]).concat([...pointers.values()]));
    const forward = Number(input.has('forward')) - Number(input.has('backward'));
    const sideways = Number(input.has('right')) - Number(input.has('left'));
    const pivot = Number(input.has('turn-left')) - Number(input.has('turn-right'));
    if (pivot) turn(pivot * seconds * 1.85);
    if (forward || sideways) {
      move(forward, sideways, seconds);
      needsDraw = true;
    }

    const sceneIsMoving = world.animate && !reducedMotion.matches;
    if (sceneIsMoving) idleTime += seconds;
    if (sceneIsMoving && idleTime >= 1 / 24) {
      waterTime += idleTime;
      idleTime = 0;
      world.animate(waterTime);
      for (const sprite of world.visitors) {
        const base = sprite.userData.ground;
        const phase = Math.sin(waterTime * 2.18 + sprite.position.x);
        sprite.position.y = base + (base > .12 ? .061 * phase : .012 * (phase + 1));
      }
      needsDraw = true;
    }
    if (needsDraw) {
      camera.position.set(x, 1.73, z);
      direction.set(-Math.sin(yaw) * Math.cos(pitch), Math.sin(pitch), -Math.cos(yaw) * Math.cos(pitch));
      camera.lookAt(direction.add(camera.position));
      updateVisitors();
      renderer.render(world.scene, camera);
      needsDraw = false;
    }
    if (input.size || sceneIsMoving) queueDraw();
    else previousTime = 0;
  }

  function measure() {
    const { width, height } = viewport.getBoundingClientRect();
    if (width < 1 || height < 1 || dead) return;
    camera.aspect = width / height;
    camera.fov = smallScreen.matches ? 65 : 53;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    refreshView();
  }

  const observer = new ResizeObserver(measure);
  observer.observe(viewport);
  listen(smallScreen, 'change', measure);
  listen(reducedMotion, 'change', refreshView);

  function clearControls() {
    keys.clear();
    pointers.clear();
    activeButtons.forEach(button => button.removeAttribute('data-pressed'));
    activeButtons.clear();
    viewDrag = undefined;
    previousTime = 0;
  }

  listen(window, 'blur', clearControls);
  listen(document, 'visibilitychange', () => {
    if (document.hidden) clearControls();
    else refreshView();
  });
  listen(view, 'focusout', event => { if (!view.contains(event.relatedTarget)) clearControls(); });
  listen(view, 'keydown', event => {
    if (letter.open) return;
    if (event.code === 'KeyE' && nearby >= 0 && !event.repeat && !event.metaKey && !event.ctrlKey && !event.altKey) {
      event.preventDefault();
      talk.click();
      return;
    }
    if (!KEY_MOVES[event.code] || event.metaKey || event.ctrlKey || event.altKey) return;
    if (event.target.closest('button, a') && event.target.closest('.district-panel')) return;
    event.preventDefault();
    keys.add(event.code);
    queueDraw();
  });
  listen(window, 'keyup', event => keys.delete(event.code));

  listen(canvas, 'pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    viewport.focus({ preventScroll: true });
    viewDrag = { id: event.pointerId, x: event.clientX, y: event.clientY };
    canvas.setPointerCapture(event.pointerId);
  });
  listen(canvas, 'pointermove', event => {
    if (viewDrag?.id !== event.pointerId) return;
    turn((viewDrag.x - event.clientX) * .0075, (event.clientY - viewDrag.y) * .0058);
    viewDrag.x = event.clientX;
    viewDrag.y = event.clientY;
  });
  for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) {
    listen(canvas, name, event => { if (viewDrag?.id === event.pointerId) viewDrag = undefined; });
  }

  for (const button of view.querySelectorAll('[data-move]')) {
    listen(button, 'pointerdown', event => {
      if (event.button !== 0) return;
      event.preventDefault();
      pointers.set(event.pointerId, button.dataset.move);
      activeButtons.set(event.pointerId, button);
      button.setAttribute('data-pressed', '');
      button.setPointerCapture(event.pointerId);
      queueDraw();
    });
    const release = event => {
      pointers.delete(event.pointerId);
      activeButtons.delete(event.pointerId);
      button.removeAttribute('data-pressed');
    };
    for (const name of ['pointerup', 'pointercancel', 'lostpointercapture']) listen(button, name, release);
    listen(button, 'click', event => {
      if (event.detail !== 0) return;
      const moveType = button.dataset.move;
      if (moveType === 'turn-left' || moveType === 'turn-right') turn(moveType === 'turn-left' ? .29 : -.29);
      else { move(moveType === 'forward' ? 1 : -1, 0, .13); refreshView(); }
    });
  }

  for (const button of view.querySelectorAll('[data-viewpoint]')) {
    listen(button, 'click', () => {
      const place = button.dataset.viewpoint;
      if (smallScreen.matches) setWide(true);
      if (place === 'start') jump(world.spawn);
      else jump(world.viewpoints[Number(place)]);
      viewport.focus({ preventScroll: true });
    });
  }

  listen(canvas, 'webglcontextlost', () => {
    destroy(false);
    onFallback();
  });

  function destroy(loseContext = true) {
    if (dead) return;
    dead = true;
    if (letter.open) letter.close();
    panel.inert = false;
    controls.abort();
    observer.disconnect();
    if (frame !== undefined) cancelAnimationFrame(frame);
    disposeTownScene(world.scene);
    renderer.dispose();
    if (loseContext) renderer.forceContextLoss();
  }

  setWide(smallScreen.matches);
  jump(world.spawn);
  measure();
  if (frame !== undefined) cancelAnimationFrame(frame);
  try {
    render(performance.now());
  } catch (error) {
    destroy();
    throw error;
  }
  view.dataset.render = '3d';
  return { destroy };
}
