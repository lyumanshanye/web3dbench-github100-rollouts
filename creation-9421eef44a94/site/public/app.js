import * as THREE from './vendor/three.module.js';

const TILE_COUNT = 24;
const TICKS_PER_SECOND = 30;
const MAX_TICK = 120;
const RADIUS = 12;
const TILE_WIDTH = 1.6;
const TILE_HEIGHT = 2.4;
const TAU = Math.PI * 2;

const canvas = document.querySelector('#scene');
const selectedValue = document.querySelector('#selected-value');
const tickValue = document.querySelector('#tick-value');
const scrubber = document.querySelector('#scrubber');
const scrubOutput = document.querySelector('#scrub-output');
const playButton = document.querySelector('#play');
const playIcon = document.querySelector('#play-icon');

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.12;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x111413);
scene.fog = new THREE.Fog(0x111413, 16, 36);

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 5.45);
camera.position.set(0, 4, 18);
camera.lookAt(0, 4, 0);

const hemi = new THREE.HemisphereLight(0xdde8dc, 0x303225, 2.0);
scene.add(hemi);

const wallLight = new THREE.PointLight(0xffe7bd, 55, 15, 1.4);
wallLight.position.set(0, 4.6, 9);
scene.add(wallLight);

const key = new THREE.DirectionalLight(0xffe1b2, 3.0);
key.position.set(-7, 13, 4);
key.castShadow = true;
key.shadow.mapSize.set(1024, 1024);
key.shadow.camera.left = -15;
key.shadow.camera.right = 15;
key.shadow.camera.top = 15;
key.shadow.camera.bottom = -8;
scene.add(key);

const fill = new THREE.DirectionalLight(0x7ad4cc, 1.5);
fill.position.set(9, 3, -6);
scene.add(fill);

function createPosterTexture(index) {
  const width = 256;
  const height = 384;
  const c = document.createElement('canvas');
  c.width = width;
  c.height = height;
  const g = c.getContext('2d');
  const palettes = [
    ['#1b3532', '#f6e7c1', '#ed7b3a'],
    ['#243047', '#e7e4d7', '#89c4b6'],
    ['#4a2e2b', '#f1d6aa', '#d35537'],
    ['#303125', '#f4ebd2', '#b8c367'],
    ['#202c2c', '#dfe5d8', '#edaf4b'],
    ['#3c2938', '#f0e5dc', '#cb8063']
  ];
  const [bg, paper, accent] = palettes[index % palettes.length];
  g.fillStyle = bg;
  g.fillRect(0, 0, width, height);

  g.strokeStyle = 'rgba(238, 234, 224, 0.13)';
  g.lineWidth = 1;
  for (let x = 22; x < width; x += 36) {
    g.beginPath(); g.moveTo(x + 0.5, 0); g.lineTo(x + 0.5, height); g.stroke();
  }
  for (let y = 28; y < height; y += 36) {
    g.beginPath(); g.moveTo(0, y + 0.5); g.lineTo(width, y + 0.5); g.stroke();
  }

  g.strokeStyle = accent;
  g.lineWidth = 2;
  g.strokeRect(17.5, 17.5, width - 35, height - 35);

  g.fillStyle = paper;
  g.font = '700 25px Arial Narrow, Arial, sans-serif';
  g.letterSpacing = '3px';
  g.fillText('SPIRAL', 31, 53);
  g.fillText('CUE', 31, 79);

  g.fillStyle = accent;
  g.fillRect(31, 103, 194, 2);

  const n = String(index).padStart(2, '0');
  g.font = '700 136px "Helvetica Neue", Arial, sans-serif';
  g.fillStyle = paper;
  g.fillText(n, 23, 238);
  g.fillStyle = accent;
  g.font = '700 22px "Courier New", monospace';
  g.fillText(`TILE ${n}`, 32, 274);

  g.strokeStyle = paper;
  g.lineWidth = 1.5;
  g.globalAlpha = 0.82;
  const cx = 128;
  const cy = 310;
  for (let r = 9; r < 54; r += 9) {
    g.beginPath();
    g.arc(cx, cy, r, -Math.PI * 0.72 + index * 0.11, Math.PI * 0.48 + index * 0.11);
    g.stroke();
  }
  g.globalAlpha = 1;

  g.fillStyle = accent;
  g.beginPath();
  g.arc(218, 318, 12, 0, TAU);
  g.fill();

  g.fillStyle = paper;
  g.font = '10px "Courier New", monospace';
  g.fillText(`CUE  ${String(4 * index).padStart(3, '0')}–${String(4 * index + 12).padStart(3, '0')}`, 31, 356);

  const texture = new THREE.CanvasTexture(c);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = renderer.capabilities.getMaxAnisotropy();
  texture.needsUpdate = true;
  return texture;
}

