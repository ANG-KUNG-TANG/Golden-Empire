import { Canvas, useFrame, useThree } from '@react-three/fiber'
import {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type Dispatch,
  type SetStateAction,
} from 'react'
import { AnimationMixer, LoopOnce, Box3, Vector3 } from 'three'
import { kits, type Kit } from '../../catalog'
import { loadModels, type Models } from '../models/load'

import { Elephant } from './Elephant'
export type Controls = {
  kit: Kit
  visible: boolean
  reduced: boolean
  swing: number
  angle: number
  zoom: number
  onReady: (ready: boolean) => void
  onError: (failed: boolean) => void
  rotate: Dispatch<SetStateAction<number>>
  scale: (step: number) => void
}

function Figure({
  models,
  kit,
  visible,
  reduced,
  swing,
  angle,
  zoom,
  onReady,
  onError,
}: Controls & { models: Models }) {
  const { gl, invalidate, size } = useThree()
  const { body, socket, weapons } = models
  const mixer = useMemo(() => new AnimationMixer(body), [body])
  const center = useMemo(
    () => new Box3().setFromObject(body, true).getCenter(new Vector3()),
    [body],
  )
  const factor = Math.min(1, (size.width / Math.max(size.height, 1)) * 1.5)
  useLayoutEffect(() => {
    const item = weapons[kits.indexOf(kit)].scene
    if (visible) socket.add(item)
    gl.domElement.dataset.weapon = visible ? kit.assetId : 'none'
    invalidate()
    return () => {
      socket.remove(item)
    }
  }, [kit, visible, weapons, socket, invalidate, gl])
  useEffect(() => {
    const element = gl.domElement
    const lost = (e: Event) => {
      e.preventDefault()
      onError(true)
    }
    element.addEventListener('webglcontextlost', lost)
    onReady(true)
    return () => {
      element.removeEventListener('webglcontextlost', lost)
      mixer.stopAllAction()
      mixer.uncacheRoot(body)
      onReady(false)
    }
  }, [body, mixer, gl, onReady, onError])
  useEffect(() => {
    mixer.stopAllAction()
    const idle = mixer.clipAction(models.idle)
    const attack = mixer.clipAction(models.attack).setLoop(LoopOnce, 1)
    function rest() {
      gl.domElement.dataset.clip = reduced ? 'still' : 'idle'
      if (!reduced) idle.reset().play()
    }
    if (swing && !reduced) {
      gl.domElement.dataset.clip = 'attack_melee'
      attack.reset().play()
    } else rest()
    mixer.addEventListener('finished', rest)
    invalidate()
    return () => mixer.removeEventListener('finished', rest)
  }, [models, mixer, swing, reduced, invalidate, gl])
  useFrame((_, delta) => {
    if (!reduced) mixer.update(Math.min(delta, 0.06))
  })
  return (
    <group rotation-y={angle} scale={zoom * factor} position-y={0.09}>
      <primitive object={body} position={[-center.x, -center.y, -center.z]} dispose={null} />
      <mesh position-y={-center.y - 0.027}>
        <cylinderGeometry args={[0.59, 0.64, 0.075, 48]} />
        <meshStandardMaterial color="#59412b" metalness={0.45} roughness={0.65} />
      </mesh>
      {[-0.195, 0.195].map((x) => (
        <mesh
          key={x}
          position={[x, -center.y + 0.011, 0.06]}
          scale={[0.125, 0.19, 1]}
          rotation-x={-Math.PI / 2}
        >
          <circleGeometry args={[1, 24]} />
          <meshBasicMaterial color="#20140d" transparent opacity={0.52} />
        </mesh>
      ))}
      <mesh position-y={-center.y + 0.012} rotation-x={-Math.PI / 2}>
        <ringGeometry args={[0.5, 0.514, 64]} />
        <meshStandardMaterial color="#f1c578" />
      </mesh>
    </group>
  )
}

export default function Viewer(props: Controls) {
  const [models, setModels] = useState<Models>()
  const drag = useRef<number | null>(null)
  const { onError } = props
  useEffect(() => {
    const probe = document.createElement('canvas').getContext('webgl2')
    if (!probe) {
      onError(true)
      return
    }
    probe.getExtension('WEBGL_lose_context')?.loseContext()
    const controller = new AbortController()
    let loaded: Models | undefined
    loadModels(controller.signal)
      .then((value) => {
        if (controller.signal.aborted) {
          value.release()
          return
        }
        loaded = value
        setModels(value)
      })
      .catch(() => {
        if (!controller.signal.aborted) onError(true)
      })
    return () => {
      controller.abort()
      loaded?.release()
    }
  }, [onError])
  return (
    <div
      className="viewer"
      onPointerDown={(event) => {
        event.currentTarget.setPointerCapture(event.pointerId)
        drag.current = event.clientX
      }}
      onLostPointerCapture={() => {
        drag.current = null
      }}
      onPointerMove={(event) => {
        if (drag.current === null) return
        const change = event.clientX - drag.current
        drag.current = event.clientX
        props.rotate((angle) => angle + change * 0.012)
      }}
      onWheel={(event) => {
        if (!event.ctrlKey) props.scale(event.deltaY > 0 ? -0.1 : 0.1)
      }}
    >
      {models && (
        <Canvas
          camera={{ position: [0, 0.55, 4.65], fov: 35 }}
          dpr={[1, 1.5]}
          frameloop={props.reduced ? 'demand' : 'always'}
          gl={{ antialias: true, alpha: true }}
        >
          <hemisphereLight intensity={1.5} groundColor="#815d4c" />
          <directionalLight position={[3, 4, 4]} intensity={2.45} color="#ffdfb0" />
          <directionalLight position={[-3, 2, -3]} intensity={4} color="#ffd392" />
          <directionalLight position={[-3, 1, 2]} intensity={1.15} color="#bbd9ee" />
          {props.kit.id === 'U06' ? <Elephant {...props} /> : <Figure models={models} {...props} />}
        </Canvas>
      )}
    </div>
  )
}
