// Віртуальна Elantra: прозорий кузов седана + деталі на своїх місцях,
// колір кожної деталі = найгірший статус пов'язаних позицій із data.js.
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

const host = document.getElementById('car3dCanvas');
const info = document.getElementById('car3dInfo');
const chipsBox = document.getElementById('car3dChips');
if (!host) throw new Error('no #car3dCanvas');

const COLORS = { overdue: 0xe53935, warn: 0xf59e0b, unknown: 0x9aa3af, ok: 0x22c55e };
const CSS = { overdue: '#e53935', warn: '#f59e0b', unknown: '#9aa3af', ok: '#22c55e' };
const RANK = { overdue: 4, warn: 3, unknown: 2, ok: 1 };
const LABEL = { overdue: 'Терміново', warn: 'Скоро / перевір', unknown: 'Невідомо', ok: 'OK' };
const bucket = (st) => st === 'overdue' ? 'overdue' : (st === 'check' || st === 'soon') ? 'warn' : st === 'unknown' ? 'unknown' : 'ok';
const esc = (s) => String(s == null ? '' : s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------- сцена ---------- */
let renderer = null;
try {
  renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
  host.appendChild(renderer.domElement);
} catch (e) {
  // без WebGL показуємо тільки список деталей з кольорами
  host.style.height = 'auto';
  host.innerHTML = '<p class="small muted" style="padding:12px 6px">3D-модель недоступна в цьому браузері — стан деталей у списку нижче.</p>';
}

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
camera.position.set(4.4, 2.35, 4.6);

const controls = renderer ? new OrbitControls(camera, renderer.domElement) : { target: new THREE.Vector3(), addEventListener() {}, update() { return false; } };
controls.target.set(0, 0.6, 0);
controls.enableDamping = true;
controls.enablePan = false;
controls.maxPolarAngle = Math.PI * 0.92;
controls.autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
controls.autoRotateSpeed = 0.7;
controls.addEventListener('start', () => { controls.autoRotate = false; });

scene.add(new THREE.HemisphereLight(0xffffff, 0x8a96a8, 1.7));
const sun = new THREE.DirectionalLight(0xffffff, 1.6);
sun.position.set(4, 7, 3);
scene.add(sun);
const fill = new THREE.DirectionalLight(0xffffff, 0.6);
fill.position.set(-5, 3, -4);
scene.add(fill);

// «тінь» під авто
const shadow = new THREE.Mesh(
  new THREE.CircleGeometry(1, 48),
  new THREE.MeshBasicMaterial({ color: 0x0b2545, transparent: true, opacity: 0.08, depthWrite: false })
);
shadow.rotation.x = -Math.PI / 2;
shadow.scale.set(2.9, 1.25, 1);
shadow.position.y = 0.001;
scene.add(shadow);

/* ---------- кузов (прозорий) ---------- */
function lowerBody() {
  const s = new THREE.Shape();
  s.moveTo(-2.30, 0.30);
  s.lineTo(-1.80, 0.30);
  s.absarc(-1.35, 0.33, 0.45, Math.PI, 0, true);
  s.lineTo(0.90, 0.30);
  s.absarc(1.35, 0.33, 0.45, Math.PI, 0, true);
  s.lineTo(2.30, 0.30);
  s.lineTo(2.37, 0.55);
  s.quadraticCurveTo(2.38, 0.80, 2.15, 0.85);
  s.lineTo(1.10, 1.00);
  s.lineTo(-1.55, 1.02);
  s.lineTo(-2.20, 0.98);
  s.quadraticCurveTo(-2.40, 0.95, -2.37, 0.70);
  s.lineTo(-2.30, 0.30);
  return s;
}
function greenhouse() {
  const s = new THREE.Shape();
  s.moveTo(1.10, 1.00);
  s.lineTo(0.30, 1.42);
  s.quadraticCurveTo(-0.25, 1.50, -0.80, 1.41);
  s.lineTo(-1.55, 1.02);
  s.lineTo(1.10, 1.00);
  return s;
}
function extrude(shape, width, bevel) {
  const g = new THREE.ExtrudeGeometry(shape, {
    depth: width, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 20
  });
  g.translate(0, 0, -width / 2);
  return g;
}
const shellMat = new THREE.MeshPhysicalMaterial({
  color: 0xe8eef6, transparent: true, opacity: 0.18, roughness: 0.25, metalness: 0,
  depthWrite: false, side: THREE.DoubleSide
});
const glassMat = new THREE.MeshPhysicalMaterial({
  color: 0x9fc3e6, transparent: true, opacity: 0.16, roughness: 0.1, metalness: 0,
  depthWrite: false, side: THREE.DoubleSide
});
const edgeMat = new THREE.LineBasicMaterial({ color: 0x6f7f96, transparent: true, opacity: 0.55 });
for (const [geo, mat] of [[extrude(lowerBody(), 1.66, 0.06), shellMat], [extrude(greenhouse(), 1.36, 0.07), glassMat]]) {
  const m = new THREE.Mesh(geo, mat);
  m.renderOrder = 10;
  m.raycast = () => {};
  scene.add(m);
  const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 28), edgeMat);
  e.raycast = () => {};
  scene.add(e);
}
// фари (нейтральні, щоб не плутати з червоним статусом)
for (const z of [-0.58, 0.58]) {
  const h = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.08, 0.32), new THREE.MeshStandardMaterial({ color: 0xdbeafe, emissive: 0x334155 }));
  h.position.set(2.30, 0.76, z); h.raycast = () => {}; scene.add(h);
  const t = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.08, 0.32), new THREE.MeshStandardMaterial({ color: 0x475569 }));
  t.position.set(-2.36, 0.84, z); t.raycast = () => {}; scene.add(t);
}

