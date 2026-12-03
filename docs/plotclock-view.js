"use strict";

function mountPlotclock(stage, leftAxis, rightAxis) {
  const THREE = globalThis.PlotclockThree;
  if (!THREE || !globalThis.createPlotclockModel) return null;

  const canvas = stage.querySelector("canvas");
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  } catch (error) {
    stage.dataset.renderer = "diagram";
    return null;
  }

  const model = globalThis.createPlotclockModel(THREE, leftAxis, rightAxis);
  const scene = new THREE.Scene();
  scene.background = new THREE.Color("#e8edf1");
  scene.add(model.object);
  const table = new THREE.Mesh(
    new THREE.PlaneGeometry(2200, 2200),
    new THREE.MeshStandardMaterial({ color: "#e8edf1", roughness: 0.95 })
  );
  table.rotation.x = -Math.PI / 2;
  table.position.y = -0.12;
  table.receiveShadow = true;
  scene.add(table);

  const camera = new THREE.PerspectiveCamera(37, 1, 1, 2400);
  const target = new THREE.Vector3(37, 42, -3);
  const diagonal = new THREE.Vector3(153, 105, 170);
  const overhead = new THREE.Vector3(0, 239, 0.01);
  const spherical = new THREE.Spherical();
  const offset = new THREE.Vector3();
  const controls = new THREE.OrbitControls(camera, canvas);
  controls.target.copy(target);
  controls.enablePan = false;
  controls.enableZoom = false;
  controls.minDistance = 130;
  controls.maxDistance = 420;
  controls.maxPolarAngle = Math.PI * 0.485;
  controls.minPolarAngle = 0.001;
  controls.rotateSpeed = 0.75;
  controls.zoomSpeed = 0.85;
  controls.cursorStyle = "grab";

  scene.add(new THREE.HemisphereLight("#ffffff", "#b1b6cf", 2.25));
  const sun = new THREE.DirectionalLight("#fff7ed", 2.6);
  sun.position.set(0, 165, 95);
  sun.target.position.set(37, 22, -14);
  sun.castShadow = true;
  sun.shadow.mapSize.set(1024, 1024);
  sun.shadow.camera.left = -95;
  sun.shadow.camera.right = 95;
  sun.shadow.camera.top = 112;
  sun.shadow.camera.bottom = -112;
  sun.shadow.camera.near = 15;
  sun.shadow.camera.far = 395;
  sun.shadow.normalBias = 0.26;
  sun.shadow.bias = -0.00012;
  sun.shadow.radius = 2.2;
  scene.add(sun, sun.target);
  const fill = new THREE.DirectionalLight("#d9e9ff", 0.9);
  fill.position.set(100, 95, -125);
  scene.add(fill);

  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  function render() {
    if (!renderer.getContext().isContextLost()) renderer.render(scene, camera);
  }

  function resize() {
    const width = stage.clientWidth;
    const height = stage.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    const nominalFov = 37 * Math.PI / 180;
    camera.fov = 360 / Math.PI * Math.atan(Math.tan(nominalFov / 2) / Math.min(1, camera.aspect));
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, width < 480 ? 1.25 : 2));
    renderer.setSize(width, height, false);
    render();
  }

  function preset(topView) {
    camera.position.copy(target).add(topView ? overhead : diagonal);
    controls.target.copy(target);
    controls.update();
    render();
  }

  function zoom(factor) {
    offset.copy(camera.position).sub(controls.target);
    const distance = Math.max(controls.minDistance, Math.min(controls.maxDistance, offset.length() * factor));
    offset.setLength(distance);
    camera.position.copy(controls.target).add(offset);
    controls.update();
    render();
  }

  controls.addEventListener("change", render);
  canvas.addEventListener("pointerdown", () => canvas.focus({ preventScroll: true }), { capture: true });
  canvas.addEventListener("focus", () => { controls.enableZoom = true; });
  canvas.addEventListener("blur", () => { controls.enableZoom = false; });
  canvas.addEventListener("keydown", event => {
    const turns = {
      ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0],
      ArrowUp: [0, -0.13], ArrowDown: [0, 0.13]
    };
    if (Object.hasOwn(turns, event.key)) {
      event.preventDefault();
      const [azimuth, inclination] = turns[event.key];
      spherical.setFromVector3(offset.copy(camera.position).sub(controls.target));
      spherical.theta += azimuth;
      spherical.phi = Math.max(controls.minPolarAngle, Math.min(controls.maxPolarAngle, spherical.phi + inclination));
      camera.position.copy(controls.target).add(offset.setFromSpherical(spherical));
      controls.update();
    } else if (event.key === "+" || event.key === "=" || event.key === "-") {
      event.preventDefault();
      zoom(event.key === "-" ? 1.16 : 1 / 1.16);
    }
  });

  function setMode(useWebGL) {
    stage.classList.toggle("has-3d", useWebGL);
    stage.dataset.renderer = useWebGL ? "webgl" : "diagram";
    canvas.hidden = !useWebGL;
  }

  canvas.addEventListener("webglcontextlost", event => {
    event.preventDefault();
    setMode(false);
  });
  canvas.addEventListener("webglcontextrestored", () => {
    setMode(true);
    resize();
  });

  setMode(true);
  preset(false);
  resize();
  new ResizeObserver(resize).observe(stage);
  return {
    preset,
    zoom,
    setPose(tip, joints, inkPoints) {
      model.setPose(tip, joints, inkPoints);
      render();
    }
  };
}
