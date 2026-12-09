
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';

// ==========================================
// SETTINGS
// ==========================================

const SETTINGS = {
  levels: 10,
  branchesPerLevel: 13,
  needlesPerBranch: 85,
  snowCount: 300,
  ornamentCount: 42,
  bulbCount: 110
};

const container = document.getElementById('scene-container');

// ==========================================
// SCENE
// ==========================================

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x071715);
scene.fog = new THREE.FogExp2(0x071715, 0.032);

const camera = new THREE.PerspectiveCamera(
  45,
  innerWidth / innerHeight,
  0.1,
  100
);

camera.position.set(8, 6, 11);

const renderer = new THREE.WebGLRenderer({
  antialias: true,
  alpha: true
});

renderer.setSize(innerWidth, innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.4));
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.15;
container.appendChild(renderer.domElement);

// ==========================================
// ORBIT CONTROLS
// ==========================================

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.06;
controls.minDistance = 5;
controls.maxDistance = 17;
controls.maxPolarAngle = Math.PI / 2.05;
controls.target.set(0, 2.8, 0);

// ==========================================
// LIGHTS
// ==========================================

scene.add(new THREE.AmbientLight(0xd8f0df, 1.5));

const moonLight = new THREE.DirectionalLight(0xdcecff, 2.2);
moonLight.position.set(-5, 9, 6);
scene.add(moonLight);

const warmLight = new THREE.PointLight(0xffc76b, 30, 15);
warmLight.position.set(3, 5, 4);
scene.add(warmLight);

const backLight = new THREE.PointLight(0x72d6c0, 18, 12);
backLight.position.set(-4, 4, -4);
scene.add(backLight);

// ==========================================
// TREE GROUP
// ==========================================

const tree = new THREE.Group();
scene.add(tree);

// ==========================================
// MATERIALS
// ==========================================

const trunkMaterial = new THREE.MeshStandardMaterial({
  color: 0x49321f,
  roughness: 1
});

const needleMaterials = [
  new THREE.MeshStandardMaterial({ color: 0x103b27, roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: 0x164c30, roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: 0x205b37, roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: 0x286c42, roughness: 0.95 }),
  new THREE.MeshStandardMaterial({ color: 0x0b3020, roughness: 0.95 })
];

const branchMaterial = new THREE.MeshStandardMaterial({
  color: 0x513a25,
  roughness: 1
});

const snowMaterial = new THREE.MeshStandardMaterial({
  color: 0xf2f6ef,
  roughness: 1
});

// ==========================================
// TRUNK
// ==========================================

const trunk = new THREE.Mesh(
  new THREE.CylinderGeometry(0.14, 0.26, 2.4, 10),
  trunkMaterial
);

trunk.position.y = 1.15;
tree.add(trunk);

// ==========================================
// BRANCHES
// ==========================================

const branchCurves = [];

for (let level = 0; level < SETTINGS.levels; level++) {

  const progress = level / SETTINGS.levels;
  const y = 0.65 + level * 0.45;
  const baseLength = 2.25 * (1 - progress * 0.84);

  const count = SETTINGS.branchesPerLevel +
    Math.floor(Math.random() * 4);

  for (let i = 0; i < count; i++) {

    const angle =
      (i / count) * Math.PI * 2 +
      level * 0.39 +
      (Math.random() - 0.5) * 0.2;

    const length = baseLength * (0.78 + Math.random() * 0.3);
    const droop = 0.12 + Math.random() * 0.18;

    const dx = Math.cos(angle);
    const dz = Math.sin(angle);

    const curve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, y, 0),
      new THREE.Vector3(dx * length * 0.55, y + 0.08, dz * length * 0.55),
      new THREE.Vector3(dx * length, y - droop, dz * length)
    ]);

    branchCurves.push({ curve, angle, length });

    const branch = new THREE.Mesh(
      new THREE.TubeGeometry(curve, 10, 0.035, 5, false),
      branchMaterial
    );

    tree.add(branch);
  }
}

