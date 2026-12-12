import * as THREE from 'three';
import { foliage, panelGeometry } from './district-geometry.js';

const PI = Math.PI;
const TAU = PI * 2;
const domeGeometry = new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, PI / 2);
const halfRing = new THREE.TorusGeometry(1, .055, 5, 24, PI);
const floorRing = new THREE.TorusGeometry(1, .016, 5, 72);
const lampBody = new THREE.SphereGeometry(1, 12, 8);

export function colonnade(b, p, { x, z, bays, spacing = 2.5, post = 2, radius = 1.04, yaw = 0, solid = false }) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (along, depth = 0) => [x + c * along + s * depth, z - s * along + c * depth];
  const length = bays * spacing;
  const cornice = post + radius + .28;
  const inset = (along, y, depth, w, h, d, surface) => {
    const [px, pz] = at(along, depth);
    b.box(surface, px, y, pz, w, h, d, yaw);
  };
  inset(0, cornice, 0, length + .65, .27, .59, p.wall);
  inset(0, cornice + .16, 0, length + .75, .085, .68, p.trim);
  inset(0, cornice - .14, 0, length + .51, .074, .62, p.gold);
  for (let i = 0; i <= bays; i++) {
    const along = i * spacing - length / 2;
    const [px, pz] = at(along);
    b.box(p.foundation, px, .12, pz, .52, .24, .51, yaw);
    b.cylinder(p.trim, px, .285, pz, .245, .16);
    b.cylinder(p.wall, px, post / 2 + .15, pz, .17, post - .26);
    b.cylinder(p.trim, px, post - .16, pz, .23, .16);
    b.box(p.trim, px, post - .025, pz, .49, .15, .49, yaw);
    inset(along, post + radius / 2, 0, .36, radius + .25, .416, p.wall);
    for (const depth of [-.23, .23]) inset(along, cornice + .39, depth, .62, .39, .10, p.foundation);
    if (i === bays) continue;
    const center = along + spacing / 2;
    const [ax, az] = at(center);
    b.shape(halfRing, p.trim, [ax, post, az], [spacing * .49, radius, 6], [0, yaw]);
    const [kx, kz] = at(center, .34);
    b.box(p.gold, kx, post + radius, kz, .19, .28, .17, yaw);
    if (solid) inset(center, post / 2, -.075, spacing - .26, post, .12, p.wall);
  }
}

export function cupola(b, p, x, z, base, r, height) {
  b.cylinder(p.foundation, x, base, z, r * 1.10, .22);
  b.cylinder(p.trim, x, base + .20, z, r * 1.09, .14);
  b.shape(domeGeometry, p.roof, [x, base + .24, z], [r, height, r]);
  for (let rib = 0; rib < 12; rib++) {
    const phi = rib * TAU / 12;
    const point = theta => [x + Math.cos(theta) * r * Math.cos(phi),
      base + .25 + height * Math.sin(theta), z + Math.cos(theta) * r * Math.sin(phi)];
    for (let j = 0; j < 7; j++) b.beam(p.ridge, point(j * PI / 14), point((j + 1) * PI / 14), r * .022, false);
  }
  b.cylinder(p.gold, x, base + height + .48, z, r * .039, .51);
  b.sphere(p.gold, x, base + height + .70, z, r * .095, r * .12, r * .095);
  b.cone(p.gold, x, base + height + .99, z, r * .048, .42);
}

export function medallion(b, p, x, z, radius, y = .087) {
  for (const [fraction, band] of [[1, p.gold], [.91, p.ridge], [.36, p.ridge]]) {
    b.shape(floorRing, band, [x, y, z], [radius * fraction, radius * fraction, .27], [-PI / 2], false);
  }
  for (let i = 0; i < 16; i++) {
    const angle = i * TAU / 16;
    const length = i % 4 === 0 ? .86 : (i % 2 === 0 ? .62 : .15);
    const radial = i % 2 === 0 ? length * .50 : .975;
    b.box(i % 2 === 0 ? p.ridge : p.gold, x + Math.sin(angle) * radius * radial, y,
      z + Math.cos(angle) * radius * radial, .043, .012, radius * length, angle, false);
    if (i % 4 === 0) b.box(p.gold, x + Math.sin(angle) * radius * .93, y + .006,
      z + Math.cos(angle) * radius * .93, .115, .014, .115, angle + PI / 4, false);
  }
  b.cylinder(p.gold, x, y, z, .13, .015);
}

