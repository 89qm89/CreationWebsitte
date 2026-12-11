import * as THREE from 'three';
import { addAtmosphere, driftingLights, fountainSpray } from './district-atmosphere.js';
import { bench, createBuilder, flowerBed, material, seededRandom, stoneMaterial, tree, weatheredStone, windowArch } from './district-geometry.js';
import { climbingGarden, colonnade, cupola, glowLights, lantern, leafSpray, medallion, paving, shutteredFacade, sign, warmPool } from './district-details.js';

const PI = Math.PI;
const TAU = PI * 2;
const rectangle = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ });
const area = bounds => bounds.map(values => rectangle(...values));

function palette(map, overrides = {}) {
  const colors = {
    wall: '#dfc4a6', foundation: '#a79c8f', trim: '#f0dcc0', roof: '#2e7480', ridge: '#7ea8a2',
    door: '#375456', wood: '#9b6848', darkWood: '#664833', iron: '#354a57', grass: '#78875c',
    gold: '#c59855', soil: '#6a6047', leaves: ['#56815a', '#346c57', '#859a59'],
    flowers: ['#c69cda', '#e5aabd', '#eee6b4', '#9e9ecf'],
    paving: ['#c3af9b', '#cdbdaa', '#d0bda9', '#b9aca0', '#d3c4b1'],
    ...overrides,
  };
  return {
    wall: stoneMaterial(colors.wall, map), foundation: stoneMaterial(colors.foundation, map),
    trim: stoneMaterial(colors.trim, map, { roughness: .64 }),
    roof: material(colors.roof, { roughness: .55, metalness: .10 }), ridge: material(colors.ridge, { roughness: .51, metalness: .20 }),
    door: material(colors.door), wood: material(colors.wood), darkWood: material(colors.darkWood),
    iron: material(colors.iron, { roughness: .39, metalness: .31 }), soil: material(colors.soil),
    gold: material(colors.gold, { roughness: .36, metalness: .37 }),
    glass: material('#83bbc7', { emissive: '#4690aa', emissiveIntensity: .25, roughness: .28 }),
    shine: material('#d5e9d4', { emissive: '#c4e7e0', emissiveIntensity: .32 }),
    warm: material('#ffc48a', { emissive: '#ec994e', emissiveIntensity: .84 }),
    grass: material(colors.grass), leaves: colors.leaves.map(color => material(color)),
    flowers: colors.flowers.map(color => material(color)), pollen: material('#ffe1a1'),
    paving: colors.paving.map(color => stoneMaterial(color, map)),
  };
}

function ground(b, surface, width, depth, z = 0) {
  b.box(surface, 0, -.29, z, width, .47, depth, 0, false);
}

function postLight(b, p, glows, x, z, size = 1) {
  b.cylinder(p.foundation, x, .11, z, .23 * size, .22, true);
  b.cylinder(p.trim, x, .25, z, .181 * size, .12, true);
  b.cylinder(p.iron, x, 1.13 * size, z, .047 * size, 1.97 * size);
  b.cylinder(p.gold, x, .51 * size, z, .076 * size, .074);
  b.cylinder(p.gold, x, 2.03 * size, z, .112 * size, .067);
  lantern(b, p, glows, x, 2.31 * size, z, .88 * size);
  b.cone(p.roof, x, 2.59 * size, z, .24 * size, .23 * size);
  b.sphere(p.gold, x, 2.74 * size, z, .042 * size, .061 * size, .042 * size);
}

function balustrade(b, p, x1, z1, x2, z2, y = 0, stone = true) {
  const length = Math.hypot(x2 - x1, z2 - z1);
  const count = Math.max(1, Math.ceil(length / (stone ? .60 : .86)));
  const surface = stone ? p.trim : p.iron;
  const cap = stone ? p.gold : p.ridge;
  const between = (t, height) => [x1 + (x2 - x1) * t, y + height, z1 + (z2 - z1) * t];
  const yaw = Math.atan2(z1 - z2, x2 - x1);
  const [x, , z] = between(.5, 0);
  b.box(surface, x, y + .72, z, length, stone ? .105 : .065, stone ? .25 : .09, yaw);
  b.box(stone ? p.foundation : p.iron, x, y + (stone ? .10 : .34), z, length, stone ? .15 : .033, stone ? .26 : .076, yaw);
  for (let i = 0; i <= count; i++) {
    const [px, , pz] = between(i / count, 0);
    if (i === 0 || i === count || i % 5 === 0) {
      b.box(stone ? p.wall : p.wood, px, y + .41, pz, .27, .77, .27, yaw);
      b.box(surface, px, y + .81, pz, .32, .10, .32, yaw);
      b.sphere(cap, px, y + .93, pz, .075, .079, .075, false);
    } else {
      b.cylinder(surface, px, y + .405, pz, stone ? .059 : .028, .59, true);
      if (stone) b.sphere(p.trim, px, y + .43, pz, .092, .16, .092);
    }
  }
}

function clockFace(b, p, x, y, z, radius) {
  const brass = material('#c9a573', { metalness: .40, roughness: .35 });
  const enamel = material('#f2e8cf', { emissive: '#e4c588', emissiveIntensity: .23 });
  b.disk(p.iron, x, y, z, radius * 1.10, .20);
  b.disk(brass, x, y, z + .114, radius * 1.043, .10);
  b.disk(p.door, x, y, z + .177, radius * .969, .057);
  b.disk(enamel, x, y, z + .218, radius * .921, .051);
  for (let minute = 0; minute < 60; minute++) {
    const a = minute * TAU / 60;
    const major = minute % 5 === 0;
    const from = radius * (major ? .68 : .806);
    b.beam(major ? p.iron : brass, [x + Math.sin(a) * from, y + Math.cos(a) * from, z + .258],
      [x + Math.sin(a) * radius * .86, y + Math.cos(a) * radius * .86, z + .258], radius * (major ? .023 : .011), false);
  }
  b.beam(p.iron, [x - radius * .10, y - radius * .075, z + .29], [x + radius * .48, y + radius * .45, z + .29], radius * .040);
  b.beam(p.iron, [x, y, z + .33], [x - radius * .36, y + radius * .15, z + .33], radius * .052);
  b.sphere(brass, x, y, z + .38, radius * .108, radius * .108, .055);
}

