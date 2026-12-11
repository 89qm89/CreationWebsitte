import * as THREE from 'three';

const halfPi = Math.PI / 2;
const vectors = (...coordinates) => coordinates.map(([x, y]) => new THREE.Vector2(x, y));

export function weatheredStone(image) {
  if (!image) return null;
  const map = new THREE.Texture(image);
  map.wrapS = map.wrapT = THREE.RepeatWrapping;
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
    vec3 stone = vStonePosition * 0.72;
    vec3 grain = weights.x * texture2D(map, stone.zy).rgb
      + weights.y * texture2D(map, stone.xz).rgb
      + weights.z * texture2D(map, stone.xy).rgb;
    diffuseColor.rgb *= mix(vec3(0.53), grain, 0.82) * 1.50;`);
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
const ballGeometry = new THREE.IcosahedronGeometry(1, 1);
const roundGeometry = new THREE.SphereGeometry(1, 12, 8);
const cylinderGeometry = new THREE.CylinderGeometry(1, 1, 1, 14);
const pillarGeometry = new THREE.CylinderGeometry(1, 1, 1, 8);
const coneGeometry = new THREE.ConeGeometry(1, 1, 16);
const petalGeometry = new THREE.SphereGeometry(1, 7, 5);
const roofProfile = new THREE.Shape(vectors([-1, 0], [1, 0], [0, 1]));
const roofGeometry = new THREE.ExtrudeGeometry(roofProfile, { steps: 1, depth: 1, bevelEnabled: false });
roofGeometry.translate(0, 0, -.5);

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
    shape, beam,
    box: (mat, x, y, z, w, h, d, yaw = 0, shadow = true) => shape(boxGeometry, mat, [x, y, z], [w, h, d], [0, yaw], shadow),
    ball: (mat, x, y, z, w, h, d, shadow = true) => shape(ballGeometry, mat, [x, y, z], [w, h, d], [], shadow),
    sphere: (mat, x, y, z, w, h, d, shadow = true) => shape(roundGeometry, mat, [x, y, z], [w, h, d], [], shadow),
    cylinder: (mat, x, y, z, r, h, eight = false, angles = []) => shape(eight ? pillarGeometry : cylinderGeometry, mat, [x, y, z], [r, h, r], angles),
    cone: (mat, x, y, z, r, h, angles = []) => shape(coneGeometry, mat, [x, y, z], [r, h, r], angles),
    disk: (mat, x, y, z, r, depth) => shape(cylinderGeometry, mat, [x, y, z], [r, depth, r], [halfPi]),
    roof: (mat, x, y, z, w, h, d, yaw = 0) => shape(roofGeometry, mat, [x, y, z], [w / 2, h, d], [0, yaw]),
    pane: (mat, x, y, z, w, h, yaw = 0) => shape(archGeometry, mat, [x, y, z], [w, h, 1], [0, yaw], false),
    arch: (mat, x, y, z, w, h, yaw = 0) => shape(archTrim, mat, [x, y, z], [w, h, w], [0, yaw]),
    petal: (mat, x, y, z, size, angle) => shape(petalGeometry, mat, [x, y, z], [size, size * .72, size], [0, angle, angle]),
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

export function tree(b, palette, random, x, z, size = 1, flowering = false, y = 0) {
  b.beam(palette.wood, [x, y, z], [x + .12 * size, y + 2.1 * size, z], .13 * size);
  for (let i = 0; i < 7; i++) {
    const angle = i * 2.399;
    const reach = (.33 + random() * .41) * size;
    const ox = Math.cos(angle) * reach;
    const oz = Math.sin(angle) * reach;
    const top = y + (1.72 + random() * .78) * size;
    b.beam(palette.wood, [x, y + 1.1 * size, z], [x + ox, top, z + oz], .063 * size);
    const mat = flowering && i % 3 !== 1 ? palette.flowers[i % palette.flowers.length] : palette.leaves[i % palette.leaves.length];
    b.ball(mat, x + ox, top + .34 * size, z + oz, .69 * size, .75 * size, .70 * size);
    if (flowering) b.ball(palette.flowers[(i + 1) % palette.flowers.length], x + ox * 1.3, top + .25 * size, z + oz * 1.21, .31 * size, .28 * size, .33 * size);
  }
}

export function flowerBed(b, palette, random, x, z, w, d, { boxed = true, raised = 0, count = 17 } = {}) {
  if (boxed) {
    b.box(palette.foundation, x, .21 + raised, z, w, .40, d);
    b.box(palette.trim, x, .38 + raised, z, w + .08, .10, d + .08);
    b.box(palette.soil, x, .43 + raised, z, w - .16, .035, d - .16);
  }
  const base = raised + (boxed ? .43 : 0);
  for (let i = 0; i < count; i++) {
    const px = x + (random() - .5) * w * .87;
    const pz = z + (random() - .5) * d * .84;
    const height = .15 + random() * .20;
    const r = .07 + random() * .065;
    const plant = palette.leaves[i % palette.leaves.length];
    const bloom = palette.flowers[i % palette.flowers.length];
    b.beam(plant, [px, base, pz], [px + .05, base + height, pz], .018, false);
    b.ball(plant, px - .04, base + height * .4, pz, .09, .034, .053, false);
    for (let j = 0; j < 4; j++) {
      const angle = j * halfPi;
      b.petal(bloom, px + .05 + Math.cos(angle) * r * .47, base + height, pz + Math.sin(angle) * r * .47, r, angle);
    }
    b.sphere(palette.pollen, px + .05, base + height + .035, pz, r * .39, r * .5, r * .39, false);
  }
}

export function bench(b, palette, x, z, yaw = 0) {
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
  const surfaces = new Set();
  const textures = new Set();
  scene.traverse(object => {
    if (object.isInstancedMesh) object.dispose();
    else object.geometry?.dispose();
    const materials = Array.isArray(object.material) ? object.material : [object.material];
    materials.filter(Boolean).forEach(surface => surfaces.add(surface));
    object.shadow?.dispose();
  });
  surfaces.forEach(surface => {
    if (surface.map) textures.add(surface.map);
    surface.dispose();
  });
  textures.forEach(texture => texture.dispose());
  scene.clear();
}
