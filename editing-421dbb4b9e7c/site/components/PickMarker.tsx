import * as THREE from 'three'
import { forwardRef, useEffect, useImperativeHandle, useMemo, useRef } from 'react'
import type { MarkerState } from './groundPicking'

export type PickMarkerHandle = {
  setMarker: (x: number, z: number) => [number, number, number]
  logMarker: () => MarkerState
}

const MARKER_Y = -0.49

export type PickMarkerApiProps = {
  onReady: (api: PickMarkerHandle | null) => void
  invalidate: () => void
}

const PickMarker = forwardRef<PickMarkerHandle, PickMarkerApiProps>(({ onReady, invalidate }, ref) => {
  const markerRef = useRef<THREE.Mesh>(null)

  useEffect(() => {
    const marker = markerRef.current
    if (!marker) return
    marker.visible = false
    marker.position.set(0, MARKER_Y, 0)
    marker.rotation.set(-Math.PI / 2, 0, 0)
    invalidate()
  }, [invalidate])

  const api = useMemo<PickMarkerHandle>(
    () => ({
      setMarker: (x: number, z: number) => {
        const marker = markerRef.current
        if (!marker) {
          throw new Error('set_marker: pick-marker is not mounted')
        }
        marker.position.set(x, MARKER_Y, z)
        marker.rotation.set(-Math.PI / 2, 0, 0)
        marker.visible = true
        marker.updateMatrixWorld()
        invalidate()
        const position = marker.getWorldPosition(new THREE.Vector3())
        return [position.x, position.y, position.z]
      },
      logMarker: () => {
        const marker = markerRef.current
        if (!marker) {
          throw new Error('log_marker: pick-marker is not mounted')
        }
        const geometry = marker.geometry as THREE.RingGeometry
        const position = marker.getWorldPosition(new THREE.Vector3())
        return {
          visible: marker.visible,
          position: [position.x, position.y, position.z],
          rotation: [marker.rotation.x, marker.rotation.y, marker.rotation.z],
          geometry: {
            innerRadius: 0.4,
            outerRadius: 0.5,
            thetaSegments: 32,
          },
        }
      },
    }),
    [invalidate],
  )

  useImperativeHandle(ref, () => api, [api])

  useEffect(() => {
    onReady(api)
    return () => onReady(null as any)
  }, [api, onReady])

  return (
    <mesh
      ref={markerRef}
      name='pick-marker'
      position={[0, MARKER_Y, 0]}
      rotation={[-Math.PI / 2, 0, 0]}
      visible={false}
    >
      <ringGeometry args={[0.4, 0.5, 32]} />
      <meshBasicMaterial color='#ff3b30' side={THREE.DoubleSide} transparent opacity={0.9} depthWrite={false} />
    </mesh>
  )
})

PickMarker.displayName = 'PickMarker'

export default PickMarker
