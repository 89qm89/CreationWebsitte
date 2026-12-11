import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

const HALF_TURN = Math.PI;
const QUARTER_TURN = Math.PI / 2;
const FULL_TURN = Math.PI * 2;

function standard(color, roughness = .35, metalness = 0, extra = {}) {
  return new THREE.MeshStandardMaterial({ color, roughness, metalness, ...extra });
}

function place(parent, geometry, surface, x = 0, y = 0, z = 0) {
  const mesh = new THREE.Mesh(geometry, surface);
  mesh.position.set(x, y, z);
  parent.add(mesh);
  return mesh;
}

function band(parent, surface, radius, y, height, segments = 64, bottomRadius = radius) {
  const mesh = place(parent, new THREE.CylinderGeometry(radius, bottomRadius, height, segments), surface, 0, y);
  if (segments === 8) mesh.rotation.y = Math.PI / 8;
  return mesh;
}

function roundBox(parent, surface, size, position, rounding = .08) {
  return place(parent, new RoundedBoxGeometry(...size, 3, rounding), surface, ...position);
}

function ring(parent, surface, radius, tube, x, y, z, horizontal = false) {
  const mesh = place(parent, new THREE.TorusGeometry(radius, tube, 10, 64), surface, x, y, z);
  if (horizontal) mesh.rotation.x = QUARTER_TURN;
  return mesh;
}

function frontDisk(parent, surface, radius, height, x, y, z) {
  const mesh = place(parent, new THREE.CylinderGeometry(radius, radius, height, 48), surface, x, y, z);
  mesh.rotation.x = QUARTER_TURN;
  return mesh;
}

function star(parent, surface, x, y, z, length) {
  const shape = new THREE.Shape();
  for (let i = 0; i < 8; i++) {
    const radius = i % 2 === 0 ? length : length * .27;
    const angle = i * Math.PI / 4;
    const position = [Math.sin(angle) * radius * .82, Math.cos(angle) * radius];
    if (i === 0) shape.moveTo(...position);
    else shape.lineTo(...position);
  }
  shape.closePath();
  return place(parent, new THREE.ExtrudeGeometry(shape, {
    depth: length * .18, bevelEnabled: true, bevelSize: length * .06,
    bevelThickness: length * .06, bevelSegments: 2, steps: 1,
  }), surface, x, y, z);
}

function capsule(parent, geometry, color, radius) {
  const group = new THREE.Group();
  parent.add(group);
  group.scale.setScalar(radius);
  const top = new THREE.MeshPhysicalMaterial({ color, metalness: .14, roughness: .25, clearcoat: .9, clearcoatRoughness: .17 });
  const bottom = standard('#faebd2', .25, .10);
  const seam = standard('#e6bb70', .29, .67);
  place(group, geometry.top, top);
  place(group, geometry.bottom, bottom);
  const rim = place(group, geometry.seam, seam);
  rim.rotation.x = QUARTER_TURN;
  return group;
}

function glassSurface() {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: {},
    vertexShader: `
      varying vec3 surfaceNormal;
      varying vec3 viewDirection;
      void main() {
        vec4 viewPoint = modelViewMatrix * vec4(position, 1.0);
        surfaceNormal = normalize(normalMatrix * normal);
        viewDirection = -viewPoint.xyz;
        gl_Position = projectionMatrix * viewPoint;
      }`,
    fragmentShader: `
      varying vec3 surfaceNormal;
      varying vec3 viewDirection;
      void main() {
        vec3 n = normalize(surfaceNormal);
        vec3 v = normalize(viewDirection);
        float edge = pow(1.0 - max(0.0, dot(v, n)), 2.3);
        float window = smoothstep(.83, .94, dot(n, normalize(vec3(-.48,.58,.72))));
        float blue = pow(max(0.0, dot(n, normalize(vec3(.66,.38,.64)))), 18.0);
        vec3 color = mix(vec3(.22,.59,.79), vec3(.94,.94,1.), edge);
        color = mix(color, vec3(1.,.90,.72), window * .85);
        gl_FragColor = vec4(color, .052 + edge*.43 + window*.31 + blue*.12);
        #include <colorspace_fragment>
      }`,
  });
}