function ornamentalPool(scene, b, p, random, x, z, size = 1) {
  const water = material('#4b9ca7', { metalness: .41, roughness: .20, emissive: '#21717c', emissiveIntensity: .18 });
  b.cylinder(p.foundation, x, .112, z, 1.83 * size, .20, true);
  b.cylinder(p.wall, x, .29, z, 1.71 * size, .21, true);
  b.cylinder(p.trim, x, .40, z, 1.79 * size, .14, true);
  b.cylinder(p.iron, x, .456, z, 1.63 * size, .027, true);
  b.cylinder(water, x, .475, z, 1.58 * size, .042, true);
  b.cylinder(p.trim, x, .63, z, .33 * size, .40, true);
  b.sphere(p.wall, x, .94, z, .29 * size, .42, .29 * size);
  b.cylinder(p.gold, x, 1.27, z, .41 * size, .13, true);
  b.cylinder(p.trim, x, 1.37, z, .62 * size, .13, true);
  b.cylinder(water, x, 1.444, z, .55 * size, .025, true);
  b.sphere(p.gold, x, 1.55, z, .095, .13, .096);
  const spray = fountainSpray(scene, random, x, .54, z, 1.52 * size);
  const small = fountainSpray(scene, random, x, 1.47, z, .53 * size);
  return time => { spray(time); small(time + .4); };
}

function planters(b, p, random, x, z, w, d, count, height = 0) {
  flowerBed(b, p, random, x, z, w, d, { count, raised:height });
  for (const side of [-1, 1]) {
    const ends = [z - d * .33, z + d * .33];
    for (const rz of ends) leafSpray(b, p, random, x + side * w * .35, .40 + height, rz, .57, 6);
  }
}

function armillary(b, p, x, y, z, radius) {
  b.cylinder(p.foundation,x,y+.12,z,radius*.58,.24,true);
  b.cylinder(p.trim,x,y+.46,z,radius*.37,.49,true);
  b.cylinder(p.gold,x,y+.72,z,radius*.43,.095);
  const center = y + radius + .65;
  for (const tilt of [-.38,.81,PI/2]) {
    const point = a => [x + Math.cos(a) * radius, center + Math.sin(a) * radius * Math.cos(tilt), z + Math.sin(a) * radius * Math.sin(tilt)];
    for (let i = 0; i < 32; i++) b.beam(p.gold,point(i*TAU/32),point((i+1)*TAU/32),radius*.025,false);
  }
  b.beam(p.iron,[x-.35*radius,center-radius,z-.10],[x+.35*radius,center+radius,z+.10],.038);
  b.sphere(p.shine,x,center,z,.14,.16,.14);
  b.sphere(p.gold,x+.35*radius,center+radius,z+.10,.063,.073,.063);
}