const wallGroup = new THREE.Group();
scene.add(wallGroup);

const tiles = [];
const tileGeometry = new THREE.PlaneGeometry(TILE_WIDTH, TILE_HEIGHT);
for (let i = 0; i < TILE_COUNT; i += 1) {
  const material = new THREE.MeshStandardMaterial({
    map: createPosterTexture(i),
    side: THREE.DoubleSide,
    roughness: 0.72,
    metalness: 0.04,
    emissive: 0x000000,
    emissiveIntensity: 0
  });
  const tile = new THREE.Mesh(tileGeometry, material);
  const theta = i * Math.PI / 12;
  tile.position.set(
    RADIUS * Math.sin(theta),
    1 + 0.22 * i,
    RADIUS * Math.cos(theta)
  );
  tile.rotation.y = theta + Math.PI;
  tile.userData.index = i;
  wallGroup.add(tile);
  tiles.push(tile);
}

const floor = new THREE.Mesh(
  new THREE.CircleGeometry(14.5, 96),
  new THREE.MeshStandardMaterial({ color: 0x161b19, roughness: 0.94, metalness: 0.02 })
);
floor.rotation.x = -Math.PI / 2;
floor.position.y = -0.03;
floor.receiveShadow = true;
scene.add(floor);

const rings = [];
for (let r = 2; r <= 14; r += 2) {
  const points = [];
  for (let a = 0; a <= 96; a += 1) {
    const angle = (a / 96) * TAU;
    points.push(new THREE.Vector3(Math.cos(angle) * r, 0.005, Math.sin(angle) * r));
  }
  const geometry = new THREE.BufferGeometry().setFromPoints(points);
  const line = new THREE.Line(geometry, new THREE.LineBasicMaterial({
    color: r === 12 ? 0x8d7546 : 0x3b3d33,
    transparent: true,
    opacity: r === 12 ? 0.5 : 0.4
  }));
  scene.add(line);
  rings.push(line);
}

const core = new THREE.Mesh(
  new THREE.CylinderGeometry(0.07, 0.07, 6.6, 12),
  new THREE.MeshStandardMaterial({ color: 0x2c302b, roughness: 0.5, metalness: 0.6 })
);
core.position.y = 3.3;
scene.add(core);

for (let i = 0; i < 6; i += 1) {
  const marker = new THREE.Mesh(
    new THREE.TorusGeometry(0.22 + i * 0.07, 0.012, 6, 48),
    new THREE.MeshBasicMaterial({ color: i === 5 ? 0xffb23f : 0x5a5c50 })
  );
  marker.rotation.x = Math.PI / 2;
  marker.position.y = 0.9 + i * 0.9;
  scene.add(marker);
}

const selectionMaterial = new THREE.LineBasicMaterial({
  color: 0xffc45e,
  transparent: true,
  opacity: 0.95,
  depthTest: false
});
const selectionOutline = new THREE.LineSegments(
  new THREE.EdgesGeometry(tileGeometry),
  selectionMaterial
);
selectionOutline.visible = false;
selectionOutline.renderOrder = 5;
scene.add(selectionOutline);

const state = {
  tick: 0,
  selectedTile: null,
  playing: false,
  accumulator: 0,
  lastFrame: null
};

