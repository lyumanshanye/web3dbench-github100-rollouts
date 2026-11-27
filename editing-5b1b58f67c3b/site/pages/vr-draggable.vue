<script setup>
import * as THREE from 'three';
import { onBeforeUnmount, onMounted, ref } from 'vue';
import { useTemplate } from '../composables/useTemplate';
import { useHand } from '../composables/useHand';



const Container = ref(null);

let scene, renderer, camera, controls;
let room;
let raycaster;
let animationTime = 0;
let animationTimeOverridden = false;
let cubes = [];
let lastFrameTime = null;
let originalRandom = Math.random;

const MAX_ANIMATION_TIME = 120;
const CUBE_SCALE = 0.25;

function applyCubeRotations() {
    cubes.forEach((cube, i) => {
        cube.rotation.y = (0.5 + 0.5 * i) * animationTime + i * Math.PI / 6;
    });
}

function setAnimationTime(seconds) {
    if (typeof seconds !== 'number' || !Number.isFinite(seconds * 1) || seconds < 0) {
        return animationTime;
    }

    animationTime = Math.min(seconds, MAX_ANIMATION_TIME);
    animationTimeOverridden = true;
    applyCubeRotations();
    return animationTime;
}

function logStat() {
    return {
        t: animationTime,
        cubes: cubes.map(cube => ({
            id: cube.name,
            rotationY: Number(cube.rotation.y.toFixed(6)),
        })),
    };
}




onMounted(() => {
    if (renderer) {
        return;
    }

    originalRandom = Math.random;
    Math.random = animationRandom;

    const {
        _create,
        initScene,
        initRenderer,
        initCamera,
        initControls,
        initRoom,
        initRaycaster,
    } = useTemplate();

    scene = initScene,
        renderer = initRenderer,
        camera = initCamera,
        controls = initControls,
        room = initRoom,
        raycaster = initRaycaster,

        // template
        _create(Container.value);
    _init();
});

onBeforeUnmount(() => {
    Math.random = originalRandom;
});

const animationRandom = () => 0.5;

function _init() {
    window.set_animation_time = setAnimationTime;
    window.log_stat = logStat;

    // Cube
    const geometry = new THREE.BoxGeometry();
    // useHand's randomizer recolors registered entities; keep these cubes green.
    const material = new THREE.MeshBasicMaterial();
    Object.defineProperty(material.color, 'setHex', { value: () => material.color });

    const cubeCount = 3;
    const distance = 2; // Jarak antara kubus


    // hand
    const { objectEntity, update } = useHand(renderer, scene, camera);
    for (let i = 0; i < cubeCount; i++) {
        const cube = new THREE.Mesh(geometry, material);
        cube.name = `cube-${i}`;
        cube.position.set(i * distance - (distance * (cubeCount - 1)) / 2, 1, 0);
        cube.scale.set(CUBE_SCALE, CUBE_SCALE, CUBE_SCALE);
        scene.add(cube);

        objectEntity(cube);
        cubes.push(cube);
    }
    material.color.setRGB(0, 1, 0);
    applyCubeRotations();

    renderer.setAnimationLoop(() => {
        if (Math.random !== animationRandom) {
            Math.random = animationRandom;
        }

        const frameTime = performance.now();
        const delta = lastFrameTime === null ? 0 : (frameTime - lastFrameTime) / 1000;
        lastFrameTime = frameTime;

        if (!animationTimeOverridden) {
            animationTime = Math.min(animationTime + delta, MAX_ANIMATION_TIME);
            applyCubeRotations();
        }

        update(renderer, camera);
        cubes.forEach(cube => cube.scale.set(CUBE_SCALE, CUBE_SCALE, CUBE_SCALE));
        renderer.render(scene, camera);
    });
}


</script>

<template>
    <div ref="Container"></div>
</template>
