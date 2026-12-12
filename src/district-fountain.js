import * as THREE from 'three';
import { fountainSpray } from './district-atmosphere.js';
import { contact, material } from './district-geometry.js';

const circle = Math.PI * 2;
const stem = new THREE.LatheGeometry([
  [.49,0],[.5,.12],[.35,.19],[.35,.23],[.22,.28],[.31,.42],[.29,.53],[.19,.63],
  [.20,.73],[.41,.79],[.61,.88],[.66,.96],[.63,1.014],[.56,1.01],[.54,.93],[.12,.92],
].map(pair => new THREE.Vector2(...pair)), 32);
const tube = new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(
  new THREE.Vector3(.11,1.53,0), new THREE.Vector3(.97,2.24,0), new THREE.Vector3(1.32,.535,0)),
  22, .018, 6, false);
const lip = new THREE.TorusGeometry(1, .049, 8, 64);
const hoop = new THREE.TorusGeometry(1, .016, 6, 32);

export function ornamentalPool(scene, b, p, random, x, z, size = 1) {
  const stream = material('#a7e7ff', { roughness: .16, transparent: true, opacity: .63, emissive: '#52aebc' });
  const surface = new THREE.ShaderMaterial({
    uniforms: { mosaic: { value: p.maps.mosaic }, time: { value: 0 } },
    vertexShader: `varying vec2 coord;
      void main() {
        coord = uv;
        gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position,1.);
      }`,
    fragmentShader: `varying vec2 coord;
      uniform sampler2D mosaic;
      uniform float time;
      void main(){
        vec2 p = coord - 0.5;
        float r = length(p);
        float wave = sin(r * 87. - time * 4. + 2.2 * sin(28. * p.x + time));
        float swell = cos(r * 56. - 2. * time + sin(p.y * 48. - time * .7));
        float light = pow(max(0.,wave * .52 + swell * .48), 4.);
        vec3 tile = texture2D(mosaic, coord + vec2(wave, swell) * .009).rgb;
        gl_FragColor = vec4(tile * (.98 - .47 * smoothstep(.34,.50,r)) + vec3(.36,.75,.92) * light,1.);
        #include <colorspace_fragment>
      }`,
  });
  const torus = (geometry, mat, y, radius, depth = 1) =>
    b.shape(geometry, mat, [x,y,z], [radius*size,radius*size,depth], [-Math.PI/2]);
  const water = (y,r) => b.shape(new THREE.CircleGeometry(r*size,64),surface,[x,y,z],[1,1,1],[-Math.PI/2],false);
  contact(b,p,x,.091,z,5.68*size,5.68*size);
  b.cylinder(p.foundation,x,.11,z,1.83*size,.22,true);
  b.cylinder(p.wall,x,.31,z,1.71*size,.23);
  b.cylinder(p.trim,x,.436,z,1.73*size,.091);
  torus(lip,p.gold,.227,1.68,.42);
  torus(lip,p.trim,.53,1.67,1.61);
  torus(hoop,p.gold,.562,1.59);
  water(.516,1.646);
  b.shape(stem,p.trim,[x,.51,z],[size,1,size]);
  torus(lip,p.gold,.738,.363,.43);
  torus(lip,p.gold,1.228,.235,.66);
  torus(lip,p.gold,1.49,.646,.57);
  water(1.509,.59);
  b.sphere(p.gold,x,1.55,z,.166,.138,.166);
  b.sphere(p.shine,x,1.69,z,.082,.087,.082);
  for (let i = 0; i < 8; i++) {
    const a = i*circle/8;
    b.shape(tube, stream, [x,0,z], [size,1,size], [0,a], false);
    const dx = Math.cos(a)*size, dz = -Math.sin(a)*size;
    b.shape(hoop,stream,[x+dx*1.32,.529,z+dz*1.32],[.146,.146,.27],[-Math.PI/2],false);
    b.sphere(p.gold,x+dx*1.67,.62,z+dz*1.67,.057,.066,.057);
  }
  const spray = fountainSpray(scene, random, x, .54, z, 1.51 * size);
  const small = fountainSpray(scene, random, x, 1.55, z, .53 * size);
  return time => {
    surface.uniforms.time.value = time;
    spray(time);
    small(time + .4);
  };
}