function clampTick(value) {
  const number = Number(value);
  if (!Number.isFinite(number)) return 0;
  return Math.min(MAX_TICK, Math.max(0, Math.round(number)));
}

function formatTime(tick) {
  const seconds = (tick / TICKS_PER_SECOND).toFixed(2).padStart(5, '0');
  return `00:${seconds}`;
}

function applyTimeline() {
  const t = state.tick;
  for (let i = 0; i < tiles.length; i += 1) {
    const start = 4 * i;
    const end = start + 12;
    let scale = 1;
    if (t >= start && t <= end) {
      scale = 1 + 0.25 * Math.sin(Math.PI * (t - start) / 12);
    }
    tiles[i].scale.setScalar(scale);
  }
  wallGroup.rotation.y = 0.02 * t;

  tickValue.textContent = String(t).padStart(3, '0');
  scrubOutput.textContent = formatTime(t);
  scrubber.value = String(t);
  scrubber.style.setProperty('--progress', `${(t / MAX_TICK) * 100}%`);

  if (state.selectedTile !== null) {
    selectionOutline.position.copy(tiles[state.selectedTile].position);
    selectionOutline.rotation.copy(tiles[state.selectedTile].rotation);
    selectionOutline.scale.copy(tiles[state.selectedTile].scale).multiplyScalar(1.015);
    selectionOutline.updateMatrixWorld(true);
  }
}

function setTick(value) {
  state.tick = clampTick(value);
  applyTimeline();
  return state.tick;
}

function setSelected(index) {
  if (state.selectedTile !== null) {
    tiles[state.selectedTile].material.emissive.setHex(0x000000);
    tiles[state.selectedTile].material.emissiveIntensity = 0;
  }
  state.selectedTile = index;
  if (index === null) {
    selectionOutline.visible = false;
    selectedValue.textContent = 'None';
  } else {
    tiles[index].material.emissive.setHex(0x8a4d08);
    tiles[index].material.emissiveIntensity = 0.85;
    selectionOutline.visible = true;
    selectedValue.textContent = `Tile ${String(index).padStart(2, '0')}`;
  }
  applyTimeline();
}

function setPlaying(playing) {
  state.playing = playing;
  state.accumulator = 0;
  state.lastFrame = null;
  playIcon.textContent = playing ? '❚❚' : '▶';
  playButton.setAttribute('aria-label', playing ? 'Pause timeline' : 'Play timeline');
}

function togglePlayback() {
  if (!state.playing && state.tick >= MAX_TICK) setTick(0);
  setPlaying(!state.playing);
}

scrubber.addEventListener('input', () => setTick(scrubber.value));
scrubber.addEventListener('change', () => setTick(scrubber.value));
playButton.addEventListener('click', togglePlayback);

const pointer = new THREE.Vector2();
const raycaster = new THREE.Raycaster();
const orbit = {
  target: new THREE.Vector3(0, 4, 0),
  radius: 18,
  azimuth: 0,
  elevation: 0
};
let drag = null;
let pointerStart = null;
let selectionLock = false;

function pickTile(clientX, clientY, isolated = false) {
  const rect = canvas.getBoundingClientRect();
  pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
  pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
  raycaster.setFromCamera(pointer, camera);
  wallGroup.updateMatrixWorld(true);
  const hits = raycaster.intersectObjects(tiles, false);
  if (hits.length > 0) {
    const index = hits[0].object.userData.index;
    setSelected(index);
    if (isolated) {
      selectionLock = true;
      const isolatedRadius = 8.6;
      orbit.azimuth = Math.PI - (index * Math.PI / 12 + wallGroup.rotation.y);
      orbit.radius = isolatedRadius;
      orbit.elevation = 0;
      updateCameraFromOrbit();
      setSelected(index);
    }
    return index;
  }
  return null;
}

canvas.addEventListener('dblclick', (event) => {
  if (pickTile(event.clientX, event.clientY, true) === null) {
    selectionLock = false;
    orbit.azimuth = 0;
    orbit.elevation = 0;
    updateCameraFromOrbit();
  }
});

