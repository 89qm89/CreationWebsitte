import * as THREE from 'three';
import { bench, createBuilder, flowerBed, gabledHouse, lamp, material, seededRandom, stairs, tiles, tree, windowArch } from './district-geometry.js';

const PI = Math.PI;
const rectangle = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ });

function palette(overrides = {}) {
  return {
    wall: material('#e4d4bb'), foundation: material('#bbaaa5'), trim: material('#f4e7ca'),
    roof: material('#3b7887', { roughness: .55 }), ridge: material('#6ca6aa', { roughness: .55 }),
    door: material('#514a60'), wood: material('#946956'), darkWood: material('#534349'),
    iron: material('#3b4b61', { roughness: .36, metalness: .18 }), soil: material('#81705b'),
    gold: material('#d5a666', { roughness: .35, metalness: .21 }),
    glass: material('#9cd2d7', { emissive: '#5b7f90', emissiveIntensity: .25, roughness: .26 }),
    shine: material('#eff9ed', { emissive: '#adcbbf', emissiveIntensity: .45 }),
    warm: material('#ffe0a2', { emissive: '#e5a459', emissiveIntensity: .56 }),
    grass: material('#829873'),
    leaves: ['#75956f', '#4d7967', '#a3ae73'].map(color => material(color)),
    flowers: ['#e0a0c7', '#a69acd', '#eab7a7', '#e9e1c1'].map(color => material(color)),
    pollen: material('#ffe1a1'),
    paving: ['#d8c9b9', '#ded2c8', '#c1bdc0', '#e4d7bf', '#cfc6c3'].map(color => material(color)),
    ...overrides,
  };
}

function ground(b, surface, width = 29, depth = 31, y = -.19) {
  b.box(surface, 0, y, 0, width, .35, depth, 0, false);
}

function rail(b, p, x1, z1, x2, z2, y = 0) {
  const posts = Math.max(1, Math.round(Math.hypot(x2 - x1, z2 - z1) / .92));
  b.beam(p.iron, [x1, y + .73, z1], [x2, y + .73, z2], .034);
  b.beam(p.iron, [x1, y + .42, z1], [x2, y + .42, z2], .021);
  for (let i = 0; i <= posts; i++) {
    const t = i / posts;
    const x = x1 + (x2 - x1) * t, z = z1 + (z2 - z1) * t;
    b.box(p.foundation, x, y + .26, z, .17, .5, .17);
    b.box(p.trim, x, y + .52, z, .19, .09, .19);
    b.cylinder(p.iron, x, y + .64, z, .028, .21);
  }
}

function clockFace(b, p, x, y, z, radius) {
  b.disk(p.iron, x, y, z, radius * 1.13, .15);
  b.disk(p.gold, x, y, z + .093, radius * 1.05, .09);
  b.disk(p.shine, x, y, z + .147, radius * .91, .05);
  for (let i = 0; i < 12; i++) {
    const angle = i * PI / 6;
    const px = x + Math.sin(angle) * radius * .73;
    const py = y + Math.cos(angle) * radius * .73;
    b.sphere(p.iron, px, py, z + .189, radius * .044, radius * .044, .024, false);
  }
  b.beam(p.iron, [x - .08, y - .06, z + .20], [x + radius * .49, y + radius * .43, z + .20], .043);
  b.beam(p.iron, [x, y, z + .212], [x - radius * .30, y + radius * .19, z + .212], .055);
  b.sphere(p.gold, x, y, z + .23, .10, .10, .057, false);
}

function statueBase(b, p, x, z) {
  b.cylinder(p.foundation, x, .12, z, 1.25, .20, true);
  b.cylinder(p.trim, x, .23, z, 1.02, .10, true);
  b.cylinder(p.iron, x, .29, z, .84, .046, true);
}

function fountain(b, p, x, z) {
  const water = material('#76c7c4', { metalness: .13, roughness: .23 });
  statueBase(b, p, x, z);
  b.cylinder(p.trim, x, .35, z, .96, .14, true);
  b.cylinder(water, x, .435, z, .86, .045, true);
  b.cylinder(p.foundation, x, .62, z, .25, .4, true);
  b.cylinder(p.trim, x, .82, z, .38, .13, true);
  b.sphere(water, x, 1.025, z, .083, .20, .083, false);
  for (let i = 0; i < 8; i++) {
    const a = i * PI / 4;
    b.beam(p.shine, [x, .95, z], [x + Math.sin(a) * .38, .53, z + Math.cos(a) * .38], .014, false);
  }
}

