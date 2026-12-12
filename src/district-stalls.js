import * as THREE from 'three';
import { contact, foliage, material, panelGeometry } from './district-geometry.js';
import { painted } from './district-surfaces.js';
import { lantern, sign, warmPool } from './district-details.js';

const PI = Math.PI;
const scallop = new THREE.SphereGeometry(1,10,6);
const ring = new THREE.TorusGeometry(1, .113, 6, 28);
const pot = new THREE.LatheGeometry([
  [0,0],[.59,0],[.86,.2],[1,.55],[.95,.87],[1,.93],[1,1],[.92,1],[.9,.87],[0,.86],
].map(pair => new THREE.Vector2(...pair)),24);

function steam(scene, x, z) {
  const mist = new THREE.Points(new THREE.BufferGeometry(), new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 } },
    vertexShader: `uniform float time; varying float alpha;
      void main(){
        float phase = fract(position.y + time * .39);
        vec3 p = position;
        p.y = .85 * phase;
        p.x += .083*sin(phase*6. + time) + .063*phase;
        p.z += .13*sin(phase*9. - time*1.1);
        vec4 eye = modelViewMatrix * vec4(p,1.);
        gl_Position = projectionMatrix * eye;
        gl_PointSize = clamp((97.+phase*141.) / -eye.z, 2., 122.);
        alpha = .296 * sin(3.1416 * phase);
      }`,
    fragmentShader: `varying float alpha;
      void main() {
        float fade = max(0.,1.-2.*length(gl_PointCoord-.5));
        gl_FragColor = vec4(1.,.79,.64,fade*fade*alpha);
      }`,
  }));
  mist.geometry.setAttribute('position', new THREE.Float32BufferAttribute(
    Array.from({length:48},(_,i)=>[.124*Math.cos(i*3.61),i/48,.106*Math.sin(i*4.63)]).flat(),3));
  mist.position.set(x,1.63,z);
  scene.add(mist);
  return time => { mist.material.uniforms.time.value = time; };
}

function porcelainCup(b,p,x,y,z,angle) {
  b.cylinder(p.trim,x,y,z,.157,.026);
  b.shape(pot,p.trim,[x,y+.014,z],[.103,.145,.103]);
  b.shape(ring,p.gold,[x,y+.145,z],[.104,.104,.049],[PI/2]);
  b.shape(ring,p.trim,[x+Math.cos(angle)*.104,y+.093,z-Math.sin(angle)*.104],
    [.049,.047,.093],[0,angle]);
  b.cylinder(p.darkWood,x,y+.15,z,.09,.006);
}

export function terrace(b,p,glows,x,z) {
  contact(b,p,x,.078,z,2.04,2.08);
  b.cylinder(p.iron,x,.146,z,.34,.12);
  b.cylinder(p.iron,x,.46,z,.065,.67);
  b.cylinder(p.darkWood,x,.82,z,.54,.098);
  b.cylinder(p.trim,x,.88,z,.55,.042);
  b.cylinder(p.gold,x,.851,z,.554,.031);
  porcelainCup(b,p,x+.21,.91,z+.16,0);
  b.shape(pot,p.roof,[x-.14,.91,z-.1],[.117,.21,.117]);
  foliage(b,p.flowers,x-.14,1.21,z-.1,.45,.36);
  lantern(b,p,glows,x+.16,1.12,z-.18,.58);
  for (const side of [-1,1]) {
    const cz = z+.81*side;
    for(const u of [-1,1]) for(const v of [-1,1]) {
      b.cylinder(p.iron,x+.17*u,.29,cz+.153*v,.025,.46);
    }
    b.cylinder(p.gold,x,.53,cz,.29,.069);
    b.sphere(p.velvet,x,.58,cz,.278,.071,.278);
    b.shape(ring,p.gold,[x,.908,cz+.235*side],[.213,.227,.213]);
    b.sphere(p.velvet,x,.902,cz+.235*side,.176,.196,.037);
  }
}

