/*
 *      FRAMEWORK - REACT
 */
import React, { Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Physics } from '@react-three/cannon'
import { isMobile } from 'react-device-detect'
import { Sky } from '@react-three/drei'
/*
 *      THREEJS
 */

import { Canvas, useThree } from '@react-three/fiber'
import * as THREE from 'three'

import { OrbitControls, Stats } from '@react-three/drei'

import Character from './Character'

import { Floor } from './Floor'
import PickMarker, { type PickMarkerHandle } from './PickMarker'
import { cameraStateFromThreeCamera, makeRay, pickGround, toNdc } from './groundPicking'

const PickingApi = () => {
  const camera = useThree((state) => state.camera)
  const invalidate = useThree((state) => state.invalidate)

  return (
    <>
      <PickingGlobals camera={camera} invalidate={invalidate} />
      <MarkerGlobals invalidate={invalidate} />
    </>
  )
}

const PickingGlobals = ({ camera, invalidate }: { camera: THREE.Camera; invalidate: () => void }) => {
  useEffect(() => {
    ;(window as any).to_ndc = toNdc
    ;(window as any).make_ray = makeRay
    ;(window as any).pick_ground = pickGround
    return () => {
      delete (window as any).to_ndc
      delete (window as any).make_ray
      delete (window as any).pick_ground
    }
  }, [])

  useEffect(() => {
    const canvas = document.querySelector('canvas')
    if (!canvas) return
    const down = (event: PointerEvent) => {
      const ndc = toNdc(event.clientX, event.clientY)
      const pick = pickGround(ndc.x, ndc.y, cameraStateFromThreeCamera(camera))
      if (pick.hit && pick.point) {
        ;(window as any).set_marker(pick.point[0], pick.point[2])
        invalidate()
      }
    }
    canvas.addEventListener('pointerdown', down)
    return () => canvas.removeEventListener('pointerdown', down)
  }, [camera, invalidate])

  return null
}

const MarkerGlobals = ({ invalidate }: { invalidate: () => void }) => {
  const [api, setApi] = useState<PickMarkerHandle | null>(null)
  const apiRef = useRef<PickMarkerHandle | null>(null)

  const onReady = useCallback((marker: PickMarkerHandle | null) => {
    apiRef.current = marker
    setApi(marker)
  }, [])

  useEffect(() => {
    ;(window as any).set_marker = (x: number, z: number) => apiRef.current!.setMarker(x, z)
    ;(window as any).log_marker = () => apiRef.current!.logMarker()
    return () => {
      delete (window as any).set_marker
      delete (window as any).log_marker
    }
  }, [])

  return <PickMarker onReady={onReady} invalidate={invalidate} />
}

class CharacterBoundary extends React.Component<
  { children: React.ReactNode; fallback: React.ReactNode },
  { failed: boolean }
> {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    return this.state.failed ? this.props.fallback : this.props.children
  }
}

const Game = () => {
  const fov = 45
  const aspect = 1920 / 1080
  const near = 1.0
  const far = 1000.0

  const camera_ = useMemo(() => {
    const camera = new THREE.PerspectiveCamera(fov, aspect, near, far)
    camera.position.set(0, 2, -10)
    camera.rotation.set(0, Math.PI, 0)
    //  camera.rotateY(-270);
    return camera
  }, [])

  const character = useMemo(() => <Character />, [])

  return (
    <>
      <Canvas flat camera={camera_} frameloop='demand' dpr={2} gl={{ antialias: false }}>
        <Stats />

        <mesh position={[0, -1, 1]} scale={[1000, 1, 1000]}>
          <boxGeometry args={[1, 1, 1]} />
          <meshStandardMaterial color='gray' />
        </mesh>

        {/*@ts-ignore*/}
        <pointLight position={[100, 100, 100]} intensity={0.25} />
        {/*@ts-ignore*/}
        <pointLight position={[-100, -100, -100]} intensity={0.25} />
        {/*@ts-ignore*/}
        <ambientLight args={[0xffffff]} intensity={0.5} />

        <PickingApi />

        <Sky sunPosition={[500, 50, 1000]} turbidity={0.1} inclination={0.5} azimuth={0.25} />
        <Physics gravity={[0, -50, 0]}>
          <Floor />

          <Suspense fallback={null}>
            <CharacterBoundary fallback={null}>{character}</CharacterBoundary>
            {isMobile && <OrbitControls camera={camera_} />}
          </Suspense>
        </Physics>
      </Canvas>
    </>
  )
}

export default Game