function marketStall(b, p, x, z, cloth, stripe) {
  b.box(p.wood, x, .54, z, 2.17, 1.05, 1.2);
  b.box(p.trim, x, 1.03, z + .015, 2.32, .12, 1.29);
  for (const u of [-.99, .99]) {
    for (const v of [-.52, .52]) b.box(p.darkWood, x + u, 1.18, z + v, .09, 2.28, .09);
    b.box(p.gold, x + u, 1.075, z + .65, .11, .14, .08);
  }
  for (let i = 0; i < 8; i++) {
    const surface = i % 2 ? stripe : cloth;
    b.box(surface, x - 1.02 + i * .29, 2.31, z, .291, .067, 1.55, 0);
    b.box(surface, x - 1.02 + i * .29, 2.22, z + .79, .285, .20, .10);
  }
  for (let i = 0; i < 3; i++) {
    b.cylinder(p.iron, x - .55 + i * .56, 1.18, z + .15, .19, .19);
    b.cylinder(i === 1 ? p.warm : p.gold, x - .55 + i * .56, 1.29, z + .15, .17, .071);
  }
}

function rampsAndCrates(b, p, x, z) {
  for (let i = 0; i < 4; i++) {
    const px = x + (i % 2) * .56, pz = z - Math.floor(i / 2) * .57;
    b.box(p.wood, px, .26, pz, .48, .50, .48);
    b.box(p.darkWood, px, .385, pz + .255, .47, .065, .03);
    b.box(p.darkWood, px, .13, pz + .255, .47, .065, .03);
  }
}

function strings(b, p, points, random) {
  const shades = [p.warm, ...p.flowers];
  for (let part = 0; part < points.length - 1; part++) {
    const a = points[part], d = points[part + 1];
    const pos = t => [a[0] + (d[0] - a[0]) * t,
      a[1] + (d[1] - a[1]) * t - .56 * Math.sin(t * PI), a[2] + (d[2] - a[2]) * t];
    for (let i = 0; i < 15; i++) {
      b.beam(p.darkWood, pos(i / 15), pos((i + 1) / 15), .015, false);
      if (i % 2) {
        const [x, y, z] = pos((i + .5) / 15);
        b.sphere(shades[Math.floor(random() * shades.length)], x, y - .087, z, .075, .093, .075, false);
      }
    }
  }
}

function hills(b, p, random, color, farColor) {
  const distant = material(farColor);
  const nearby = material(color);
  for (let i = 0; i < 10; i++) {
    const x = -37 + i * 8.3;
    const z = -23 - random() * 12;
    b.ball(distant, x, -2.0, z, 8, 6.2 + random() * 6.7, 7, false);
    if (i % 3 !== 1) b.ball(nearby, x + 3, -1.7, z + 5.5, 6.3, 3.7 + random() * 4.6, 5.7, false);
  }
  for (let i = 0; i < 12; i++) {
    const x = (random() - .5) * 61, y = 10 + random() * 10, z = -24 - random() * 16;
    const cloud = i % 2 === 0 ? p.shine : p.trim;
    b.sphere(cloud, x, y, z, 2.3 + random() * 2, .38 + random() * .32, .94, false);
    b.sphere(cloud, x + 1.1, y + .38, z - .23, 1.55, .75, 1.0, false);
  }
}