export function lantern(b, p, glows, x, y, z, size = 1) {
  b.cylinder(p.iron, x, y + .30 * size, z, .052 * size, .12 * size, true);
  b.cylinder(p.gold, x, y + .215 * size, z, .19 * size, .066 * size, true);
  b.shape(lampBody, p.warm, [x, y, z], [.193 * size, .224 * size, .193 * size], [], false);
  for (let rib = 0; rib < 6; rib++) {
    const a = rib * TAU / 6;
    const start = [x + Math.sin(a) * .135 * size, y + .183 * size, z + Math.cos(a) * .135 * size];
    const mid = [x + Math.sin(a) * .194 * size, y, z + Math.cos(a) * .194 * size];
    const end = [start[0], y - .182 * size, start[2]];
    b.beam(p.gold, start, mid, .011 * size, false);
    b.beam(p.gold, mid, end, .011 * size, false);
  }
  b.cylinder(p.gold, x, y - .205 * size, z, .14 * size, .061 * size, true);
  b.cylinder(p.gold, x, y - .299 * size, z, .022 * size, .17 * size, true);
  if (glows) glows.push([x, y, z, size]);
}

export function glowLights(scene, lights, size) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(lights.flatMap(([x, y, z]) => [x, y, z]), 3));
  geometry.setAttribute('size', new THREE.Float32BufferAttribute(lights.map(([, , , scale]) => scale), 1));
  const glow = new THREE.Points(geometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { extent: { value: size }, color: { value: new THREE.Color('#ffb65b') } },
    vertexShader: `attribute float size; uniform float extent;
      void main() { vec4 view = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(size * extent / -view.z, 2.0, 168.0); view.z += size * .23; gl_Position = projectionMatrix * view; }`,
    fragmentShader: `uniform vec3 color;
      void main() { float distance = length(gl_PointCoord - 0.5) * 2.0; float fade = pow(max(0.0, 1.0 - distance), 2.8);
        gl_FragColor = vec4(color, fade * 0.63);
        #include <colorspace_fragment>
      }`,
  }));
  glow.renderOrder = 4;
  scene.add(glow);
}

export function leafSpray(b, p, random, x, y, z, size = 1) {
  foliage(b, p.fern, x, y + size * .66, z, size * 1.57, size * 1.52, random() * PI);
}

export function climbingGarden(b, p, random, x, y, z, length, alongX = true) {
  const size = Math.min(length, 2.57);
  const count = Math.ceil(length / size);
  for (let i = 0; i < count; i++) {
    const dist = (i + .5) * length / count;
    const depth = .24 + random() * .13;
    const h = size * (.47 + random() * .38);
    b.shape(panelGeometry, p.vine, [x + (alongX ? dist : depth), y - h * .31, z + (alongX ? depth : dist)],
      [size * 1.24, h, 1], [.06, alongX ? 0 : PI / 2, random() * .32 - .16, 'YXZ'], false);
  }
}

export function sign(scene, p, text, x, y, z, w, h, yaw = 0) {
  // Signs are decorative. The model and its walking routes can also be built without a DOM.
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = Math.round(h / w * 512);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#213c49';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.strokeStyle = '#cca670';
  ctx.lineWidth = 3;
  ctx.strokeRect(13, 11, canvas.width - 26, canvas.height - 22);
  ctx.strokeStyle = '#826d54';
  ctx.lineWidth = 1;
  ctx.strokeRect(20, 17, canvas.width - 40, canvas.height - 34);
  ctx.fillStyle = '#f6e0b6';
  ctx.font = `600 ${Math.round(canvas.height * .51)}px 'Noto Serif CJK SC', 'Songti SC', serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(text, canvas.width / 2, canvas.height / 2, canvas.width * .83);
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map, toneMapped: false }));
  mesh.position.set(x, y, z);
  mesh.rotation.y = yaw;
  scene.add(mesh);
}

export function warmPool(scene, x, z, radius, strength) {
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(radius * 2, radius * 2), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { strength: { value: strength } },
    vertexShader: `varying vec2 vPool;
      void main() { vPool = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
    fragmentShader: `varying vec2 vPool; uniform float strength;
      void main() { float halo = max(0.0, 1.0 - length(vPool * 2.0 - 1.0));
        gl_FragColor = vec4(0.93, 0.55, 0.23, halo * halo * strength); }`,
  }));
  surface.rotation.x = -PI / 2;
  surface.position.set(x, .104, z);
  scene.add(surface);
}
