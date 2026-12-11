import * as THREE from 'three';
import { material, stoneMaterial, windowArch } from './district-geometry.js';

const PI = Math.PI;
const TAU = PI * 2;
const domeGeometry = new THREE.SphereGeometry(1, 28, 12, 0, TAU, 0, PI / 2);
const halfRing = new THREE.TorusGeometry(1, .055, 5, 24, PI);
const floorRing = new THREE.TorusGeometry(1, .016, 5, 72);
const lampBody = new THREE.SphereGeometry(1, 12, 8);
const leafGeometry = new THREE.SphereGeometry(1, 9, 6);
const unitY = new THREE.Vector3(0, 1, 0);
const roofBandGeometry = new THREE.BoxGeometry();

export function paving(b, p, random, [left, right, rear, front], width = .86, height = .53, y = .032) {
  const rows = Math.ceil((front - rear) / height);
  const columns = Math.ceil((right - left) / width);
  const depth = (front - rear) / rows;
  const span = (right - left) / columns;
  b.box(p.foundation, (left + right) / 2, y - .077, (rear + front) / 2, right - left, .09, front - rear, 0, false);
  for (let row = 0; row < rows; row++) {
    const shift = row % 2 === 0 ? 0 : span / 2;
    const z = rear + (row + .5) * depth;
    for (let col = 0; col <= columns; col++) {
      const from = Math.max(left, left + col * span - shift);
      const to = Math.min(right, left + (col + 1) * span - shift);
      if (to - from < .1) continue;
      const surface = p.paving[Math.floor(random() * p.paving.length)];
      b.box(surface, (from + to) / 2, y + random() * .012, z, to - from - .012, .066, depth - .011, 0, false);
    }
  }
}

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

