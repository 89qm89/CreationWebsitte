import test from 'node:test';
import assert from 'node:assert/strict';
import { statSync } from 'node:fs';
import { CHRONICLE, DISTRICTS } from '../src/chronicle.js';
import { canWalk, districtTextures } from '../src/district-explorer.js';
import { createDistrict } from '../src/district-models.js';
import { disposeTownScene } from '../src/district-geometry.js';

// Follow the same collision checks as the keyboard and touch controls, without teleporting.
function reachableFromEntrance(world) {
  const grid = 5;
  const cell = (x, z) => Math.round(x * grid) + ',' + Math.round(z * grid);
  const [x,z] = world.spawn;
  const queue = [[Math.round(x * grid), Math.round(z * grid)]];
  const reached = new Set([cell(x, z)]);
  for (const [u, v] of queue) {
    for (const [nx, nz] of [[u-1,v], [u+1,v], [u,v-1], [u,v+1]]) {
      const key = nx + ',' + nz;
      if (reached.has(key) || !canWalk(nx / grid, nz / grid, world)) continue;
      queue.push([nx, nz]);
      reached.add(key);
    }
  }
  return (x,z) => reached.has(cell(x,z));
}

for (const { id, residents, places } of DISTRICTS) {
  test(id + ' loads its own assets and connects both entrances, landmarks and residents', () => {
    const images = {};
    function include(name, file) {
      const url = new URL('../src/assets/' + file, import.meta.url);
      assert.ok(statSync(url).size > 0, file);
      images[name] = { src: url.href };
    }
    for (const name of districtTextures(id)) include(name, 'world-' + name + '.webp');
    residents.forEach((resident, i) => include('resident' + i, CHRONICLE[resident].outfits[0].image));
    const world = createDistrict(id, 0, images);
    try {
      assert.equal(world.visitors.length, residents.length);
      assert.equal(world.viewpoints.length, places.length);
      const connected = reachableFromEntrance(world);
      const viewpoints = [world.spawn, world.portraitSpawn || world.spawn, ...world.viewpoints];
      for (const [x, z] of viewpoints) {
        assert.ok(canWalk(x, z, world), 'blocked viewpoint ' + [x,z]);
        assert.ok(connected(x,z), 'isolated viewpoint ' + [x,z]);
      }
      world.visitors.forEach(({ position: { x, z } }, i) => {
        assert.equal(canWalk(x,z,world), false);
        assert.ok([[1,0],[-1,0],[0,1],[0,-1]].some(([dx,dz]) => connected(x + dx,z + dz)),
          'unreachable resident ' + residents[i]);
      });
      world.animate(.7);
    } finally {
      disposeTownScene(world.scene);
    }
  });
}
