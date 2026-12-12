import * as THREE from 'three';
import { Reflector } from 'three/addons/objects/Reflector.js';
import { contact, material, panelGeometry } from './district-geometry.js';

const PI = Math.PI;

// The reflected camera is only needed when the view changes. The wave pass runs separately.
export function harborWater(scene) {
  const water = new Reflector(new THREE.PlaneGeometry(251, 251), {
    textureWidth: 512, textureHeight: 384, multisample: 0,
    shader: {
      ...Reflector.ReflectorShader,
      vertexShader: `uniform mat4 textureMatrix;
        varying vec2 worldPoint;
        varying vec4 reflected;
        void main() {
          worldPoint = (modelMatrix * vec4(position,1.)).xz;
          reflected = textureMatrix * vec4(position,1.);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.);
        }`,
      fragmentShader: `uniform sampler2D tDiffuse;
        uniform float time;
        varying vec2 worldPoint;
        varying vec4 reflected;
        void main() {
          vec2 p = worldPoint;
          float range = length(p - cameraPosition.xz);
          float swell = sin(p.y * 5.7 + p.x * 1.8 + time + sin(p.x*3.5 - time*.5));
          float crossWave = cos(p.x * 4.9 - p.y * 8.4 + sin(3.4*p.y+time) + time*.66);
          float crease = sin(p.y*22.0 + p.x*7.0 + swell*2.7 + time*1.2);
          vec2 ripple = vec2(crossWave*.6 + crease*.4, swell*.58 + crease*.26 + crossWave*.16);
          vec2 sampleAt = reflected.xy/reflected.w + ripple * vec2(.009,.035);
          vec3 reflection = texture2D(tDiffuse, sampleAt).rgb;
          float crest = pow(max(0., .42*swell + .38*crossWave + .20*crease), 10.);
          vec3 deep = mix(vec3(.002,.025,.11), vec3(.003,.17,.23), .38+.29*swell+.18*crossWave);
          vec3 color = mix(deep, reflection, .46 + .32*smoothstep(4.,52.,range));
          color += vec3(.31,.75,.87)*crest;
          color = mix(color, vec3(.095,.122,.315),smoothstep(50.,122.,range));
          gl_FragColor=vec4(color,1.);
          #include <colorspace_fragment>
        }`,
    },
  });
  water.getRenderTarget().texture.type = THREE.UnsignedByteType;
  water.material.uniforms.time = { value: 0 };
  water.rotation.x = -PI/2;
  water.position.y = -.55;
  const reflect = water.onBeforeRender.bind(water);
  const lastView = new THREE.Matrix4();
  const projection = new THREE.Matrix4();
  water.onBeforeRender = (renderer, scene, camera) => {
    if (lastView.equals(camera.matrixWorld) && projection.equals(camera.projectionMatrix)) return;
    lastView.copy(camera.matrixWorld);
    projection.copy(camera.projectionMatrix);
    reflect(renderer, scene, camera);
  };
  scene.add(water);
  return time => { water.material.uniforms.time.value = time; };
}

export function railcar(b,p,x,z) {
  const body = material('#146568', { roughness:.28, metalness:.26 });
  contact(b,p,x,.091,z,3.96,8.23);
  b.box(p.iron,x,.52,z,2.05,.26,5.26);
  b.box(body,x,1.67,z,2.14,2.14,5.31);
  b.box(p.gold,x,.60,z,2.20,.066,5.40);
  b.box(body,x,2.78,z,2.34,.14,5.55);
  b.box(p.gold,x,2.72,z,2.35,.043,5.57);
  b.box(body,x,2.95,z,1.64,.24,4.36);
  for (const side of [-1,1]) {
    const px = x+side*1.079;
    b.shape(panelGeometry, p.fronts['tram-side'],[px,1.665,z],[5.3,2.10,1],[0,side*PI/2],false);
    b.shape(panelGeometry, p.fronts['tram-front'],[x,1.665,z+side*2.66],[2.14,2.1,1],[0,side>0?0:PI],false);
    b.box(p.gold,px,1.63,z,.068,.038,5.33);
    for (const dz of [-2.65,2.65]) {
      b.cylinder(p.gold,px,1.66,z+dz,.041,2.12);
      b.cylinder(p.gold,px+side*.108,1.29,z+dz*.89,.024,1.12);
      for (const y of [.73,1.85]) b.beam(p.gold,[px,y,z+dz*.89],[px+side*.108,y,z+dz*.89],.023);
      b.box(p.iron,px,.42,z+dz*.84,.37,.064,.74);
    }
    for (const dz of [-1.76,-1.22,1.22,1.76]) {
      b.cylinder(p.iron,x+side*.78,.39,z+dz,.26,.25,false,[0,0,PI/2]);
      b.cylinder(p.gold,x+side*.914,.39,z+dz,.106,.039,false,[0,0,PI/2]);
    }
    b.disk(p.gold,x,1.27,z+side*2.67,.254,.19);
    b.sphere(p.warm,x,1.27,z+side*2.77,.196,.196,.089);
    b.box(p.iron,x,.48,z+side*2.76,1.75,.15,.22);
    b.box(p.gold,x,.51,z+side*2.88,1.77,.032,.054);
    b.box(p.gold,x+side*.80,3.08,z,.063,.042,4.47);
    for(let i=-4;i<=4;i++) b.box(p.iron,x+side*.82,2.96,z+i*.43,.048,.092,.36);
    b.beam(p.gold,[x+side*.38,3.09,z-.82],[x+side*.26,3.42,z-.17],.028);
    b.beam(p.iron,[x+side*.26,3.42,z-.17],[x+side*.31,3.72,z-.72],.024);
  }
  b.box(p.gold,x,3.728,z-.72,1.05,.037,.075);
}

const sail = new THREE.BufferGeometry();
sail.setAttribute('position', new THREE.Float32BufferAttribute([
  0,0,0, 1,0,0, .37,.33,.18, 0,0,0, .37,.33,.18, 0,1,0, .37,.33,.18, 1,0,0, 0,1,0,
],3));
sail.computeVertexNormals();

export function sailboat(b,p,x,z,size,yaw) {
  const at = (u,y,v=0) => [x+size*(u*Math.cos(yaw)+v*Math.sin(yaw)), -.55+size*y,
    z+size*(v*Math.cos(yaw)-u*Math.sin(yaw))];
  const cloth = material('#e7d9bb',{side:THREE.DoubleSide});
  const blue = material('#4192a6',{side:THREE.DoubleSide});
  for (let i=0;i<5;i++) {
    b.sphere(i===4?p.gold:p.darkWood,...at(0,.067*i),size*(1.31+i*.088),.081*size,(.32+i*.058)*size);
  }
  b.cylinder(p.wood,...at(0,1.74),.029*size,3.17*size);
  for (const side of [-1,1]) {
    const a=at(side*1.51,.21);
    b.beam(p.trim,a,at(0,3.27),.009*size,false);
    b.beam(p.darkWood,at(0,.52),at(side*1.27,.52),.032*size);
    b.shape(sail,side>0?blue:cloth,at(side*.06,.55),[1.15*size,(side>0?2.32:1.78)*size,size],
      [0,yaw+(side>0?0:PI)]);
    b.sphere(p.warm,...at(side*1.44,.35),.05,.07,.05);
  }
}