function bay(scene, { color, foam, height = -.37 }, random) {
  const waveMaterial = new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 },
      sea: { value: new THREE.Color(color) },
      foam: { value: new THREE.Color(foam) },
    },
    vertexShader: `varying vec2 worldPoint;
      void main() { worldPoint = (modelMatrix * vec4(position,1.)).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.); }`,
    fragmentShader: `uniform float time; uniform vec3 sea; uniform vec3 foam; varying vec2 worldPoint;
      void main() {
        vec2 p = worldPoint;
        float r = sin(p.x * 1.07 + p.y * 1.63 + time * 1.6 + sin(p.y * 1.14 - time * .8) * .65);
        float s = sin(p.x * .43 - p.y * 2.2 + time * 1.0);
        float glint = pow(max(r*.56+s*.44,0.), 8.0) * .62;
        float ripples = .90 + sin(p.y*.50 + sin(p.x*.44) + time*.69)*.12;
        vec3 color = mix(sea * ripples, foam, glint);
        color = mix(color, sea*.76+foam*.24, smoothstep(17.,52.,length(p-cameraPosition.xz)));
        gl_FragColor = vec4(color,1.);
        #include <colorspace_fragment>
      }`,
  });
  const surface = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), waveMaterial);
  surface.rotation.x = -PI / 2;
  surface.position.set(0, height, -20);
  scene.add(surface);
  const sparkle = new THREE.BufferGeometry();
  const points = [];
  for (let i = 0; i < 51; i++) points.push(11.2 + random() * 22, height + .045, -21 + random() * 42);
  sparkle.setAttribute('position', new THREE.Float32BufferAttribute(points, 3));
  const material = new THREE.PointsMaterial({ color: foam, size: .063, opacity: .8, transparent: true });
  scene.add(new THREE.Points(sparkle, material));
  return time => { waveMaterial.uniforms.time.value = time; material.opacity = .72 + Math.sin(time * 1.9) * .20; };
}

function makeClock(scene, b, random) {
  const p = palette({ roof: material('#388797', { roughness: .53 }), ridge: material('#71b5b9'), door: material('#6d5262') });
  ground(b, p.grass, 31, 33);
  b.box(p.foundation, 0, -.38, .4, 25.8, .32, 28.6, 0, false);
  tiles(b, p.paving, random, [-10.6, 10.6, -9, 12], .90);
  flowerBed(b, p, random, -7.6, 4.12, 3.3, 1.0, { count: 26 });
  flowerBed(b, p, random, 5.9, 3.3, 1.6, 1.6, { count: 23 });
  flowerBed(b, p, random, -5.9, -6.4, 2.2, .98);
  for (const [x, z, size] of [[-10.5, 8.0, 1.4], [9.6, 7.7, 1.45], [-8.6, -4.4, 1.25], [7.5,-6.4,1.2], [-9.3,-9.5,1.3]]) tree(b, p, random, x, z, size, true);
  for (const [x, z] of [[-8.6, 7.2], [8.4, 4.2], [-5.1, -.9], [5.1, -2.3], [7.7,-8.0]]) lamp(b,p,x,z);
  gabledHouse(b, p, { x: -7.05, z: -5.65, w: 4.15, h: 2.75, d: 4.43, yaw: .12 });
  gabledHouse(b, p, { x: 6.95, z: -5.95, w: 4.08, h: 3.02, d: 4.18, yaw: -.12, wall: material('#efd6b2') });
  gabledHouse(b, p, { x: 8.5, z: -10.0, w: 2.8, h: 3.77, d: 3.10 });
  gabledHouse(b, p, { x: -7.9, z: -10.8, w: 3.5, h: 3.64, d: 2.75 });

  const x = .10, z = -5.5;
  b.cylinder(p.foundation, x, .29, z, 2.41, .57, true);
  b.cylinder(p.wall, x, 2.48, z, 2.15, 4.38, true);
  for (const height of [.62, 1.11, 3.36, 4.55, 4.72]) b.cylinder(p.trim, x, height, z, height > 4.5 ? 2.24 : 2.18, .11, true);
  b.cylinder(p.wall, x, 5.28, z, 1.56, 1.27, true);
  b.cylinder(p.trim, x, 5.96, z, 1.65, .16, true);
  b.cone(p.roof, x, 6.87, z, 1.77, 1.71);
  b.cone(p.ridge, x, 7.25, z, .78, 1.2);
  b.cylinder(p.gold, x, 7.89, z, .042, .58);
  b.sphere(p.gold, x, 8.22, z, .12, .18, .12);
  const roofLines = 16;
  for (let i = 0; i < roofLines; i++) {
    const angle = i * PI * 2 / roofLines;
    b.beam(p.ridge, [x + Math.sin(angle) * 1.75, 6.04, z + Math.cos(angle) * 1.75], [x + Math.sin(angle) * .18, 7.63, z + Math.cos(angle) * .18], .032);
  }
  windowArch(b, p, x, 1.26, z + 2.05, 1.07, 1.47, 0, p.door);
  for (const dir of [-1, 1]) windowArch(b, p, x + dir * 1.17, 2.30, z + 1.98, .67, 1.0, 0, p.warm);
  clockFace(b, p, x, 3.81, z + 2.07, .77);
  for (const angle of [-PI / 2, PI / 2]) {
    windowArch(b, p, x + 2.05 * Math.sin(angle), 2.6, z, .63, 1.05, angle);
    windowArch(b, p, x + 1.48 * Math.sin(angle), 5.24, z, .49, .69, angle, p.warm);
  }
  stairs(b, p.trim, x, z + 3.37, 2.43, 4, .329);
  b.box(p.foundation, x, .495, z + 2.15, 2.5, .106, .48);
  fountain(b, p, 2.30, 1.58);
  bench(b,p,5.32,1.34,-PI / 2);
  bench(b,p,-4.58,2.24,PI / 2);
  rail(b,p,-10.6,10.8,-10.6,-3.9);
  rail(b,p,10.6,10.8,10.6,-3.9);
  strings(b,p,[[-6.65,3.36,-3.15],[-2.40,3.65,-1.02],[2.58,3.83,-1.11],[6.40,3.51,-3.15]],random);
  for (const [px, pz] of [[-2.4,-1.02],[2.58,-1.11]]) b.cylinder(p.iron, px, 1.88, pz, .039, 3.7);
  const mailbox = material('#af6072');
  b.box(mailbox,-1.4,.53,-2.36,.39,1.06,.42);
  b.box(p.gold,-1.4,.84,-2.13,.27,.063,.035);
  hills(b,p,random,'#7d9cac','#a6bec9');
  return {
    spawn: [3.0, 8.02, .22],
    viewpoints: [[.05,.8,0], [4.74,3.87,.80,-.10]],
    walkable: [rectangle(-10.05,10.08,-2.26,10.86), rectangle(-4.64,4.62,-8.81,-2.24)],
    obstacles: [rectangle(-2.40,2.57,-8.06,-3.07), rectangle(.99,3.59,.28,2.87), rectangle(-9.33,-5.89,3.56,4.69), rectangle(5.01,6.76,2.47,4.14)],
  };
}

