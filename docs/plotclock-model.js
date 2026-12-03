"use strict";

// Photo-based reconstruction. Firmware X maps to local X, firmware Y to local Z.
globalThis.createPlotclockModel = function (THREE, leftAxis, rightAxis) {
  const object = new THREE.Group();
  const mechanism = new THREE.Group();
  mechanism.position.y = 19;
  mechanism.rotation.x = 0.23;
  object.add(mechanism);

  function material(color, roughness = 0.62, metalness = 0) {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness });
  }

  const violet = material(0x8774a4, 0.79);
  const darkViolet = material(0x685982, 0.79);
  const lilac = material(0xad98cb, 0.71);
  const whitePlastic = material(0xe7e9e6, 0.49);
  const paper = material(0xf8f7f2, 0.89);
  const blue = material(0x235cac, 0.38);
  const beige = material(0xb8a181, 0.78);
  const metal = material(0x8a929b, 0.27, 0.72);
  const black = material(0x24252b, 0.53);
  const green = material(0x22674e, 0.64);
  const ink = material(0x284565, 0.83);

  function mesh(parent, geometry, finish, x = 0, y = 0, z = 0) {
    const item = new THREE.Mesh(geometry, finish);
    item.position.set(x, y, z);
    item.castShadow = true;
    item.receiveShadow = true;
    parent.add(item);
    return item;
  }

  function box(parent, finish, width, height, depth, x, y, z) {
    return mesh(parent, new THREE.BoxGeometry(width, height, depth), finish, x, y, z);
  }

  function cylinder(parent, finish, top, bottom, height, x, y, z, sides = 24) {
    return mesh(parent, new THREE.CylinderGeometry(top, bottom, height, sides), finish, x, y, z);
  }

  function outline(points) {
    const shape = new THREE.Shape();
    shape.moveTo(...points[0]);
    for (const point of points.slice(1)) shape.lineTo(...point);
    shape.closePath();
    return shape;
  }

  function extrude(parent, points, finish, depth, bevel = 0.6) {
    return mesh(parent, new THREE.ExtrudeGeometry(outline(points), {
      depth, bevelEnabled: bevel > 0, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 2,
      steps: 1
    }), finish);
  }

  // The low, rounded lavender shell has a gently descending front edge.
  const sideProfile = [[-54, 4], [-54, 29], [-49, 33], [-26, 29], [43, 13], [47, 9], [47, 4], [42, 1], [-50, 1]];
  for (const side of [0, 76]) {
    const shellSide = extrude(object, sideProfile, violet, 3.5, 0.8);
    shellSide.rotation.y = -Math.PI / 2;
    shellSide.position.x = side + 1.6;

    for (const [z, y] of [[-36, 20], [-44, 7], [24, 7]]) {
      const screw = cylinder(object, black, 1.6, 1.9, 0.95, side === 0 ? -2.8 : side + 2.7, y, z, 12);
      screw.rotation.z = Math.PI / 2;
    }
    for (const z of [-39, 22]) {
      box(object, darkViolet, 5, 2, 10, side, 1, z);
    }
  }
  box(object, darkViolet, 70, 3, 92, 38, 2.5, -3);
  box(mechanism, violet, 72, 3, 95, 37, -4.2, -5);
  box(mechanism, whitePlastic, 75, 1.8, 50, 37, -1.03, 24.5);
  box(mechanism, paper, 74, 0.16, 47, 37, -0.04, 23.5);
  box(mechanism, whitePlastic, 67, 2.1, 2, 37, -1, 49);
  for (const x of [8, 65]) box(object, whitePlastic, 7, 2, 9, x, 1, 46);

  for (const [x, z] of [leftAxis, rightAxis]) {
    box(mechanism, beige, 16, 2.3, 25, x, -3.2, z);
    for (const side of [-1, 1]) {
      box(mechanism, beige, 1.7, 6.8, 25, x + side * 7.3, -0.8, z);
      box(mechanism, beige, 16, 6.8, 2, x, -0.8, z + side * 11.7);
    }
    box(mechanism, blue, 11.8, 8, 20, x, -1.2, z);
    box(mechanism, blue, 13.1, 1.5, 15.8, x, 3.35, z - 1.2);
    cylinder(mechanism, blue, 3.4, 4, 2.5, x, 4.8, z);
    for (const delta of [-9.5, 9.5]) {
      cylinder(mechanism, metal, 1.15, 1.15, 0.5, x, 2.9, z + delta, 12);
    }
  }

  // The third servo sits beneath the plate, as on the photographed assembly.
  box(mechanism, beige, 16, 3, 24, 11, -7, -9);
  box(mechanism, blue, 11, 7, 19, 11, -3, -9);
  box(mechanism, black, 1.2, 2.2, 9, 5, -1.2, -9);

  const pcb = box(object, green, 22, 1.4, 16, 39, 6, -47);
  box(object, black, 7, 1.2, 7, 39, 7.2, -47);
  for (let contact = 0; contact < 7; contact += 1) {
    box(object, metal, 0.85, 0.55, 2.1, 31.5 + 2.45 * contact, 7, -51);
  }
  for (const [index, color] of [0xd28828, 0xab402d, 0x433034].entries()) {
    const finish = material(color);
    const points = [[25 + index * 1.1, 27, -48], [20, 23, -55 - index * 0.65],
      [27, 12, -56 - index * 0.7], [34 + index, 7.3, -53]];
    const path = new THREE.CatmullRomCurve3(points.map(point => new THREE.Vector3(...point)));
    mesh(object, new THREE.TubeGeometry(path, 18, 0.35, 6, false), finish);
  }
  pcb.rotation.y = 0.02;

  function link(width, height, finish, padding = 0) {
    const item = new THREE.Group();
    mechanism.add(item);
    const body = box(item, finish, width, height, 1, 0, 0, 0);
    const front = cylinder(item, finish, width / 2, width / 2, height, 0, 0, 0);
    const back = cylinder(item, finish, width / 2, width / 2, height, 0, 0, 0);

    return (start, finish, y) => {
      const dx = finish[0] - start[0];
      const dz = finish[1] - start[1];
      const length = Math.hypot(dx, dz);
      item.position.set((start[0] + finish[0]) / 2, y, (start[1] + finish[1]) / 2);
      item.rotation.y = Math.atan2(dx, dz);
      body.scale.z = length + padding;
      front.position.z = length / 2;
      back.position.z = -length / 2;
    };
  }

  const leftArm = link(6.5, 2.7, lilac);
  const rightArm = link(6.5, 2.7, lilac);
  const rightLink = link(5.7, 2.2, whitePlastic);
  const penLink = link(5.7, 2.2, whitePlastic);
  const couplerLink = link(4.7, 2.2, whitePlastic);
  const tipLink = link(4.2, 2.2, whitePlastic);
  const fasteners = Array.from({ length: 5 }, () => {
    const fastener = new THREE.Group();
    mechanism.add(fastener);
    cylinder(fastener, black, 1.45, 1.65, 1.1, 0, 0, 0, 12);
    box(fastener, metal, 1.4, 0.06, 0.31, 0, 0.565, 0);
    return fastener;
  });

  const marker = new THREE.Group();
  mechanism.add(marker);
  cylinder(marker, black, 0.9, 0.35, 3.1, 0, 1.7, 0);
  cylinder(marker, whitePlastic, 3.7, 1.5, 5.7, 0, 5.8, 0);
  cylinder(marker, whitePlastic, 4.0, 3.7, 49, 0, 32.6, 0);
  cylinder(marker, black, 3.8, 4.0, 5.7, 0, 59.8, 0);
  cylinder(marker, whitePlastic, 5.05, 4.8, 2.8, 0, 10.1, 0);
  box(marker, black, 1.6, 19, 0.12, 1, 33, 3.87);
  for (let mark = 0; mark < 6; mark += 1) {
    box(marker, black, 0.17, 14 + mark % 2 * 3, 0.13, -1.2 + mark * 0.26, 33, 3.88);
  }

  const penTrace = Array.from({ length: 3 }, () => {
    const segment = box(mechanism, ink, 0.52, 0.03, 1, 0, 0.063, 0);
    segment.castShadow = false;
    segment.visible = false;
    return segment;
  });

  function setPose(tip, { leftJoint, rightJoint, coupler }, inkPoints) {
    leftArm(leftAxis, leftJoint, 6.8);
    rightArm(rightAxis, rightJoint, 6.8);
    rightLink(rightJoint, coupler, 8.7);
    penLink(leftJoint, tip, 9.7);
    couplerLink(leftJoint, coupler, 9.7);
    tipLink(coupler, tip, 9.7);
    [leftAxis, rightAxis, leftJoint, rightJoint, coupler].forEach(([x, z], index) => {
      const level = index < 2 ? 8.65 : index === 3 ? 10.25 : 11.25;
      fasteners[index].position.set(x, level, z);
    });
    marker.position.set(tip[0], 0.02, tip[1]);

    penTrace.forEach((segment, index) => {
      const start = inkPoints[index];
      const end = inkPoints[index + 1];
      segment.visible = Boolean(end);
      if (!end) return;
      const dx = end[0] - start[0];
      const dz = end[1] - start[1];
      segment.scale.z = Math.hypot(dx, dz);
      segment.position.x = (start[0] + end[0]) / 2;
      segment.position.z = (start[1] + end[1]) / 2;
      segment.rotation.y = Math.atan2(dx, dz);
    });
  }

  return { object, setPose };
};