export function shutteredFacade(b, p, map, { x, z, width, depth, height, yaw = 0, wall = '#cfaa94', roof = p.roof, balcony = false }) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const front = depth / 2;
  const wallMaterial = stoneMaterial(wall, map);
  const at = (along, normal) => [x + c * along + s * normal, z - s * along + c * normal];
  const inset = (along, y, normal, w, h, d, surface) => {
    const [px, pz] = at(along, normal);
    b.box(surface, px, y, pz, w, h, d, yaw);
  };
  inset(0, height / 2, 0, width, height, depth, wallMaterial);
  inset(0, .23, 0, width + .20, .44, depth + .19, p.foundation);
  const floors = Math.round(height / 1.9);
  const floor = height / floors;
  const windows = Math.max(2, Math.round(width / 1.45));
  for (let row = 0; row <= floors; row++) {
    const y = row * floor;
    inset(0, y + .17, front + .021, width + .11, .097, .126, p.trim);
    if (row === floors) continue;
    for (const sign of [-1, 1]) for (let block = 0; block < 5; block++) {
      inset(sign * (width / 2 - .12), y + .33 + (block + .5) * (floor - .3) / 5, front + .027,
        block % 2 ? .19 : .34, (floor - .3) / 5 - .008, .093, p.trim);
    }
    for (let slot = 0; slot < windows; slot++) {
      const offset = width * ((slot + .5) / windows - .5) * .84;
      const [px, pz] = at(offset, front + .068);
      windowArch(b, p, px, y + floor * .60, pz, .64, floor * .56, yaw, row === 0 || slot % 3 === 0 ? p.warm : p.glass);
      for (const side of [-1, 1]) {
        inset(offset + side * .409, y + floor * .60, front + .077, .133, floor * .53, .09, p.door);
      }
      if (balcony && row === 1) {
        const bottom = y + .42;
        inset(offset, bottom, front + .263, .99, .13, .49, p.trim);
        inset(offset, bottom + .37, front + .50, .96, .055, .047, p.iron);
        for (let rod = -2; rod <= 2; rod++) inset(offset + rod * .19, bottom + .21, front + .50, .028, .33, .030, p.iron);
        inset(offset, bottom + .11, front + .36, .65, .12, .19, p.wood);
        for (let seed = -2; seed <= 2; seed++) {
          const [lx, lz] = at(offset + seed * .12, front + .43);
          b.ball(p.leaves[(seed + 3) % 3], lx, bottom + .25, lz, .11, .10, .09, false);
          if (seed % 2 === 0) b.sphere(p.flowers[(seed + 3) % 3], lx, bottom + .33, lz, .054, .056, .054, false);
        }
      }
    }
  }
  inset(0, height - .06, 0, width + .48, .24, depth + .47, p.trim);
  inset(0, height + .10, 0, width + .57, .077, depth + .60, p.foundation);
  const ridge = width * .31;
  b.roof(roof, x, height + .13, z, width + .45, ridge, depth + .53, yaw);
  inset(0, height + ridge + .14, 0, .125, .123, depth + .64, p.ridge);
  for (const sign of [-1, 1]) {
    const pitch = Math.atan2(ridge, (width + .45) / 2);
    const turn = new THREE.Euler(0, yaw, -sign * pitch, 'YXZ').toArray();
    for (let index = 0; index <= Math.ceil(depth / .35); index++) {
      const [rx, rz] = at(sign * (width + .45) / 4, -depth / 2 + index * .35);
      b.shape(roofBandGeometry, p.ridge, [rx, height + ridge / 2 + .16, rz], [Math.hypot((width + .45) / 2, ridge), .045, .058], turn, false);
    }
  }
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
      void main() { vec4 view = modelViewMatrix * vec4(position, 1.0); gl_PointSize = clamp(size * extent / -view.z, 2.0, 82.0); gl_Position = projectionMatrix * view; }`,
    fragmentShader: `uniform vec3 color;
      void main() { float distance = length(gl_PointCoord - 0.5) * 2.0; float fade = pow(max(0.0, 1.0 - distance), 2.8);
        gl_FragColor = vec4(color, fade * 0.63);
        #include <colorspace_fragment>
      }`,
  }));
  glow.renderOrder = 4;
  scene.add(glow);
}

export function leafSpray(b, p, random, x, y, z, size = 1, count = 10) {
  const stem = new THREE.Vector3();
  const direction = new THREE.Vector3();
  const quaternion = new THREE.Quaternion();
  const angles = new THREE.Euler();
  for (let i = 0; i < count; i++) {
    const angle = i * 2.399 + random() * .25;
    const reach = (.28 + random() * .36) * size;
    const dx = Math.cos(angle) * reach, dz = Math.sin(angle) * reach;
    const height = (.20 + random() * .65) * size;
    stem.set(x + dx * .56, y + height * .58, z + dz * .56);
    b.beam(p.leaves[i % p.leaves.length], [x, y, z], stem.toArray(), .012 * size, false);
    direction.set(dx, height * .32, dz).normalize();
    angles.setFromQuaternion(quaternion.setFromUnitVectors(unitY, direction));
    b.shape(leafGeometry, p.leaves[(i + 1) % p.leaves.length], [stem.x + dx * .21, stem.y + height * .08, stem.z + dz * .21],
      [.091 * size, reach * .44, .043 * size], angles.toArray(), false);
  }
}

export function climbingGarden(b, p, random, x, y, z, length, alongX = true) {
  const offset = .9 * random();
  const point = t => [x + (alongX ? t : Math.sin(t * 1.7 + offset) * .19), y - t * .16 + Math.sin(t * 2.9) * .21,
    z + (alongX ? Math.cos(t * 1.7 + offset) * .19 : t)];
  for (let t = 0; t < length; t += .20) {
    const [px, py, pz] = point(t);
    b.beam(p.leaves[1], [px, py, pz], point(t + .21), .017, false);
    b.ball(p.leaves[Math.floor(random() * p.leaves.length)], px, py, pz, .14, .095, .13, false);
    if (random() > .66) b.sphere(p.flowers[Math.floor(random() * p.flowers.length)], px, py - .086, pz + .060, .079, .094, .086, false);
  }
}

export function sign(scene, p, text, x, y, z, w, h, yaw = 0) {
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
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map, color: '#ffffff', roughness: .64, emissive: p.warm.color, emissiveIntensity: .10 }));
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
