import * as THREE from 'three';
import { foliage, panelGeometry } from './district-geometry.js';
import { painted } from './district-surfaces.js';
import { climbingGarden, lantern } from './district-details.js';

const PI = Math.PI;
const arch = new THREE.TorusGeometry(1, .037, 9, 48, PI);
const rosette = new THREE.TorusGeometry(1, .067, 8, 24);
const filigree = new THREE.CircleGeometry(1, 36, 0, PI);

// Reflect the same environment the player sees through the roof, with stronger grazing highlights.
export function greenhouseGlass(day) {
  return new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { sky: { value: day } },
    vertexShader: `varying vec3 eye; varying vec3 n;
      void main() {
        eye = (modelMatrix * vec4(position,1.)).xyz - cameraPosition;
        n = mat3(modelMatrix) * normal;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
      }`,
    fragmentShader: `varying vec3 eye; varying vec3 n; uniform sampler2D sky;
      void main() {
        vec3 dir = normalize(eye);
        vec3 normal = normalize(n);
        vec3 ray = reflect(dir,normal);
        float f = pow(1.0 - abs(dot(dir,normal)), 2.2);
        float spec = pow(max(0., dot(ray, normalize(vec3(-10.,18.,7.)))), 41.);
        vec2 coord = vec2(atan(ray.x,-ray.z)*.31831+.575, abs(ray.y)*.64+.323);
        coord.x = 1. - abs(fract(coord.x*.5)*2. - 1.);
        vec3 glass = mix(vec3(.15,.56,.54), texture2D(sky,coord).rgb, .75);
        gl_FragColor = vec4(glass+spec*.8, .14+.45*f+.38*spec);
        #include <colorspace_fragment>
      }`,
  });
}

export function gardenDoors(b,p,random) {
  const fretwork = painted(p.maps.glass, '#fffde3', true);
  for (const end of [8.39,-21.45]) {
    const front = end > 0 ? 1 : -1;
    for (const side of [-1,1]) {
      const x = side*1.53;
      // The hinges frame a clear path. The leaves stay open toward the garden.
      const yaw = -front*side*1.12;
      const position = (along,y) => [x - side*Math.cos(yaw)*along,y,end + side*Math.sin(yaw)*along];
      b.shape(panelGeometry, fretwork, position(.735,1.37),[1.47,2.53,1],[0,yaw],false);
      for (const along of [0,1.47]) {
        b.box(p.roof,...position(along,1.36),.08,2.62,.11,yaw);
        b.cylinder(p.gold,...position(along,1.35),.048,2.69);
        b.sphere(p.gold,...position(along,2.73),.07,.083,.07);
      }
      for (const y of [.15,.51,2.61]) b.box(p.gold,...position(.735,y),1.5,.075,.075,yaw);
      b.sphere(p.gold,...position(1.32,1.14),.088,.084,.089);
      for (const column of [2.24,3.87,5.53]) {
        b.box(p.gold,side*column,2.73,end+.09,.093,4.24,.11);
      }
      for (const column of [3.06,4.68]) {
        b.shape(panelGeometry,fretwork,[side*column,1.69,end+.12],[1.58,2.17,1],[],false);
        b.shape(rosette,p.gold,[side*column,3.32,end+.12],[.52,.52,1]);
      }
      for (let i = 0; i < 4; i++) {
        foliage(b,i===2?p.fern:p.flowers,side*(2.45+i*1.05),.56,end+front*.47,1.88,1.38,i*.9);
      }
      lantern(b,p,null,x*1.29,2.53,end+.38,.97);
      climbingGarden(b,p,random,side>0?1.34:-5.91,3.29,end,4.66);
    }
    b.shape(filigree,fretwork,[0,3.87,end+.135],[3.47,2.32,1],[],false);
    for (const span of [3.52,3.73]) {
      b.shape(arch,p.gold,[0,3.88,end+.07],[span,2.31,1]);
    }
    b.shape(arch,p.gold,[0,3.05,end],[6.08,3.40,1]);
    b.shape(arch,p.trim,[0,3.05,end-.04],[6.22,3.59,1]);
    b.box(p.gold,0,3.83,end+.09,10,.084,.123);
    for (const u of [-5.09,-2.82,2.82,5.09]) climbingGarden(b,p,random,u-.97,6.19-u*u*.085,end+.08,2.08);
    for (const y of [4.12,4.62,5.15,5.64]) b.sphere(p.gold,0,y,end+.16,.06,.064,.06);
    b.cylinder(p.gold,0,6.97,end,.047,1.13);
    b.sphere(p.gold,0,7.26,end,.168,.19,.168);
    b.cone(p.gold,0,7.77,end,.085,.74);
  }
  for (const z of [-17.47,-9.53,-1.60,6.36]) {
    for (const side of [-1,1]) {
      const x=side*3.11;
      b.beam(p.gold,[x,5.96,z],[x,3.73,z],.024,false);
      b.cylinder(p.darkWood,x,3.74,z,.38,.35);
      b.cylinder(p.gold,x,3.86,z,.398,.074);
      foliage(b,p.flowers,x,4.04,z,1.36,.96,random()*PI);
      foliage(b,p.vine,x,3.26,z,1.56,1.38,random()*PI);
    }
  }
}