function tramCar(b, p, x, z) {
  const shell = material('#368e93', { roughness: .41 });
  const roof = material('#3f5268');
  b.box(p.darkWood, x, .43, z, 1.70, .37, 4.29);
  b.box(shell, x, .94, z, 1.69, .79, 4.36);
  b.box(p.trim, x, 1.30, z, 1.76, .13, 4.37);
  b.box(roof, x, 2.32, z, 1.87, .19, 4.56);
  b.box(p.gold, x, 2.18, z, 1.81, .071, 4.52);
  for (const sign of [-1, 1]) {
    for (let i = 0; i < 4; i++) {
      const value = z - 1.62 + i * 1.08;
      b.box(p.trim, x + sign * .839, 1.77, value, .09, .83, 1.02);
      b.box(p.warm, x + sign * .889, 1.75, value, .019, .55, .77);
      b.box(p.darkWood, x + sign * .905, 1.75, value, .034, .55, .044);
    }
    for (const offset of [-1.49, 1.49]) {
      b.cylinder(p.iron, x + sign * .72, .34, z + offset, .25, .14, false, [0,0,PI/2]);
      b.cylinder(p.gold, x + sign * .811, .34, z + offset, .13, .048, false, [0,0,PI/2]);
    }
  }
  b.box(p.trim, x, 1.78, z + 2.149, 1.64, .80, .073);
  for (const side of [-1,1]) {
    b.box(p.warm,x + side*.373,1.78,z + 2.197,.62,.55,.04);
    b.sphere(p.shine,x + side*.53,.94,z+2.228,.105,.105,.076,false);
  }
  b.box(p.gold,x,2.04,z+2.212,.68,.12,.054);
  b.beam(p.iron,[x,2.42,z-.15],[x+.31,2.98,z-.51],.038);
  b.beam(p.gold,[x+.31,2.98,z-.51],[x,3.20,z-.82],.034);
}