function makeClock(scene, b, random, map) {
  const p = palette(map);
  ground(b, p.grass, 100, 76, -3);
  paving(b, p, random, [-17.3, 17.3, -19.5, 19], 1.03, .65);
  for (const side of [-1, 1]) {
    for (const z of [4, 11.8, 17.8]) planters(b,p,random,side * 12.55,z,3.5,2.05,22);
    for (const z of [-15, -8, 1, 8.5, 16]) postLight(b,p,null,side * 9.38,z,1.1);
    for (const z of [-12, -3.5, 8.3, 13.7, 19]) tree(b,p,random,side * 15.78,z,1.4 + random() * .55,true);
    balustrade(b,p,side * 17.15,-18.7,side * 17.15,18.8);
    balustrade(b,p,side * 16.4,18.4,side * 4.50,18.4);
    bench(b,p,side * 7.97,6.65,-side * PI / 2);
    bench(b,p,side * 9.0,12.74,-side * PI / 2);
    for (const z of [10.5,16.1]) {
      b.box(p.foundation,side * 5.2,.046,z,.112,.026,5.52,0,false);
      b.box(p.gold,side * 5.29,.082,z,.036,.026,5.52,0,false);
    }
  }
  medallion(b,p,0,8.26,3.80);
  medallion(b,p,0,-16.25,2.63);
  const fountain = ornamentalPool(scene,b,p,random,0,8.37,.90);
  paving(b,p,random,[-13.1,13.1,-24.1,-19.53],.88,.57);
  medallion(b,p,0,-21.97,2.03);
  const rearPool = ornamentalPool(scene,b,p,random,0,-22.07,.66);
  balustrade(b,p,-13,-24.05,13,-24.05);
  for (const side of [-1,1]) {
    for (const [x,z] of [[10.4,-21.7],[5.3,-22.9],[15.9,-23.2],[8.4,-27.7],[17.4,-29]]) tree(b,p,random,side*x,z,1.55 + random() * .3,true);
    for (const [x,z] of [[3.8,-21.44],[7.7,-20.68],[11.2,-22.78]]) planters(b,p,random,side*x,z,1.8,1.06,21);
    postLight(b,p,null,side*3.44,-23.02,.82);
  }

  for (const side of [-1, 1]) {
    const [wx, wz] = [side * 9.45,-8.34];
    shutteredFacade(b,p,map,{x:wx,z:wz,width:8.56,depth:4.65,height:5.94,wall:'#dacbb4',balcony:true});
    colonnade(b,p,{x:wx,z:-4.38,bays:4,spacing:2.25,post:2.04,radius:1.03});
    colonnade(b,p,{x:wx,z:-18.26,bays:4,spacing:2.25,post:2.18,radius:1.03});
    b.box(p.trim,wx,3.52,-5.02,9.33,.18,2.40);
    b.box(p.iron,wx,3.89,-3.89,9.18,.055,.076);
    balustrade(b,p,wx - 4.50,-3.84,wx + 4.50,-3.84,3.55);
    colonnade(b,p,{x:side * 14.30,z:-11.52,bays:4,spacing:2.66,yaw: PI / 2,post:2.12,radius:1.14});
    b.box(p.trim, side * 14.94,3.73,-11.5,2.19,.174,11.05);
    for (const z of [-2.80, -18.24]) {
      b.cylinder(p.foundation, side * 14.40,.21,z,1.03,.42,true);
      b.cylinder(p.wall,side * 14.40,2.36,z,.87,4.29,true);
      windowArch(b,p,side * 14.40,2.93,z + .89,.51,1.24,0,p.warm);
      cupola(b,p,side * 14.40,z,4.55,.93,.80);
    }
    climbingGarden(b,p,random,side < 0 ? -13.45 : 6.05,3.62,-3.98,3.6);
    planters(b,p,random,side * 5.5,.99,1.30,2.30,22);
    planters(b,p,random,side * 11.0,-16.20,2.75,1.05,22);
    bench(b,p,side * 12.9,-13.90,-side * PI / 2);
    climbingGarden(b,p,random,side < 0 ? -13.90 : 5.05,3.38,-18.06,3.20);
    for (const x of [side * 7.14,side * 11.72]) lantern(b,p,null,x,2.73,-18.08,.78);
  }
  for (const x of [-3.97,3.97]) {
    b.box(p.foundation,x,.15,-7.48,2.04,.30,5.47);
    b.box(p.wall,x,2.22,-7.48,1.74,4.16,4.92);
    colonnade(b,p,{x,z:-4.87,bays:1,spacing:1.72,post:2.18,radius:.79,solid:true});
    b.cylinder(p.trim,x,4.43,-7.40,.91,.19,true);
    b.cylinder(p.wall,x,4.96,-7.40,.69,1.0,true);
    cupola(b,p,x,-7.4,5.46,.79,1.08);
  }
  const z = -8.26;
  b.box(p.foundation,0,.18,z,5.82,.36,5.53);
  b.cylinder(p.wall,0,2.74,z,2.58,5.05,true);
  for (const y of [1.12,2.77,4.89,5.19]) b.cylinder(y === 5.19 ? p.gold : p.trim,0,y,z,y > 4 ? 2.73 : 2.61,.17,true);
  for (const x of [-1.74,1.74]) {
    b.cylinder(p.trim,x,2.72,-6.35,.19,4.59);
    b.cylinder(p.foundation,x,.52,-6.35,.24,.27);
    b.cylinder(p.gold,x,4.76,-6.35,.24,.14);
    windowArch(b,p,x,2.6,-6.30,.50,1.35,0,p.warm);
  }
  windowArch(b,p,0,1.35,-5.63,1.59,2.22,0,p.door);
  sign(scene,p,'钟楼邮局',0,2.63,-5.54,1.53,.34);
  b.cylinder(p.trim,0,5.82,z,2.06,1.26,true);
  for (let i = 0; i < 8; i++) {
    const a = i * TAU / 8;
    windowArch(b,p,Math.sin(a) * 1.94,5.87,z + Math.cos(a) * 1.94,.59,.78,a,p.warm);
  }
  cupola(b,p,0,z,6.54,2.13,1.94);
  clockFace(b,p,0,3.93,-5.68,1.05);
  armillary(b,p,-6.70,0,2.92,.92);
  armillary(b,p,6.23,0,-16.58,.68);
  for (let i = 0; i < 4; i++) {
    b.box(p.trim,0,.069 * (i + 1),-3.44 - i * .38,3.05 - i * .11,.138 * (i + 1),.42);
  }
  const red = material('#9d5266', { roughness: .52 });
  b.box(red,-2.52,.76,-3.44,.58,1.48,.43);
  b.box(p.gold,-2.52,1.17,-3.19,.36,.083,.04);
  b.sphere(p.gold,-2.52,1.60,-3.44,.12,.12,.12);
  for (const x of [-21, -18.4, 18.4, 21]) for (const z of [-15,-9,-2,5,12,18]) tree(b,p,random,x,z,1.70 + random() * .47,false);
  return {
    animate(time) { fountain(time); rearPool(time); },
    spawn: [4.95,16.26,.29,.035],
    viewpoints: [[.12,-.22,.025,.21], [3.35,10.26,.98,-.15], [8.12,-13.97,.26,.035]],
    walkable: area([[-16.9,16.9,-3.0,18.1],[-15.85,-12.91,-18.85,-2.75],[12.91,15.85,-18.85,-2.75],
      [-13.94,-5.16,-18.85,-2.75],[5.16,13.94,-18.85,-2.75],[-13.95,13.95,-19.62,-12.35],[-12.83,12.83,-23.91,-19.27]]),
    obstacles: area([
      [-1.65,1.65,6.75,10.0],[-6.22,-4.82,-.21,2.20],[4.82,6.22,-.21,2.20],
      [-13.73,-5.17,-10.69,-6.0],[5.17,13.73,-10.69,-6.0],
      [-13.97,-13.35,-4.72,-4.0],[13.35,13.97,-4.72,-4.0],
      [-15.36,-13.46,-3.77,-1.82],[13.46,15.36,-3.77,-1.82],
      [-15.36,-13.46,-19.21,-17.27],[13.46,15.36,-19.21,-17.27],
      [-7.19,-6.21,2.46,3.38],[5.79,6.67,-17.00,-16.14],
      [-1.23,1.23,-23.28,-20.88],
      ...[-1,1].flatMap(side=>[[3.8,-21.44],[7.7,-20.68],[11.2,-22.78]].map(([x,z])=>[side*x-.92,side*x+.92,z-.55,z+.55])),
      ...[-11,11].map(x=>[x-1.40,x+1.40,-16.75,-15.64]),
      ...[-14.30,14.30].flatMap(x=>[-16.84,-14.18,-11.52,-8.86,-6.20].map(z=>[x-.24,x+.24,z-.23,z+.23])),
      ...[-9.45,9.45].flatMap(x=>[-4.50,-2.25,0,2.25,4.50].map(dx=>[x+dx-.235,x+dx+.235,-4.64,-4.14])),
      ...[-12.55,12.55].flatMap(x=>[4,11.8,17.8].map(z=>[x-1.78,x+1.78,z-1.07,z+1.07])),
    ]),
  };
}

function sea(scene, setup) {
  const water = new THREE.Mesh(new THREE.PlaneGeometry(305, 305),new THREE.ShaderMaterial({
    uniforms: {
      time: { value: 0 }, shallows: { value: new THREE.Color('#3a9eab') },
      deep: { value: new THREE.Color('#27627c') }, foam: { value: new THREE.Color('#a6dce2') },
      horizon: { value: new THREE.Color(setup.horizon) },
    },
    vertexShader: `varying vec2 worldPoint;
      void main() { worldPoint = (modelMatrix * vec4(position,1.0)).xz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform float time; uniform vec3 shallows; uniform vec3 deep; uniform vec3 foam; uniform vec3 horizon; varying vec2 worldPoint;
      void main() {
        vec2 p = worldPoint;
        float distance = length(p-cameraPosition.xz);
        float w1 = sin(p.x*.95 + p.y*1.60 + time*1.13 + sin(p.y*1.05-time*.59)*.49);
        float w2 = sin(p.x*.52 - p.y*2.34 + time*.71 + sin(p.x*.2)*.83);
        float w3 = sin(p.x*1.47 + p.y*.55 + time*.31);
        float veins = pow(max(w1*.47+w2*.31+w3*.22,0.0),5.1);
        float band = smoothstep(-.79,.32,sin(p.x*.22+p.y*.15+.39*time));
        float shore = 1.0 - smoothstep(0.0,38.0,abs(p.x-5.5));
        float reflected = pow(max(0.0,.66*w1+.34*w2),8.0) * exp(-.035*abs(p.x-18.0)) * .51;
        vec3 color = mix(deep,shallows,(.26+band*.29)*(.43+shore*.57));
        color = mix(color,foam,veins*.42+reflected);
        color = mix(color,horizon,smoothstep(19.0,104.0,distance));
        gl_FragColor=vec4(color,1.0);
        #include <colorspace_fragment>
      }`,
  }));
  water.rotation.x = -PI/2;
  water.position.set(0,-.55,-20);
  scene.add(water);
  return time => { water.material.uniforms.time.value = time; };
}