// ==========================================
// INSTANCED NEEDLES
// สร้างใบสนจำนวนมากด้วย Draw Calls ต่ำ
// ==========================================

const needleGeometry = new THREE.ConeGeometry(
  0.035,
  0.32,
  4
);

const dummy = new THREE.Object3D();

const totalNeedles =
  branchCurves.length * SETTINGS.needlesPerBranch;

const needleMeshes = needleMaterials.map(material => {
  const mesh = new THREE.InstancedMesh(
    needleGeometry,
    material,
    totalNeedles
  );

  mesh.instanceMatrix.setUsage(THREE.StaticDrawUsage);
  tree.add(mesh);
  return mesh;
});

const needleCounts = new Array(needleMeshes.length).fill(0);

for (const { curve, angle } of branchCurves) {

  for (let n = 0; n < SETTINGS.needlesPerBranch; n++) {

    const t = 0.05 + Math.random() * 0.95;
    const point = curve.getPoint(t);

    const spread = 0.12 + t * 0.22;

    dummy.position.set(
      point.x + (Math.random() - 0.5) * spread,
      point.y + (Math.random() - 0.5) * spread,
      point.z + (Math.random() - 0.5) * spread
    );

    dummy.rotation.set(
      Math.random() * 1.4,
      angle + (Math.random() - 0.5) * 1.3,
      Math.random() * 1.4
    );

    const scale = 0.65 + Math.random() * 0.9;

    dummy.scale.set(
      scale,
      scale * (0.85 + Math.random() * 0.5),
      scale
    );

    dummy.updateMatrix();

    const materialIndex = Math.floor(
      Math.random() * needleMeshes.length
    );

    const mesh = needleMeshes[materialIndex];
    const index = needleCounts[materialIndex]++;

    mesh.setMatrixAt(index, dummy.matrix);
  }
}

needleMeshes.forEach((mesh, index) => {
  mesh.count = needleCounts[index];
  mesh.instanceMatrix.needsUpdate = true;
});

// ==========================================
// SNOW ON BRANCHES
// ==========================================

for (let i = 0; i < 100; i++) {

  const y = 0.8 + Math.random() * 3.8;
  const maxRadius = 2.1 * (1 - (y / 5.5) * 0.85);
  const angle = Math.random() * Math.PI * 2;
  const radius = Math.random() * maxRadius;

  const snow = new THREE.Mesh(
    new THREE.SphereGeometry(0.045 + Math.random() * 0.055, 6, 5),
    snowMaterial
  );

  snow.position.set(
    Math.cos(angle) * radius,
    y,
    Math.sin(angle) * radius
  );

  snow.scale.set(1.5, 0.65, 1.1);
  tree.add(snow);
}

// ==========================================
// ORNAMENTS
// ==========================================

const ornamentMaterials = [
  new THREE.MeshStandardMaterial({
    color: 0xc52e37,
    metalness: 0.65,
    roughness: 0.25
  }),
  new THREE.MeshStandardMaterial({
    color: 0xd5ae54,
    metalness: 0.8,
    roughness: 0.2
  }),
  new THREE.MeshStandardMaterial({
    color: 0xc5d5ca,
    metalness: 0.65,
    roughness: 0.2
  })
];

const ornamentGeometry = new THREE.SphereGeometry(0.105, 10, 8);

for (let i = 0; i < SETTINGS.ornamentCount; i++) {

  const y = 0.9 + Math.random() * 3.5;
  const radius = 1.9 * (1 - (y / 5.3) * 0.85);
  const angle = Math.random() * Math.PI * 2;

  const ornament = new THREE.Mesh(
    ornamentGeometry,
    ornamentMaterials[i % ornamentMaterials.length]
  );

  ornament.position.set(
    Math.cos(angle) * radius,
    y,
    Math.sin(angle) * radius
  );

  tree.add(ornament);
}