function sailboat(b,p,x,z,scale) {
  b.box(p.wood,x,-.23,z,.58*scale,.25*scale,1.75*scale,0,false);
  b.cylinder(p.iron,x,.56*scale,z,.027*scale,1.51*scale);
  b.roof(p.trim,x-.22*scale, .15*scale,z,.63*scale,1.18*scale,.035);
  b.roof(p.warm,x+.21*scale, .13*scale,z,.37*scale,.83*scale,.029);
}

function makeTide(scene,b,random) {
  const p = palette({ wall: material('#92b8b0'), roof: material('#3b748b'), glass: material('#bce8dc',{emissive:'#8fdcd0',emissiveIntensity:.31}), wood: material('#aa836e') });
  const water = bay(scene,{color:'#4a98ac',foam:'#c3eee9'},random);
  b.box(p.foundation,-3.05,-.42,-.55,14.9,.48,21.63,0,false);
  b.box(p.wood,-2.85,-.15,-.55,14.6,.25,21.48,0,false);
  const planks = ['#a98d77','#bd9d84','#9c7f70','#c5a68b'].map(color=>material(color));
  for(let i=0;i<53;i++) b.box(planks[i%4],-2.83,.012,-11.1+i*.404,14.50,.109,.386,0,false);
  for (const x of [-10.2,4.25]) {
    for(let z=-10.5;z<10.5;z+=1.65) {
      b.cylinder(p.darkWood,x,-.20,z,.13,1.25);
      b.cylinder(p.gold,x,.419,z,.16,.07);
    }
  }
  const trackX = -3.91;
  for (const off of [-.54,.54]) b.box(p.iron,trackX+off,.097,-1.22,.054,.052,18.62);
  for(let z=-10.15;z<8.5;z+=.42) b.box(p.darkWood,trackX,.073,z,1.38,.045,.14,0,false);
  for(let i=-1;i<3;i++) {
    const z=-5.1+i*5.1;
    b.cylinder(p.iron,-5.11,1.70,z,.058,3.42);
    b.beam(p.iron,[-5.11,3.31,z],[trackX,3.29,z],.026);
  }
  b.beam(p.iron,[trackX,3.25,-10.4],[trackX,3.25,9.7],.014,false);
  tramCar(b,p,trackX,-3.98);
  gabledHouse(b,p,{x:-8.08,z:-5.78,w:3.49,h:2.33,d:4.33,yaw:.1});
  gabledHouse(b,p,{x:-7.74,z:1.2,w:3.4,h:2.1,d:2.6,yaw:.1,wall:material('#d7bf9e')});
  for(const z of [-7.0,-.6,6.0]) lamp(b,p,3.83,z,0,1.08);
  rail(b,p,4.28,-10.7,4.28,-5.72);
  rail(b,p,4.28,-2.98,4.28,10.0);
  rampsAndCrates(b,p,1.85,3.48);
  rampsAndCrates(b,p,-9.28,-.86);

  b.box(p.wood,7.99,-.03,-4.36,7.55,.21,2.77,0,false);
  for(let i=0;i<18;i++) b.box(planks[(i+2)%4],4.48+i*.405,.08,-4.36,.37,.105,2.70,0,false);
  for (const x of [5.1,7.5,9.7,11.2]) for(const z of [-5.61,-3.08]) b.cylinder(p.darkWood,x,-.23,z,.13,.91);
  for(const z of [-5.72,-2.98]) rail(b,p,4.35,z,11.34,z,.06);
  b.cylinder(p.wall,11.92,-.67,-13.29,3.9,.62, true);
  b.cylinder(p.trim,11.92,1.08,-13.29,1.34,3.53, true);
  b.cylinder(p.roof,11.92,1.47,-13.29,1.357,.46,true);
  b.cylinder(p.roof,11.92,2.53,-13.29,1.365,.37,true);
  b.cylinder(p.gold,11.92,2.94,-13.29,1.67,.19,true);
  b.cylinder(p.warm,11.92,3.34,-13.29,.77,.72,true);
  b.cone(p.roof,11.92,4.06,-13.29,1.21,.86);
  b.sphere(p.gold,11.92,4.61,-13.29,.108,.13,.108);
  for(let i=0;i<8;i++) {
    const angle=i*PI*.25;
    b.cylinder(p.iron,11.92+Math.sin(angle)*.85,3.34,-13.29+Math.cos(angle)*.85,.037,.73);
  }
  sailboat(b,p,12.6,3.3,1.10);
  sailboat(b,p,18.4,-9.3,1.23);
  sailboat(b,p,6.73,6.97,.71);
  hills(b,p,random,'#829dba','#adc0d5');
  return {
    animate: water, spawn: [1.90,7.92, .21],
    viewpoints: [[-.62,-.56,.72],[9.61,-4.26,-.26]],
    walkable:[rectangle(-9.9,4.17,-10.4,9.92),rectangle(3.98,11.16,-5.52,-3.18)],
    obstacles:[rectangle(-9.92,-6.21,-8.0,-3.53),rectangle(-9.65,-6.03,-.21,2.65),rectangle(-4.89,-2.96,-6.28,-1.64),rectangle(1.55,2.77,2.53,3.85)],
  };
}