canvas.addEventListener('pointerdown', (event) => {
  if (event.button !== 0) return;
  pointerStart = { x: event.clientX, y: event.clientY };
  drag = {
    x: event.clientX,
    y: event.clientY,
    azimuth: orbit.azimuth,
    elevation: orbit.elevation
  };
  canvas.setPointerCapture(event.pointerId);
});

canvas.addEventListener('pointerup', (event) => {
  if (!pointerStart) return;
  const distance = Math.hypot(event.clientX - pointerStart.x, event.clientY - pointerStart.y);
  pointerStart = null;
  if (distance > 6) return;

  pickTile(event.clientX, event.clientY);
});

function updateCameraFromOrbit() {
  orbit.elevation = THREE.MathUtils.clamp(orbit.elevation, -0.45, 0.6);
  orbit.radius = THREE.MathUtils.clamp(orbit.radius, 0.5, 28);
  const horizontal = Math.cos(orbit.elevation) * orbit.radius;
  camera.position.set(
    orbit.target.x + Math.sin(orbit.azimuth) * horizontal,
    orbit.target.y + Math.sin(orbit.elevation) * orbit.radius,
    orbit.target.z + Math.cos(orbit.azimuth) * horizontal
  );
  if (orbit.azimuth === 0 && orbit.elevation === 0) camera.position.set(0, 4, orbit.radius);
  camera.lookAt(orbit.target);
}


canvas.addEventListener('pointermove', (event) => {
  if (!drag) return;
  selectionLock = false;
  orbit.azimuth = drag.azimuth - (event.clientX - drag.x) * 0.005;
  orbit.elevation = drag.elevation + (event.clientY - drag.y) * 0.004;
  updateCameraFromOrbit();
});

function endDrag() {
  drag = null;
  pointerStart = null;
}
canvas.addEventListener('pointerup', endDrag);
canvas.addEventListener('pointercancel', endDrag);

canvas.addEventListener('wheel', (event) => {
  event.preventDefault();
  selectionLock = false;
  orbit.radius *= Math.exp(event.deltaY * 0.0008);
  updateCameraFromOrbit();
}, { passive: false });

window.addEventListener('keydown', (event) => {
  if (event.code === 'Space' && event.target === document.body) {
    event.preventDefault();
    togglePlayback();
  } else if (event.code === 'ArrowRight' && event.target !== scrubber) {
    setTick(state.tick + 1);
  } else if (event.code === 'ArrowLeft' && event.target !== scrubber) {
    setTick(state.tick - 1);
  }
});

window.setTick = (tick) => {
  setTick(tick);
  return state.tick;
};

window.getState = () => ({
  tick: state.tick,
  selectedTile: state.selectedTile,
  camera: [
    Number(camera.position.x.toFixed(9)),
    Number(camera.position.y.toFixed(9)),
    Number(camera.position.z.toFixed(9))
  ],
  scales: tiles.map((tile) => tile.scale.x)
});

function tickAnimation(now) {
  if (state.playing) {
    if (state.lastFrame === null) state.lastFrame = now;
    const delta = Math.min((now - state.lastFrame) / 1000, 0.1);
    state.lastFrame = now;
    state.accumulator += delta * TICKS_PER_SECOND;
    const whole = Math.floor(state.accumulator);
    if (whole > 0) {
      state.accumulator -= whole;
      const next = state.tick + whole;
      if (next >= MAX_TICK) {
        setTick(MAX_TICK);
        setPlaying(false);
      } else {
        setTick(next);
      }
    }
  }
  renderer.render(scene, camera);
  requestAnimationFrame(tickAnimation);
}

function onResize() {
  camera.aspect = window.innerWidth / window.innerHeight;
  camera.far = 32;
  camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
}
window.addEventListener('resize', onResize);

onResize();
applyTimeline();
renderer.render(scene, camera);
requestAnimationFrame(tickAnimation);
