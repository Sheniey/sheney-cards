import type { Group, Material, Object3D, Vector3 } from 'three';
import type { HouseTarget, Room } from './types';

type Three = typeof import('three');

const colors = {
  pink: 0xffc0cb,
  mistyRose: 0xffe4e1,
  lightPink: 0xffb6c1,
  hotPink: 0xff69b4,
  violetPink: 0xdb7093,
  white: 0xffffff,
  gray: 0x777777,
} as const;

export function resolveHouseTarget(object: Object3D | null, house: Object3D): HouseTarget | null {
  while (object && object !== house) {
    const { room, actor } = object.userData;
    if (room === 'kitchen' || room === 'bedroom') return room;
    if (actor === 'rabbit' || actor === 'cat' || actor === 'bin') return actor;
    object = object.parent;
  }
  return null;
}

export function createHouse(THREE: Three, house: Group): {
  doors: Group[];
  cat: Group;
  rabbit: Group;
  bin: Group;
} {
  const material = (color: number) =>
    new THREE.MeshStandardMaterial({ color, roughness: 0.82 });

  const materials = {
    wall: material(colors.mistyRose),
    white: material(colors.white),
    pink: material(colors.pink),
    lightPink: material(colors.lightPink),
    hotPink: material(colors.hotPink),
    violetPink: material(colors.violetPink),
    gray: material(colors.gray),
    bark: material(0xa97860),
    leaves: material(0x86b98a),
    leavesLight: material(0xb7d8a6),
    bin: material(0x9ca6a3),
    binLid: material(0x6e7c7a),
    yellow: material(0xf6c84c),
    yellowLight: material(0xffe387),
    ink: material(0x38302f),
  };

  const unitBox = new THREE.BoxGeometry(1, 1, 1);
  const unitSphere = new THREE.SphereGeometry(1, 16, 12);
  const unitCylinder = new THREE.CylinderGeometry(1, 1, 1, 64);

  function box(
    parent: Object3D,
    surface: Material,
    width: number,
    height: number,
    depth: number,
    x: number,
    y: number,
    z: number,
  ) {
    const mesh = new THREE.Mesh(unitBox, surface);
    mesh.scale.set(width, height, depth);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function sphere(
    parent: Object3D,
    surface: Material,
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
  ) {
    const mesh = new THREE.Mesh(unitSphere, surface);
    mesh.position.set(x, y, z);
    mesh.scale.set(width, height, depth);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function cylinder(
    parent: Object3D,
    surface: Material,
    x: number,
    y: number,
    z: number,
    radius: number,
    height: number,
  ) {
    const mesh = new THREE.Mesh(unitCylinder, surface);
    mesh.position.set(x, y, z);
    mesh.scale.set(radius, height, radius);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  function disk(
    parent: Object3D,
    surface: Material,
    x: number,
    y: number,
    z: number,
    radius: number,
    depth: number,
  ) {
    const mesh = cylinder(parent, surface, x, y, z, radius, depth);
    mesh.rotation.x = Math.PI / 2;
    return mesh;
  }

  function beam(
    parent: Object3D,
    surface: Material,
    x1: number,
    y1: number,
    x2: number,
    y2: number,
    z: number,
    thickness: number,
    depth: number,
  ) {
    const length = Math.hypot(x2 - x1, y2 - y1);
    const mesh = box(
      parent,
      surface,
      length,
      thickness,
      depth,
      (x1 + x2) / 2,
      (y1 + y2) / 2,
      z,
    );
    mesh.rotation.z = Math.atan2(y2 - y1, x2 - x1);
    return mesh;
  }

  function arch(
    parent: Object3D,
    surface: Material,
    width: number,
    height: number,
    depth: number,
    x: number,
    bottom: number,
    z: number,
  ) {
    const radius = width / 2;
    const shape = new THREE.Shape();
    shape.moveTo(-radius, 0);
    shape.lineTo(radius, 0);
    shape.lineTo(radius, height - radius);
    shape.absarc(0, height - radius, radius, 0, Math.PI, false);
    shape.lineTo(-radius, 0);
    const geometry = new THREE.ExtrudeGeometry(shape, {
      depth,
      bevelEnabled: false,
      curveSegments: 20,
    });
    const mesh = new THREE.Mesh(geometry, surface);
    mesh.position.set(x, bottom, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
    return mesh;
  }

  const heartShape = new THREE.Shape();
  heartShape.moveTo(0, -0.5);
  heartShape.bezierCurveTo(-0.15, -0.32, -0.5, -0.08, -0.5, 0.2);
  heartShape.bezierCurveTo(-0.5, 0.48, -0.17, 0.55, 0, 0.29);
  heartShape.bezierCurveTo(0.17, 0.55, 0.5, 0.48, 0.5, 0.2);
  heartShape.bezierCurveTo(0.5, -0.08, 0.15, -0.32, 0, -0.5);
  const heartGeometry = new THREE.ShapeGeometry(heartShape, 12);

  function heart(
    parent: Object3D,
    surface: Material,
    x: number,
    y: number,
    z: number,
    size: number,
  ) {
    const mesh = new THREE.Mesh(heartGeometry, surface);
    mesh.position.set(x, y, z);
    mesh.scale.setScalar(size);
    parent.add(mesh);
    return mesh;
  }

  function awning(parent: Object3D, x: number, y: number, z: number, width: number) {
    const awningGroup = new THREE.Group();
    awningGroup.position.set(x, y, z);
    awningGroup.rotation.x = 0.25;
    parent.add(awningGroup);
    const stripeWidth = width / 5;

    for (let stripe = 0; stripe < 5; stripe += 1) {
      const stripeX = -width / 2 + stripeWidth * (stripe + 0.5);
      const stripeMaterial = stripe % 2 === 0 ? materials.white : materials.hotPink;
      box(awningGroup, stripeMaterial, stripeWidth, 0.12, 0.38, stripeX, 0, 0);
      sphere(
        awningGroup,
        stripeMaterial,
        stripeX,
        -0.055,
        0.19,
        stripeWidth * 0.5,
        0.075,
        0.04,
      );
    }
  }

  function flowerBox(parent: Object3D, x: number, bottom: number, z: number) {
    box(parent, materials.violetPink, 0.98, 0.22, 0.24, x, bottom + 0.11, z);
    box(parent, materials.white, 0.90, 0.13, 0.25, x, bottom + 0.12, z + 0.015);
    box(parent, materials.pink, 1.01, 0.055, 0.27, x, bottom + 0.22, z);

    for (let flower = -1; flower <= 1; flower += 1) {
      const flowerX = x + flower * 0.27;
      box(parent, materials.gray, 0.035, 0.20, 0.035, flowerX, bottom + 0.30, z);
      for (let petal = 0; petal < 5; petal += 1) {
        const angle = (petal / 5) * Math.PI * 2;
        sphere(
          parent,
          flower === 0 ? materials.hotPink : materials.lightPink,
          flowerX + Math.cos(angle) * 0.075,
          bottom + 0.43 + Math.sin(angle) * 0.075,
          z + 0.035,
          0.07,
          0.07,
          0.035,
        );
      }
      disk(parent, materials.white, flowerX, bottom + 0.43, z + 0.075, 0.045, 0.03);
    }
  }

  function archedWindow(parent: Object3D, x: number, bottom: number, z: number) {
    arch(parent, materials.violetPink, 0.98, 1.28, 0.06, x, bottom, z);
    arch(parent, materials.white, 0.82, 1.17, 0.04, x, bottom + 0.04, z + 0.065);
    arch(parent, materials.pink, 0.68, 1.05, 0.035, x, bottom + 0.08, z + 0.11);
    box(parent, materials.white, 0.055, 0.94, 0.045, x, bottom + 0.57, z + 0.16);
    box(parent, materials.white, 0.66, 0.055, 0.045, x, bottom + 0.56, z + 0.16);
  }

  // The roof tiles are individual, slightly raised scales, instanced to keep drawing cheap.
  const scaleShape = new THREE.Shape();
  scaleShape.moveTo(-0.5, 0.5);
  scaleShape.lineTo(0.5, 0.5);
  scaleShape.lineTo(0.5, -0.02);
  scaleShape.quadraticCurveTo(0.5, -0.40, 0, -0.5);
  scaleShape.quadraticCurveTo(-0.5, -0.40, -0.5, -0.02);
  scaleShape.closePath();
  const scaleGeometry = new THREE.ExtrudeGeometry(scaleShape, {
    depth: 0.018,
    bevelEnabled: false,
    curveSegments: 6,
  });

  function tiledRoof(
    width: number,
    length: number,
    center: Vector3,
    across: Vector3,
    upSlope: Vector3,
    normal: Vector3,
  ) {
    const panel = new THREE.Group();
    panel.position.copy(center);
    panel.quaternion.setFromRotationMatrix(
      new THREE.Matrix4().makeBasis(across, upSlope, normal),
    );
    house.add(panel);
    box(panel, materials.pink, width, length, 0.12, 0, 0, 0);

    const columns = Math.max(2, Math.floor(width / 0.38));
    const rows = Math.max(2, Math.floor(length / 0.29));
    const columnWidth = width / columns;
    const rowHeight = length / rows;
    const tiles: Array<{ x: number; y: number; row: number; alternate: boolean }> = [];
    for (let row = 0; row < rows; row += 1) {
      const staggered = row % 2 === 1;
      const count = columns - (staggered ? 1 : 0);
      for (let column = 0; column < count; column += 1) {
        tiles.push({
          x: -width / 2 + columnWidth * (column + (staggered ? 1 : 0.5)),
          y: -length / 2 + rowHeight * (row + 0.5),
          row,
          alternate: (row + column) % 4 === 0,
        });
      }
    }

    const outline = new THREE.InstancedMesh(scaleGeometry, materials.violetPink, tiles.length);
    const pinkCount = tiles.filter((tile) => !tile.alternate).length;
    const lightCount = tiles.length - pinkCount;
    const pinkTiles = new THREE.InstancedMesh(scaleGeometry, materials.pink, pinkCount);
    const lightTiles = new THREE.InstancedMesh(scaleGeometry, materials.lightPink, lightCount);
    const transform = new THREE.Object3D();
    let pinkIndex = 0;
    let lightIndex = 0;

    tiles.forEach((tile, index) => {
      const layer = 0.063 + tile.row * 0.003;
      transform.position.set(tile.x, tile.y, layer);
      transform.scale.set(columnWidth * 0.99, rowHeight * 1.18, 1);
      transform.updateMatrix();
      outline.setMatrixAt(index, transform.matrix);

      transform.position.z = layer + 0.019;
      transform.scale.set(columnWidth * 0.88, rowHeight * 1.06, 0.5);
      transform.updateMatrix();
      if (tile.alternate) {
        lightTiles.setMatrixAt(lightIndex, transform.matrix);
        lightIndex += 1;
      } else {
        pinkTiles.setMatrixAt(pinkIndex, transform.matrix);
        pinkIndex += 1;
      }
    });

    outline.instanceMatrix.needsUpdate = true;
    pinkTiles.instanceMatrix.needsUpdate = true;
    lightTiles.instanceMatrix.needsUpdate = true;
    panel.add(outline, pinkTiles, lightTiles);
  }

  // A low plinth gives the house a toy-like setting without adding a background image.
  cylinder(house, materials.violetPink, 0, -0.18, 0, 4.08, 0.18);
  cylinder(house, materials.white, 0, -0.075, 0, 4.04, 0.08);
  box(house, materials.pink, 5.48, 0.18, 3.28, 0, 0.10, 0);
  box(house, materials.wall, 5.20, 3.24, 3.10, 0, 1.81, 0);

  // Only the front and right side receive details; the rear wall stays a single smooth face.
  box(house, materials.white, 2.26, 3.18, 0.16, 0, 1.78, 1.60);
  box(house, materials.violetPink, 0.055, 3.16, 0.09, -1.16, 1.78, 1.70);
  box(house, materials.violetPink, 0.055, 3.16, 0.09, 1.16, 1.78, 1.70);
  box(house, materials.pink, 5.20, 0.12, 0.08, 0, 0.25, 1.59);
  box(house, materials.white, 0.13, 3.18, 0.13, -2.53, 1.78, 1.58);
  box(house, materials.white, 0.13, 3.18, 0.13, 2.53, 1.78, 1.58);

  const eave = 3.43;
  const ridge = 4.62;
  const run = 1.78;
  const rise = ridge - eave;
  const slopeLength = Math.hypot(run, rise);
  const slopeSin = rise / slopeLength;
  const slopeCos = run / slopeLength;
  const frontNormal = new THREE.Vector3(0, slopeCos, slopeSin);
  const backNormal = new THREE.Vector3(0, slopeCos, -slopeSin);

  tiledRoof(
    5.72,
    slopeLength,
    new THREE.Vector3(0, (eave + ridge) / 2, run / 2),
    new THREE.Vector3(1, 0, 0),
    new THREE.Vector3(0, slopeSin, -slopeCos),
    frontNormal,
  );
  tiledRoof(
    5.72,
    slopeLength,
    new THREE.Vector3(0, (eave + ridge) / 2, -run / 2),
    new THREE.Vector3(-1, 0, 0),
    new THREE.Vector3(0, slopeSin, slopeCos),
    backNormal,
  );

  const sideGableShape = new THREE.Shape();
  sideGableShape.moveTo(-1.55, eave);
  sideGableShape.lineTo(1.55, eave);
  sideGableShape.lineTo(0, ridge);
  sideGableShape.closePath();
  const sideGableGeometry = new THREE.ShapeGeometry(sideGableShape);
  for (const side of [-1, 1]) {
    const gable = new THREE.Mesh(sideGableGeometry, materials.wall);
    gable.position.x = side * 2.60;
    gable.rotation.y = side * Math.PI / 2;
    house.add(gable);

    const trim = new THREE.Group();
    trim.position.x = side * 2.69;
    trim.rotation.y = side * Math.PI / 2;
    house.add(trim);
    beam(trim, materials.white, -run, eave, 0, ridge, 0, 0.13, 0.12);
    beam(trim, materials.white, 0, ridge, run, eave, 0, 0.13, 0.12);
  }
  box(house, materials.white, 5.74, 0.13, 0.16, 0, eave, run);
  box(house, materials.white, 5.74, 0.13, 0.16, 0, eave, -run);
  const ridgeCap = cylinder(house, materials.violetPink, 0, ridge + 0.03, 0, 0.07, 5.74);
  ridgeCap.rotation.z = Math.PI / 2;

  const gableShape = new THREE.Shape();
  gableShape.moveTo(-1.17, eave);
  gableShape.lineTo(0, 4.63);
  gableShape.lineTo(1.17, eave);
  gableShape.closePath();
  const gableFront = new THREE.Mesh(
    new THREE.ExtrudeGeometry(gableShape, { depth: 0.15, bevelEnabled: false }),
    materials.white,
  );
  gableFront.position.z = 1.60;
  gableFront.castShadow = true;
  gableFront.receiveShadow = true;
  house.add(gableFront);

  const gableRun = 1.28;
  const gableRise = 1.30;
  const gableLength = Math.hypot(gableRun, gableRise);
  const gableSin = gableRise / gableLength;
  const gableCos = gableRun / gableLength;
  tiledRoof(
    1.48,
    gableLength,
    new THREE.Vector3(-gableRun / 2, eave + gableRise / 2, 1.30),
    new THREE.Vector3(0, 0, 1),
    new THREE.Vector3(gableCos, gableSin, 0),
    new THREE.Vector3(-gableSin, gableCos, 0),
  );
  tiledRoof(
    1.48,
    gableLength,
    new THREE.Vector3(gableRun / 2, eave + gableRise / 2, 1.30),
    new THREE.Vector3(0, 0, -1),
    new THREE.Vector3(-gableCos, gableSin, 0),
    new THREE.Vector3(gableSin, gableCos, 0),
  );
  beam(house, materials.violetPink, -1.32, 3.37, 0, 4.75, 2.07, 0.20, 0.18);
  beam(house, materials.violetPink, 0, 4.75, 1.32, 3.37, 2.07, 0.20, 0.18);
  beam(house, materials.white, -1.32, 3.39, 0, 4.77, 2.18, 0.13, 0.10);
  beam(house, materials.white, 0, 4.77, 1.32, 3.39, 2.18, 0.13, 0.10);

  box(house, materials.white, 0.50, 1.45, 0.48, 1.72, 4.90, -0.25);
  box(house, materials.violetPink, 0.025, 1.45, 0.03, 1.48, 4.90, 0);
  box(house, materials.violetPink, 0.025, 1.45, 0.03, 1.96, 4.90, 0);
  box(house, materials.violetPink, 0.03, 1.45, 0.025, 1.98, 4.90, -0.48);
  box(house, materials.pink, 0.67, 0.19, 0.62, 1.72, 5.67, -0.24);
  box(house, materials.white, 0.58, 0.07, 0.56, 1.72, 5.78, -0.24);

  const roundX = 0;
  const roundY = 3.73;
  for (let petal = 0; petal < 12; petal += 1) {
    const angle = (petal / 12) * Math.PI * 2;
    const x = roundX + Math.cos(angle) * 0.43;
    const y = roundY + Math.sin(angle) * 0.43;
    disk(house, materials.violetPink, x, y, 1.78, 0.125, 0.055);
    disk(house, materials.white, x, y, 1.82, 0.095, 0.04);
  }
  disk(house, materials.violetPink, roundX, roundY, 1.84, 0.43, 0.08);
  disk(house, materials.white, roundX, roundY, 1.90, 0.36, 0.06);
  disk(house, materials.lightPink, roundX, roundY, 1.94, 0.29, 0.04);
  box(house, materials.white, 0.055, 0.58, 0.035, roundX, roundY, 1.98);
  box(house, materials.white, 0.58, 0.055, 0.035, roundX, roundY, 1.98);

  const bow = new THREE.Group();
  bow.position.set(0.31, 4.06, 2.25);
  bow.rotation.z = -0.25;
  house.add(bow);
  sphere(bow, materials.violetPink, -0.15, 0, 0, 0.22, 0.16, 0.08).rotation.z = 0.35;
  sphere(bow, materials.violetPink, 0.15, 0, 0, 0.22, 0.16, 0.08).rotation.z = -0.35;
  sphere(bow, materials.hotPink, -0.15, 0, 0.065, 0.18, 0.125, 0.055).rotation.z = 0.35;
  sphere(bow, materials.hotPink, 0.15, 0, 0.065, 0.18, 0.125, 0.055).rotation.z = -0.35;
  sphere(bow, materials.violetPink, 0, 0, 0.10, 0.115, 0.115, 0.07);
  sphere(bow, materials.pink, -0.035, 0.035, 0.16, 0.035, 0.035, 0.02);

  const roomDoor = (room: Room) => {
    const group = new THREE.Group();
    group.userData.room = room;
    house.add(group);
    return group;
  };

  const kitchenDoor = roomDoor('kitchen');
  arch(kitchenDoor, materials.violetPink, 1.13, 1.72, 0.07, 0, 0.20, 1.70);
  arch(kitchenDoor, materials.white, 0.98, 1.61, 0.055, 0, 0.23, 1.78);
  arch(kitchenDoor, materials.violetPink, 0.84, 1.48, 0.04, 0, 0.26, 1.84);
  heart(kitchenDoor, materials.white, 0, 1.26, 1.89, 0.22);
  disk(kitchenDoor, materials.white, 0.27, 0.88, 1.90, 0.055, 0.04);
  disk(kitchenDoor, materials.violetPink, 0.27, 0.88, 1.93, 0.025, 0.03);

  const bedroomDoor = roomDoor('bedroom');
  box(bedroomDoor, materials.violetPink, 1.05, 1.48, 0.08, -1.72, 2.54, 1.60);
  box(bedroomDoor, materials.white, 0.91, 1.37, 0.07, -1.72, 2.54, 1.68);
  box(bedroomDoor, materials.violetPink, 0.78, 1.25, 0.055, -1.72, 2.54, 1.75);
  box(bedroomDoor, materials.lightPink, 0.67, 1.14, 0.035, -1.72, 2.54, 1.80);
  disk(bedroomDoor, materials.white, -1.46, 2.46, 1.84, 0.045, 0.03);
  heart(bedroomDoor, materials.white, -1.72, 2.85, 1.83, 0.15);
  awning(house, -1.72, 3.33, 1.75, 1.18);

  archedWindow(house, -1.78, 0.34, 1.57);
  archedWindow(house, 1.78, 0.34, 1.57);
  flowerBox(house, -1.78, 0.35, 1.78);
  flowerBox(house, 1.78, 0.35, 1.78);

  box(house, materials.violetPink, 1.02, 1.05, 0.07, 1.74, 2.53, 1.58);
  box(house, materials.white, 0.86, 0.92, 0.06, 1.74, 2.53, 1.64);
  box(house, materials.lightPink, 0.71, 0.77, 0.04, 1.74, 2.53, 1.69);
  box(house, materials.white, 0.055, 0.75, 0.04, 1.74, 2.53, 1.73);
  box(house, materials.white, 0.70, 0.055, 0.04, 1.74, 2.53, 1.73);
  awning(house, 1.74, 3.13, 1.73, 1.14);

  const sideWindow = new THREE.Group();
  sideWindow.position.set(2.62, 0, 0.12);
  sideWindow.rotation.y = Math.PI / 2;
  house.add(sideWindow);
  archedWindow(sideWindow, 0, 2.00, 0);
  for (const side of [-1, 1]) {
    box(sideWindow, materials.violetPink, 0.34, 1.06, 0.08, side * 0.69, 2.53, 0.03);
    box(sideWindow, materials.lightPink, 0.27, 0.96, 0.06, side * 0.69, 2.53, 0.08);
    for (let slat = 0; slat < 4; slat += 1) {
      box(sideWindow, materials.violetPink, 0.25, 0.025, 0.035, side * 0.69, 2.20 + slat * 0.21, 0.12);
    }
  }

  box(house, materials.violetPink, 3.30, 0.16, 0.95, -0.96, 1.82, 1.99);
  box(house, materials.white, 3.30, 0.09, 0.95, -0.96, 1.94, 1.99);
  box(house, materials.white, 3.30, 0.43, 0.12, -0.96, 2.18, 2.43);
  box(house, materials.pink, 3.30, 0.065, 0.14, -0.96, 2.41, 2.43);
  box(house, materials.white, 0.12, 0.43, 0.89, 0.69, 2.18, 1.99);
  box(house, materials.pink, 0.14, 0.065, 0.89, 0.69, 2.41, 1.99);
  for (let i = 0; i < 8; i += 1) {
    const x = -2.38 + i * 0.41;
    heart(house, materials.lightPink, x, 2.18, 2.50, 0.22);
    disk(house, materials.violetPink, x, 1.94, 2.46, 0.14, 0.06);
    disk(house, materials.white, x, 1.96, 2.50, 0.11, 0.04);
  }
  for (const x of [-2.42, 0.58]) {
    cylinder(house, materials.violetPink, x, 1.00, 2.34, 0.09, 1.74);
    cylinder(house, materials.white, x, 1.00, 2.34, 0.065, 1.78);
    box(house, materials.white, 0.23, 0.09, 0.23, x, 0.14, 2.34);
  }

  box(house, materials.violetPink, 1.36, 0.10, 0.65, 0, 0.16, 1.96);
  box(house, materials.white, 1.22, 0.08, 0.57, 0, 0.23, 1.98);
  const doormat = cylinder(house, materials.hotPink, 0, 0.28, 2.08, 0.36, 0.025);
  doormat.scale.z = 0.19;
  box(house, materials.white, 1.08, 0.035, 1.36, 0, -0.012, 2.97);

  for (const side of [-1, 1]) {
    const fenceCenter = side * 2.15;
    for (const height of [0.25, 0.53]) {
      box(house, materials.white, 1.72, 0.07, 0.07, fenceCenter, height, 2.88);
    }
    for (let post = 0; post < 5; post += 1) {
      const x = fenceCenter - 0.78 + post * 0.39;
      box(house, materials.white, 0.10, 0.66, 0.10, x, 0.34, 2.88);
      sphere(house, materials.white, x, 0.67, 2.88, 0.05, 0.07, 0.05);
    }
  }

  for (const side of [-1, 1]) {
    const tree = new THREE.Group();
    tree.name = side === -1 ? 'left-tree' : 'right-tree';
    tree.position.set(side * 3.15, 0, 0.9);
    house.add(tree);
    cylinder(tree, materials.bark, 0, 0.69, 0, 0.13, 1.38);
    sphere(tree, materials.leaves, 0, 1.64, 0, 0.65, 0.70, 0.58);
    sphere(tree, materials.leavesLight, -0.36, 1.52, 0.05, 0.42, 0.44, 0.43);
    sphere(tree, materials.leaves, 0.35, 1.52, -0.04, 0.43, 0.46, 0.42);
    sphere(tree, materials.leavesLight, 0.08, 2.05, 0, 0.43, 0.43, 0.42);
  }

  const bin = new THREE.Group();
  bin.name = 'garden-bin';
  bin.userData.actor = 'bin';
  bin.position.set(-1.25, 0, -2.52);
  house.add(bin);
  cylinder(bin, materials.bin, 0, 0.35, 0, 0.25, 0.70);
  cylinder(bin, materials.binLid, 0, 0.72, 0, 0.29, 0.08);
  box(bin, materials.binLid, 0.22, 0.07, 0.08, 0, 0.79, 0);
  for (const x of [-0.12, 0, 0.12]) {
    box(bin, materials.white, 0.025, 0.48, 0.025, x, 0.36, -0.245);
  }

  const cat = new THREE.Group();
  cat.name = 'garden-cat';
  cat.userData.actor = 'cat';
  cat.position.set(1.35, 0, -2.48);
  cat.rotation.y = Math.PI;
  house.add(cat);
  sphere(cat, materials.yellow, 0, 0.28, 0, 0.26, 0.31, 0.22);
  sphere(cat, materials.yellow, 0, 0.65, 0.02, 0.30, 0.25, 0.23);
  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.24, 4), materials.yellow);
    ear.position.set(side * 0.20, 0.87, 0.02);
    ear.rotation.y = Math.PI / 4;
    cat.add(ear);
    sphere(cat, materials.yellowLight, side * 0.15, 0.09, 0.17, 0.13, 0.09, 0.12);
    sphere(cat, materials.ink, side * 0.12, 0.68, 0.231, 0.026, 0.04, 0.018);
  }
  sphere(cat, materials.yellowLight, 0, 0.57, 0.235, 0.16, 0.09, 0.035);
  sphere(cat, materials.violetPink, 0, 0.61, 0.272, 0.04, 0.025, 0.018);
  const tail = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.06, 10, 24, Math.PI * 1.45), materials.yellow);
  tail.position.set(0.30, 0.24, -0.05);
  tail.rotation.z = -0.7;
  cat.add(tail);

  const rabbit = new THREE.Group();
  rabbit.name = 'roof-rabbit';
  rabbit.userData.actor = 'rabbit';
  rabbit.position.set(-1.65, 4.26, 0.55);
  house.add(rabbit);
  sphere(rabbit, materials.white, 0, 0.25, 0, 0.25, 0.28, 0.20);
  sphere(rabbit, materials.white, 0, 0.61, 0.02, 0.29, 0.25, 0.22);
  for (const side of [-1, 1]) {
    const ear = sphere(rabbit, materials.white, side * 0.14, 0.98, 0, 0.085, 0.30, 0.07);
    ear.rotation.z = -side * 0.16;
    const innerEar = sphere(rabbit, materials.lightPink, side * 0.14, 0.98, 0.06, 0.045, 0.23, 0.018);
    innerEar.rotation.z = -side * 0.16;
    sphere(rabbit, materials.white, side * 0.17, 0.07, 0.15, 0.13, 0.09, 0.15);
    sphere(rabbit, materials.ink, side * 0.11, 0.64, 0.226, 0.025, 0.038, 0.016);
    sphere(rabbit, materials.lightPink, side * 0.18, 0.54, 0.212, 0.055, 0.03, 0.016);
  }
  sphere(rabbit, materials.violetPink, 0, 0.55, 0.246, 0.035, 0.025, 0.016);

  for (const [door, pivot] of [
    [kitchenDoor, new THREE.Vector3(0, 0.95, 1.8)],
    [bedroomDoor, new THREE.Vector3(-1.72, 2.54, 1.75)],
  ] as const) {
    door.children.forEach((child) => child.position.sub(pivot));
    door.position.copy(pivot);
  }

  return { doors: [kitchenDoor, bedroomDoor], cat, rabbit, bin };
}