function pier(b,p,x1,x2,z1,z2,alongZ = true) {
  const span = alongZ ? z2 - z1 : x2 - x1;
  const boards = Math.ceil(span / .337);
  const width = x2 - x1, depth = z2 - z1;
  b.box(p.darkWood,(x1+x2)/2,-.17,(z1+z2)/2,width,.29,depth,0,false);
  const planks = ['#a08772','#ac9079','#9d836e','#ac927a','#a58a75'].map(color=>material(color));
  for(let i=0;i<boards;i++) {
    const start = (i + .5) * span / boards;
    const x = alongZ ? (x1+x2)/2 : x1+start;
    const z = alongZ ? z1+start : (z1+z2)/2;
    b.box(planks[i % planks.length],x,.017,z,alongZ?width:span/boards-.012,.102,alongZ?span/boards-.012:depth,0,false);
  }
  for (const x of [x1+.19,x2-.19]) for(let z=z1+.15;z<z2;z+=2.0) {
    b.cylinder(p.darkWood,x,-.35,z,.15,1.24,true);
    b.cylinder(p.iron,x,-.38,z,.17,.09,true);
  }
}

function tram(b, p, x, z) {
  const body = material('#317e82', { roughness:.40,metalness:.24 });
  b.box(p.iron,x,.64,z,1.96,.44,5.11);
  b.box(body,x,1.09,z,1.98,.72,5.18);
  b.box(p.gold,x,1.38,z,2.05,.074,5.22);
  b.box(p.trim,x,2.23,z,2.02,.64,5.11);
  b.box(p.roof,x,2.61,z,2.23,.26,5.34);
  b.box(body,x,2.78,z,1.78,.13,5.23);
  b.box(p.trim,x,2.87,z,1.65,.068,5.00);
  for (const side of [-1,1]) {
    for (const dz of [-1.96,-.98,0,.98,1.96]) {
      b.box(p.darkWood,x+side * 1.018,1.86,z+dz,.069,.74,.83);
      b.box(p.warm,x+side * 1.061,1.90,z+dz,.035,.56,.69);
      b.box(p.trim,x+side * 1.08,1.89,z+dz,.035,.57,.040);
    }
    for (const dz of [-1.78,1.78]) {
      b.cylinder(p.iron,x+side * .86,.42,z+dz,.28,.20,false,[0,0,PI/2]);
      b.cylinder(p.gold,x+side * .995,.42,z+dz,.136,.059,false,[0,0,PI/2]);
    }
    b.sphere(p.warm,x+side*.60,1.08,z+2.62,.126,.13,.075);
    b.disk(p.gold,x+side*.60,1.08,z+2.57,.155,.12);
  }
  for (const side of [-1,1]) windowArch(b,p,x+side*.45,1.92,z+2.57,.68,.64,0,p.warm);
  b.beam(p.gold,[x,2.94,z-.6],[x+.38,3.37,z-.15],.038);
  b.beam(p.iron,[x+.38,3.37,z-.15],[x,3.62,z+.32],.045);
}

function sailboat(b,p,x,z,size,yaw) {
  const keel = material('#784f42');
  b.box(keel,x,-.37,z,.64*size,.29,2.94*size,yaw,false);
  b.box(p.trim,x,-.21,z,.67*size,.067,2.67*size,yaw,false);
  b.cylinder(p.wood,x,.94*size,z,.035,2.57*size);
  b.roof(p.trim,x - .28 * Math.cos(yaw),.18,z+.28*Math.sin(yaw),1.12*size,1.98*size,.042,yaw);
  b.roof(p.glass,x + .31 * Math.cos(yaw),.16,z-.31*Math.sin(yaw),.72*size,1.39*size,.024,yaw);
}

function harborCrates(b,p,x,z,yaw = 0) {
  b.box(p.darkWood,x,.32,z,.93,.62,.78,yaw);
  for (let i = -2; i <= 2; i++) b.box(p.wood,x+i*.16,.36,z+.408,.143,.51,.047,yaw,false);
  for (const y of [.12,.57]) b.box(p.iron,x,y,z+.432,.91,.045,.034,yaw,false);
  b.box(p.wood,x-.23,.79,z-.06,.63,.35,.49,yaw);
}

