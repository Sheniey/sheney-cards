import assert from 'node:assert/strict';
import path from 'node:path';
import { after, test } from 'node:test';
import { fileURLToPath, pathToFileURL } from 'node:url';
import * as THREE from 'three';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const modelPath = pathToFileURL(path.join(root, 'src', 'components', 'dafne', 'HouseModel.ts'));
const disposePath = pathToFileURL(path.join(root, 'src', 'components', 'dafne', 'disposeScene.ts'));
const { createHouse, resolveHouseTarget } = await import(modelPath.href);
const { disposeScene } = await import(disposePath.href);

const house = new THREE.Group();
const { doors, cat, rabbit, bin } = createHouse(THREE, house);
const target = new THREE.Vector3(0, 1.85, 0);

function cameraFrom(x, z) {
  const camera = new THREE.PerspectiveCamera(36, 1.3, 0.1, 100);
  const distance = 8.8 / (2 * Math.tan(THREE.MathUtils.degToRad(camera.fov / 2)));
  camera.position.set(x, 0.28, z).normalize().multiplyScalar(distance).add(target);
  camera.lookAt(target);
  camera.updateProjectionMatrix();
  camera.updateMatrixWorld();
  return camera;
}

function visibleHit(camera, group) {
  house.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  const corners = [];
  for (const x of [box.min.x, box.max.x]) {
    for (const y of [box.min.y, box.max.y]) {
      for (const z of [box.min.z, box.max.z]) {
        corners.push(new THREE.Vector3(x, y, z).project(camera));
      }
    }
  }

  const minX = Math.max(-1, Math.min(...corners.map((corner) => corner.x)));
  const maxX = Math.min(1, Math.max(...corners.map((corner) => corner.x)));
  const minY = Math.max(-1, Math.min(...corners.map((corner) => corner.y)));
  const maxY = Math.min(1, Math.max(...corners.map((corner) => corner.y)));
  const raycaster = new THREE.Raycaster();

  for (let row = 0; row <= 10; row += 1) {
    for (let column = 0; column <= 10; column += 1) {
      raycaster.setFromCamera(new THREE.Vector2(
        minX + (maxX - minX) * column / 10,
        minY + (maxY - minY) * row / 10,
      ), camera);
      const hit = raycaster.intersectObject(house, true)[0]?.object;
      let ancestor = hit;
      while (ancestor && ancestor !== house) {
        if (ancestor === group) return hit;
        ancestor = ancestor.parent;
      }
    }
  }
  return null;
}

after(() => disposeScene(house));

test('the rabbit and both doors have visible targets during their entrance', () => {
  const camera = cameraFrom(0.35, 1);
  const rabbit = house.getObjectByName('roof-rabbit');
  assert.ok(rabbit);
  const rabbitHit = visibleHit(camera, rabbit);
  assert.ok(rabbitHit);
  assert.equal(resolveHouseTarget(rabbitHit, house), 'rabbit');

  for (const scale of [0.88, 1]) {
    for (const door of doors) {
      door.scale.setScalar(scale);
      const hit = visibleHit(camera, door);
      assert.ok(hit, `${door.userData.room} door is not clickable`);
      assert.equal(resolveHouseTarget(hit, house), door.userData.room);
    }
  }
});

test('the cat and bin are visible from behind the house', () => {
  const camera = cameraFrom(-0.35, -1);
  for (const [name, actor] of [['garden-cat', 'cat'], ['garden-bin', 'bin']]) {
    const object = house.getObjectByName(name);
    assert.ok(object);
    const hit = visibleHit(camera, object);
    assert.ok(hit, `${name} is hidden from the back`);
    assert.equal(resolveHouseTarget(hit, house), actor);
  }
});

test('the labeled actors have visible anchor points from their intended views', () => {
  const raycaster = new THREE.Raycaster();
  for (const [object, actor, camera, y, z] of [
    [rabbit, 'rabbit', cameraFrom(0.35, 1), 0.61, 0.02],
    [cat, 'cat', cameraFrom(-0.35, -1), 0.68, 0.02],
    [bin, 'bin', cameraFrom(-0.35, -1), 0.4, 0],
  ]) {
    house.updateMatrixWorld(true);
    const point = object.localToWorld(new THREE.Vector3(0, y, z)).project(camera);
    raycaster.setFromCamera(new THREE.Vector2(point.x, point.y), camera);
    const hit = raycaster.intersectObject(house, true)[0]?.object ?? null;
    assert.equal(resolveHouseTarget(hit, house), actor);
  }
});

test('the house blocks the hidden cat from the front', () => {
  const camera = cameraFrom(0.35, 1);
  house.updateMatrixWorld(true);
  const point = cat.localToWorld(new THREE.Vector3(0, 0.68, 0.02)).project(camera);
  const raycaster = new THREE.Raycaster();
  raycaster.setFromCamera(new THREE.Vector2(point.x, point.y), camera);
  const firstHit = raycaster.intersectObject(house, true)[0]?.object ?? null;
  assert.notEqual(resolveHouseTarget(firstHit, house), 'cat');
});

test('both trees are visible from the front', () => {
  const camera = cameraFrom(0.35, 1);
  for (const name of ['left-tree', 'right-tree']) {
    const tree = house.getObjectByName(name);
    assert.ok(tree);
    assert.ok(visibleHit(camera, tree), `${name} is hidden from the front`);
  }
});