function makeLantern(scene,b,random) {
  const p = palette({ foundation: material('#a88382'), wall: material('#d59c82'), roof: material('#694c64'), ridge: material('#9e6270'), trim: material('#eac0a6'), door: material('#573b58'), glass: material('#fbd59e',{emissive:'#f1a65c',emissiveIntensity:.54}), shine:material('#ffe4bc',{emissive:'#f2af77',emissiveIntensity:.5}) });
  ground(b,p.soil,28,35);
  const stone = ['#b7a09b','#c5978a','#d0b09a','#bca5a5','#ceb7a9'].map(color=>material(color));
  tiles(b,stone,random,[-9.5,9.5,-12.5,11.7],.80);
  const turquoise=material('#52878d'), copper=material('#c25d67'), maroon=material('#763e56');
  const façades=[[-6.4,2.49,3.88,2.97,4.25,Math.PI/2],[-6.49,-3.17,3.8,3.64,4.36,.37],[-6.37,-8.6,3.6,4.58,4.28,.25],
    [6.67,2.30,3.8,3.22,4.32,-Math.PI/2],[6.55,-3.54,4.0,3.81,4.72,-.36],[6.38,-9.62,4.4,4.57,4.04,-.24]];
  façades.forEach(([x,z,w,h,d,yaw],index)=>gabledHouse(b,p,{x,z,w,h,d,yaw,roof:index%2?maroon:turquoise,wall:index===4?material('#ad858f'):p.wall}));
  for (const [x,z] of [[-3.57,-6.85],[3.74,3.48],[3.84,-7.97],[-3.66,5.72]]) lamp(b,p,x,z);
  marketStall(b,p,-2.87,1.98,copper,p.trim);
  marketStall(b,p,2.89,-3.90,turquoise,p.trim);
  rampsAndCrates(b,p,4.31,.28);
  rampsAndCrates(b,p,-3.74,-3.75);
  bench(b,p,-2.93,-6.4, PI / 2);
  bench(b,p,2.51,5.07,-PI/2);
  flowerBed(b,p,random,4.00,6.25,.87,1.50,{count:12});
  flowerBed(b,p,random,-4.10,7.50,.84,1.35,{count:11});
  for(const [z,h] of [[6.28,4.00],[-.7,4.50],[-6.22,4.75]]) {
    for (const x of [-4.16,4.16]) b.cylinder(p.darkWood,x,h/2,z,.066,h);
    strings(b,p,[[-4.16,h,z],[.22,h+.08,z-.34],[4.16,h,z]],random);
  }
  b.pane(p.foundation,0,1.94,-11.37,4.37,3.8);
  b.pane(p.door,0,1.56,-11.32,3.32,3.02);
  b.arch(p.gold,0,1.60,-11.30,3.26,2.98);
  clockFace(b,p,0,3.80,-11.23,.39);
  hills(b,p,random,'#a890a7','#bfa2b4');
  return {
    spawn: [-.19,9.42,-.025],
    viewpoints:[[1.25,3.35,1.24],[-.24,-2.22,-1.08]],
    walkable:[rectangle(-4.10,4.13,-10.83,10.71)],
    obstacles:[rectangle(-4.17,-1.68,1.27,2.68),rectangle(1.67,4.19,-4.64,-3.22),rectangle(3.83,4.9,-.59,.54)],
  };
}