/* ---------- деталі ---------- */
const parts = [];
const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
const cyl = (r, h, seg = 24) => new THREE.CylinderGeometry(r, r, h, seg);
const AX_Z = [Math.PI / 2, 0, 0];   // циліндр уздовж осі Z (поперек авто)
const AX_X = [0, 0, Math.PI / 2];   // циліндр уздовж осі X (уздовж авто)

function part(key, label, items, pieces) {
  const mat = new THREE.MeshStandardMaterial({ color: COLORS.unknown, roughness: 0.55, metalness: 0.15 });
  const group = new THREE.Group();
  for (const [geo, pos, rot] of pieces) {
    const m = new THREE.Mesh(geo, mat);
    if (pos) m.position.set(pos[0], pos[1], pos[2]);
    if (rot) m.rotation.set(rot[0], rot[1], rot[2]);
    m.userData.partKey = key;
    group.add(m);
  }
  scene.add(group);
  parts.push({ key, label, items, mat, group, status: 'unknown' });
}
function tube(points, r) {
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(p[0], p[1], p[2]))), 40, r, 10);
}

// +X — перед авто, +Z — права сторона (пасажир), −Z — ліва (водій)
const FX = 1.35, RX = -1.35, WY = 0.33, WZ = 0.76;

// Двигун і навісне
part('engine', 'Двигун: олива, свічки, котушки, датчики', ['oil', 'spark_plugs', 'ignition_coils', 'valve_clearance', 'pcv', 'crank_sensor'], [
  [box(0.52, 0.42, 0.62), [1.56, 0.62, 0.04]],
  [box(0.44, 0.12, 0.56), [1.54, 0.89, 0.04]]
]);
part('timing', 'Ланцюг ГРМ', ['timing_chain'], [[box(0.44, 0.5, 0.05), [1.56, 0.66, 0.38]]]);
part('belt', 'Ремінь, натяжник, помпа', ['drive_belt', 'belt_tensioner', 'water_pump'], [
  [cyl(0.075, 0.04), [1.68, 0.46, 0.44], AX_Z],
  [cyl(0.06, 0.04), [1.70, 0.74, 0.44], AX_Z],
  [cyl(0.045, 0.04), [1.46, 0.62, 0.44], AX_Z],
  [box(0.03, 0.30, 0.03), [1.69, 0.60, 0.44]]
]);
part('mounts', 'Подушки двигуна і КПП', ['engine_mounts'], [
  [cyl(0.055, 0.07), [1.62, 0.37, 0.24]],
  [cyl(0.055, 0.07), [1.30, 0.42, -0.30]],
  [cyl(0.055, 0.07), [1.82, 0.42, -0.30]]
]);
part('throttle', 'Дросельна заслінка', ['throttle'], [[cyl(0.065, 0.1), [1.22, 0.80, -0.12], AX_X]]);
part('airbox', 'Повітряний фільтр', ['air_filter'], [[box(0.34, 0.16, 0.28), [1.30, 0.83, -0.50]]]);
part('battery', 'Акумулятор', ['battery'], [[box(0.25, 0.20, 0.18), [1.86, 0.72, -0.56]]]);
part('gearbox', 'АКПП (масло)', ['atf'], [[box(0.40, 0.36, 0.30), [1.48, 0.54, -0.40]]]);
part('radiator', 'Радіатор, антифриз, термостат', ['coolant', 'thermostat'], [[box(0.05, 0.42, 1.18), [2.10, 0.60, 0]]]);
part('ac', 'Кондиціонер', ['ac'], [[box(0.03, 0.38, 1.10), [2.18, 0.60, 0]]]);
part('brakefluid', 'Гальмівна рідина (головний циліндр)', ['brake_fluid'], [
  [cyl(0.045, 0.22), [1.02, 0.86, -0.52], AX_X],
  [box(0.10, 0.08, 0.12), [1.02, 0.94, -0.52]]
]);
part('cabinfilter', 'Салонний фільтр', ['cabin_filter'], [[box(0.24, 0.04, 0.22), [0.82, 0.72, 0.42]]]);
part('wipers', 'Щітки склоочисника', ['wipers'], [
  [box(0.03, 0.025, 0.56), [1.04, 1.04, -0.30], [0, 0, 0.5]],
  [box(0.03, 0.025, 0.52), [1.04, 1.04, 0.32], [0, 0, 0.5]]
]);

