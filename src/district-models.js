import * as THREE from 'three';
import { addAtmosphere, driftingLights } from './district-atmosphere.js';
import { bench, createBuilder, flowerBed, foliage, material, seededRandom, stoneMaterial, tree, windowArch } from './district-geometry.js';
import { climbingGarden, colonnade, cupola, glowLights, lantern, leafSpray, medallion, sign, warmPool } from './district-details.js';
import { finishes, floor, painted, placeVisitors, townhouse, worldTextures } from './district-surfaces.js';
import { harborWater, railcar, sailboat } from './district-harbor.js';
import { shop, terrace } from './district-stalls.js';
import { ornamentalPool } from './district-fountain.js';
import { greenhouseGlass, gardenDoors } from './district-conservatory.js';

const PI = Math.PI;
const TAU = PI * 2;
const rectangle = (minX, maxX, minZ, maxZ) => ({ minX, maxX, minZ, maxZ });
const area = bounds => bounds.map(values => rectangle(...values));

function palette(maps, overrides = {}) {
  const colors = {
    wall: '#dfc4a6', foundation: '#a79c8f', trim: '#f0dcc0', roof: '#2e7480', ridge: '#7ea8a2',
    door: '#375456', wood: '#9b6848', darkWood: '#664833', iron: '#354a57', tint: '#ffe3ec',
    gold: '#c59855', soil: '#6a6047',
    ...overrides,
  };
  return {
    ...finishes(maps, colors.tint),
    wall: stoneMaterial(colors.wall, maps.masonry), foundation: stoneMaterial(colors.foundation, maps.masonry),
    trim: stoneMaterial(colors.trim, maps.masonry, { roughness: .64 }),
    roof: material(colors.roof, { roughness: .55, metalness: .10 }), ridge: material(colors.ridge, { roughness: .51, metalness: .20 }),
    door: material(colors.door), wood: material(colors.wood), darkWood: material(colors.darkWood),
    iron: material(colors.iron, { roughness: .39, metalness: .31 }), soil: material(colors.soil),
    gold: material(colors.gold, { roughness: .36, metalness: .37 }),
    glass: material('#83bbc7', { emissive: '#4690aa', emissiveIntensity: .25, roughness: .28 }),
    shine: material('#d5e9d4', { emissive: '#c4e7e0', emissiveIntensity: .32 }),
    warm: material('#ffc48a', { emissive: '#ec994e', emissiveIntensity: .84 }),
    grass: material('#dee0c4', { map: maps.grass || null }),
    paving: material('#fff0ee', { map: maps.pavers || null, roughness: .54 }),
    timber: material('#e5d2e3', { map: maps.timber || null, roughness: .42 }),
  };
}

function paving(b, p, bounds, y = .068) {
  floor(b, p.paving, bounds, y, 4.34);
}