function makeTide(scene, b, random, map, setup) {
  const p = palette(map,{wall:'#8baca2', foundation:'#92a09b', roof:'#337989', trim:'#e6d4b5', ridge:'#86b5aa', iron:'#3c5966'});
  const waves = sea(scene, setup);
  pier(b,p,-14.8,5.2,-19.8,16.8);
  pier(b,p,5.2,19.4,-10.92,-6.57,false);
  pier(b,p,16.22,19.4,-19.3,-10.92);
  pier(b,p,5.2,11.1,-1.76,1.83,false);
  balustrade(b,p,5.13,-19.72,5.13,-10.90,0,false);
  balustrade(b,p,5.13,-6.61,5.13,-1.77,0,false);
  balustrade(b,p,5.13,1.84,5.13,16.72,0,false);
  balustrade(b,p,5.13,-10.91,16.22,-10.91,0,false);
  balustrade(b,p,5.13,-6.58,19.33,-6.58,0,false);
  balustrade(b,p,19.34,-6.58,19.34,-19.3,0,false);
  balustrade(b,p,16.24,-19.3,16.24,-10.91,0,false);
  balustrade(b,p,5.17,-1.77,11.03,-1.77,0,false);
  balustrade(b,p,5.17,1.82,11.03,1.82,0,false);
  balustrade(b,p,11.03,1.82,11.03,-1.77,0,false);
  balustrade(b,p,5.13,16.67,-14.69,16.67,0,false);
  for (const z of [-13,-6.35,1.98,8.29,15.05]) postLight(b,p,null,4.63,z,1.06);
  for (const x of [7.06,12.28,18.93]) postLight(b,p,null,x,-10.54,.91);
  for (const [x,z] of [[4.9,-16.59],[4.87,-3.91],[4.89,7.83],[12.12,-6.76],[19.19,-13.44]]) {
    b.cylinder(p.iron,x,.21,z,.15,.41,true);
    b.cylinder(p.gold,x,.42,z,.20,.079,true);
    b.sphere(p.gold,x,.48,z,.076,.08,.076);
  }
  b.box(p.foundation,-14.12,-.32,-4.3,2.6,.61,31.6);
  for (const [z,h,w] of [[-14.1,5.26,5.64],[-6.23,4.44,6.10],[1.36,5.21,4.79],[9.26,4.54,5.03]]) {
    shutteredFacade(b,p,map,{x:-11.98,z,width:w,depth:4.68,height:h,yaw:PI/2,wall:z > 0 ? '#bdb7a0' : '#83a69f',balcony:z>0});
  }
  colonnade(b,p,{x:-8.25,z:-5.80,bays:4,spacing:2.92,post:2.44,radius:1.25,yaw:PI/2});
  b.box(p.roof,-9.22,4.06,-5.80,2.52,.19,12.06);
  b.box(p.trim,-8.00,4.08,-5.80,.21,.24,12.13);
  sign(scene,p,'雾潮港 · 电车站',-7.92,3.87,-5.80,2.41,.40,PI/2);
  const rails = -4.58;
  for (const off of [-.675,.675]) b.box(p.iron,rails+off,.099,-.09,.079,.064,34.72);
  for (let z=-17.46;z<17.26;z+=.49) b.box(p.darkWood,rails,.09,z,1.84,.038,.157,0,false);
  for (const z of [-15.2,-8.55,-2.0,4.57,11.37]) {
    b.cylinder(p.iron,-6.10,1.95,z,.074,3.90);
    b.beam(p.ridge,[-6.10,3.74,z],[rails,3.73,z],.038);
    b.beam(p.iron,[-6.10,3.29,z],[rails-.16,3.73,z],.027);
  }
  b.beam(p.iron,[rails,3.72,-18.60],[rails,3.72,16.6],.016,false);
  tram(b,p,rails,-3.13);
  sign(scene,p,'末班电车',rails,2.40,-.478,1.12,.25);
  for (const [x,z] of [[2.73,6.64],[-9.08,4.77],[-8.70,-13.13],[8.93,.77],[13.84,-9.80]]) harborCrates(b,p,x,z);
  for (const [x,z] of [[1.70,11.2],[3.90,-4.17],[3.96,3.71],[11,-7.19],[17.17,-12.42]]) bench(b,p,x,z,PI/2);

  const lx = 17.92, lz = -17.49;
  b.cylinder(p.foundation,lx,.23,lz,1.34,.42,true);
  b.cylinder(p.wall,lx,2.33,lz,.98,4.03,true);
  for (const y of [1.53,3.05]) b.cylinder(p.roof,lx,y,lz,.997,.54,true);
  for (const y of [.48,4.38,4.56]) b.cylinder(p.trim,lx,y,lz,y>4?1.30:1.14,.16,true);
  windowArch(b,p,lx,1.76,lz+.993,.53,1.02,0,p.warm);
  b.cylinder(p.warm,lx,5.03,lz,.67,.91,true);
  for (let i=0;i<8;i++) {
    const a = i * TAU / 8;
    b.cylinder(p.iron,lx+.73*Math.cos(a),5.01,lz+.73*Math.sin(a),.038,.92);
  }
  cupola(b,p,lx,lz,5.49,.91,.68);
  const beacon = [[lx,5.02,lz,2.32],[3.56,1.67,-1.16,1.12]];
  glowLights(scene,beacon,210);
  for (const [x,z,s,a] of [[24.3,-3.54,1.7,.82],[11.94,5.57,1.15,-.32],[27.19,-22.4,1.48,.62],[8.68,13.44,.86,-.52]]) sailboat(b,p,x,z,s,a);
  return {
    animate: waves,
    spawn: [2.95,13.91,.068,.029],
    viewpoints: [[-.94,.79,.74,.04],[11.91,-8.67,2.53,.005],[16.94,-9.38,-.123,.23]],
    walkable: area([[-12.1,4.98,-19.41,16.47],[4.83,19.12,-10.69,-6.83],[16.44,19.12,-19.08,-10.46],[4.83,10.85,-1.49,1.57]]),
    obstacles: area([[-14,-9.60,-16.97,-11.23],[-14,-9.60,-9.34,-3.12],[-14,-9.60,-1.13,3.86],[-14,-9.60,6.63,11.88],
      [-5.70,-3.46,-5.83,-.48],[2.21,3.22,6.17,7.11],[-9.54,-8.56,4.30,5.25],[16.60,19.12,-18.88,-16.19],
      [13.31,14.35,-10.26,-9.33],[8.42,9.43,.30,1.24],[-9.24,-8.19,-13.60,-12.66],
      ...[-11.64,-8.72,-5.80,-2.88,.04].map(z=>[-8.53,-7.96,z-.25,z+.25])]),
  };
}

function canopy(b, p, x, y, z, width, depth, yaw, cloth, stripe) {
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const strips = 12;
  const band = width / strips;
  for (let i = 0; i < strips; i++) {
    const t = -width / 2 + (i + .5) * band;
    const color = i % 3 === 1 ? stripe : cloth;
    const geometry = [.48, 1.08].map((amount, index) => {
      const along = depth * amount;
      return [x + t*c + along*s, y - index * .10, z - t*s + along*c];
    });
    for (const [px, py, pz] of geometry) {
      b.box(color,px,py,pz,band+.004,.059,depth*.65,yaw);
    }
    const [px, py, pz] = geometry[1];
    b.sphere(color,px + s * depth * .31,py-.108,pz + c * depth * .31,band*.49,.123,band*.46,false);
  }
  b.beam(p.gold,[x - width/2*c + depth*1.38*s,y-.11,z + width/2*s + depth*1.38*c],
    [x + width/2*c + depth*1.38*s,y-.11,z - width/2*s + depth*1.38*c],.031);
}

