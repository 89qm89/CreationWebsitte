import * as THREE from 'three';
import { artTexture, contact, material, panelGeometry } from './district-geometry.js';

export function worldTextures(images) {
  const tiled = ['masonry', 'pavers', 'timber', 'grass', 'roof'];
  return Object.fromEntries(Object.entries(images).map(([name, image]) =>
    [name, artTexture(image, tiled.includes(name))]));
}

function contactMaterial() {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    vertexShader: `varying vec2 coord;
      void main() {
        coord = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `varying vec2 coord;
      void main() {
        float alpha = max(0.0, 1.0 - dot(coord, coord));
        gl_FragColor = vec4(.075, .032, .092, .66 * alpha * alpha);
      }`,
  });
}

export function painted(map, tint = '#ffffff', cutout = false) {
  return new THREE.MeshBasicMaterial({
    color: tint, map, toneMapped: false,
    alphaTest: cutout ? .32 : 0, side: cutout ? THREE.DoubleSide : THREE.FrontSide,
  });
}

export function finishes(maps, tint) {
  const foliage = name => painted(maps[name], tint, true);
  return {
    maps, contact: contactMaterial(),
    canopy: foliage('canopy'), vine: foliage('vine'), fern: foliage('fern'), flowers: foliage('flowers'),
    tiles: material('#eee3dd', { map: maps.roof || null, roughness: .53 }),
    fronts: Object.fromEntries(['villa', 'store', 'cafe', 'post', 'tram-side', 'tram-front']
      .filter(name => maps[name]).map(name => [name, painted(maps[name])])),
  };
}

// UVs are tied to metres in the world, so the pattern lines up across adjacent paths.
export function floor(b, mat, [left, right, rear, front], y, tile, across = false) {
  const width = right - left, depth = front - rear;
  const geometry = new THREE.PlaneGeometry(width, depth);
  const { position, uv } = geometry.attributes;
  const x = (left + right) / 2, z = (front + rear) / 2;
  for (let i = 0; i < uv.count; i++) {
    const u = (position.getX(i) + x) / tile;
    const v = (position.getY(i) - z) / tile;
    uv.setXY(i, across ? v : u, across ? u : v);
  }
  b.shape(geometry, mat, [x, y, z], [1, 1, 1], [-Math.PI / 2], false);
}

// The residents use the same illustrated cutouts and outfits as the wardrobe.
export function placeVisitors(scene, b, p, spots) {
  return spots.map(([x, z, size, lift = 0], i) => {
    const sprite = new THREE.Sprite(new THREE.SpriteMaterial({
      map: p.maps['resident' + i], alphaTest: .18, toneMapped: false,
    }));
    sprite.position.set(x, .069 + lift, z);
    sprite.userData.ground = sprite.position.y;
    sprite.center.set(.5, .045);
    sprite.scale.setScalar(size);
    scene.add(sprite);
    contact(b, p, x, .092, z, size * 1.04, size * .59);
    return sprite;
  });
}

// A small cornice, projecting window boxes and roof hips break up each silhouette.
const hip = new THREE.CylinderGeometry(.39, Math.SQRT1_2, 1, 4, 1, false, Math.PI / 4);
hip.translate(0, .5, 0);
const texcoords = hip.attributes.uv;
for (let i = 0; i < 10; i++) texcoords.setXY(i, texcoords.getX(i) * 12, texcoords.getY(i) * 1.7);

export function townhouse(b, p, { x, z, width, depth, height, yaw = 0, style = 'villa', base = 0, distant = false }) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at = (u, y, v) => [x + u * c + v * s, base + y, z - u * s + v * c];
  const block = (mat, u, y, v, w, h, d) => b.box(mat, ...at(u, y, v), w, h, d, yaw);
  const roofHeight = style === 'post' ? 1.64 : Math.min(2.36, height * .32);
  block(p.wall, 0, height / 2, 0, width, height, depth);
  const face = p.fronts[style];
  for (const sign of [-1, 1]) {
    const angle = sign > 0 ? 0 : Math.PI;
    b.shape(panelGeometry, face, at(0, height / 2, sign * (depth / 2 + .011)),
      [width, height, 1], [0, yaw + angle], false);
    if (distant) continue;
    b.shape(panelGeometry, style === 'post' ? p.fronts.villa : face,
      at(sign * (width / 2 + .012), height / 2, 0), [depth, height, 1], [0, yaw + sign * Math.PI / 2], false);
    for (const v of [-1, 1]) {
      const px = sign * (width / 2 - .044), pz = v * (depth / 2 - .044);
      block(p.foundation, px, height / 2, pz, .22, height, .22);
      block(p.trim, px, .22, pz, .38, .46, .38);
      block(p.gold, px, height - .29, pz, .27, .11, .27);
    }
  }
  block(p.darkWood, 0, height, 0, width + .55, .19, depth + .55);
  block(p.gold, 0, height + .095, 0, width + .61, .062, depth + .61);
  b.shape(hip, p.tiles, at(0, height + .12, 0), [width + .64, roofHeight, depth + .64], [0, yaw]);
  block(p.roof, 0, height + roofHeight + .18, 0, width * .61, .14, depth * .61);
  if (distant || style === 'post') return;
  block(p.wall, width * .30, height + roofHeight, -.33, .47, 2.36, .58);
  block(p.trim, width * .30, height + roofHeight + 1.19, -.33, .66, .21, .76);
  const sill = style === 'villa' ? .466 : .51;
  const front = depth / 2 + .13;
  for (const u of [-.327, 0, .327]) {
    block(p.darkWood, u * width, height * sill, front, width * .211, .125, .33);
    block(p.gold, u * width, height * sill + .057, front, width * .219, .04, .36);
    b.shape(panelGeometry, p.flowers, at(u * width, height * sill + .18, front + .143),
      [width * .246, .62, 1], [-.13, yaw, 0, 'YXZ'], false);
  }
  for (const side of [-1, 1]) {
    b.shape(panelGeometry, p.vine, at(side * width * .375, height - .54, front + .15),
      [2.48, 1.62, 1], [0, yaw, side * .12, 'YXZ'], false);
  }
}
