import * as THREE from 'three';

const PI = Math.PI;

// Map the horizon in camera direction only. The far skyline stays still as the player walks.
// Mirror the landscape on the return half turn. The night and sunset skies
// reuse only the unlit part there so the sun and moon appear once per orbit.
export function addAtmosphere(scene, setup, map) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(1, 40, 24), new THREE.ShaderMaterial({
    uniforms: {
      panorama: { value: map }, offset: { value: new THREE.Vector2(...setup.offset) },
      lightDisc: { value: setup.disc || 0 },
      tint: { value: new THREE.Color(setup.tint || '#ffffff') },
    },
    side: THREE.BackSide, depthWrite: false,
    vertexShader: `varying vec3 ray;
      void main() {
        ray = position;
        vec4 projected = projectionMatrix * vec4(mat3(viewMatrix) * ray, 1.0);
        gl_Position = projected.xyww;
      }`,
    fragmentShader: `varying vec3 ray; uniform sampler2D panorama; uniform vec2 offset; uniform vec3 tint;
      uniform float lightDisc;
      void main() {
        vec3 dir = normalize(ray);
        float az = atan(dir.x,-dir.z);
        float u = mod(az * .31830989 + offset.x, 2.);
        vec2 coord = vec2(1.0 - abs(u - 1.0), asin(dir.y)*.896 + offset.y);
        vec3 sky = texture2D(panorama,coord).rgb;
        if (u>1. && lightDisc>0.) {
          float fade = 1. - smoothstep(.068,.139,abs(coord.x-lightDisc));
          float height = smoothstep(.24,.41,coord.y);
          sky = mix(sky,texture2D(panorama,vec2(coord.x+.32,coord.y)).rgb,fade * height);
        }
        vec3 zenith = texture2D(panorama, vec2(.67,.982)).rgb;
        sky = mix(sky, zenith, smoothstep(.86, 1.31, coord.y));
        gl_FragColor = vec4(sky * tint, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.frustumCulled = false;
  sky.renderOrder = 1;
  scene.add(sky);
}

function points(positions, type, color) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return new THREE.Points(geometry, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    uniforms: { time: { value: 0 }, color: { value: new THREE.Color(color) }, fountain: { value: type === 'fountain' } },
    vertexShader: `uniform float time; uniform bool fountain; varying float alpha;
      void main() {
        vec3 point = position;
        float seed = fract(position.x * 11.16 + position.z * 21.65);
        if (fountain) {
          float phase = fract(time*.57+point.y);
          float angle = point.x;
          float radius = point.z * phase;
          point = vec3(cos(angle)*radius, point.z*phase*(1.35-phase*1.2)*1.98, sin(angle)*radius);
          alpha = sin(phase*3.1416)*.61;
        } else {
          point.x += sin(time*.53+seed*6.3)*.29;
          point.z += cos(time*.39+seed*9.8)*.39;
          point.y += sin(time*.43+seed*6.3)*.19;
          alpha = .31+sin(time*1.4+seed*27.0)*.24;
        }
        vec4 view = modelViewMatrix * vec4(point,1.0);
        gl_PointSize = clamp((fountain ? 48.0 : 36.0) / -view.z,1.3,8.0);
        gl_Position = projectionMatrix * view;
        alpha *= 1.0 - smoothstep(2.5,39.0,-view.z);
      }`,
    fragmentShader: `uniform vec3 color; varying float alpha;
      void main() {
        float fade = max(0.0,1.0-2.0*length(gl_PointCoord-.5));
        gl_FragColor = vec4(color, alpha*fade*fade);
        #include <colorspace_fragment>
      }`,
  }));
}

export function fountainSpray(scene, random, x, y, z, radius = .82) {
  const positions = [];
  for (let i = 0; i < 114; i++) positions.push(random() * PI * 2, random(), radius * (.48 + random() * .52));
  const spray = points(positions, 'fountain', '#b9fcf6');
  spray.position.set(x, y, z);
  spray.geometry.boundingSphere = new THREE.Sphere(new THREE.Vector3(), radius * 2);
  scene.add(spray);
  return time => { spray.material.uniforms.time.value = time; };
}

export function driftingLights(scene, random, [left, right, rear, front], color, count = 65, height = 3.5) {
  const positions = [];
  for (let i = 0; i < count; i++) positions.push(left + random() * (right - left), .36 + random() * height, rear + random() * (front - rear));
  const motes = points(positions, 'motes', color);
  scene.add(motes);
  return time => { motes.material.uniforms.time.value = time; };
}
