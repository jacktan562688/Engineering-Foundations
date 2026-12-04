// Dimensions follow the submitted settings.py. Coordinates are in millimetres.
const leftAxis = [25, -40];
const rightAxis = [51, -40];
const activeArm = 35;
const connectingLink = 45;
const leftJointToTip = 55.1;
const tipToCoupler = 13.2;
const stroke = [[26, 25], [45, 25], [26, 8], [45, 8]];

function polarOffset([x, y], length, angle) {
  return [x + length * Math.cos(angle), y + length * Math.sin(angle)];
}

function triangleAngle(a, b, c) {
  return Math.acos((a * a + c * c - b * b) / (2 * a * c));
}

function solve(tip) {
  const dx = tip[0] - leftAxis[0];
  const dy = tip[1] - leftAxis[1];
  const distance = Math.hypot(dx, dy);
  const direction = Math.atan2(dy, dx);
  const leftAngle = direction + triangleAngle(activeArm, leftJointToTip, distance);
  const leftJoint = polarOffset(leftAxis, activeArm, leftAngle);

  const tipAngle = direction - triangleAngle(leftJointToTip, activeArm, distance)
    + triangleAngle(leftJointToTip, connectingLink, tipToCoupler) + Math.PI;
  const coupler = polarOffset(tip, tipToCoupler, tipAngle);
  const couplerX = coupler[0] - rightAxis[0];
  const couplerY = coupler[1] - rightAxis[1];
  const rightAngle = Math.atan2(couplerY, couplerX)
    - triangleAngle(activeArm, connectingLink, Math.hypot(couplerX, couplerY));
  return { leftJoint, rightJoint: polarOffset(rightAxis, activeArm, rightAngle), coupler };
}

function strokePoint(progress) {
  const segment = Math.min(stroke.length - 2, Math.floor(progress / 100));
  const fraction = progress / 100 - segment;
  return stroke[segment].map((start, axis) => start + (stroke[segment + 1][axis] - start) * fraction);
}

const drawing = document.querySelector("#drawing");
const slider = document.querySelector("#position");
const playback = document.querySelector("#play");
const angleButton = document.querySelector("#angle");
const coordinates = document.querySelector("#coordinates");
const end = Number(slider.max);
const stage = document.querySelector("#plotclock-stage");
const resetView = document.querySelector("#reset-view");
const zoomIn = document.querySelector("#zoom-in");
const zoomOut = document.querySelector("#zoom-out");
const view = mountPlotclock(stage, leftAxis, rightAxis);
for (const button of [resetView, zoomIn, zoomOut]) button.hidden = !view;
let topView = false;
let animation = 0;

function project([x, y], height = 0) {
  if (topView) return [145 + x * 4, 204 - y * 4];
  return [155 + 3.7 * x + 1.15 * y, 240 - 1.95 * y + 0.38 * x - height * 3.5];
}

function polygon(points, fill, height = 0) {
  const projected = points.map(point => project(point, height).join(",")).join(" ");
  return `<polygon points="${projected}" fill="${fill}"/>`;
}

function line(start, finish, fromHeight, toHeight, color, width) {
  const [x1, y1] = project(start, fromHeight);
  const [x2, y2] = project(finish, toHeight);
  return `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="${color}" stroke-width="${width}" stroke-linecap="round"/>`;
}

function joint(point, height, radius, color) {
  const [x, y] = project(point, height);
  return `<circle cx="${x}" cy="${y}" r="${radius}" fill="${color}"/>`;
}

function draw() {
  const progress = Number(slider.value);
  const tip = strokePoint(progress);
  const joints = solve(tip);
  const { leftJoint, rightJoint, coupler } = joints;
  const inkPoints = [stroke[0]];
  for (let index = 0; index < stroke.length - 1 && index * 100 < progress; index += 1) {
    inkPoints.push(strokePoint(Math.min(progress, (index + 1) * 100)));
  }
  view?.setPose(tip, joints, inkPoints);
  const parts = [
    polygon([[-3, -48], [78, -48], [78, 49], [-3, 49]], "#bcd4ea", -1.5),
    polygon([[0, 0], [74, 0], [74, 47], [0, 47]], "#f8fbff")
  ];
  for (let index = 1; index < inkPoints.length; index += 1) {
    parts.push(line(inkPoints[index - 1], inkPoints[index], 0, 0, "#ad4d26", 3));
  }
  for (const [x, y] of [leftAxis, rightAxis]) {
    parts.push(polygon([[x - 7, y - 5], [x + 7, y - 5], [x + 7, y + 5], [x - 7, y + 5]], "#234d80", 3));
  }
  const links = [
    [leftAxis, leftJoint, "#64438c"],
    [rightAxis, rightJoint, "#64438c"],
    [rightJoint, coupler, "#e1e5df"],
    [leftJoint, coupler, "#e1e5df"],
    [coupler, tip, "#e1e5df"],
    [leftJoint, tip, "#e1e5df"]
  ];
  for (const [start, finish, color] of links) {
    parts.push(line(start, finish, 6, 6, "#45554e", 10));
    parts.push(line(start, finish, 6, 6, color, 8));
  }
  for (const point of [leftAxis, rightAxis, leftJoint, rightJoint, coupler]) {
    parts.push(joint(point, 6, 3.6, "#323c3b"));
  }
  parts.push(line(tip, tip, 0, 12, "#a95840", 6), joint(tip, 0, 3, "#402620"));
  drawing.innerHTML = parts.join("");
  coordinates.textContent = `笔尖  X ${tip[0].toFixed(1)} mm  ·  Y ${tip[1].toFixed(1)} mm`;
}

function stopPlayback() {
  cancelAnimationFrame(animation);
  animation = 0;
  playback.textContent = "播放笔画";
}

slider.addEventListener("input", () => {
  stopPlayback();
  draw();
});
function chooseView(useTopView) {
  topView = useTopView;
  angleButton.setAttribute("aria-pressed", String(topView));
  angleButton.textContent = topView ? "切换斜视" : "切换俯视";
  view?.preset(topView);
  draw();
}
angleButton.addEventListener("click", () => chooseView(!topView));
resetView.addEventListener("click", () => chooseView(false));
zoomIn.addEventListener("click", () => view?.zoom(1 / 1.16));
zoomOut.addEventListener("click", () => view?.zoom(1.16));
playback.addEventListener("click", () => {
  if (animation) {
    stopPlayback();
    return;
  }
  if (Number(slider.value) === end) slider.value = 0;
  const epoch = performance.now() - Number(slider.value) * 18;
  playback.textContent = "暂停";

  function tick(now) {
    slider.value = Math.min(end, Math.floor((now - epoch) / 18));
    draw();
    if (Number(slider.value) === end) stopPlayback();
    else animation = requestAnimationFrame(tick);
  }
  animation = requestAnimationFrame(tick);
});

draw();
