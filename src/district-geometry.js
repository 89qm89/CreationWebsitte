import * as THREE from 'three';

const halfPi = Math.PI / 2;
const vectors = (...coordinates) => coordinates.map(([x, y]) => new THREE.Vector2(x, y));

export function artTexture(image, repeat = false) {
  const map = new THREE.Texture(image);
  if (repeat) map.wrapS = map.wrapT = THREE.RepeatWrapping;
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  map.needsUpdate = true;
  return map;
}

function stoneCoordinates(shader) {
  shader.vertexShader = shader.vertexShader.replace('#include <common>', `#include <common>
    varying vec3 vStonePosition;
    varying vec3 vStoneNormal;`).replace('#include <begin_vertex>', `#include <begin_vertex>
    vec4 stonePoint = vec4(position, 1.0);
    vec3 stoneNormal = normal;
    #ifdef USE_INSTANCING
      stonePoint = instanceMatrix * stonePoint;
      mat3 frame = mat3(instanceMatrix);
      stoneNormal = frame * (stoneNormal / vec3(dot(frame[0], frame[0]), dot(frame[1], frame[1]), dot(frame[2], frame[2])));
    #endif
    vStonePosition = (modelMatrix * stonePoint).xyz;
    vStoneNormal = mat3(modelMatrix) * stoneNormal;`);
  shader.fragmentShader = shader.fragmentShader.replace('#include <common>', `#include <common>
    varying vec3 vStonePosition;
    varying vec3 vStoneNormal;`).replace('#include <map_fragment>', `
    vec3 weights = pow(abs(normalize(vStoneNormal)), vec3(4.0));
    weights /= max(dot(weights, vec3(1.0)), 0.0001);
    vec3 stone = vStonePosition * 0.41;
    vec3 grain = weights.x * texture2D(map, stone.zy).rgb
      + weights.y * texture2D(map, stone.xz).rgb
      + weights.z * texture2D(map, stone.xy).rgb;
    diffuseColor.rgb *= mix(vec3(.37), grain, .94) * vec3(1.34, 1.63, 2.05);`);
}

export function stoneMaterial(color, map, options) {
  const surface = material(color, options);
  if (map) {
    surface.map = map;
    surface.onBeforeCompile = stoneCoordinates;
  }
  return surface;
}

const boxGeometry = new THREE.BoxGeometry();
export const panelGeometry = new THREE.PlaneGeometry();
const roundGeometry = new THREE.SphereGeometry(1, 12, 8);
const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 14);
const pillarGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
const coneGeometry = new THREE.ConeGeometry(1, 1, 16);
const bough = new THREE.PlaneGeometry(1, 1, 6, 4);
const points = bough.attributes.position;
for (let i = 0; i < points.count; i++) {
  const u = points.getX(i), v = points.getY(i);
  points.setZ(i, .085 - u * u * .56 - v * v * .21);
}

function archedShape() {
  const shape = new THREE.Shape();
  shape.moveTo(-.5, -.5);
  shape.lineTo(.5, -.5);
  shape.lineTo(.5, .15);
  shape.absarc(0, .15, .5, 0, Math.PI, false);
  shape.closePath();
  return new THREE.ShapeGeometry(shape);
}

const archGeometry = archedShape();
const archTrim = new THREE.TorusGeometry(.5, .055, 5, 14, Math.PI);
archTrim.translate(0, .15, 0);

export function seededRandom(seed) {
  return () => {
    seed = Math.imul(1664525, seed) + 1013904223 | 0;
    return (seed >>> 0) / 4294967296;
  };
}

export function material(color, options = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness: .79, ...options });
}