function shop(scene,b,p,glows,{x,z,yaw,w,label,cloth,cafe = false}) {
  const sine = Math.sin(yaw), cosine = Math.cos(yaw);
  const at = (offset, depth) => [x + offset*cosine + depth*sine,z - offset*sine + depth*cosine];
  const box = (surface, offset, y, depth, width, height, length) => {
    const [px,pz] = at(offset,depth);
    b.box(surface,px,y,pz,width,height,length,yaw);
  };
  const [sx,sz] = at(0,.20);
  const rgb = material(cloth, { roughness:.93 });
  canopy(b,p,sx,2.91,sz,w,1.0,yaw,rgb,p.trim);
  box(p.iron,0,.69,.87,w*.88,1.13,.74);
  box(p.wood,0,.90,.96,w*.82,.65,.68);
  box(p.trim,0,1.31,1.03,w*.94,.133,.82);
  for (const side of [-1, 1]) {
    box(p.wood,side*w*.45,1.66,1.37,.09,2.52,.09);
    const [px,pz] = at(side*w*.34,1.58);
    lantern(b,p,glows,px,2.51,pz,.69);
  }
  for (let i=0;i<5;i++) {
    const [px,pz] = at((i-2)*w*.144,1.28);
    b.cylinder(i % 2 ? p.trim : p.door,px,1.47,pz,cafe ? .097 : .139,cafe ? .201 : .172,true);
    b.sphere(cafe ? p.darkWood : p.warm,px,cafe ? 1.53 : 1.57,pz,cafe ? .079 : .125,.038,cafe ? .079 : .125,false);
  }
  box(p.wood,0,3.33,.64,w*.81,.453,.13);
  const [signX,signZ] = at(0,.715);
  sign(scene,p,label,signX,3.33,signZ,w*.78,.40,yaw);
  const [lx,lz] = at(0,1.83);
  warmPool(scene,lx,lz,2.56,1.03);
}

function makeLantern(scene, b, random, map) {
  const p = palette(map,{
    wall:'#c79888',foundation:'#735d68',trim:'#deb897',roof:'#4e4965',ridge:'#957382',door:'#4b3f56',grass:'#514c62',
    paving:['#a8969d','#aa9194','#b59c98','#988791','#b6a4a7'],
    flowers:['#b085a0','#e1a7a4','#deb58e','#a98bb7'],
  });
  const glows = [];
  ground(b,p.soil,74,74,-6);
  paving(b,p,random,[-14.8,14.8,-21.8,17.5],.63,.31);
  const rows = [[11.88,5.66,6.88], [4.76,7.19,6.51], [-2.10,6.62,6.87], [-9.37,8.03,6.60], [-17.48,6.83,7.81]];
  for (const side of [-1,1]) {
    for (const [index,[z,height,width]] of rows.entries()) {
      const x = side * (8.54 + (index % 3 === 0 ? .35 : 0));
      shutteredFacade(b,p,map,{x,z,width,depth:5.50,height,yaw:-side*PI/2,balcony:true,
        wall:['#c39582','#b68682','#b497a4','#a28498','#ab8e81'][(index+Number(side>0))%5]});
      if (index % 2 === 0) {
        const front = side*5.74;
        planters(b,p,random,front,z+.95,1.05,2.43,17);
        postLight(b,p,glows,side*5.14,z-1.71,.88);
        warmPool(scene,side*4.77,z-1.65,1.75,.77);
        climbingGarden(b,p,random,front,2.54,z-1.14,2.80,false);
      }
    }
    for (const z of [-17.9,-10.8,-5.6,1.46,8.40,14.46]) {
      b.box(p.gold,side*.70,.079,z,.18,.012,.78,0,false);
    }
    for (const z of [-19.7,-11.8,11.7,15.7]) bench(b,p,side*4.28,z,-side*PI/2);
  }

  shop(scene,b,p,glows,{x:-5.80,z:5.46,yaw:PI/2,w:3.39,label:'一碗热汤',cloth:'#af5b5b'});
  shop(scene,b,p,glows,{x:5.79,z:-4.73,yaw:-PI/2,w:3.36,label:'迟来的咖啡',cloth:'#376870',cafe:true});
  shop(scene,b,p,glows,{x:-5.82,z:-11.73,yaw:PI/2,w:2.42,label:'灯油铺',cloth:'#79739a'});
  const cord = (x,z) => [x,3.88+.052*x*x,z+.24*Math.sin(x*.63)];
  for (const rz of [12.8,8.21,2.18,-4.24,-10.37,-16.1,-20.9]) {
    for (let i=-20;i<20;i++) {
      const x=i*.28;
      b.beam(p.iron,cord(x,rz),cord(x+.28,rz),.016,false);
      if ((i+20)%5!==2) continue;
      const [px,py,pz]=cord(x,rz);
      const size=.65+random()*.22;
      lantern(b,p,glows,px,py-.27,pz,size);
      if (i%2===0) warmPool(scene,px,pz,2.33,.58);
    }
  }

  colonnade(b,p,{x:0,z:-20.98,bays:3,spacing:3.64,post:3.23,radius:1.51});
  b.box(p.trim,0,5.24,-20.8,12,.29,1.17);
  b.box(p.roof,0,5.55,-21.0,5.77,.52,1.87);
  cupola(b,p,0,-21.0,6.0,1.84,.85);
  sign(scene,p,'灯盏门',0,4.79,-20.43,1.66,.45);
  clockFace(b,p,0,5.89,-19.99,.48);
  for (const x of [-3.50,3.5]) {
    for (const z of [-18.2,-22.0]) {
      planters(b,p,random,x,z,2.32,1.04,16);
      warmPool(scene,x,z,1.75,.68);
    }
  }
  for (const x of [-11.1,11.1]) for (const z of [-27,-33.5,21.7]) {
    shutteredFacade(b,p,map,{x,z,width:5.3,depth:5.4,height:5.7+random()*2.2,yaw:x>0?-PI/2:PI/2,wall:'#937789'});
  }
  paving(b,p,random,[-5.52,5.52,-29.0,-21.78],.66,.47);
  medallion(b,p,0,-16.65,2.95);
  const pool = ornamentalPool(scene,b,p,random,0,-16.65,.64);
  glowLights(scene,glows,260);
  const motes = driftingLights(scene,random,[-5.2,5.2,-21,16],'#e9ac58',32,4.9);
  return {
    animate(time) { pool(time); motes(time); },
    spawn:[.41,14.61,.055,.07],
    viewpoints:[[-1.54,6.12,1.41,.16],[1.68,-3.86,-1.78,.17],[.36,-23.26,-3.02,.17]],
    walkable: area([[-5.62,5.62,-28.57,16.75]]),
    obstacles: area([
      [-5.7,-4.40,3.74,7.19],[4.37,5.7,-6.50,-3.05],[-5.58,-4.48,-13.17,-10.45],
      [-1.18,1.18,-17.82,-15.46],
      ...[-5.51,5.51].flatMap(x=>[12.83,-1.15,-16.53].map(z=>[x-.51,x+.51,z-1.28,z+1.28])),
      ...[-5.46,-1.82,1.82,5.46].map(x=>[x-.23,x+.23,-21.27,-20.71]),
      ...[-3.5,3.5].flatMap(x=>[-18.2,-22.0].map(z=>[x-1.17,x+1.17,z-.55,z+.55])),
    ]),
  };
}