// Трансмісія і рульове
part('driveshafts', 'Приводи, ШРУСи і пильники', ['cv_boots'], [
  [cyl(0.03, 0.34), [FX, WY, -0.48], AX_Z],
  [cyl(0.03, 0.40), [FX, WY, 0.45], AX_Z],
  [cyl(0.055, 0.08), [FX, WY, -0.62], AX_Z],
  [cyl(0.055, 0.08), [FX, WY, 0.62], AX_Z]
]);
part('steering', 'Рульові тяги і наконечники, розвал', ['tie_rods', 'alignment'], [
  [cyl(0.035, 0.80), [1.12, 0.36, 0], AX_Z],
  [cyl(0.016, 0.30), [1.16, 0.36, -0.55], AX_Z],
  [cyl(0.016, 0.30), [1.16, 0.36, 0.55], AX_Z]
]);

// Передня підвіска — ліва і права окремо
for (const [side, z, sl] of [['l', -1, 'лівий'], ['r', 1, 'правий']]) {
  const S = side === 'l' ? 'fl' : 'fr';
  part('strut_' + S, 'Передній ' + sl + ' амортизатор', ['strut_' + S], [
    [cyl(0.045, 0.56), [FX, 0.70, z * 0.60]],
    [cyl(0.075, 0.22, 16), [FX, 0.66, z * 0.60]]
  ]);
  part('mount_' + S, 'Опора ' + (side === 'l' ? 'лівої' : 'правої') + ' стійки', ['strut_mount_' + S], [[cyl(0.10, 0.05), [FX, 0.99, z * 0.60]]]);
  part('arm_' + S, 'Передній ' + sl + ' важіль', ['arm_' + S], [
    [box(0.10, 0.05, 0.42), [FX - 0.05, 0.22, z * 0.44], [0, z * 0.25, 0]],
    [box(0.10, 0.05, 0.36), [FX - 0.22, 0.22, z * 0.46], [0, -z * 0.45, 0]]
  ]);
  part('link_' + S, (side === 'l' ? 'Ліва' : 'Права') + ' стійка стабілізатора', ['sway_link_' + side], [[cyl(0.018, 0.30), [1.58, 0.42, z * 0.56]]]);
}
part('swaybar', 'Стабілізатор (втулки)', ['sway_bushings'], [
  [cyl(0.022, 1.06), [1.62, 0.27, 0], AX_Z],
  [cyl(0.045, 0.06), [1.62, 0.27, -0.28], AX_Z],
  [cyl(0.045, 0.06), [1.62, 0.27, 0.28], AX_Z]
]);

