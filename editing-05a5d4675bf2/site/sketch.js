// Expose ThreeJS for the bundled examples and browser-side animation.
window.THREE = require('three');
global.THREE = window.THREE;

// Include any additional ThreeJS examples below
require('three/examples/js/controls/OrbitControls');

const canvasSketch = require('canvas-sketch');

const settings = {
  // dimensions: 'A4',
  // dimensions: [,12],
  // pixelsPerInch: 70,
  // scaleToView: true,
  // Make the loop animated
  animate: true,
  // Get a WebGL canvas rather than 2D
  context: 'webgl',
};

const sketch = ({ context }) => {
  // Create a renderer
  const renderer = new THREE.WebGLRenderer({
    canvas: context.canvas,
  });

  // WebGL background color
  renderer.setClearColor('#000', 1);

  // Setup a camera
  const camera = new THREE.PerspectiveCamera(50, 1, 0.1, 2000);
  camera.position.set(21, 2, -100);
  camera.lookAt(new THREE.Vector3());

  // Setup camera controller
  const controls = new THREE.OrbitControls(camera, context.canvas);

  // Setup your scene
  const scene = new THREE.Scene();

  // Setup a geometry
  const geometry = new THREE.SphereGeometry(1, 32, 16);
  const ringGeometry = new THREE.RingGeometry(0.5, 0.7, 64);

  const loader = new THREE.TextureLoader();
  const textureEarth = loader.load('earth.jpg');
  const moonTexture = loader.load('moon.jpg');
  const sunTexture = loader.load('sun.jpg');
  const marsTexture = loader.load('mars.jpg');
  const jupiterTexture = loader.load('jupiter.jpg');
  const mercuryTexture = loader.load('mercury.jpg');
  const venusTexture = loader.load('venus.jpg');
  const saturnTexture = loader.load('saturn.jpg');
  const saturnRingTexture = loader.load('saturn_ring.png');

  const milkywayTexture = loader.load('milky_way.jpg');
  // milkywayTexture.wrapS = milkywayTexture.wrapT = THREE.RepeatWrapping;
  // milkywayTexture.repeat.set(1, 3);

  scene.background = milkywayTexture;

  // Setup a material
  const earthMaterial = new THREE.MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    map: textureEarth,
  });
  const earthGroup = new THREE.Group();

  const moonMaterial = new THREE.MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    map: moonTexture,
  });
  const moonGroup = new THREE.Group();

  const sunMaterial = new THREE.MeshBasicMaterial({
    roughness: 1,
    metalness: 0,
    map: sunTexture,
  });
  const mercuryMaterial = new THREE.MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    map: mercuryTexture,
  });
  const mercuryGroup = new THREE.Group();

  const venusMaterial = new THREE.MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    map: venusTexture,
  });
  const venusGroup = new THREE.Group();

  const marsMaterial = new THREE.MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    map: marsTexture,
  });
  const marsGroup = new THREE.Group();

  const jupiterMaterial = new THREE.MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    map: jupiterTexture,
  });
  const jupiterGroup = new THREE.Group();

  const saturnMaterial = new THREE.MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    map: saturnTexture,
  });

  const saturnGroup = new THREE.Group();

  saturnRingTexture.wrapS = saturnRingTexture.wrapT = THREE.RepeatWrapping;
  saturnRingTexture.repeat.set(4, 3);
  const saturnRingMaterial = new THREE.MeshStandardMaterial({
    roughness: 1,
    metalness: 0,
    map: saturnRingTexture,
  });
  const saturnRingGroup = new THREE.Group();

  // Setup a mesh with geometry + material
  const earthMesh = new THREE.Mesh(geometry, earthMaterial);
  earthMesh.userData.bodyId = 'earth';
  earthMesh.position.set(35, 1, 0);
  earthGroup.add(earthMesh);
  // scene.add(earthMesh);

  const moonMesh = new THREE.Mesh(geometry, moonMaterial);
  moonMesh.userData.bodyId = 'moon';
  moonMesh.position.set(1.4, 0.4, 0);
  moonMesh.scale.setScalar(0.25);
  moonGroup.add(moonMesh);
  earthMesh.add(moonGroup);

  const marsMesh = new THREE.Mesh(geometry, marsMaterial);
  marsMesh.userData.bodyId = 'mars';
  marsMesh.position.set(49, 1.2, 0);
  marsGroup.add(marsMesh);

  const mercuryMesh = new THREE.Mesh(geometry, mercuryMaterial);
  mercuryMesh.userData.bodyId = 'mercury';
  mercuryMesh.scale.setScalar(0.5);
  mercuryMesh.position.set(14, 1.2, 0);
  mercuryGroup.add(mercuryMesh);

  const venusMesh = new THREE.Mesh(geometry, venusMaterial);
  venusMesh.userData.bodyId = 'venus';
  venusMesh.position.set(26, 1.2, 0);
  venusGroup.add(venusMesh);

  const jupiterMesh = new THREE.Mesh(geometry, jupiterMaterial);
  jupiterMesh.userData.bodyId = 'jupiter';
  jupiterMesh.position.set(70, -1, 0);
  jupiterMesh.scale.setScalar(3.5);
  jupiterGroup.add(jupiterMesh);

  const saturnMesh = new THREE.Mesh(geometry, saturnMaterial);
  saturnMesh.position.set(91, -1, 0);
  saturnMesh.scale.setScalar(2.8);
  saturnGroup.add(saturnMesh);

  const saturnRingMesh = new THREE.Mesh(ringGeometry, saturnRingMaterial);
  saturnRingMesh.material.side = THREE.DoubleSide;
  saturnRingMesh.position.set(0, 0, 0);
  saturnRingMesh.scale.setScalar(2.8);
  saturnRingMesh.rotation.x = Math.PI / 3;
  saturnRingGroup.add(saturnRingMesh);
  saturnMesh.add(saturnRingGroup);

  const sunMesh = new THREE.Mesh(geometry, sunMaterial);
  sunMesh.userData.bodyId = 'sun';
  sunMesh.position.set(0, 0, 0);
  sunMesh.scale.setScalar(7);

  scene.add(sunMesh);
  scene.add(earthGroup);
  scene.add(marsGroup);
  scene.add(jupiterGroup);
  scene.add(venusGroup);
  scene.add(mercuryGroup);
  // scene.add(saturnGroup);

  const light = new THREE.PointLight('white', 1);
  light.position.set(0, 0, 0);
  scene.add(light);

  // scene.add(new THREE.GridHelper(5, 50));
  // scene.add(new THREE.PointLightHelper(light, 0.1));

  const pickableBodyIds = [
    'sun',
    'mercury',
    'venus',
    'earth',
    'moon',
    'mars',
    'jupiter',
  ];
  const bodies = {
    sun: sunMesh,
    mercury: mercuryMesh,
    venus: venusMesh,
    earth: earthMesh,
    moon: moonMesh,
    mars: marsMesh,
    jupiter: jupiterMesh,
  };
  const pickableMeshes = pickableBodyIds.map((bodyId) => bodies[bodyId]);
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  const startCameraPosition = new THREE.Vector3();
  const startTarget = new THREE.Vector3();
  const endCameraPosition = new THREE.Vector3();
  const endTarget = new THREE.Vector3();
  const transitionPosition = new THREE.Vector3();
  const transitionTarget = new THREE.Vector3();
  const focusDirection = new THREE.Vector3();
  const resetCameraPosition = new THREE.Vector3(21, 2, -100);
  const resetTarget = new THREE.Vector3(0, 0, 0);
  const focusDuration = 0.6;
  const focusDistance = 8;

  let selectedBodyId = null;
  let selectedBodyWorld = null;
  let pointerDownPosition = null;
  let cameraTransition = null;
  const getBodyWorldPosition = (bodyId, target = new THREE.Vector3()) => {
    const body = bodies[bodyId];
    if (!body) return null;
    body.updateWorldMatrix(true, false);
    return body.getWorldPosition(target);
  };

  const beginCameraTransition = (position, target) => {
    startCameraPosition.copy(camera.position);
    startTarget.copy(controls.target);
    endCameraPosition.copy(position);
    endTarget.copy(target);
    cameraTransition = { elapsed: 0 };
    controls.enabled = false;
  };

  const focusBody = (bodyId) => {
    const bodyWorld = getBodyWorldPosition(bodyId);
    if (!bodyWorld) return;

    selectedBodyId = bodyId;
    selectedBodyWorld = bodyWorld.clone();
    focusDirection.copy(camera.position).sub(bodyWorld);
    if (focusDirection.lengthSq() === 0) {
      focusDirection.set(0, 0, 1);
    } else {
      focusDirection.normalize();
    }
    endCameraPosition
      .copy(bodyWorld)
      .addScaledVector(focusDirection, focusDistance);
    beginCameraTransition(endCameraPosition, bodyWorld);
  };

  const resetCamera = () => {
    selectedBodyId = null;
    selectedBodyWorld = null;
    beginCameraTransition(resetCameraPosition, resetTarget);
  };

  const updateCameraTransition = (deltaTime) => {
    if (!cameraTransition) return false;
    cameraTransition.elapsed += deltaTime;
    const progress = Math.min(cameraTransition.elapsed / focusDuration, 1);
    transitionPosition.lerpVectors(
      startCameraPosition,
      endCameraPosition,
      progress
    );
    transitionTarget.lerpVectors(startTarget, endTarget, progress);
    camera.position.copy(transitionPosition);
    camera.lookAt(transitionTarget);
    if (progress >= 1) {
      controls.target.copy(endTarget);
      cameraTransition = null;
      controls.enabled = true;
    }
    return true;
  };

  const updatePointer = (event) => {
    const rect = context.canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
  };

  const pointerStart = { x: 0, y: 0, pointerId: null, moved: false, pressed: false };
  const isOrbitDrag = (event) => {
    if (event.pointerId !== pointerStart.pointerId) return false;
    pointerStart.moved =
      Math.hypot(
        event.clientX - pointerDownPosition.x,
        event.clientY - pointerDownPosition.y
      ) > 4;
    return pointerStart.moved;
  };
  const onPointerDown = (event) => {
    if (!event.isPrimary || event.button !== 0) return;
    event.stopImmediatePropagation();
    pointerDownPosition = {
      x: event.clientX,
      y: event.clientY,
      pointerId: event.pointerId,
    };
    pointerStart.pressed = true;
  };
  const onOrbitPointerDown = (event) => {
    if (!controls.enabled || !event.isPrimary || event.button !== 0) return;
    if (event.target !== context.canvas) return;
    pointerStart.x = event.clientX;
    pointerStart.y = event.clientY;
    pointerStart.pointerId = event.pointerId;
    pointerStart.moved = false;
    pointerStart.pressed = true;
    pointerStart.suppressed = true;
    // Suppress OrbitControls' internal drag until the click-vs-drag decision.
    controls.enabled = false;
  };
  const onOrbitPointerMove = (event) => {
    if (!pointerStart.pressed) return;
    const wasSuppressed = pointerStart.suppressed;
    if (!pointerStart.moved) {
      if (!isOrbitDrag(event) || event.buttons === 0) return;
      pointerStart.moved = true;
      controls.enabled = true;
      if (!wasSuppressed) return;
      // Hand the in-progress drag to OrbitControls.
      context.canvas.dispatchEvent(new MouseEvent('pointerdown', event));
      return;
    }
    if (event.buttons === 0) return;
    // forward untracked moves after the handoff using OrbitControls' transform.
    const dx = event.clientX - pointerStart.x;
    const dy = event.clientY - pointerStart.y;
    if (dx === 0 && dy === 0) return;
    const offset = camera.position.clone().sub(controls.target);
    const spherical = new THREE.Spherical().setFromVector3(offset);
    const elementHeight = context.canvas.clientHeight || 1;
    spherical.theta -= (2 * Math.PI * dx) / elementHeight;
    spherical.phi -= (2 * Math.PI * dy) / elementHeight;
    spherical.phi = Math.max(0.000001, Math.min(Math.PI - 0.000001, spherical.phi));
    offset.setFromSpherical(spherical);
    camera.position.copy(controls.target).add(offset);
    camera.lookAt(controls.target);
    pointerStart.x = event.clientX;
    pointerStart.y = event.clientY;
  };

  const onPointerUp = (event) => {
    pointerStart.pressed = false;
    if (!pointerDownPosition || event.pointerId !== pointerDownPosition.pointerId) {
      if (controls.enabled === false && !cameraTransition) controls.enabled = true;
      return;
    }
    const downPosition = pointerDownPosition;
    const movement = Math.hypot(
      event.clientX - downPosition.x,
      event.clientY - downPosition.y
    );
    pointerDownPosition = null;
    if (movement > 4) {
      onOrbitPointerMove(event);
      pointerStart.pointerId = null;
      pointerStart.pressed = false;
      controls.enabled = true;
      return;
    }
    pointerStart.pointerId = null;
    pointerStart.pressed = false;

    updatePointer(event);
    camera.updateMatrixWorld();
    scene.updateMatrixWorld(true);
    raycaster.setFromCamera(pointer, camera);
    const intersection = raycaster.intersectObjects(pickableMeshes, true)[0];
    const bodyId = intersection && intersection.object.userData.bodyId;
    if (bodyId) {
      focusBody(bodyId);
    } else {
      selectedBodyId = null;
      selectedBodyWorld = null;
      controls.enabled = true;
    }
  };

  const onPointerCancel = () => {
    pointerDownPosition = null;
    pointerStart.pointerId = null;
    pointerStart.pressed = false;
    controls.enabled = true;
  };

  const onOrbitPointerUp = (event) => {
    if (event.pointerId === pointerStart.pointerId) pointerStart.pressed = false;
  };

  const onKeyDown = (event) => {
    if (event.key === 'Escape') resetCamera();
  };

  context.canvas.addEventListener('pointerdown', onOrbitPointerDown, true);
  context.canvas.addEventListener('pointerdown', onPointerDown, true);
  context.canvas.ownerDocument.addEventListener(
    'pointermove',
    onOrbitPointerMove,
    true
  );
  context.canvas.addEventListener('pointerup', onPointerUp);
  context.canvas.ownerDocument.addEventListener(
    'pointerup',
    onOrbitPointerUp,
    true
  );
  context.canvas.addEventListener('pointercancel', onPointerCancel);
  window.addEventListener('keydown', onKeyDown);

  window.getPickState = () => {
    const bodyPositions = {};
    pickableBodyIds.forEach((bodyId) => {
      const bodyWorld = getBodyWorldPosition(bodyId);
      bodyPositions[bodyId] = bodyWorld.toArray();
    });
    return {
      selectedBodyId,
      camera: camera.position.toArray(),
      target: controls.target.toArray(),
      bodyWorld: selectedBodyWorld ? selectedBodyWorld.toArray() : null,
      pickableBodyIds: pickableBodyIds.slice(),
      bodies: bodyPositions,
    };
  };

  window.getBodyScreenPosition = (bodyId) => {
    if (!bodies[bodyId]) return null;
    camera.updateMatrixWorld();
    const bodyWorld = getBodyWorldPosition(bodyId).project(camera);
    const rect = context.canvas.getBoundingClientRect();
    return [
      ((bodyWorld.x + 1) / 2) * rect.width,
      ((1 - bodyWorld.y) / 2) * rect.height,
    ];
  };

  // draw each frame
  return {
    // Handle resize events here
    resize({ pixelRatio, viewportWidth, viewportHeight }) {
      renderer.setPixelRatio(pixelRatio);
      renderer.setSize(viewportWidth, viewportHeight, false);
      camera.aspect = viewportWidth / viewportHeight;
      camera.updateProjectionMatrix();
    },
    // Update & render your scene here
    render({ time, deltaTime }) {
      earthMesh.rotation.y = time * 0.7;
      earthGroup.rotation.y = time * 0.1;
      moonMesh.rotation.y = time * 0.2;
      moonGroup.rotation.y = time * 0.7;
      marsMesh.rotation.y = time * 0.4;
      marsGroup.rotation.y = time * 0.07;
      jupiterMesh.rotation.y = time * 0.7;
      jupiterGroup.rotation.y = time * 0.03;
      saturnMesh.rotation.y = time * 0.3;
      saturnGroup.rotation.y = time * 0.01;
      venusMesh.rotation.y = -time * 0.02;
      venusGroup.rotation.y = time * 0.15;
      mercuryMesh.rotation.y = time * 0.3;
      mercuryGroup.rotation.y = time * 0.4;
      sunMesh.rotation.y = time * 0.1;

      if (!updateCameraTransition(deltaTime)) controls.update();
      renderer.render(scene, camera);
    },
    // Dispose of events & renderer for cleaner hot-reloading
    unload() {
      context.canvas.removeEventListener('pointerdown', onOrbitPointerDown, true);
      context.canvas.removeEventListener('pointerdown', onPointerDown, true);
      context.canvas.ownerDocument.removeEventListener(
        'pointermove',
        onOrbitPointerMove,
        true
      );
      context.canvas.removeEventListener('pointerup', onPointerUp);
      context.canvas.ownerDocument.removeEventListener(
        'pointerup',
        onOrbitPointerUp,
        true
      );
      context.canvas.removeEventListener('pointercancel', onPointerCancel);
      window.removeEventListener('keydown', onKeyDown);
      delete window.getPickState;
      delete window.getBodyScreenPosition;
      controls.dispose();
      renderer.dispose();
    },
  };
};

canvasSketch(sketch, settings);
