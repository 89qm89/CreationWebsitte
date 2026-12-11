import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { createMachine } from './machine-model.js';

const HOME_ANGLE = -.29;
const FULL_TURN = Math.PI * 2;
const SHOWCASE_DURATION = 2050;
const TURN_TIME = 1380;
const clamp = THREE.MathUtils.clamp;
const smooth = (value) => value * value * (3 - 2 * value);
const lightPalettes = [
  { colors: ['#ffe0ab', '#93d9ff', '#a095ff', '#a5dffc'], levels: [2.55, 1.82, 2.04, 2.4, .86, .72] },
  { colors: ['#ffd2a4', '#b4b5f3', '#ffc48a', '#ffd1a0'], levels: [2.72, 1.37, 1.75, 3.2, .72, .63] },
  { colors: ['#ffd0a4', '#91b6ff', '#7299f9', '#f5c98c'], levels: [1.15, 1.80, 2.45, 5.2, .49, .45] },
].map(({ colors, levels }) => ({ colors: colors.map(color => new THREE.Color(color)), levels }));

function addLighting(scene, renderer) {
  const studio = new RoomEnvironment();
  const generator = new THREE.PMREMGenerator(renderer);
  scene.environment = generator.fromScene(studio, .042, .1, 100, { size: 128 }).texture;
  scene.environmentIntensity = .72;
  studio.dispose();
  generator.dispose();

  const hemisphere = new THREE.HemisphereLight('#dae6ff', '#332544', .86);
  scene.add(hemisphere);
  const lights = [[-4.2, 8.1, 5.6], [4.8, 5.1, -.3], [-2.6, 5.6, -4.8]].map(position => {
    const light = new THREE.DirectionalLight();
    light.position.set(...position);
    scene.add(light);
    return light;
  });
  const chamberLight = new THREE.PointLight('#a5dffc', 2.4, 2.9, 2);
  chamberLight.position.set(0, 3.35, .53);
  scene.add(chamberLight);

  const spotlights = [...lights, chamberLight];
  return (time) => {
    const first = Math.min(Math.floor(time), lightPalettes.length - 2);
    const from = lightPalettes[first];
    const to = lightPalettes[first + 1];
    const progress = time - first;
    const level = index => THREE.MathUtils.lerp(from.levels[index], to.levels[index], progress);
    spotlights.forEach((light, index) => {
      light.color.lerpColors(from.colors[index], to.colors[index], progress);
      light.intensity = level(index);
    });
    hemisphere.intensity = level(4);
    scene.environmentIntensity = level(5);
  };
}

function addChamberGlow(model) {
  const geometry = new THREE.BufferGeometry();
  const positions = [];
  for (let i = 0; i < 27; i++) {
    const ring = .50 + .49 * (i % 7) / 6;
    positions.push(Math.cos(i * 2.399) * ring, 2.53 + (i * .271 % 1) * 1.66, Math.sin(i * 2.399) * ring);
  }
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: { scale: { value: 13 }, flare: { value: .21 } },
    vertexShader: `uniform float scale;
      void main() {
        vec4 positionInView = modelViewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * positionInView;
        gl_PointSize = scale * 9.0 / -positionInView.z;
      }`,
    fragmentShader: `uniform float flare;
      void main() {
        float radius = length(gl_PointCoord * 2.0 - 1.0);
        float glow = (1.0 - smoothstep(0.0, 1.0, radius));
        gl_FragColor = vec4(1.0, .88, .59, glow * glow * flare);
      }`,
  });
  const glow = new THREE.Points(geometry, material);
  model.add(glow);
  return material.uniforms;
}

function addShadow(scene) {
  const material = new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    vertexShader: `varying vec2 point;
      void main() { point = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 point;
      void main() {
        float distanceFromCenter = length(point * 2.0 - 1.0);
        float alpha = (1.0 - smoothstep(.28, 1.0, distanceFromCenter)) * .82;
        gl_FragColor = vec4(.032, .021, .085, alpha);
      }`,
  });
  const shadow = new THREE.Mesh(new THREE.PlaneGeometry(5.25, 4.55), material);
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(.12, .004, .05);
  scene.add(shadow);
}