function vault(scene,b,p,x,z1,z2,span,y,top,glass,front = true) {
  const ribs = 15;
  const glassPanels = 14;
  const line = (i,z) => {
    const a = i*PI/glassPanels;
    return [x-Math.cos(a)*span/2,y+Math.sin(a)*top,z];
  };
  const depth = z2-z1;
  for (let i=0; i<=ribs; i++) {
    const z = z1+i*depth/ribs;
    for (let row=0;row<glassPanels;row++) b.beam(i%3===0?p.ridge:p.roof,line(row,z),line(row+1,z),i%3===0?.064:.040,false);
    if (i%3===0) for(const side of [-1,1]) {
      const px=x+side*span*.5;
      b.box(p.roof,px,y*.51,z,.136,y*.98,.151);
      b.box(p.trim,px,.26,z,.25,.50,.26);
      b.box(p.ridge,px,y-.11,z,.21,.21,.231);
      b.beam(p.roof,[px,y-.67,z],[px-side*.42,y+top*.24,z],.043);
    }
  }
  const positions = [];
  const uv = [];
  for (let i=0;i<glassPanels;i++) {
    const a=line(i,z1), d=line(i+1,z1), c=line(i+1,z2), e=line(i,z2);
    b.beam(i%2===0?p.ridge:p.roof,a,e,i%2===0?.052:.031,false);
    positions.push(...a,...d,...c,...a,...c,...e);
    uv.push(0,0,1,0,1,1,0,0,1,1,0,1);
  }
  b.beam(p.ridge,line(glassPanels,z1),line(glassPanels,z2),.066,false);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
  geometry.computeVertexNormals();
  const ceiling = new THREE.Mesh(geometry,glass);
  ceiling.renderOrder=2;
  scene.add(ceiling);
  for (const side of [-1,1]) {
    const xWall=x+side*span*.5;
    b.box(p.foundation,xWall,.26,(z1+z2)/2,.28,.51,depth);
    b.box(p.trim,xWall,.51,(z1+z2)/2,.32,.116,depth);
    for (const band of [.58,y*.55,y-.06]) b.box(p.ridge,xWall,band,(z1+z2)/2,.075,.067,depth);
    const pane = new THREE.Mesh(new THREE.PlaneGeometry(depth,y-.53),glass);
    pane.rotation.y=side*PI/2;
    pane.position.set(xWall-.021*side,(y+.53)/2,(z2+z1)/2);
    pane.renderOrder=2;
    scene.add(pane);
  }
  for (const z of [z1,z2]) for (const side of [-1,1]) {
    for (let i=1; i<6; i++) {
      const extent=span * i/12;
      const py=y+Math.sqrt(1-(extent/(span*.5))**2)*top;
      const limit=front && i===1 ? 2.37 : .50;
      b.box(p.roof,x+side*extent,(limit+py)*.5,z,.066,py-limit,.073);
    }
    const doorWidth = front ? 3.18 : 1.92;
    const sideWidth = (span - doorWidth) / 2;
    const sideCenter = x + side * (doorWidth + sideWidth) / 2;
    b.box(p.trim,sideCenter,.268,z,sideWidth,.51,.22);
    b.box(p.ridge,sideCenter,.57,z,sideWidth,.085,.12);
  }
}