function makeGarden(scene,b,random) {
  const p = palette({ roof: material('#548e88'), ridge: material('#7fb099'), ground: material('#b9c998'), grass: material('#9bb88b'), trim: material('#d9d7ad'), foundation: material('#abaca0'), glass:material('#b6dbd5',{emissive:'#83b5a4',emissiveIntensity:.28}), shine:material('#e5ead1',{emissive:'#c6d7aa',emissiveIntensity:.29}) });
  ground(b,p.grass,31,34);
  tiles(b,p.paving,random,[-1.59,1.58,-10.4,12.20],.67);
  tiles(b,p.paving,random,[-6.54,6.61,1.15,3.62],.77);
  tiles(b,p.paving,random,[-4.60,4.60,-10.68,.91],.76);
  const frame = material('#5d8e80',{roughness:.49,metalness:.15});
  const bright = material('#b5d0ba',{roughness:.5});
  const glass = material('#c0eee2',{transparent:true,opacity:.14,depthWrite:false,side:THREE.DoubleSide,roughness:.23});
  const cx = 0, front=.82, rear=-10.0, half=4.65, shoulder=2.07;
  const ridgeHeight=4.48;
  for (const side of [-1,1]) {
    b.box(p.foundation,side*(half-.07),.31,(front+rear)/2,.32,.62,front-rear);
    for (let i=0;i<7;i++) {
      const z=front-i*(front-rear)/6;
      b.box(frame,side*half,1.31,z,.112,2.51,.12);
      b.beam(frame,[side*half,shoulder,z],[cx,ridgeHeight,z],.059);
      b.beam(bright,[side*half,shoulder-.061,z],[cx,ridgeHeight-.061,z],.018);
    }
    for (const y of [.62,1.42,shoulder]) b.beam(bright,[side*half,y,front],[side*half,y,rear],.035);
    for (const t of [.26,.50,.75]) {
      const x=side*half*(1-t),y=shoulder+(ridgeHeight-shoulder)*t;
      b.beam(frame,[x,y,front],[x,y,rear],.032);
    }
    const dx=half/2,dy=(ridgeHeight-shoulder)/2;
    const length=Math.hypot(dx*2,dy*2);
    const panel=new THREE.Mesh(new THREE.PlaneGeometry(length,front-rear),glass);
    panel.rotation.set(-PI/2,0,-side*Math.atan2(dy,dx),'ZXY');
    panel.position.set(side*dx,shoulder+dy,(front+rear)/2);
    panel.renderOrder=2;
    scene.add(panel);
    const sideGlass = new THREE.Mesh(new THREE.PlaneGeometry(front - rear, shoulder - .59), glass);
    sideGlass.position.set(side * (half - .016), (shoulder + .59) / 2, (front + rear) / 2);
    sideGlass.rotation.y = side * PI / 2;
    sideGlass.renderOrder = 2;
    scene.add(sideGlass);
    for (const v of [front,rear]) {
      for (const x of [1.17,2.34,3.52]) b.box(frame,side*x,shoulder * .5,v,.073,shoulder,.081);
      b.box(frame,side*3.0,1.17,v,3.2,.055,.084);
    }
  }
  b.beam(p.gold,[0,ridgeHeight+.035,front+.19],[0,ridgeHeight+.035,rear-.16],.067);
  for (const x of [-1.07,1.07]) b.box(p.trim,x,1.35,front+.035,.145,2.70,.18);
  b.arch(p.trim,0,2.06,front+.028,2.13,1.34);
  b.pane(glass,0,3.28,front+.066,.57,.83);
  b.sphere(p.gold,0,4.61,front+.03,.13,.16,.13);

  for (const x of [-3.1,3.1]) for (const z of [-2.22,-4.63,-7.43]) flowerBed(b,p,random,x,z,1.93,1.44,{count:23});
  for (const x of [-4.4,4.4]) for (const z of [4.42,7.88]) flowerBed(b,p,random,x,z,2.47,1.30,{count:29});
  for (const [x,z,s] of [[-8.5,1.9,1.35],[8.32,3.5,1.36],[-7.71,-5.4,1.25],[7.45,-5.8,1.15],[-7.61,9.4,.98],[7.52,10.1,1.1]]) tree(b,p,random,x,z,s,true);
  for (const z of [3.14,10.12]) for (const x of [-2.50,2.50]) lamp(b,p,x,z,0,.85);
  bench(b,p,-3.20,5.98, PI/2);
  bench(b,p,3.15,5.93, -PI/2);
  fountain(b,p,0,-8.43);
  for (const x of [-1.70,1.73]) for (const z of [-6.30,-.66]) {
    const clay = p.wood;
    b.cylinder(clay,x,.21,z,.24,.41,true);
    b.cylinder(p.trim,x,.38,z,.26,.09,true);
    for (let i=0;i<6;i++) {
      const angle=i*PI/3;
      b.ball(p.leaves[i%3],x+Math.sin(angle)*.17,.55+.1*(i%2),z+Math.cos(angle)*.18,.156,.09,.115,false);
    }
    b.sphere(p.flowers[1],x,.78,z,.126,.105,.126,false);
  }
  hills(b,p,random,'#91b4a6','#8fb6ca');
  return {
    spawn:[2.57,9.36,.22],
    viewpoints:[[.15,-2.25,-.89,-.13],[.13,-6.86,.08,-.34]],
    walkable: [rectangle(-8.5, 8.5, 1.02, 11.70), rectangle(-.91, .92, .42, 1.23), rectangle(-4.37, 4.37, -9.74, .61)],
    obstacles: [
      rectangle(-1.30, 1.32, -9.74, -7.24),
      rectangle(-4.37, -1, .57, 1.01),
      rectangle(1, 4.37, .57, 1.01),
      ...[-3.1, 3.1].flatMap(x => [-2.22, -4.63, -7.43].map(z => rectangle(x - 1.01, x + 1.01, z - .77, z + .77))),
      ...[-4.4, 4.4].flatMap(x => [4.42, 7.88].map(z => rectangle(x - 1.26, x + 1.26, z - .68, z + .68))),
    ],
  };
}