export function mountMachine(stage, lightingTime) {
  const canvas = stage.querySelector('.machine-canvas');
  const surface = stage.querySelector('.machine-view');
  const button = stage.querySelector('.machine-turn');
  const resetButton = stage.querySelector('.machine-reset');
  const showcaseButton = stage.querySelector('.machine-showcase');
  const bearing = stage.querySelector('.machine-bearing');
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  if (!canvas || !surface || !button || !resetButton || !showcaseButton || !bearing) return null;

  const context = canvas.getContext('webgl2', { alpha: true, antialias: true, powerPreference: 'low-power' });
  if (!context) return null;
  const renderer = new THREE.WebGLRenderer({ canvas, context, alpha: true, antialias: true });
  renderer.setClearColor(0x000000, 0);
  renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 1.65));
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = .98;

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(29, 1, .1, 50);
  camera.position.set(0, 3.4, 12.65);
  camera.lookAt(0, 2.59, 0);
  const applyLighting = addLighting(scene, renderer);
  applyLighting(lightingTime);
  addShadow(scene);

  const { model, capsules, handle, prize, crystal } = createMachine();
  const glow = addChamberGlow(model);
  let glowAtRest = .21 + .29 * lightingTime / 2;
  glow.flare.value = glowAtRest;
  model.rotation.y = HOME_ANGLE;
  scene.add(model);

  let pitchTarget = 0;
  let manualYaw = 0;
  let yawTarget = HOME_ANGLE;
  let frame;
  let turnStart = null;
  let showcase = null;
  let shownBearing = -1;
  let inView = true;
  let contextLost = false;
  let drag;
  let lastDragEnded = -Infinity;

  function normalizeHeading() {
    const loops = Math.round(manualYaw / FULL_TURN) * FULL_TURN;
    manualYaw -= loops;
    yawTarget -= loops;
    model.rotation.y -= loops;
  }

  function render(time) {
    frame = null;
    const responsiveness = motion.matches ? 1 : .22;
    const yaw = model.rotation.y;
    const pitch = model.rotation.x;
    if (showcase) {
      const progress = clamp((time - showcase.start) / SHOWCASE_DURATION, 0, 1);
      manualYaw = showcase.heading + smooth(progress) * FULL_TURN;
      yawTarget = HOME_ANGLE + manualYaw;
      model.rotation.y = yawTarget;
      if (progress === 1) {
        showcase = null;
        showcaseButton.setAttribute('aria-pressed', 'false');
        normalizeHeading();
      }
    } else {
      model.rotation.y += (yawTarget - yaw) * responsiveness;
    }
    model.rotation.x += (pitchTarget - pitch) * responsiveness;
    const heading = Math.round(THREE.MathUtils.euclideanModulo((model.rotation.y - HOME_ANGLE) * 180 / Math.PI, 360)) % 360;
    if (heading !== shownBearing) {
      bearing.textContent = `${String(heading).padStart(3, '0')}°`;
      shownBearing = heading;
    }
    let playing = turnStart !== null;
    if (playing) {
      const progress = clamp((time - turnStart) / TURN_TIME, 0, 1);
      const energy = Math.sin(progress * Math.PI);
      model.rotation.z = Math.sin(progress * 30) * .018 * energy;
      handle.rotation.z = -smooth(progress) * Math.PI * 2;
      crystal.rotation.y = progress * Math.PI;
      glow.flare.value = glowAtRest + energy * .62;
      capsules.forEach(({ mesh, origin, rotation }, index) => {
        const phase = progress * Math.PI * 6 + index * 1.12;
        mesh.position.set(
          origin.x * (1 - energy * .17) + Math.sin(phase) * energy * .13,
          origin.y + (.5 + .5 * Math.sin(phase)) * energy * .35,
          origin.z * (1 - energy * .17) + Math.cos(phase) * energy * .12,
        );
        mesh.rotation.set(rotation.x + energy * phase * .4, rotation.y + energy, rotation.z + energy * .9);
      });

      const drop = clamp((progress - .62) / .38, 0, 1);
      prize.visible = drop > 0;
      prize.position.set(.35 * drop, .86 - .50 * drop + Math.sin(drop * Math.PI) * .54, 1.36 + .56 * drop);
      prize.rotation.set(drop * 6, .32, drop * -4.5);
      if (progress === 1) {
        turnStart = null;
        playing = false;
      }
    }

    renderer.render(scene, camera);
    if (playing || showcase || Math.abs(yawTarget - model.rotation.y) > .001 || Math.abs(pitchTarget - pitch) > .001) requestFrame();
  }

  function requestFrame() {
    if (!contextLost && inView && !document.hidden && frame == null) frame = requestAnimationFrame(render);
  }

  function resize() {
    const { width, height } = surface.getBoundingClientRect();
    if (width < 1 || height < 1 || contextLost) return;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    glow.scale.value = 12 * renderer.getPixelRatio();
    requestFrame();
  }

  function stopShowcase() {
    if (!showcase) return;
    showcase = null;
    showcaseButton.setAttribute('aria-pressed', 'false');
    normalizeHeading();
  }

  function faceFront() {
    stopShowcase();
    model.rotation.y = HOME_ANGLE + THREE.MathUtils.euclideanModulo(model.rotation.y - HOME_ANGLE + Math.PI, FULL_TURN) - Math.PI;
    manualYaw = 0;
    yawTarget = HOME_ANGLE;
    pitchTarget = 0;
    requestFrame();
  }

  new ResizeObserver(resize).observe(surface);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    requestFrame();
  }, { rootMargin: '80px' }).observe(stage);
  document.addEventListener('visibilitychange', requestFrame);
  motion.addEventListener('change', faceFront);

  canvas.addEventListener('webglcontextlost', () => {
    contextLost = true;
    if (frame != null) cancelAnimationFrame(frame);
    stage.classList.remove('machine-3d');
  });

  button.addEventListener('pointerdown', event => {
    if (contextLost || !event.isPrimary || event.button !== 0 || button.disabled) return;
    stopShowcase();
    drag = { pointerId: event.pointerId, originX: event.clientX, x: event.clientX, moved: false };
  });

  button.addEventListener('pointermove', event => {
    if (contextLost || showcase || !event.isPrimary || button.disabled) return;
    if (drag?.pointerId === event.pointerId) {
      const difference = event.clientX - drag.originX;
      if (!drag.moved) {
        if (Math.abs(difference) < 8) return;
        drag.moved = true;
        button.setPointerCapture(event.pointerId);
        stage.classList.add('machine-dragging');
      }
      manualYaw += (event.clientX - drag.x) * .018;
      drag.x = event.clientX;
      yawTarget = HOME_ANGLE + manualYaw;
    } else if (event.pointerType === 'mouse' && !motion.matches) {
      const box = surface.getBoundingClientRect();
      yawTarget = HOME_ANGLE + manualYaw + clamp((event.clientX - box.left) / box.width - .5, -.5, .5) * .43;
      pitchTarget = clamp((event.clientY - box.top) / box.height - .5, -.5, .5) * .17;
    }
    requestFrame();
  });

  function endDrag(event) {
    if (drag?.pointerId !== event.pointerId) return;
    if (drag.moved) {
      lastDragEnded = performance.now();
      normalizeHeading();
    }
    drag = undefined;
    stage.classList.remove('machine-dragging');
  }

  button.addEventListener('pointerup', endDrag);
  button.addEventListener('pointercancel', endDrag);
  button.addEventListener('lostpointercapture', endDrag);
  button.addEventListener('pointerleave', event => {
    if (drag?.moved || showcase) return;
    endDrag(event);
    yawTarget = HOME_ANGLE + manualYaw;
    pitchTarget = 0;
    requestFrame();
  });
  button.addEventListener('click', event => {
    if (event.detail > 0 && performance.now() - lastDragEnded < 160) event.stopPropagation();
  });

  resetButton.addEventListener('click', faceFront);
  showcaseButton.addEventListener('click', () => {
    if (contextLost || turnStart !== null) return;
    if (showcase) { stopShowcase(); requestFrame(); return; }
    const heading = model.rotation.y - HOME_ANGLE;
    pitchTarget = 0;
    showcase = { start: performance.now(), heading };
    showcaseButton.setAttribute('aria-pressed', 'true');
    requestFrame();
  });
  resetButton.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return;
    event.preventDefault();
    stopShowcase();
    manualYaw += event.key === 'ArrowLeft' ? -.35 : .35;
    yawTarget = HOME_ANGLE + manualYaw;
    normalizeHeading();
    requestFrame();
  });

  resize();
  render(performance.now());
  stage.classList.add('machine-3d');
  return {
    setLighting(time) {
      applyLighting(time);
      glowAtRest = .21 + .29 * time / 2;
      if (turnStart === null) glow.flare.value = glowAtRest;
      requestFrame();
    },
    turn() {
      faceFront();
      if (motion.matches || contextLost) return;
      turnStart = performance.now();
      requestFrame();
    },
    finish() {
      turnStart = null;
      model.rotation.z = 0;
      handle.rotation.z = 0;
      prize.visible = false;
      glow.flare.value = glowAtRest;
      capsules.forEach(({ mesh, origin, rotation }) => {
        mesh.position.copy(origin);
        mesh.rotation.copy(rotation);
      });
      requestFrame();
    },
  };
}

export function setupTownPerspective(hero) {
  const motion = matchMedia('(prefers-reduced-motion: reduce)');
  const reset = () => {
    hero.style.removeProperty('--scene-x');
    hero.style.removeProperty('--scene-y');
  };
  hero.addEventListener('pointermove', event => {
    if (motion.matches || event.pointerType !== 'mouse') return;
    const bounds = hero.getBoundingClientRect();
    hero.style.setProperty('--scene-x', `${(.5 - (event.clientX - bounds.left) / bounds.width) * 19}px`);
    hero.style.setProperty('--scene-y', `${(.5 - (event.clientY - bounds.top) / bounds.height) * 14}px`);
  }, { passive: true });
  hero.addEventListener('pointerleave', reset);
  motion.addEventListener('change', reset);
}