function makeGarden(scene,b,random,map) {
  const p=palette(map,{wall:'#b4b4a1',foundation:'#aeb09d',trim:'#dfdaba',roof:'#3d776d',ridge:'#80a697',door:'#365854',grass:'#839970',
    leaves:['#46866b','#36765c','#8aa46e'], flowers:['#c199d8','#dcacc3','#dec486','#d8dde8']});
  ground(b,p.grass,101,85,-7);
  paving(b,p,random,[-5.75,5.75,-22.88,9.35],.82,.62);
  paving(b,p,random,[-13.52,13.52,9.41,12.53],.85,.73);
  paving(b,p,random,[-2.05,2.05,12.55,19.46],.80,.70);
  paving(b,p,random,[-13.34,-6.39,-3.83,8.94],.84,.65);
  paving(b,p,random,[6.38,13.31,-3.83,8.94],.84,.65);
  paving(b,p,random,[-13.34,13.31,-23.8,-21.9],.84,.65,.104);

  const panes = new THREE.MeshPhysicalMaterial({ color:'#84bfc6', transparent:true, opacity:.17, depthWrite:false,
    roughness:.31, metalness:.30, side:THREE.DoubleSide, emissive:'#6899ac',emissiveIntensity:.12 });
  vault(scene,b,p,0,-21.41,8.34,12.17,3.05,3.40,panes);
  vault(scene,b,p,-10.11,-4.26,8.31,6.01,2.19,1.66,panes,false);
  vault(scene,b,p,10.11,-4.26,8.31,6.01,2.19,1.66,panes,false);

  for (const z of [8.39,-21.45]) {
    colonnade(b,p,{x:0,z,bays:1,spacing:3.11,post:2.55,radius:1.00});
    b.box(p.gold,0,3.93,z,1.04,.11,.14);
    b.sphere(p.gold,0,4.08,z,.15,.18,.16);
    sign(scene,p,'浮云温室',0,3.83,z+.205,1.25,.33);
    for (const side of [-1,1]) {
      b.box(p.foundation,side*4.10,.24,z,3.87,.47,.24);
      b.box(p.trim,side*4.10,.51,z,3.93,.135,.32);
      b.box(p.ridge,side*4.10,2.53,z,3.93,.077,.10);
      for (const x of [2.55,3.85,5.29]) b.box(p.roof,side*x,1.46,z,.115,2.28,.12);
    }
  }
  const walkway = [-4.4,4.4];
  for (const x of walkway) {
    for (const z of [4.29,.15,-4.26,-8.66,-13.06,-17.56]) {
      planters(b,p,random,x,z,1.64,2.70,25);
      if (z < 5 && z > -17) {
        leafSpray(b,p,random,x,.44,z,1.08,16);
        leafSpray(b,p,random,x-.44,.44,z+.62,.72,12);
        leafSpray(b,p,random,x+.29,.44,z-.70,.94,12);
      }
    }
    for(const z of [-1.88,-10.74,6.36,-19.53]) {
      const size= .32+random()*.18;
      b.cylinder(p.wood,x,.26,z,size,.52,true);
      b.cylinder(p.trim,x,.52,z,size+.034,.10,true);
      leafSpray(b,p,random,x,.55,z,1.27,15);
    }
    for (const z of [-16,-8,0,7]) {
      climbingGarden(b,p,random,Math.sign(x)*5.82,3.05,z-2.0,3.90,false);
      postLight(b,p,null,Math.sign(x)*5.65,z+2.05,.83);
    }
  }
  for (const z of [-6.31,-11.21,-19.76]) for (const side of [-1,1]) {
    const x = side * 2.20;
    b.beam(p.gold,[x,5.83,z],[x,3.64,z],.022,false);
    b.cylinder(p.wood,x,3.62,z,.27,.22,true);
    b.cylinder(p.gold,x,3.73,z,.293,.066,true);
    for (const offset of [-.15,.02,.13]) {
      climbingGarden(b,p,random,x+offset,3.61,z+offset,1.24,false);
      leafSpray(b,p,random,x+offset,3.73,z+offset,.59,6);
    }
  }
  for (const side of [-1,1]) {
    for (const z of [3.42,6.20,.21,-2.65]) {
      planters(b,p,random,side*10.23,z,2.87,1.94,18);
      leafSpray(b,p,random,side*10.55,.45,z,.87,14);
    }
    for (const [x,z,size] of [[14,7,1.77],[15.8,-1,2.28],[16,-12,2.35],[9.8,-17,2.48],[20.23,16,1.91],[9.53,16.5,1.65],[5.41,17.58,1.68]]) {
      tree(b,p,random,x*side,z,size,z > -10);
      for(let i=0;i<3;i++) leafSpray(b,p,random,x*side + (random()-.5)*1.9,.06,z + (random()-.5)*1.9,.60+random()*.26,11);
    }
    for(const [x,z] of [[3.89,14.22],[9.56,11.84],[13.43,10.19],[7.7,-17.89],[9.53,-21.23]]) postLight(b,p,null,side*x,z,.98);
    for (const z of [10.39,17.06]) planters(b,p,random,side*6.00,z,3.36,2.40,23);
    for (const z of [10.29,15.47]) bench(b,p,side*3.61,z,-side*PI/2);
    balustrade(b,p,side*14.87,-25.1,side*14.87,19.4);
    balustrade(b,p,side*14.87,-25.1,side*2.06,-25.1);
  }

  medallion(b,p,0,-16.15,3.83);
  medallion(b,p,0,2.04,2.62);
  const water = ornamentalPool(scene,b,p,random,0,-16.15,.90);
  const sunlight = driftingLights(scene,random,[-5.4,5.4,-21.0,8.2],'#e3f4c8',52,4.1);
  return {
    animate(time) { water(time); sunlight(time); },
    spawn:[3.22,17.64,.17,.08],
    viewpoints:[[2.27,-2.46,-.91,-.13],[.92,-12.73,.26,-.13],[8.05,11.36,-.80,.18]],
    walkable:area([[-14.22,14.22,8.55,19.20],[-1.28,1.28,7.51,9.57],[-5.79,5.79,-21.16,8.06],
      [-12.76,-7.32,-3.88,8.02],[7.32,12.76,-3.88,8.02],[-10.95,-9.27,7.39,10.25],[9.27,10.95,7.39,10.25]]),
    obstacles:area([
      [-1.69,1.69,-17.81,-14.49],
      ...[-4.4,4.4].flatMap(x=>[4.29,.15,-4.26,-8.66,-13.06,-17.56].map(z=>[x-.85,x+.85,z-1.38,z+1.38])),
      ...[-4.4,4.4].flatMap(x=>[-1.88,-10.74,6.36,-19.53].map(z=>[x-.46,x+.46,z-.46,z+.46])),
      ...[-10.23,10.23].flatMap(x=>[3.42,6.20,.21,-2.65].map(z=>[x-1.46,x+1.46,z-.99,z+.99])),
      ...[-6,6].flatMap(x=>[10.39,17.06].map(z=>[x-1.71,x+1.71,z-1.22,z+1.22])),
    ]),
  };
}

const setups = {
  clock: { create:makeClock, seed:2853, sky:'#579fda', low:'#fff0cc', horizon:'#acccde', light:'#fff1d5',
    shadow:'#788392', sun:[-9,16,12], ridge:['#8bb0c5','#799db4'], ridgeDistance:47, ridgeHeight:16, fog:.011, ambient:1.81, key:3.09 },
  tide: { create:makeTide, seed:5734, sky:'#6c9fbc', low:'#e5eddf', horizon:'#9fbbc6', light:'#e7f5e6',
    shadow:'#52657b', sun:[-13,14,8], ridge:['#adc2c7','#789eac'], ridgeDistance:66, ridgeHeight:15, fog:.014, ambient:1.57, key:2.95 },
  lantern: { create:makeLantern, seed:9273, sky:'#514c87', low:'#dc9c98', horizon:'#9b80a0', light:'#f3c1a3',
    shadow:'#716082', sun:[-7,8,11], ridge:['#9e87ab','#7d719d'], ridgeDistance:41, ridgeHeight:17, fog:.013, ambient:1.77, key:1.90 },
  garden: { create:makeGarden, seed:4217, sky:'#6ebada', low:'#faf0d4', horizon:'#b1d0c7', light:'#fff4cf',
    shadow:'#506f7b', sun:[-10,18,7], ridge:['#a6bfc3','#8cadab'], ridgeDistance:43, ridgeHeight:19, fog:.013, ambient:1.52, key:3.10 },
};

export function createDistrict(id, shadowSize, stone) {
  const setup = setups[id];
  if (!setup) throw new Error(`Unknown district ${id}`);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(setup.horizon);
  scene.fog = new THREE.FogExp2(setup.horizon,setup.fog);
  addAtmosphere(scene,setup,seededRandom(setup.seed+1));

  scene.add(new THREE.HemisphereLight(setup.sky,setup.shadow,setup.ambient));
  const light = new THREE.DirectionalLight(setup.light,setup.key);
  light.position.set(...setup.sun).multiplyScalar(2.42);
  light.castShadow = shadowSize > 0;
  if (light.castShadow) {
    light.shadow.mapSize.set(shadowSize,shadowSize);
    light.shadow.camera.left=-24;
    light.shadow.camera.right=24;
    light.shadow.camera.top=24;
    light.shadow.camera.bottom=-24;
    light.shadow.camera.far=111;
    light.shadow.bias=-.00031;
    light.shadow.normalBias=.027;
    light.shadow.autoUpdate=false;
    light.shadow.needsUpdate=true;
  }
  scene.add(light);
  const b = createBuilder(scene);
  const model = setup.create(scene,b,seededRandom(setup.seed),weatheredStone(stone),setup);
  b.finish();
  return { scene, ...model };
}