export function createBuilder(scene) {
  const layers = new Map();
  const obstacles = [];
  const transform = new THREE.Object3D();
  const axis = new THREE.Vector3(0, 1, 0);
  const delta = new THREE.Vector3();

  function add(geometry, surface, matrix, shadows = true) {
    const key = `${geometry.id}:${surface.id}:${shadows}`;
    if (!layers.has(key)) layers.set(key, { geometry, surface, shadows, matrices: [] });
    layers.get(key).matrices.push(matrix.clone());
  }

  function shape(geometry, surface, position, size, angles = [], shadows = true) {
    transform.position.set(...position);
    transform.scale.set(...size);
    transform.rotation.set(angles[0] || 0, angles[1] || 0, angles[2] || 0, angles[3] || 'XYZ');
    transform.updateMatrix();
    add(geometry, surface, transform.matrix, shadows);
  }

  function beam(surface, a, b, radius, shadows = true) {
    delta.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]);
    const length = delta.length();
    if (length < .001) return;
    transform.position.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
    transform.quaternion.setFromUnitVectors(axis, delta.divideScalar(length));
    transform.scale.set(radius, length, radius);
    transform.updateMatrix();
    add(cylinderGeometry, surface, transform.matrix, shadows);
  }

  return {
    shape, beam, obstacles,
    block(x, z, width, depth, yaw = 0) {
      const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
      const dx = (width * c + depth * s) / 2;
      const dz = (width * s + depth * c) / 2;
      obstacles.push({ minX: x-dx, maxX: x+dx, minZ: z-dz, maxZ: z+dz });
    },
    box: (mat, x, y, z, w, h, d, yaw = 0, shadow = true) => shape(boxGeometry, mat, [x, y, z], [w, h, d], [0, yaw], shadow),
    sphere: (mat, x, y, z, w, h, d, shadow = true) => shape(roundGeometry, mat, [x, y, z], [w, h, d], [], shadow),
    cylinder: (mat, x, y, z, r, h, eight = false, angles = []) => shape(eight ? pillarGeometry : cylinderGeometry, mat, [x, y, z], [r, h, r], angles),
    cone: (mat, x, y, z, r, h, angles = []) => shape(coneGeometry, mat, [x, y, z], [r, h, r], angles),
    disk: (mat, x, y, z, r, depth) => shape(cylinderGeometry, mat, [x, y, z], [r, depth, r], [halfPi]),
    pane: (mat, x, y, z, w, h, yaw = 0) => shape(archGeometry, mat, [x, y, z], [w, h, 1], [0, yaw], false),
    arch: (mat, x, y, z, w, h, yaw = 0) => shape(archTrim, mat, [x, y, z], [w, h, w], [0, yaw]),
    finish() {
      for (const { geometry, surface, shadows, matrices } of layers.values()) {
        const mesh = new THREE.InstancedMesh(geometry, surface, matrices.length);
        matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
        mesh.castShadow = shadows && !surface.transparent;
        mesh.receiveShadow = !surface.transparent;
        scene.add(mesh);
      }
      layers.clear();
    },
  };
}

export function windowArch(b, palette, x, y, z, w, h, yaw = 0, glass = palette.glass) {
  const side = Math.cos(yaw);
  const turn = Math.sin(yaw);
  b.pane(palette.trim, x, y, z, w * 1.16, h * 1.11, yaw);
  b.pane(glass, x + turn * .025, y, z + side * .025, w, h, yaw);
  b.pane(palette.shine, x + turn * .027, y + h * .08, z + side * .027, w * .68, h * .72, yaw);
  b.box(palette.trim, x + turn * .044, y - h * .015, z + side * .044, w * .92, .048, .037, yaw, false);
  b.box(palette.trim, x + turn * .052, y + h * .03, z + side * .052, .047, h, .049, yaw, false);
  b.box(palette.trim, x + turn * .03, y - h * .51, z + side * .03, w * 1.23, .12, .21, yaw);
}

// Curved, intersecting leaf clusters hold their volume from above and from the side.
export function foliage(b, mat, x, y, z, width, height, angle = 0, layers = 3) {
  for (let i = 0; i < layers; i++) {
    b.shape(bough, mat, [x, y, z], [width, height, width * .7],
      [i % 2 ? -.18 : .1, angle + i * Math.PI / layers, 0, 'YXZ'], false);
  }
}

export function contact(b, p, x, y, z, width, depth) {
  b.shape(panelGeometry, p.contact, [x, y, z], [width, depth, 1], [-halfPi], false);
}