function addBase(parent, metal) {
  const { gold, oldGold, dark, inlay, enamel, stone, jewel } = metal;
  band(parent, stone, 1.53, .12, .23, 8, 1.66);
  band(parent, oldGold, 1.57, .235, .06, 8);
  band(parent, dark, 1.40, .31, .14, 8, 1.56);
  band(parent, gold, 1.36, .405, .055, 8, 1.42);
  band(parent, inlay, 1.25, .452, .035, 8, 1.36);

  const body = new THREE.LatheGeometry([
    [0, .454], [1.26, .454], [1.29, .495], [1.28, .55], [1.24, .60],
    [1.18, .78], [1.16, 1.32], [1.14, 1.74], [1.13, 1.83], [1.16, 1.95], [1.12, 2.04], [0, 2.04],
  ].map(([x,y]) => new THREE.Vector2(x,y)), 72);
  place(parent, body, enamel);
  ring(parent, oldGold, 1.24, .047, 0, .581, 0, true);
  ring(parent, gold, 1.20, .014, 0, .655, 0, true);
  ring(parent, gold, 1.15, .032, 0, 1.895, 0, true);

  // Cast pilasters wrap the side wall, so the back is finished when the machine is turned.
  for (let i = 0; i < 8; i++) {
    const angle = i * FULL_TURN / 8 + Math.PI / 8;
    const pillar = new THREE.Group();
    pillar.rotation.y = angle;
    parent.add(pillar);
    roundBox(pillar, oldGold, [.125, 1.12, .14], [0, 1.265, 1.17], .04);
    roundBox(pillar, gold, [.05, .82, .11], [0, 1.27, 1.24], .02);
    roundBox(pillar, oldGold, [.27, .12, .18], [0, .72, 1.2], .04);
    roundBox(pillar, gold, [.24, .10, .18], [0, 1.79, 1.17], .034);
    star(pillar, jewel, 0, 1.56, 1.315, .105);
  }

  // The control plate and chute overlap the lathed body at the actual front surface.
  roundBox(parent, oldGold, [1.44, .66, .23], [0, 1.44, 1.11], .14);
  roundBox(parent, gold, [1.31, .55, .13], [0, 1.44, 1.235], .10);
  roundBox(parent, dark, [1.20, .43, .08], [0, 1.44, 1.304], .083);
  roundBox(parent, oldGold, [.55, .18, .08], [-.3, 1.47, 1.358], .042);
  roundBox(parent, dark, [.4, .087, .055], [-.30, 1.48, 1.407], .027);
  star(parent, jewel, -.30, 1.375, 1.407, .060);

  const handle = new THREE.Group();
  handle.position.set(.337, 1.44, 1.371);
  parent.add(handle);
  frontDisk(handle, oldGold, .255, .115, 0, 0, 0);
  ring(handle, gold, .233, .028, 0, 0, .093);
  frontDisk(handle, enamel, .197, .13, 0, 0, .071);
  roundBox(handle, gold, [.392, .100, .115], [0, 0, .159], .048);
  star(handle, jewel, 0, 0, .227, .112);

  roundBox(parent, oldGold, [.90, .42, .22], [0, .84, 1.15], .122);
  roundBox(parent, gold, [.79, .34, .15], [0, .84, 1.271], .084);
  roundBox(parent, dark, [.66, .247, .07], [0, .844, 1.356], .07);
  roundBox(parent, inlay, [.46, .052, .04], [0, .942, 1.379], .019);
  roundBox(parent, oldGold, [.86, .086, .35], [0, .667, 1.325], .039);
  return handle;
}