// Колеса, гальма, маточини
const wheelPieces = [];
for (const x of [FX, RX]) for (const z of [-WZ, WZ]) wheelPieces.push([cyl(0.33, 0.22, 32), [x, WY, z], AX_Z]);
part('tires', 'Шини (зимові / літні), ротація', ['tires_winter', 'tires_summer', 'rotation'], wheelPieces);

const brakeF = [], brakeR = [], hubs = [];
for (const z of [-1, 1]) {
  brakeF.push([cyl(0.18, 0.03, 28), [FX, WY, z * 0.62], AX_Z], [box(0.10, 0.14, 0.06), [FX + 0.13, WY + 0.08, z * 0.60]]);
  brakeR.push([cyl(0.16, 0.03, 28), [RX, WY, z * 0.62], AX_Z], [box(0.09, 0.12, 0.06), [RX - 0.12, WY + 0.08, z * 0.60]]);
  hubs.push([cyl(0.06, 0.06), [FX, WY, z * 0.67], AX_Z], [cyl(0.06, 0.06), [RX, WY, z * 0.67], AX_Z]);
}
part('brakes_f', 'Передні гальма: диски, колодки, супорти', ['rotors_front', 'pads_front', 'calipers'], brakeF);
part('brakes_r', 'Задні гальма: диски, колодки, супорти', ['rotors_rear', 'pads_rear', 'calipers'], brakeR);
part('hubs', 'Маточини / підшипники', ['wheel_bearings'], hubs);

// Задня підвіска
part('beam', 'Задня балка (сайлентблоки)', ['rear_beam'], [
  [cyl(0.05, 1.24), [-1.18, 0.30, 0], AX_Z],
  [box(0.46, 0.06, 0.07), [-1.02, 0.31, -0.60], [0, 0, -0.1]],
  [box(0.46, 0.06, 0.07), [-1.02, 0.31, 0.60], [0, 0, -0.1]]
]);
part('shocks_r', 'Задні амортизатори', ['shocks_rear'], [
  [cyl(0.035, 0.50), [-1.52, 0.58, -0.58], [0, 0, 0.15]],
  [cyl(0.035, 0.50), [-1.52, 0.58, 0.58], [0, 0, 0.15]]
]);

// Днище, вихлоп, паливо
part('exhaust', 'Днище і вихлоп (корозія)', ['underbody'], [
  [tube([[1.30, 0.52, 0.16], [1.10, 0.26, 0.20], [0.40, 0.17, 0.22], [-1.00, 0.18, 0.26], [-1.70, 0.20, 0.30], [-2.32, 0.24, 0.36]], 0.035)],
  [box(0.48, 0.15, 0.28), [-1.95, 0.24, 0.30]],
  [box(0.30, 0.12, 0.16), [0.50, 0.18, 0.22]]
]);
part('o2', 'Лямбда-зонди', ['o2_sensors'], [
  [cyl(0.035, 0.12), [1.16, 0.36, 0.20]],
  [cyl(0.035, 0.12), [0.18, 0.26, 0.22]]
]);
part('fuel', 'Паливний бак (фільтр у баку)', ['fuel_filter'], [[box(0.56, 0.22, 0.92), [-0.82, 0.34, -0.12]]]);

/* ---------- статуси ---------- */
function statusFor(p) {
  const A = window.ELANTRA;
  if (!A) return { worst: 'unknown', rows: [] };
  const byId = {};
  A.results.forEach((r) => { byId[r.it.id] = r; });
  let worst = 'ok';
  const rows = [];
  p.items.forEach((id) => {
    const r = byId[id];
    if (!r) return;
    const b = bucket(r.status);
    if (RANK[b] > RANK[worst]) worst = b;
    rows.push({ r, b });
  });
  return { worst, rows };
}

let selected = null;
function recolor() {
  parts.forEach((p) => {
    p.status = statusFor(p).worst;
    p.mat.color.setHex(COLORS[p.status]);
  });
  renderChips();
  if (selected) showInfo(selected); else info.innerHTML = '<p class="small muted">Торкнись деталі на моделі або в списку нижче.</p>';
  needRender = true;
}