// ==========================================
// GARLAND
// ==========================================

const garlandPoints = [];

for (let i = 0; i <= 450; i++) {

  const t = i / 450;
  const y = 0.7 + t * 4.45;
  const radius = 2.1 * (1 - t * 0.88);
  const angle = t * Math.PI * 2 * 7;

  garlandPoints.push(new THREE.Vector3(
    Math.cos(angle) * radius,
    y,
    Math.sin(angle) * radius
  ));
}

const garlandCurve = new THREE.CatmullRomCurve3(garlandPoints);

const garland = new THREE.Mesh(
  new THREE.TubeGeometry(garlandCurve, 450, 0.018, 5, false),
  new THREE.MeshStandardMaterial({
    color: 0xe1bb62,
    metalness: 0.7,
    roughness: 0.3,
    emissive: 0x62420b,
    emissiveIntensity: 0.3
  })
);

tree.add(garland);

// ==========================================
// CHRISTMAS BULBS
// ==========================================

const lightPalettes = [
  [0xffd477, 0xff5264, 0x71d9ff, 0xa9ffbd, 0xffffff],
  [0xffe9a8, 0xffe9a8, 0xffe9a8, 0xffe9a8, 0xffe9a8],
  [0xff5377, 0xa67cff, 0x64cfff, 0xff5377, 0xa67cff]
];

let currentPalette = 0;
const bulbs = [];

const bulbGeometry = new THREE.SphereGeometry(0.045, 8, 7);

for (let i = 0; i < SETTINGS.bulbCount; i++) {

  const t = i / SETTINGS.bulbCount;
  const point = garlandCurve.getPoint(t);
  const color = lightPalettes[0][i % 5];

  const material = new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: 1.5
  });

  const bulb = new THREE.Mesh(bulbGeometry, material);
  bulb.position.copy(point);
  bulb.userData.phase = Math.random() * Math.PI * 2;

  tree.add(bulb);
  bulbs.push(bulb);
}

// ==========================================
// STAR
// ==========================================

const starGroup = new THREE.Group();
starGroup.position.set(0, 5.65, 0);
tree.add(starGroup);

const starShape = new THREE.Shape();

for (let i = 0; i < 10; i++) {
  const angle = Math.PI / 2 + i * Math.PI / 5;
  const radius = i % 2 === 0 ? 0.43 : 0.19;
  const x = Math.cos(angle) * radius;
  const y = Math.sin(angle) * radius;

  if (i === 0) starShape.moveTo(x, y);
  else starShape.lineTo(x, y);
}

starShape.closePath();

const star = new THREE.Mesh(
  new THREE.ExtrudeGeometry(starShape, {
    depth: 0.07,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.025,
    bevelSegments: 2
  }),
  new THREE.MeshStandardMaterial({
    color: 0xffdc82,
    emissive: 0xffb72c,
    emissiveIntensity: 2.2,
    metalness: 0.7,
    roughness: 0.2
  })
);

starGroup.add(star);

const starGlow = new THREE.PointLight(0xffd16a, 20, 5);
starGroup.add(starGlow);

// ==========================================
// PEDESTAL AND GROUND
// ==========================================

const pedestal = new THREE.Mesh(
  new THREE.CylinderGeometry(1.3, 1.45, 0.25, 32),
  new THREE.MeshStandardMaterial({
    color: 0x6e4c2b,
    roughness: 0.6
  })
);

pedestal.position.y = 0.05;
scene.add(pedestal);

const ground = new THREE.Mesh(
  new THREE.CircleGeometry(30, 48),
  new THREE.MeshStandardMaterial({
    color: 0x132b28,
    roughness: 1
  })
);

ground.rotation.x = -Math.PI / 2;
ground.position.y = -0.1;
scene.add(ground);

// ==========================================
// FALLING SNOW
// ==========================================