const setups = {
  clock: { create: makeClock, seed: 2853, sky: '#aacdE5', low: '#f7e6c8', horizon: '#bed8dc', light: '#fff1d2', shadow: '#657694', sun: [-9, 16, 7] },
  tide: { create: makeTide, seed: 5734, sky: '#8db5d8', low: '#e5e9e5', horizon: '#aecdda', light: '#e3f5ed', shadow: '#526993', sun: [10, 12, 13] },
  lantern: { create: makeLantern, seed: 9273, sky: '#8b83b6', low: '#efb897', horizon: '#d5abba', light: '#ffcf9f', shadow: '#665d8f', sun: [-7, 10, 8] },
  garden: { create: makeGarden, seed: 4217, sky: '#a0cee2', low: '#f2ead1', horizon: '#bfd9d4', light: '#fff5d5', shadow: '#617f85', sun: [-10,17,8] },
};

export function createDistrict(id, shadows) {
  const setup = setups[id];
  if (!setup) throw new Error(`Unknown district ${id}`);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(setup.horizon);
  scene.fog = new THREE.FogExp2(setup.horizon,.023);

  const sky = new THREE.Mesh(new THREE.SphereGeometry(79,24,14),new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: { low: { value: new THREE.Color(setup.low) }, high: { value: new THREE.Color(setup.sky) } },
    vertexShader:`varying vec3 direction;
      void main(){direction=normalize(position);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
    fragmentShader:`uniform vec3 low; uniform vec3 high; varying vec3 direction;
      void main(){float t=smoothstep(-.07,.64,normalize(direction).y);gl_FragColor=vec4(mix(low,high,t),1.);
      #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder=-2;
  scene.add(sky);

  scene.add(new THREE.HemisphereLight(setup.sky,setup.shadow,2.0));
  const key = new THREE.DirectionalLight(setup.light,2.7);
  key.position.set(...setup.sun);
  key.castShadow = shadows;
  if (shadows) {
    key.shadow.mapSize.set(1024,1024);
    key.shadow.camera.left=-13;
    key.shadow.camera.right=13;
    key.shadow.camera.top=13;
    key.shadow.camera.bottom=-13;
    key.shadow.camera.far=47;
    key.shadow.bias=-.00024;
    key.shadow.normalBias=.021;
    key.shadow.radius=2;
    key.shadow.autoUpdate=false;
    key.shadow.needsUpdate=true;
  }
  scene.add(key);

  const b = createBuilder(scene);
  const model = setup.create(scene,b,seededRandom(setup.seed));
  b.finish();
  return { scene, ...model };
}