function postLight(b, p, glows, x, z, size = 1) {
  b.block(x, z, .29 * size, .29 * size);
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

function planters(b, p, random, x, z, w, d, count, height = 0) {
  flowerBed(b, p, random, x, z, w, d, { count, raised:height });
  for (const side of [-1, 1]) {
    const ends = [z - d * .33, z + d * .33];
    for (const rz of ends) leafSpray(b, p, random, x + side * w * .35, .40 + height, rz, .57);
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
  floor(b, p.grass, [-29, 29, -29, 27], -.06, 5);
  paving(b, p, [-17.3, 17.3, -19.5, 19]);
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
  paving(b,p,[-13.1,13.1,-24.1,-19.53]);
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
    townhouse(b,p,{x:wx,z:wz,width:8.56,depth:4.65,height:7.34,style:side > 0 ? 'villa' : 'store'});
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
  b.box(p.foundation,0,.27,z,6.18,.56,5.71);
  townhouse(b,p,{x:0,z,width:5.96,depth:5.58,height:5.96,style:'post',base:.54});
  const ring = new THREE.TorusGeometry(1.11,.054,8,64);
  b.shape(ring,p.gold,[0,5.08,-5.41],[1,1,1]);
  for (const x of [-2.67,2.67]) {
    climbingGarden(b,p,random,x-.84,6.47,-5.52,1.83);
    climbingGarden(b,p,random,x-.82,4.49,-5.52,1.91);
    planters(b,p,random,x,-4.96,1.38,.84,12);
    b.cylinder(p.gold,x,6.91,-5.53,.042,1.15);
    b.sphere(p.gold,x,7.56,-5.53,.105,.136,.105);
  }
  cupola(b,p,0,z,8.13,1.39,1.62);
  sign(scene,p,'钟楼邮局',0,3.38,-5.37,1.38,.29);
  for (const x of [-1.29,1.29]) {
    lantern(b,p,null,x,2.44,-5.23,.93);
    warmPool(scene,x,-4.65,2.68,.68);
  }
  armillary(b,p,-2.31,6.56,-6.10,.65);
  armillary(b,p,-6.70,0,2.92,.92);
  armillary(b,p,6.23,0,-16.58,.68);
  for (let i = 0; i < 4; i++) {
    b.box(p.trim,0,.069 * (i + 1),-3.44 - i * .38,3.05 - i * .11,.138 * (i + 1),.42);
  }
  const red = material('#ba263f', { roughness: .32 });
  for (const [height,radius,depth,mat] of [[.17,.43,.27,p.iron],[.87,.349,1.27,red],[.33,.364,.056,p.gold],
    [1.45,.37,.061,p.gold],[1.56,.417,.143,red],[1.65,.421,.045,p.gold]]) {
    b.cylinder(mat,-2.52,height,-3.44,radius,depth);
  }
  b.sphere(red,-2.52,1.66,-3.44,.38,.18,.38);
  b.sphere(p.gold,-2.52,1.90,-3.44,.072,.092,.072);
  b.box(p.gold,-2.52,1.28,-3.10,.43,.135,.08);
  b.box(p.iron,-2.52,1.28,-3.05,.38,.075,.03);
  b.box(p.trim,-2.52,.93,-3.09,.36,.24,.04);
  for (const x of [-1,1]) b.beam(p.gold,[-2.52+x*.18,1.05,-3.058],[-2.52,.93,-3.058],.016);
  for (let i=-2;i<=2;i++) {
    for (const side of [-1,1]) {
      townhouse(b,p,{x:side*21.71,z:i*8.05,width:7.94,depth:6.51,height:7.5+random()*5,
        style:i%2?'villa':'store',yaw:-side*PI/2,distant:true});
    }
    townhouse(b,p,{x:i*7.56,z:24,width:7.45,depth:7,height:5.35+random()*4,
      style:i%2?'store':'villa',yaw:PI,distant:true});
  }
  for (const x of [-21, -18.4, 18.4, 21]) for (const z of [-15,-9,-2,5,12,18]) tree(b,p,random,x,z,1.70 + random() * .47,false);
  return {
    animate(time) { fountain(time); rearPool(time); },
    visitors: placeVisitors(scene,b,p,[[-1.66,-2.64,1.45],[1.93,8.26,1.24]]),
    spawn: [-3.51,14.83,-.29,.088],
    portraitSpawn: [-1.08,15.56,-.086,.094],
    viewpoints: [[-1.26,.74,-.008,-.033], [3.52,11.13,.86,-.073], [8.12,-13.97,.26,.035]],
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

function pier(b,p,x1,x2,z1,z2,alongZ = true) {
  b.box(p.darkWood, (x1+x2)/2, -.11, (z1+z2)/2, x2-x1, .346, z2-z1, 0, false);
  floor(b,p.timber,[x1,x2,z1,z2],.068,3.01,!alongZ);
  for (const x of [x1+.19,x2-.19]) for(let z=z1+.15;z<z2;z+=2.0) {
    b.cylinder(p.darkWood,x,-.35,z,.15,1.24,true);
    b.cylinder(p.iron,x,-.38,z,.17,.09,true);
  }
}

function harborCrates(b,p,x,z,yaw = 0) {
  b.box(p.darkWood,x,.32,z,.93,.62,.78,yaw);
  for (let i = -2; i <= 2; i++) b.box(p.wood,x+i*.16,.36,z+.408,.143,.51,.047,yaw,false);
  for (const y of [.12,.57]) b.box(p.iron,x,y,z+.432,.91,.045,.034,yaw,false);
  b.box(p.wood,x-.23,.79,z-.06,.63,.35,.49,yaw);
}

function makeTide(scene, b, random, map) {
  const p = palette(map,{wall:'#8baca2', foundation:'#92a09b', roof:'#337989', trim:'#e6d4b5', ridge:'#86b5aa', iron:'#3c5966',tint:'#9f94c2'});
  const waves = harborWater(scene);
  const glows = [];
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
  for (const z of [-13,-6.35,1.98,8.29,15.05]) postLight(b,p,glows,4.63,z,1.06);
  for (const x of [7.06,12.28,18.93]) postLight(b,p,glows,x,-10.54,.91);
  for (const [x,z] of [[4.9,-16.59],[4.87,-3.91],[4.89,7.83],[12.12,-6.76],[19.19,-13.44]]) {
    b.cylinder(p.iron,x,.21,z,.15,.41,true);
    b.cylinder(p.gold,x,.42,z,.20,.079,true);
    b.sphere(p.gold,x,.48,z,.076,.08,.076);
  }
  b.box(p.foundation,-14.12,-.32,-4.3,2.6,.61,31.6);
  for (const [z,h,w] of [[-14.1,5.26,5.64],[-6.23,4.44,6.10],[1.36,5.21,4.79],[9.26,4.54,5.03]]) {
    townhouse(b,p,{x:-11.98,z,width:w,depth:4.68,height:h,yaw:PI/2,style:z > 0 ? 'villa' : 'store'});
  }
  colonnade(b,p,{x:-8.25,z:-5.80,bays:4,spacing:2.92,post:2.44,radius:1.25,yaw:PI/2});
  b.box(p.roof,-9.22,4.06,-5.80,2.52,.19,12.06);
  b.box(p.trim,-8.00,4.08,-5.80,.21,.24,12.13);
  sign(scene,p,'雾潮港 · 电车站',-7.92,3.87,-5.80,2.41,.40,PI/2);
  const rails = -4.58;
  for (const off of [-.675,.675]) b.box(p.iron,rails+off,.099,-.09,.079,.064,34.72);
  for (let z=-17.46;z<17.26;z+=.49) b.box(p.darkWood,rails,.09,z,1.84,.038,.157,0,false);
  for (const z of [-18.60,-15.2,-8.55,-2.0,4.57,11.37,16.60]) {
    b.cylinder(p.iron,-6.10,1.95,z,.074,3.90);
    b.beam(p.ridge,[-6.10,3.74,z],[rails,3.73,z],.038);
    b.beam(p.iron,[-6.10,3.29,z],[rails-.16,3.73,z],.027);
  }
  b.beam(p.iron,[rails,3.72,-18.60],[rails,3.72,16.6],.016,false);
  railcar(b,p,rails,-3.13);
  sign(scene,p,'末班电车',rails,2.88,-.35,1.14,.24);
  for (const [x,z] of [[2.73,6.64],[-9.08,4.77],[-8.70,-13.13],[8.93,.77],[13.84,-9.80]]) harborCrates(b,p,x,z);
  for (const [x,z] of [[1.70,11.2],[3.90,-4.17],[3.96,3.71],[11,-7.19],[17.17,-12.42]]) bench(b,p,x,z,PI/2);

  for (const z of [-13.86,-6.06,9.71,15.45]) {
    postLight(b,p,glows,-2.28,z,.94);
  }
  for (const z of [1.68,9.71]) {
    const light = new THREE.PointLight('#ffb26b',4.2,4.4);
    light.position.set(-2.34,1.87,z);
    scene.add(light);
  }
  for (const z of [-10.95,2.63,13.01]) {
    b.box(p.gold,-2.92,.082,z,.042,.017,3.57,0,false);
    b.box(p.trim,-2.81,.082,z,.037,.018,3.57,0,false);
  }
  for (const x of [-1.74,1.74]) {
    planters(b,p,random,x,-17.46,2.70,1.08,19);
    balustrade(b,p,x-1.74,-19.45,x+1.74,-19.45,0,false);
  }
  for(const [x,z,r,a] of [[-1.6,-30.45,1.53,.38],[3.86,-24.72,1.13,-.45],[-19.42,4.85,1.38,.37]]) {
    sailboat(b,p,x,z,r,a);
  }
  const lx = 17.92, lz = -17.49;
  b.cylinder(p.foundation,lx,.23,lz,1.34,.42,true);
  const lighthouse = new THREE.CylinderGeometry(.94,1.31,4.01,36,1,true,PI-.42);
  b.shape(lighthouse,painted(p.maps.lighthouse),[lx,2.39,lz],[1,1,1]);
  for (let i = 0; i < 20; i++) {
    const angle = i * TAU/20;
    const point = a => [lx+1.24*Math.sin(a),4.99,lz+1.24*Math.cos(a)];
    b.beam(p.gold,point(angle),point(angle + TAU/20),.022);
    if (i%2===0) {
      const [px,,pz] = point(angle);
      b.cylinder(p.iron,px,4.79,pz,.027,.44);
    }
  }
  for (const y of [.48,4.38,4.56]) b.cylinder(p.trim,lx,y,lz,y>4?1.30:1.14,.16,true);
  warmPool(scene,lx,lz+1.38,2.56,.79);
  b.cylinder(p.warm,lx,5.03,lz,.67,.91,true);
  for (let i=0;i<8;i++) {
    const a = i * TAU / 8;
    b.cylinder(p.iron,lx+.73*Math.cos(a),5.01,lz+.73*Math.sin(a),.038,.92);
  }
  cupola(b,p,lx,lz,5.49,.91,.68);
  for (const [x,,z] of glows) warmPool(scene,x,z,2.04,.91);
  warmPool(scene,rails,.31,3.64,1.31);
  warmPool(scene,1.57,-7.16,3.33,.68);
  for (const z of [-5,-2.87,-1.34]) warmPool(scene,rails+1.23,z,2.42,.72);
  for (const z of [-12.25,.67,10.61]) {
    planters(b,p,random,-7.83,z,1.58,1.06,13);
    tree(b,p,random,-8.53,z,1.51);
  }
  for (const z of [-15.46,5.06,12.43]) planters(b,p,random,4.18,z,1.34,1.57,15);
  glowLights(scene,[...glows,[lx-.39,5.02,lz+.92,3.86],[rails,1.28,-.32,1.22]],830);
  for (const [x,z,s,a] of [[24.3,-3.54,1.7,.82],[11.94,5.57,1.15,-.32],[27.19,-22.4,1.48,.62],[8.68,13.44,.86,-.52]]) sailboat(b,p,x,z,s,a);
  return {
    animate: waves,
    visitors: placeVisitors(scene,b,p,[[-2.88,-.62,1.29,.22],[15.84,-9.66,1.31]]),
    spawn: [-.72,8.06,-.052,.158],
    portraitSpawn: [-2.93,9.22,.076,.157],
    viewpoints: [[-1.02,2.13,.753,-.041],[11.91,-8.67,2.51,.005],[17.76,-10.01,-.125,.218]],
    walkable: area([[-12.1,4.98,-19.41,16.47],[4.83,19.12,-10.69,-6.83],[16.44,19.12,-19.08,-10.46],[4.83,10.85,-1.49,1.57]]),
    obstacles: area([[-14,-9.60,-16.97,-11.23],[-14,-9.60,-9.34,-3.12],[-14,-9.60,-1.13,3.86],[-14,-9.60,6.63,11.88],
      [-5.70,-3.46,-5.83,-.48],[2.21,3.22,6.17,7.11],[-9.54,-8.56,4.30,5.25],[16.60,19.12,-18.88,-16.19],
      [13.31,14.35,-10.26,-9.33],[8.42,9.43,.30,1.24],[-9.24,-8.19,-13.60,-12.66],
      ...[-12.25,.67,10.61].map(z=>[-8.71,-6.96,z-.63,z+.63]),
      ...[-15.46,5.06,12.43].map(z=>[3.47,4.89,z-.84,z+.84]),
      ...[-1.74,1.74].map(x=>[x-1.4,x+1.4,-18.06,-16.86]),
      ...[-11.64,-8.72,-5.80,-2.88,.04].map(z=>[-8.53,-7.96,z-.25,z+.25])]),
  };
}

function makeLantern(scene, b, random, map) {
  const p = palette(map,{
    wall:'#c79888',foundation:'#735d68',trim:'#deb897',roof:'#4e4965',ridge:'#957382',door:'#4b3f56',tint:'#c888a4',
  });
  const glows = [];

  paving(b,p,[-14.8,14.8,-21.8,17.5]);
  const rows = [[11.88,5.66,6.88], [4.76,7.19,6.51], [-2.10,6.62,6.87], [-9.37,8.03,6.60], [-17.48,6.83,7.81]];
  for (const side of [-1,1]) {
    for (const [index,[z,height,width]] of rows.entries()) {
      const x = side * (8.54 + (index % 3 === 0 ? .35 : 0));
      townhouse(b,p,{x,z,width,depth:5.50,height,yaw:-side*PI/2,
        style:['cafe','store','cafe','villa','store'][(index+Number(side>0))%5]});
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
    for (const z of [-19.7,11.7,15.7]) bench(b,p,side*4.28,z,-side*PI/2);
  }

  p.velvet = material('#9e3245');
  p.coral = material('#ec9568');
  p.copper = material('#cf7835', {roughness:.28,metalness:.38});
  const soup = shop(scene,b,p,glows,{x:-5.8,z:5.46,yaw:PI/2,w:3.39,label:'一碗热汤',kind:'soup'});
  shop(scene,b,p,glows,{x:5.79,z:-4.73,yaw:-PI/2,w:3.36,label:'迟来的咖啡',kind:'cafe'});
  shop(scene,b,p,glows,{x:-5.82,z:-11.73,yaw:PI/2,w:2.42,label:'灯油铺',kind:'lamp'});
  for (const [x,z] of [[3.36,4.31],[3.09,-8.40],[-3.82,-3.64]]) terrace(b,p,glows,x,z);
  for (const x of [-6.11,0,6.11]) {
    townhouse(b,p,{x,z:21.37,width:6.07,depth:6.6,height:x===0?8.78:6.65,yaw:PI,style:x===0?'cafe':'store'});
    townhouse(b,p,{x,z:-34.83,width:6.07,depth:5.29,height:6.7+random()*2,base:1.4,style:x===0?'villa':'store'});
  }
  paving(b,p,[-7.6,7.6,17.5,18.31]);
  for (let i=0;i<9;i++) {
    b.box(p.trim,0,.081*i,-29.16-i*.362,12,.182*(i+1),.39);
    b.box(p.gold,0,.17*i+.09,-28.97-i*.362,7.25,.032,.034);
  }
  for (const side of [-1,1]) {
    for (const z of [-26.59,-30.12,17.41]) {
      tree(b,p,random,side*5.97,z,1.76,true);
    }
    for (const z of [-23.44,-25.77,-28.06]) {
      foliage(b,p.flowers,side*4.99,.62,z,2.66,1.71,z);
    }
  }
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
    townhouse(b,p,{x,z,width:5.3,depth:5.4,height:5.7+random()*2.2,yaw:x>0?-PI/2:PI/2,style:z > 0 ? 'villa' : 'store'});
  }
  paving(b,p,[-5.52,5.52,-29.0,-21.78]);
  medallion(b,p,0,-16.65,2.95);
  const pool = ornamentalPool(scene,b,p,random,0,-16.65,.64);
  glowLights(scene,glows,545);
  const motes = driftingLights(scene,random,[-5.2,5.2,-21,16],'#e9ac58',32,4.9);
  return {
    animate(time) { pool(time); motes(time); soup(time); },
    visitors: placeVisitors(scene,b,p,[[-3.69,6.74,1.23],[3.63,-5.68,1.28,.11]]),
    spawn:[-1.68,12.11,.094,.069],
    portraitSpawn: [-1.6,13.46,.149,.061],
    viewpoints:[[-.48,6.42,1.489,-.04],[.78,-4.16,-1.353,-.061],[.36,-23.26,-3.02,.17]],
    walkable: area([[-5.62,5.62,-28.57,16.75]]),
    obstacles: area([
      [-5.7,-4.40,3.74,7.19],[4.37,5.7,-6.50,-3.05],[-5.58,-4.48,-13.17,-10.45],
      [-1.18,1.18,-17.82,-15.46],
      ...[[3.36,4.31],[3.09,-8.40],[-3.82,-3.64]].map(([x,z])=>[x-.55,x+.55,z-1.16,z+1.16]),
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
      const limit=i===1 ? (front ? 3.14 : 2.48) : .50;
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
  const p=palette(map,{wall:'#b4b4a1',foundation:'#aeb09d',trim:'#dfdaba',roof:'#3d776d',ridge:'#80a697',door:'#365854',tint:'#fffdf1'});
  floor(b, p.grass, [-15, 15, -25.2, 19.56], -.019, 5);
  paving(b,p,[-5.75,5.75,-22.88,9.35]);
  paving(b,p,[-13.52,13.52,9.41,12.53]);
  paving(b,p,[-2.05,2.05,12.55,19.46]);
  paving(b,p,[-13.34,-6.39,-3.83,8.94]);
  paving(b,p,[6.38,13.31,-3.83,8.94]);
  paving(b,p,[-13.34,13.31,-23.8,-21.9],.104);

  const panes = greenhouseGlass(map.day);
  gardenDoors(b,p,random);
  vault(scene,b,p,0,-21.41,8.34,12.17,3.05,3.40,panes);
  vault(scene,b,p,-10.11,-4.26,8.31,6.01,2.19,1.66,panes,false);
  vault(scene,b,p,10.11,-4.26,8.31,6.01,2.19,1.66,panes,false);

  for (const z of [8.39,-21.45]) {
    colonnade(b,p,{x:0,z,bays:1,spacing:3.11,post:2.55,radius:1.00});
    b.box(p.gold,0,3.93,z,1.04,.11,.14);
    b.sphere(p.gold,0,4.08,z,.15,.18,.16);
    sign(scene,p,'浮云温室',0,3.81,z+.377,1.68,.43);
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
        leafSpray(b,p,random,x,.44,z,1.08);
        leafSpray(b,p,random,x-.44,.44,z+.62,.72);
        leafSpray(b,p,random,x+.29,.44,z-.70,.94);
      }
    }
    for(const z of [-1.88,-10.74,6.36,-19.53]) {
      const size= .32+random()*.18;
      b.cylinder(p.wood,x,.26,z,size,.52,true);
      b.cylinder(p.trim,x,.52,z,size+.034,.10,true);
      leafSpray(b,p,random,x,.55,z,1.27);
    }
    for (const z of [-16,-8,0,7]) {
      climbingGarden(b,p,random,Math.sign(x)*5.82,3.05,z-2.0,3.90,false);
      postLight(b,p,null,Math.sign(x)*5.65,z+2.05,.83);
    }
  }
  for (const side of [-1,1]) {
    for (const z of [3.42,6.20,.21,-2.65]) {
      planters(b,p,random,side*10.23,z,2.87,1.94,18);
      leafSpray(b,p,random,side*10.55,.45,z,.87);
    }
    for (const [x,z,size] of [[14,7,1.77],[15.8,-1,2.28],[16,-12,2.35],[9.8,-17,2.48],[20.23,16,1.91],[9.53,16.5,1.65],[5.41,17.58,1.68]]) {
      tree(b,p,random,x*side,z,size,z > -10);
      for(let i=0;i<3;i++) leafSpray(b,p,random,x*side + (random()-.5)*1.9,.06,z + (random()-.5)*1.9,.60+random()*.26);
    }
    for(const [x,z] of [[3.89,14.22],[9.56,11.84],[13.43,10.19],[7.7,-17.89],[9.53,-21.23]]) postLight(b,p,null,side*x,z,.98);
    for (const z of [10.39,17.06]) planters(b,p,random,side*6.00,z,3.36,2.40,23);
    for (const z of [13.72,16.18,18.55]) {
      for (const x of [2.5,8.24,11.43,13.8]) {
        foliage(b,p.flowers,side*x,.51,z,2.63,1.48,random()*PI);
        foliage(b,p.fern,side*(x+.62),.67,z,2.26,1.69,random()*PI);
      }
    }
    for (const z of [10.29,15.47]) bench(b,p,side*3.61,z,-side*PI/2);
    balustrade(b,p,side*14.87,-25.1,side*14.87,19.4);
    balustrade(b,p,side*14.87,-25.1,side*2.06,-25.1);
  }

  balustrade(b,p,-14.87,19.4,14.87,19.4);
  for (const x of [-11.91,-7.9,-2.15,2.15,7.9,11.91]) {
    foliage(b,p.flowers,x,.55,19.14,3.21,1.65);
  }
  medallion(b,p,0,-16.15,3.83);
  medallion(b,p,0,2.04,2.62);
  const water = ornamentalPool(scene,b,p,random,0,-16.15,.90);
  const sunlight = driftingLights(scene,random,[-5.4,5.4,-21.0,8.2],'#e3f4c8',52,4.1);
  return {
    animate(time) { water(time); sunlight(time); },
    visitors: placeVisitors(scene,b,p,[[1.63,-14.84,1.37,.23],[-1.79,8.99,1.41]]),
    spawn:[.32,18.37,.045,.14],
    viewpoints:[[1.35,-3.81,-.98,-.017],[.22,-11.96,-.184,-.037],[-8.52,12.12,-.95,.126]],
    walkable:area([[-14.22,14.22,8.55,19.20],[-1.28,1.28,7.51,9.57],[-5.79,5.79,-21.16,8.06],
      [-12.76,-7.32,-3.88,8.02],[7.32,12.76,-3.88,8.02],[-10.95,-9.27,7.39,10.25],[9.27,10.95,7.39,10.25]]),
    obstacles:area([
      [-1.69,1.69,-17.81,-14.49],
      ...[-1,1].flatMap(side=>[2.5,8.24,11.43,13.8].map(x=>[side*x-.53,side*x+.53,13.02,19.14])),
      [-1.61,-.85,6.9,8.42],[.85,1.61,6.9,8.42],
      [-1.61,-.85,-21.16,-20.1],[.85,1.61,-21.16,-20.1],
      ...[-4.4,4.4].flatMap(x=>[4.29,.15,-4.26,-8.66,-13.06,-17.56].map(z=>[x-.85,x+.85,z-1.38,z+1.38])),
      ...[-4.4,4.4].flatMap(x=>[-1.88,-10.74,6.36,-19.53].map(z=>[x-.46,x+.46,z-.46,z+.46])),
      ...[-10.23,10.23].flatMap(x=>[3.42,6.20,.21,-2.65].map(z=>[x-1.46,x+1.46,z-.99,z+.99])),
      ...[-6,6].flatMap(x=>[10.39,17.06].map(z=>[x-1.71,x+1.71,z-1.22,z+1.22])),
    ]),
  };
}

const setups = {
  clock: { create:makeClock, seed:2853, panorama:'sunset', offset:[.238,.277], disc:.134, sky:'#f7def5', horizon:'#f9ad98',
    light:'#ffc790', shadow:'#9380af', sun:[-9,16,12], fog:.014, ambient:1.68, key:3.27 },
  tide: { create:makeTide, seed:5734, panorama:'night', offset:[.219,.302], disc:.282, sky:'#9fbeff', horizon:'#6b71ad',
    light:'#90c4ff', shadow:'#8876b5', sun:[16,14,-7], fog:.013, ambient:1.48, key:2.07 },
  lantern: { create:makeLantern, seed:9273, panorama:'sunset', offset:[.58,.285], disc:.134, tint:'#afb0f2', sky:'#a8a1d7', horizon:'#ca91b4',
    light:'#ffc7a4', shadow:'#b4798a', sun:[-7,8,11], fog:.016, ambient:1.77, key:1.92 },
  garden: { create:makeGarden, seed:4217, panorama:'day', offset:[.575,.323], sky:'#d9edff', horizon:'#d6eceb',
    light:'#fff0c2', shadow:'#869998', sun:[-10,18,7], fog:.013, ambient:1.53, key:3.10 },
};

export function createDistrict(id, shadowSize, images) {
  const setup = setups[id];
  if (!setup) throw new Error(`Unknown district ${id}`);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(setup.horizon);
  scene.fog = new THREE.FogExp2(setup.horizon,setup.fog);
  const maps = worldTextures(images);
  addAtmosphere(scene,setup,maps[setup.panorama]);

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
  const model = setup.create(scene,b,seededRandom(setup.seed),maps);
  for (const { position: { x, z } } of model.visitors) {
    b.block(x, z, .72, .72);
  }
  model.obstacles.push(...b.obstacles);
  b.finish();
  return { scene, ...model };
}