const snowPositions = new Float32Array(SETTINGS.snowCount * 3);
const snowSpeeds = [];

for (let i = 0; i < SETTINGS.snowCount; i++) {

  snowPositions[i * 3] = (Math.random() - 0.5) * 18;
  snowPositions[i * 3 + 1] = Math.random() * 12;
  snowPositions[i * 3 + 2] = (Math.random() - 0.5) * 18;

  snowSpeeds.push(0.3 + Math.random() * 0.8);
}

const snowGeometry = new THREE.BufferGeometry();

snowGeometry.setAttribute(
  'position',
  new THREE.BufferAttribute(snowPositions, 3)
);

const fallingSnow = new THREE.Points(
  snowGeometry,
  new THREE.PointsMaterial({
    color: 0xffffff,
    size: 0.055,
    transparent: true,
    opacity: 0.8
  })
);

scene.add(fallingSnow);

// ==========================================
// BUTTONS
// ==========================================

let autoRotate = true;
let snowEnabled = true;

document.getElementById('rotateBtn').onclick = () => {
  autoRotate = !autoRotate;

  document.getElementById('rotateBtn').textContent =
    autoRotate ? 'หยุดหมุน' : 'เริ่มหมุน';
};

document.getElementById('lightBtn').onclick = () => {

  currentPalette = (currentPalette + 1) % lightPalettes.length;

  bulbs.forEach((bulb, i) => {
    const color = lightPalettes[currentPalette][i % 5];

    bulb.material.color.setHex(color);
    bulb.material.emissive.setHex(color);
  });
};

document.getElementById('snowBtn').onclick = () => {
  snowEnabled = !snowEnabled;
  fallingSnow.visible = snowEnabled;
};

// ==========================================
// ANIMATION
// ==========================================

const clock = new THREE.Clock();

function animate() {

  requestAnimationFrame(animate);

  const time = clock.getElapsedTime();

  if (autoRotate) {
    tree.rotation.y += 0.0025;
  }

  starGroup.rotation.y = Math.sin(time * 0.8) * 0.12;
  star.scale.setScalar(1 + Math.sin(time * 2.2) * 0.035);

  bulbs.forEach(bulb => {
    bulb.material.emissiveIntensity =
      0.7 + (Math.sin(time * 3 + bulb.userData.phase) + 1) * 0.55;
  });

  if (snowEnabled) {

    const positions = fallingSnow.geometry.attributes.position.array;

    for (let i = 0; i < SETTINGS.snowCount; i++) {

      const index = i * 3;

      positions[index + 1] -= snowSpeeds[i] * 0.012;
      positions[index] += Math.sin(time + i) * 0.0015;

      if (positions[index + 1] < 0) {
        positions[index + 1] = 12;
      }
    }

    fallingSnow.geometry.attributes.position.needsUpdate = true;
  }

  controls.update();
  renderer.render(scene, camera);
}

animate();

// ==========================================
// RESIZE
// ==========================================

window.addEventListener('resize', () => {

  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();

  renderer.setSize(innerWidth, innerHeight);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.4));
});

/* ==========================================
   WINTER BEAT - RHYTHM GAME
========================================== */

const gameScreen = document.getElementById('gameScreen');
const gameButton = document.getElementById('gameBtn');
const backTreeButton = document.getElementById('backTree');
const startGameButton = document.getElementById('startGame');

const gameArena = document.getElementById('gameArena');
const gameMessage = document.getElementById('gameMessage');

const scoreDisplay = document.getElementById('score');
const comboDisplay = document.getElementById('combo');
const accuracyDisplay = document.getElementById('accuracy');

let gameRunning = false;
let gameScore = 0;
let gameCombo = 0;
let gameHits = 0;
let gameMisses = 0;
let gameTimer = null;
let activeCircles = new Set();

