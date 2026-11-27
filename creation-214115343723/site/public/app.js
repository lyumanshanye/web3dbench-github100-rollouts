import * as THREE from './js/vendor/three.module.js';
import { OrbitControls } from './js/vendor/OrbitControls.js';

const canvas = document.querySelector('#scene');
const statusElement = document.querySelector('#status');
const fitButton = document.querySelector('#fit-cloud');

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x070b12);
scene.fog = new THREE.FogExp2(0x070b12, 0.025);

const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.NoToneMapping;

const camera = new THREE.PerspectiveCamera(50, window.innerWidth / window.innerHeight, 0.1, 100);
camera.position.set(7, 6, 9);

const controls = new OrbitControls(camera, canvas);
controls.target.set(0, 1.5, 0);
controls.enableDamping = true;
controls.dampingFactor = 0.075;
controls.update();
camera.lookAt(controls.target);

scene.add(new THREE.HemisphereLight(0xa3dcff, 0x151b20, 1.8));
const keyLight = new THREE.DirectionalLight(0xf3fbff, 2.2);
keyLight.position.set(5, 12, 7);
scene.add(keyLight);
const rimLight = new THREE.DirectionalLight(0x33d8f0, 1.4);
rimLight.position.set(-7, 5, -8);
scene.add(rimLight);

const ground = new THREE.Mesh(
  new THREE.PlaneGeometry(10, 10),
  new THREE.MeshStandardMaterial({
    color: 0x101c25,
    roughness: 0.92,
    metalness: 0.04,
  }),
);
ground.rotation.x = -Math.PI / 2;
ground.position.y = 0;
scene.add(ground);

const grid = new THREE.GridHelper(10, 10, 0x4cc9db, 0x334a55);
grid.material.transparent = true;
grid.material.opacity = 0.55;
grid.position.y = 0.002;
scene.add(grid);

function createSeededRandom(seed) {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const random = createSeededRandom(20240517);
const pointCount = 600;
const positions = new Float32Array(pointCount * 3);
const colors = new Float32Array(pointCount * 3);

for (let i = 0; i < pointCount; i++) {
  const x = -4 + 8 * random();
  const y = 3 * random();
  const z = -4 + 8 * random();
  const offset = i * 3;

  positions[offset] = x;
  positions[offset + 1] = y;
  positions[offset + 2] = z;
  colors[offset] = y / 3;
  colors[offset + 1] = 0;
  colors[offset + 2] = 1 - y / 3;
}

const cloudGeometry = new THREE.BufferGeometry();
cloudGeometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
cloudGeometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
cloudGeometry.computeBoundingSphere();

const cloudMaterial = new THREE.PointsMaterial({
  size: 0.08,
  vertexColors: true,
  sizeAttenuation: true,
});

const cloud = new THREE.Points(cloudGeometry, cloudMaterial);
scene.add(cloud);

const markerDefinitions = [
  { id: 'M1', position: [-3, 0.5, -3] },
  { id: 'M2', position: [3, 0.5, -3] },
  { id: 'M3', position: [3, 0.5, 3] },
  { id: 'M4', position: [-3, 0.5, 3] },
  { id: 'M5', position: [0, 2.5, 0] },
];
const cyan = new THREE.Color(0x00e5ff);
const yellow = new THREE.Color(0xffd60a);
const sphereGeometry = new THREE.SphereGeometry(0.12, 24, 16);
const markers = [];
const markerMeshes = [];
let selectedMarker = null;

for (const definition of markerDefinitions) {
  const material = new THREE.MeshStandardMaterial({
    color: cyan,
    emissive: cyan,
    emissiveIntensity: 0.35,
    roughness: 0.25,
    metalness: 0.12,
  });
  const marker = new THREE.Mesh(sphereGeometry, material);
  marker.position.fromArray(definition.position);
  marker.userData.markerId = definition.id;
  marker.userData.baseColor = cyan.clone();
  marker.userData.selectedColor = yellow.clone();
  marker.name = definition.id;
  scene.add(marker);
  markers.push(marker);
  markerMeshes.push(marker);
}

const raycaster = new THREE.Raycaster();
const pointerNdc = new THREE.Vector2();

function updateStatus(marker) {
  if (!marker) {
    statusElement.textContent = 'Selected: none';
    return;
  }
  const { markerId } = marker.userData;
  const { x, y, z } = marker.position;
  statusElement.textContent = `Selected: ${markerId} at (${x.toFixed(2)}, ${y.toFixed(2)}, ${z.toFixed(2)})`;
}

function setMarkerState(marker, selected) {
  marker.scale.setScalar(selected ? 1.5 : 1.0);
  marker.material.color.copy(selected ? marker.userData.selectedColor : marker.userData.baseColor);
  marker.material.emissive.copy(selected ? marker.userData.selectedColor : marker.userData.baseColor);
  marker.material.emissiveIntensity = selected ? 0.65 : 0.35;
}

function pickAtNDC(x, y) {
  pointerNdc.set(x, y);
  raycaster.setFromCamera(pointerNdc, camera);
  const [hit] = raycaster.intersectObjects(markers, false);

  for (const marker of markerMeshes) {
    setMarkerState(marker, marker === hit?.object);
  }

  selectedMarker = hit?.object ?? null;
  updateStatus(selectedMarker);
  return selectedMarker?.userData.markerId ?? null;
}

window.pickAtNDC = pickAtNDC;

canvas.addEventListener('pointerdown', (event) => {
  const rect = canvas.getBoundingClientRect();
  const x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
  const y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  pickAtNDC(x, y);
});

fitButton.addEventListener('click', () => {
  cloudGeometry.computeBoundingBox();
  cloudGeometry.computeBoundingSphere();

  const box = cloudGeometry.boundingBox;
  const sphere = cloudGeometry.boundingSphere;
  const target = box.getCenter(new THREE.Vector3());
  const viewDirection = camera.position.clone().sub(controls.target);

  if (viewDirection.lengthSq() === 0) {
    viewDirection.set(0, 0.4, 1);
  }
  viewDirection.normalize();

  const halfFov = THREE.MathUtils.degToRad(camera.fov) / 2;
  const distance = (sphere.radius / Math.sin(halfFov)) * 1.1;
  camera.position.copy(target).addScaledVector(viewDirection, distance);
  controls.target.copy(target);
  camera.lookAt(controls.target);
  controls.update();
});

function resize() {
  const width = window.innerWidth;
  const height = window.innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(width, height, false);
}

window.addEventListener('resize', resize);

function animate() {
  controls.update();
  renderer.render(scene, camera);
}

window.__scanFocusInspector = { scene, camera, controls, cloudGeometry, markers, renderer };
renderer.setAnimationLoop(animate);
