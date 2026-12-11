import * as THREE from 'three';

const PI = Math.PI;

function skyMesh(setup) {
  const sky = new THREE.Mesh(new THREE.SphereGeometry(174, 30, 16), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false,
    uniforms: {
      horizon: { value: new THREE.Color(setup.horizon) },
      low: { value: new THREE.Color(setup.low) },
      high: { value: new THREE.Color(setup.sky) },
      sunColor: { value: new THREE.Color(setup.light) },
      sunDirection: { value: new THREE.Vector3(...setup.sun).normalize() },
    },
    vertexShader: `varying vec3 world;
      void main() { world = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
    fragmentShader: `uniform vec3 horizon; uniform vec3 low; uniform vec3 high; uniform vec3 sunColor; uniform vec3 sunDirection;
      varying vec3 world;
      float grain(vec2 p) { vec3 q = fract(vec3(p.xyx) * .1031); q += dot(q,q.yzx+33.33); return fract((q.x+q.y)*q.z); }
      float noise(vec2 p) {
        vec2 i = floor(p); vec2 f = fract(p); f = f*f*(3.0-2.0*f);
        return mix(mix(grain(i),grain(i+vec2(1,0)),f.x),mix(grain(i+vec2(0,1)),grain(i+vec2(1,1)),f.x),f.y);
      }
      void main() {
        vec3 direction = normalize(world - cameraPosition);
        float up = direction.y;
        float shade = smoothstep(-.035, .69, up);
        vec3 color = mix(horizon, mix(low, high, pow(shade, .62)), smoothstep(-.13,.16,up));
        float facing = max(dot(direction, sunDirection),0.0);
        color += sunColor * (pow(facing,12.0)*.095 + pow(facing,160.0)*.22);
        if (up > .018) {
          vec2 flow = direction.xz / (up + .22) * vec2(3.5, 4.8);
          float cover = .54*noise(flow) + .25*noise(flow*2.05+7.3) + .13*noise(flow*4.1-5.2) + .08*noise(flow*8.2);
          float cloud = smoothstep(.48,.72,cover) * smoothstep(.02,.18,up);
          vec3 lit = mix(mix(high, low, .33), mix(sunColor, vec3(.96), .34), smoothstep(.40,.72,cover + .18*facing));
          color = mix(color, lit, cloud*.92);
        }
        color += (grain(gl_FragCoord.xy) - .5) * .004;
        gl_FragColor = vec4(color,1.0);
        #include <colorspace_fragment>
      }`,
  }));
  sky.renderOrder = -2;
  return sky;
}

function hillsMesh(random, color, fogColor, radius, bottom, meanHeight) {
  const segments = 112;
  const elevation = Array.from({ length: segments }, (_, index) => {
    const a = index / segments * PI * 2;
    const range = Math.sin(a * 3 + .7) * .23 + Math.sin(a * 5 - .87) * .23 + Math.sin(a * 11 + 2.3) * .15;
    return meanHeight * (.80 + range + random() * .18);
  });
  const positions = [];
  const colors = [];
  const indices = [];
  const topColor = new THREE.Color(color);
  const haze = new THREE.Color(fogColor);
  const levels = [0, .44, .76, 1];
  for (let i = 0; i <= segments; i++) {
    const angle = i / segments * PI * 2;
    const peak = elevation[i % segments];
    levels.forEach((portion, row) => {
      const spread = radius + portion * 10 + Math.sin(angle * 14.0) * portion * 2.3;
      const height = row === 0 ? bottom : bottom + peak * portion;
      positions.push(Math.cos(angle) * spread, height, Math.sin(angle) * spread);
      const side = .24 + .23 * Math.sin(angle * 8.0 + row * .77) + .15 * portion;
      const shade = topColor.clone().lerp(haze, Math.max(0, side));
      colors.push(shade.r, shade.g, shade.b);
      if (i > 0 && row > 0) {
        const current = i * levels.length + row;
        const back = current - levels.length;
        indices.push(back - 1, current, current - 1, back - 1, back, current);
      }
    });
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geometry.setIndex(indices);
  return new THREE.Mesh(geometry, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.DoubleSide, fog: false }));
}

export function addAtmosphere(scene, setup, random) {
  scene.add(skyMesh(setup));
  scene.add(hillsMesh(random, setup.ridge[0], setup.horizon, setup.ridgeDistance + 30, -4, setup.ridgeHeight * 1.54));
  scene.add(hillsMesh(random, setup.ridge[1], setup.horizon, setup.ridgeDistance, -3, setup.ridgeHeight));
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