function openGame() {
  gameScreen.classList.remove('hidden');

  document.querySelector('.heading').classList.add('hidden');
  document.querySelector('.message').classList.add('hidden');
  document.querySelector('.controls').classList.add('hidden');
  document.querySelector('.hint').classList.add('hidden');

  autoRotate = false;
}

function closeGame() {
  stopGame();

  gameScreen.classList.add('hidden');

  document.querySelector('.heading').classList.remove('hidden');
  document.querySelector('.message').classList.remove('hidden');
  document.querySelector('.controls').classList.remove('hidden');
  document.querySelector('.hint').classList.remove('hidden');

  autoRotate = true;
}

gameButton.addEventListener('click', openGame);
backTreeButton.addEventListener('click', closeGame);

// ==========================================
// SCORE
// ==========================================

function updateScore() {
  scoreDisplay.textContent = gameScore.toLocaleString();
  comboDisplay.textContent = gameCombo;

  const total = gameHits + gameMisses;

  const accuracy = total === 0
    ? 100
    : (gameHits / total) * 100;

  accuracyDisplay.textContent = accuracy.toFixed(1) + '%';
}

// ==========================================
// CREATE TARGET
// ==========================================

function createHitCircle() {

  if (!gameRunning) return;

  if (activeCircles.size >= 3) return;

  const circle = document.createElement('div');
  circle.className = 'hit-circle';
  circle.textContent = '❄';

  const areaWidth = gameArena.clientWidth;
  const areaHeight = gameArena.clientHeight;

  const x = 60 + Math.random() * Math.max(0, areaWidth - 120);
  const y = 60 + Math.random() * Math.max(0, areaHeight - 120);

  circle.style.left = x + 'px';
  circle.style.top = y + 'px';

  gameArena.appendChild(circle);
  activeCircles.add(circle);

  const createdAt = performance.now();

  const timeout = setTimeout(() => {
    if (!activeCircles.has(circle)) return;

    activeCircles.delete(circle);
    circle.remove();

    gameMisses++;
    gameCombo = 0;

    gameMessage.textContent = 'MISS!';
    updateScore();
  }, 1350);

  circle.addEventListener('click', (event) => {

    event.stopPropagation();

    if (!activeCircles.has(circle)) return;

    const elapsed = performance.now() - createdAt;
    const timing = Math.abs(elapsed - 1100);

    clearTimeout(timeout);
    activeCircles.delete(circle);

    circle.remove();

    let points = 100;

    if (timing < 100) {
      points = 300;
      showHitText(x, y, 'PERFECT!');
    } else if (timing < 260) {
      points = 200;
      showHitText(x, y, 'GREAT!');
    } else {
      points = 100;
      showHitText(x, y, 'GOOD!');
    }

    gameScore += points + gameCombo * 2;
    gameCombo++;
    gameHits++;

    gameMessage.textContent = '';

    updateScore();
  });
}

// ==========================================
// HIT EFFECT
// ==========================================

function showHitText(x, y, text) {

  const element = document.createElement('div');
  element.className = 'hit-text';
  element.textContent = text;

  element.style.left = x + 'px';
  element.style.top = y + 'px';

  gameArena.appendChild(element);

  setTimeout(() => element.remove(), 700);
}

// ==========================================
// START / STOP
// ==========================================

function startGame() {

  stopGame();

  gameScore = 0;
  gameCombo = 0;
  gameHits = 0;
  gameMisses = 0;

  updateScore();

  gameMessage.textContent = '';
  gameRunning = true;

  startGameButton.textContent = 'RESTART';

  createHitCircle();

  gameTimer = setInterval(() => {
    createHitCircle();
  }, 950);
}

function stopGame() {

  gameRunning = false;

  if (gameTimer) {
    clearInterval(gameTimer);
    gameTimer = null;
  }

  activeCircles.forEach(circle => {
    circle.remove();
  });

  activeCircles.clear();
}

startGameButton.addEventListener('click', startGame);