export function createMachine() {
  const model = new THREE.Group();
  const metal = {
    enamel: new THREE.MeshPhysicalMaterial({ color: '#1d5668', metalness: .53, roughness: .28, clearcoat: .72, clearcoatRoughness: .22 }),
    gold: standard('#dfb477', .31, .68),
    oldGold: standard('#95673d', .32, .71),
    stone: standard('#29354e', .71, .12),
    dark: standard('#141e35', .46, .35),
    inlay: standard('#4ca9b7', .32, .54, { emissive: '#2d95b5', emissiveIntensity: .44 }),
    jewel: standard('#8dcdeb', .24, .27, { emissive: '#527da7', emissiveIntensity: .50 }),
  };
  const { gold, oldGold, dark, inlay, enamel, jewel } = metal;
  const handle = addBase(model, metal);

  band(model, oldGold, 1.252, 2.04, .12, 64, 1.14);
  band(model, enamel, 1.271, 2.12, .08, 64, 1.26);
  ring(model, inlay, 1.266, .021, 0, 2.139, 0, true);
  ring(model, gold, 1.277, .043, 0, 2.196, 0, true);

  const seeds = [
    [-.68, 2.45, .30, .298, '#d08ac2'], [0, 2.46, .59, .298, '#63cbb8'], [.64, 2.46, .31, .29, '#87a9ef'],
    [-.62, 2.57, -.44, .27, '#8d7fda'], [.30, 2.52, -.53, .29, '#dba75a'], [.64, 2.59, -.30, .265, '#88bdb1'],
    [-.62, 2.98, .35, .305, '#ecbb64'], [.02, 3.04, .66, .32, '#ad90e9'], [.66, 2.99, .28, .296, '#ed97a9'],
    [-.39, 3.08, -.43, .30, '#6dbfe0'], [.35, 3.15, -.25, .29, '#e7a069'],
    [-.38, 3.57, .43, .293, '#b6db8f'], [.32, 3.59, .45, .308, '#7bb8ef'],
    [.02, 3.61, -.42, .287, '#e9c38a'], [0, 4.08, .11, .289, '#e1afd8'],
  ];
  const geometry = {
    top: new THREE.SphereGeometry(1, 32, 16, 0, FULL_TURN, 0, QUARTER_TURN),
    bottom: new THREE.SphereGeometry(1, 32, 16, 0, FULL_TURN, QUARTER_TURN, QUARTER_TURN),
    seam: new THREE.TorusGeometry(.99, .028, 8, 32),
  };
  const capsules = seeds.map(([x, y, z, radius, color], index) => {
    const mesh = capsule(model, geometry, color, radius);
    mesh.position.set(x, y, z);
    mesh.rotation.set(index * .73, index * 1.13, index * .58 - .6);
    return { mesh, origin: mesh.position.clone(), rotation: mesh.rotation.clone() };
  });

  const chamber = place(model, new THREE.SphereGeometry(1.397, 64, 40, 0, FULL_TURN, 0, 2.54), glassSurface(), 0, 3.286, 0);
  chamber.scale.set(.94, 1, .94);
  chamber.renderOrder = 4;

  // Pointed crystal, socket and two engraved orbits crown the glass globe.
  band(model, dark, .42, 4.615, .11, 48, .52);
  band(model, gold, .38, 4.698, .08, 48, .46);
  ring(model, gold, .36, .026, 0, 4.755, 0, true);
  for (let i = 0; i < 4; i++) {
    const angle = i * QUARTER_TURN + Math.PI / 4;
    const x = Math.cos(angle) * .27;
    const z = Math.sin(angle) * .27;
    const horn = place(model, new THREE.ConeGeometry(.073, .37, 5), oldGold, x, 4.884, z);
    horn.rotation.z = -x;
    horn.rotation.x = z;
  }
  const crystal = place(model, new THREE.OctahedronGeometry(.34), jewel, 0, 5.033);
  crystal.scale.set(.93, 1.47, .93);
  const orbitOne = ring(model, gold, .44, .018, 0, 4.995, 0);
  orbitOne.rotation.set(1.15, .39, -.35);
  const orbitTwo = ring(model, oldGold, .50, .012, 0, 4.995, 0);
  orbitTwo.rotation.set(.54, 1.12, .91);
  star(model, gold, 0, 2.15, 1.33, .135);

  const prize = capsule(model, geometry, '#f4bc62', .223);
  prize.visible = false;
  return { model, capsules, handle, prize, crystal };
}
