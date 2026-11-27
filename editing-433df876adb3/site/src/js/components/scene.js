import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import Stats from 'stats-js'

const ASSETS = 'img/'

export default class Scene {
  canvas
  renderer
  scene
  camera
  controls
  stats
  cube
  marker
  raycaster
  pointerStart
  width
  height

  constructor(el) {
    this.canvas = el

    this.init()
  }

  init() {
    this.setStats()
    this.setScene()
    this.setRender()
    this.setCamera()
    this.setControls()
    this.setAxesHelper()
    this.setBox()

    this.handleResize()
    this.setPicking()

    // start RAF
    this.events()
  }

  /**
   * Our Webgl renderer, an object that will draw everything in our canvas
   * https://threejs.org/docs/?q=rend#api/en/renderers/WebGLRenderer
   */
  setRender() {
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: true,
    })
  }

  /**
   * This is our scene, we'll add any object
   * https://threejs.org/docs/?q=scene#api/en/scenes/Scene
   */
  setScene() {
    this.scene = new THREE.Scene()
    this.scene.background = new THREE.Color(0xffffff)
  }

  /**
   * Our Perspective camera, this is the point of view that we'll have
   * of our scene.
   * A perscpective camera is mimicing the human eyes so something far we'll
   * look smaller than something close
   * https://threejs.org/docs/?q=pers#api/en/cameras/PerspectiveCamera
   */
  setCamera() {
    const aspectRatio = this.width / this.height
    const fieldOfView = 60
    const nearPlane = 0.1
    const farPlane = 10000

    this.camera = new THREE.PerspectiveCamera(fieldOfView, aspectRatio, nearPlane, farPlane)
    this.camera.position.y = 5
    this.camera.position.x = 5
    this.camera.position.z = 5
    this.camera.lookAt(0, 0, 0)

    this.scene.add(this.camera)
  }

  /**
   * Threejs controls to have controls on our scene
   * https://threejs.org/docs/?q=orbi#examples/en/controls/OrbitControls
   */
  setControls() {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement)
  }

  /**
   * Axes Helper
   * https://threejs.org/docs/?q=Axesh#api/en/helpers/AxesHelper
   */
  setAxesHelper() {
    const axesHelper = new THREE.AxesHelper(3)
    this.scene.add(axesHelper)
  }

  /**
   * Create a BoxGeometry
   * https://threejs.org/docs/?q=box#api/en/geometries/BoxGeometry
   * with a Basic material
   * https://threejs.org/docs/?q=mesh#api/en/materials/MeshBasicMaterial
   */
  setBox() {
    const geometry = new THREE.BoxGeometry(1, 1, 1)
    const material = new THREE.MeshBasicMaterial({ color: 0x000000 })

    const mesh = new THREE.Mesh(geometry, material)
    mesh.name = 'pick-cube'
    this.scene.add(mesh)
    this.cube = mesh
  }

  /**
   * Set up raycasting for clicks on the cube
   */
  setPicking() {
    this.raycaster = new THREE.Raycaster()
    this.pointer = new THREE.Vector2()
    this.pointerStart = null
    this.hitReadout = document.getElementById('hit-readout')
  }

  pick = event => {
    const rect = this.renderer.domElement.getBoundingClientRect()
    this.pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1
    this.pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1
    this.raycaster.setFromCamera(this.pointer, this.camera)

    const hits = this.raycaster.intersectObject(this.cube, false)
    if (hits.length === 0) {
      this.clearSelection()
      return
    }

    const hit = hits[0].point
    this.cube.material.color.setHex(0xff6600)

    if (!this.marker) {
      const geometry = new THREE.SphereGeometry(0.08, 16, 12)
      const material = new THREE.MeshBasicMaterial({ color: 0xff0000 })
      this.marker = new THREE.Mesh(geometry, material)
      this.marker.name = 'pick-marker'
      this.scene.add(this.marker)
    }
    this.marker.position.copy(hit)

    const x = hit.x.toFixed(2)
    const y = hit.y.toFixed(2)
    const z = hit.z.toFixed(2)
    if (this.hitReadout) this.hitReadout.textContent = `Hit: x=${x}, y=${y}, z=${z}`
  }

  clearSelection() {
    this.cube.material.color.setHex(0x000000)
    if (this.marker) {
      this.scene.remove(this.marker)
      this.marker.geometry.dispose()
      this.marker.material.dispose()
      this.marker = null
    }
    if (this.hitReadout) this.hitReadout.textContent = 'No hit'
  }

  handlePointerDown = event => {
    if (event.button !== 0) return
    this.pointerStart = { x: event.clientX, y: event.clientY }
  }

  handlePointerUp = event => {
    if (event.button !== 0 || !this.pointerStart) return
    const dx = event.clientX - this.pointerStart.x
    const dy = event.clientY - this.pointerStart.y
    this.pointerStart = null
    if (Math.sqrt(dx * dx + dy * dy) < 5) this.pick(event)
  }

  /**
   * Build stats to display fps
   */
  setStats() {
    this.stats = new Stats()
    this.stats.showPanel(0)
    document.body.appendChild(this.stats.dom)
  }

  /**
   * List of events
   */
  events() {
    window.addEventListener('resize', this.handleResize, { passive: true })
    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown)
    this.renderer.domElement.addEventListener('pointerup', this.handlePointerUp)
    this.renderer.domElement.addEventListener('pointercancel', () => {
      this.pointerStart = null
    })
    this.draw(0)
  }

  // EVENTS

  /**
   * Request animation frame function
   * This function is called 60/time per seconds with no performance issue
   * Everything that happens in the scene is drawed here
   * @param {Number} now
   */
  draw = now => {
    // now: time in ms
    this.stats.begin()

    if (this.controls) this.controls.update() // for damping
    this.renderer.render(this.scene, this.camera)

    this.stats.end()
    this.raf = window.requestAnimationFrame(this.draw)
  }

  /**
   * On resize, we need to adapt our camera based
   * on the new window width and height and the renderer
   */
  handleResize = () => {
    this.width = window.innerWidth
    this.height = window.innerHeight

    // Update camera
    this.camera.aspect = this.width / this.height
    this.camera.updateProjectionMatrix()

    const DPR = window.devicePixelRatio ? window.devicePixelRatio : 1

    this.renderer.setPixelRatio(DPR)
    this.renderer.setSize(this.width, this.height)
  }
}