export function shop(scene,b,p,glows,{x,z,yaw,w,label,kind}) {
  const s = Math.sin(yaw), c = Math.cos(yaw);
  const at = (u,y,v) => [x+u*c+v*s, y, z-u*s+v*c];
  const block = (mat,u,y,v,width,height,length) => b.box(mat,...at(u,y,v),width,height,length,yaw);
  const cafe = kind==='cafe';
  const front = painted(cafe ? p.maps.cupboard : p.maps.market);
  const cloth = painted(p.maps.awning,cafe ? '#ffd3b3':'#ffffff');
  cloth.side = THREE.DoubleSide;
  b.shape(panelGeometry,cloth,at(0,2.986,.867),[w+.18,1.81,1],[-1.21,yaw,0,'YXZ']);
  for (let i=0;i<10;i++) {
    const px = (i-4.5)*w/10;
    b.shape(scallop,i%2?p.velvet:p.coral,at(px,2.635,1.717),
      [w*.05,.124,.031],[0,yaw],false);
  }
  b.beam(p.gold,at(-w/2,2.682,1.71),at(w/2,2.682,1.71),.028);
  block(p.darkWood,0,.675,.93,w*.88,1.17,.81);
  b.shape(panelGeometry,front,at(0,.68,1.344),[w*.88,1.099,1],[0,yaw],false);
  for (const side of [-1,1]) {
    const face = at(side*w*.444,.69,.93);
    b.shape(panelGeometry,front,face,[.807,1.097,1],[0,yaw+side*PI/2],false);
  }
  block(p.gold,0,.139,.98,w*.91,.07,.78);
  block(p.gold,0,1.229,.98,w*.91,.057,.78);
  block(p.trim,0,1.30,.97,w*.94,.097,.93);
  for(const side of [-1,1]) {
    const u = side*w*.45;
    block(p.darkWood,u,1.45,1.37,.084,2.76,.084);
    for(const y of [.16,1.22,2.68]) block(p.gold,u,y,1.37,.119,.087,.118);
    b.beam(p.wood,at(u,2.84,1.38),at(u,3.30,.02),.039);
    b.beam(p.gold,at(u,2.27,1.38),at(u,3.12,.54),.023);
    const [px,py,pz] = at(u*.83,2.30,1.58);
    lantern(b,p,glows,px,py,pz,.86);
    b.beam(p.gold,[px,py+.25,pz],[px,2.716,pz],.021);
  }
  const [sx,,sz] = at(0,3.39,.31);
  block(p.gold,0,3.39,.23,w*.77,.496,.11);
  sign(scene,p,label,sx,3.39,sz,w*.76,.467,yaw);
  const [lx,,lz] = at(0,1.84);
  warmPool(scene,lx,lz,2.72,1.07);
  const light = new THREE.PointLight('#ffb36b',7.2,4.8,2);
  light.position.set(lx,2.1,lz);
  scene.add(light);
  if (kind==='soup') {
    const [px,,pz] = at(-.62,0,1.03);
    b.shape(pot,p.copper,[px,1.37,pz],[.379,.334,.379]);
    b.cylinder(p.warm,px,1.682,pz,.34,.014);
    for (const y of [1.401,1.654,1.694]) {
      const r = y < 1.6 ? .282 : .377;
      b.shape(ring,p.gold,[px,y,pz],[r,r,.11],[PI/2]);
    }
    for (const u of [-1,1]) b.shape(ring,p.gold,at(-.62+u*.37,1.58,1.03),[.104,.091,.154],[0,yaw]);
    b.beam(p.wood,at(-.63,1.62,.97),at(-.27,2.04,.92),.025);
    for(const u of [.16,.57,1]) {
      b.shape(pot,p.trim,at(u,1.36,1.19),[.163,.128,.163]);
      b.sphere(p.coral,...at(u,1.49,1.19),.14,.059,.14);
      for (let i=0;i<4;i++) b.sphere(p.warm,...at(u+.06*Math.cos(i*1.56),1.544,1.19+.06*Math.sin(i*1.56)),.044,.031,.05);
    }
    return steam(scene,px,pz);
  }
  if (cafe) {
    for (const u of [-.58,-.16,.27]) {
      const [px,py,pz] = at(u,1.37,1.18);
      porcelainCup(b,p,px,py,pz,yaw);
    }
    b.shape(pot,p.trim,at(.84,1.36,.96),[.161,.277,.161]);
    foliage(b,p.flowers,...at(.84,1.84,.96),.74,.61);
    for(const y of [1.39,1.67,1.99]) b.cylinder(p.gold,...at(-1, y, .89),.204,.056);
    b.cylinder(p.copper,...at(-1,1.69,.89),.173,.61);
    b.sphere(p.copper,...at(-1,2,.89),.19,.125,.192);
    b.sphere(p.gold,...at(-1,2.14,.89),.043,.06,.043);
    b.beam(p.gold,at(-1,1.71,.88),at(-.77,1.66,1.19),.028);
  } else {
    for (const u of [-.59,0,.63]) lantern(b,p,glows,...at(u,1.64,1.07),.86);
  }
}
