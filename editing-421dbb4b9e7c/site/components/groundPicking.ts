import * as THREE from 'three'

export const GROUND_Y = -0.5
export const GROUND_HALF_EXTENT = 500

export type Ndc = { x: number; y: number }

export type PickingCamera = {
  position: [number, number, number]
  target: [number, number, number]
  fov: number
  aspect: number
  near: number
  far: number
}

export type GroundPick = {
  hit: boolean
  point: [number, number, number] | null
  distance: number | null
}

export type MarkerState = {
  visible: boolean
  position: [number, number, number]
  rotation: [number, number, number]
  geometry: {
    innerRadius: number
    outerRadius: number
    thetaSegments: number
  }
}

const round4 = (value: number) => Math.round(value * 10000) / 10000

const round4Tuple = (values: number[]): [number, number, number] => [
  round4(values[0]),
  round4(values[1]),
  round4(values[2]),
]

export function toNdc(clientX: number, clientY: number): Ndc {
  const canvas = document.querySelector('canvas')
  if (!canvas) {
    throw new Error('to_ndc: canvas element not found')
  }
  const rect = canvas.getBoundingClientRect()
  return {
    x: round4(((clientX - rect.left) / rect.width) * 2 - 1),
    y: round4(-((clientY - rect.top) / rect.height) * 2 + 1),
  }
}

export function makeRay(ndcX: number, ndcY: number, cam: PickingCamera) {
  const camera = new THREE.PerspectiveCamera(cam.fov, cam.aspect, cam.near, cam.far)
  camera.position.set(cam.position[0], cam.position[1], cam.position[2])
  camera.lookAt(cam.target[0], cam.target[1], cam.target[2])
  camera.updateMatrixWorld()

  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), camera)
  raycaster.ray.direction.normalize()

  return {
    origin: round4Tuple(raycaster.ray.origin.toArray()),
    direction: round4Tuple(raycaster.ray.direction.toArray()),
  }
}

export function pickGround(ndcX: number, ndcY: number, cam: PickingCamera): GroundPick {
  const ray = makeRay(ndcX, ndcY, cam)
  const origin = new THREE.Vector3(ray.origin[0], ray.origin[1], ray.origin[2])
  const direction = new THREE.Vector3(ray.direction[0], ray.direction[1], ray.direction[2])
  if (Math.abs(direction.y) < 1e-8) {
    return { hit: false, point: null, distance: null }
  }

  const distance = (GROUND_Y - origin.y) / direction.y
  if (distance < 0) {
    return { hit: false, point: null, distance: null }
  }

  const point = origin.clone().addScaledVector(direction, distance)
  if (Math.abs(point.x) > GROUND_HALF_EXTENT || Math.abs(point.z - 1) > GROUND_HALF_EXTENT) {
    return { hit: false, point: null, distance: null }
  }
  return {
    hit: true,
    point: [round4(point.x), round4(point.y), round4(point.z)],
    distance: Math.round(distance * 1e4) / 1e4,
  }
}

export function cameraStateFromThreeCamera(camera: THREE.Camera): PickingCamera {
  const position = camera.getWorldPosition(new THREE.Vector3())
  const forward = camera.getWorldDirection(new THREE.Vector3())
  const target = position.clone().add(forward)
  const perspective = camera as THREE.PerspectiveCamera

  return {
    position: [position.x, position.y, position.z],
    target: [target.x, target.y, target.z],
    fov: perspective.fov,
    aspect: perspective.aspect,
    near: perspective.near,
    far: perspective.far,
  }
}