function renderChips() {
  const order = parts.slice().sort((a, b) => RANK[b.status] - RANK[a.status]);
  chipsBox.innerHTML = order.map((p) =>
    '<button type="button" data-k="' + p.key + '" class="' + (selected && selected.key === p.key ? 'on' : '') + '">' +
    '<i style="background:' + CSS[p.status] + '"></i>' + esc(p.label) + '</button>').join('');
  chipsBox.querySelectorAll('button').forEach((b) => {
    b.onclick = () => select(parts.find((p) => p.key === b.dataset.k), true);
  });
}

function showInfo(p) {
  const A = window.ELANTRA;
  const s = statusFor(p);
  info.innerHTML = '<div class="c3-head"><b>' + esc(p.label) + '</b><span class="c3-pill" style="background:' + CSS[s.worst] + '">' + LABEL[s.worst] + '</span></div>' +
    s.rows.map(({ r, b }) =>
      '<div class="c3-row" data-id="' + r.it.id + '"><i style="background:' + CSS[b] + '"></i><div><div>' + esc(r.it.name) + '</div>' +
      '<small>' + esc(A ? A.remText(r) : '') + '</small></div><span>›</span></div>').join('');
  info.querySelectorAll('.c3-row').forEach((el) => { el.onclick = () => A && A.openItem(el.dataset.id); });
}

function select(p, fromList) {
  selected = p;
  parts.forEach((q) => q.mat.emissive.setHex(q === p ? 0x3a3a3a : 0x000000));
  showInfo(p);
  renderChips();
  if (fromList) controls.autoRotate = false;
  needRender = true;
}

/* ---------- тап по деталі ---------- */
const ray = new THREE.Raycaster();
const ndc = new THREE.Vector2();
let down = null;
if (renderer) renderer.domElement.addEventListener('pointerdown', (e) => { down = { x: e.clientX, y: e.clientY }; });
if (renderer) renderer.domElement.addEventListener('pointerup', (e) => {
  if (!down || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 6) { down = null; return; }
  down = null;
  const r = renderer.domElement.getBoundingClientRect();
  ndc.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
  ray.setFromCamera(ndc, camera);
  const hit = ray.intersectObjects(parts.map((p) => p.group), true)[0];
  if (hit) select(parts.find((p) => p.key === hit.object.userData.partKey));
});

/* ---------- рендер ---------- */
let needRender = true, visible = true;
function resize() {
  if (!renderer) return;
  const w = host.clientWidth, h = host.clientHeight;
  renderer.setSize(w, h, false);
  camera.aspect = w / h;
  camera.fov = w < 480 ? 36 : 30;
  camera.updateProjectionMatrix();
  fit();
  needRender = true;
}
// відстань камери так, щоб авто влізло в кадр за будь-якого співвідношення сторін
function fit() {
  const R = camera.aspect < 1.3 ? 2.6 : 1.95;
  const v = THREE.MathUtils.degToRad(camera.fov);
  const hf = 2 * Math.atan(Math.tan(v / 2) * camera.aspect);
  const d = R / Math.sin(Math.min(v, hf) / 2);
  const dir = camera.position.clone().sub(controls.target).normalize();
  camera.position.copy(controls.target).addScaledVector(dir, d);
  controls.minDistance = d * 0.45;
  controls.maxDistance = d * 1.8;
}
new ResizeObserver(resize).observe(host);
new IntersectionObserver((en) => { visible = en[0].isIntersecting; }).observe(host);
function loop() {
  if (!renderer) return;
  requestAnimationFrame(loop);
  if (!visible) return;
  const moved = controls.update();
  if (selected) { // вибрана деталь пульсує
    const k = 0.12 + 0.18 * (Math.sin(performance.now() / 220) + 1) / 2;
    selected.mat.emissive.setRGB(k, k, k);
    needRender = true;
  }
  if (moved || needRender) { renderer.render(scene, camera); needRender = false; }
}
resize();
recolor();
document.addEventListener('elantra:update', recolor);
loop();
window.CAR3D = { parts, select: (k) => select(parts.find((p) => p.key === k), true) };