export function tree(b, p, random, x, z, size = 1, flowering = false, y = 0) {
  b.block(x, z, size * .27, size * .27);
  const branch = (a, c, r) => b.beam(p.darkWood, a, c, r * size);
  const fork = [x + size * .08, y + size * 1.55, z - .12 * size];
  contact(b, p, x, y + .08, z, 3 * size, 2.46 * size);
  branch([x, y - .19, z], fork, .137);
  for (let i = 0; i < 6; i++) {
    const angle = i * 2.4;
    const reach = size * (i === 5 ? .14 : .62 + random() * .43);
    const px = x + Math.sin(angle) * reach, pz = z + Math.cos(angle) * reach;
    const py = y + size * (2.25 + i * .235 + .29 * random());
    const joint = [(fork[0] + px) / 2, py - size * .51, (fork[2] + pz) / 2];
    branch(fork, joint, .069);
    branch(joint, [px, py, pz], .036);
    foliage(b, p.canopy, px, py + .34 * size, pz, size * 2.85, size * 2.25, angle, 2);
    if (flowering && i < 2) foliage(b, p.vine, px, py - .34 * size, pz, size * 1.86, size * .94, angle, 2);
  }
  foliage(b, p.fern, x, y + size * .31, z, size * 1.69, size * .86);
}

export function flowerBed(b, p, random, x, z, w, d, { raised = 0, count = 17 } = {}) {
  const y = raised + .26;
  contact(b, p, x, raised + .082, z, w * 1.9, d * 1.9);
  b.box(p.foundation, x, y, z, w, .40, d);
  b.box(p.trim, x, y + .17, z, w + .09, .105, d + .09);
  b.box(p.gold, x, y + .10, z, w + .03, .032, d + .03);
  b.box(p.soil, x, y + .229, z, w - .15, .026, d - .15);
  const alongX = w > d;
  const plants = Math.ceil(count / 4);
  for (let i = 0; i < plants; i++) {
    const u = ((i + .5) / plants - .5) * .98;
    const v = (random() - .5) * .69;
    const size = Math.min(w, d, 1.40) * (.86 + random() * .67);
    foliage(b, i % 4 === 1 ? p.fern : p.flowers, x + (alongX ? u : v) * w,
      y + .17 + size * .23, z + (alongX ? v : u) * d,
      size * 1.24, size * .79, random() * Math.PI);
  }
}

export function bench(b, palette, x, z, yaw = 0) {
  b.block(x, z, 1.62, .56, yaw);
  contact(b, palette, x, .084, z, 2.13, 1.98);
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const rail = (mat, u, y, v, w, h, d) => b.box(mat, x + c * u + s * v, y, z - s * u + c * v, w, h, d, yaw);
  for (const u of [-.65, .65]) {
    rail(palette.iron, u, .28, 0, .10, .53, .43);
    rail(palette.iron, u, .56, -.24, .08, .69, .072);
  }
  for (const v of [-.18, -.062, .062, .18]) rail(palette.wood, 0, .54, v, 1.63, .061, .114);
  for (const y of [.69, .84]) rail(palette.wood, 0, y, -.27, 1.63, .107, .061);
}

export function disposeTownScene(scene) {
  const geometries = new Set();
  const surfaces = new Set();
  const textures = new Set();
  scene.traverse(object => {
    if (object.isInstancedMesh) object.dispose();
    if (object.geometry) geometries.add(object.geometry);
    if (object.isReflector) object.getRenderTarget().dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.filter(Boolean).forEach(surface => surfaces.add(surface));
    object.shadow?.dispose();
  });
  geometries.forEach(geometry => geometry.dispose());
  surfaces.forEach(surface => {
    if (surface.map) textures.add(surface.map);
    for (const uniform of Object.values(surface.uniforms || {})) {
      if (uniform.value?.isTexture && !uniform.value.isRenderTargetTexture) textures.add(uniform.value);
    }
    surface.dispose();
  });
  textures.forEach(texture => texture.dispose());
  scene.clear();
}
