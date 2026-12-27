import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useRef } from 'react'
import type { Group } from 'three'
import type { Controls } from './Viewer'

type XYZ = [number, number, number]
const slate = '#707988',
  fold = '#525b69',
  teak = '#662f17',
  brass = '#d79338',
  jade = '#00675e',
  silk = '#f2cc79'
const legs = [
  [-0.53, 1],
  [0.5, 1],
  [-0.53, -1],
  [0.5, -1],
]
const sides = [-1, 1]
function Piece({
  p,
  s,
  color,
  box = false,
  rot = 0,
  segments = 12,
}: {
  p: XYZ
  s: XYZ
  color: string
  box?: boolean
  rot?: number
  segments?: number
}) {
  return (
    <mesh position={p} scale={s} rotation-z={rot}>
      {box ? (
        <boxGeometry />
      ) : (
        <sphereGeometry args={[1, segments, Math.max(6, segments * 0.65)]} />
      )}
      <meshStandardMaterial
        color={color}
        roughness={color === brass ? 0.38 : 0.83}
        metalness={color === brass ? 0.5 : 0.03}
        flatShading
      />
    </mesh>
  )
}
function Round({
  p,
  top,
  bottom,
  height,
  color,
  tilt = 0,
}: {
  p: XYZ
  top: number
  bottom: number
  height: number
  color: string
  tilt?: number
}) {
  return (
    <mesh position={p} rotation-z={tilt}>
      <cylinderGeometry args={[top, bottom, height, 12]} />
      <meshStandardMaterial color={color} flatShading />
    </mesh>
  )
}
function Saddle({ visible, fine }: { visible: boolean; fine: boolean }) {
  return (
    <group name="harness_socket">
      <Piece p={[-0.12, 0.45, 0]} s={[0.54, 0.205, 0.49]} color={jade} />
      {sides.map((z) => (
        <group key={z} position={[-0.12, 0.01, z * 0.49]}>
          <Piece p={[0, 0.195, 0]} s={[0.88, 0.64, 0.055]} box color={jade} />
          <Piece p={[0, -0.115, 0]} s={[0.89, 0.04, 0.06]} box color={silk} />
          <Piece
            p={[0, 0.126, 0.032 * z]}
            s={[0.245, 0.245, 0.02]}
            box
            rot={Math.PI / 4}
            color={brass}
          />
          <Piece
            p={[0, 0.126, 0.045 * z]}
            s={[0.156, 0.156, 0.02]}
            box
            rot={Math.PI / 4}
            color={teak}
          />
          {fine &&
            [-2, -1, 0, 1, 2].map((x) => (
              <Round
                key={x}
                p={[x * 0.17, -0.17, 0]}
                top={0.015}
                bottom={0.035}
                height={0.085}
                color={silk}
              />
            ))}
          {visible && (
            <group name="W06">
              {sides.map((x) => (
                <group key={x}>
                  <Piece
                    p={[x * 0.36, 0.185, 0.04 * z]}
                    s={[0.082, 0.69, 0.048]}
                    color={teak}
                    box
                  />
                  <Piece p={[x * 0.36, 0.04, 0.066 * z]} s={[0.072, 0.072, 0.025]} color={brass} />
                  <Piece p={[x * 0.36, 0.28, 0.066 * z]} s={[0.047, 0.047, 0.025]} color={brass} />
                </group>
              ))}
            </group>
          )}
        </group>
      ))}
      <Piece box p={[-0.13, 0.64, 0]} s={[0.73, 0.105, 0.73]} color={teak} />
      <Piece box p={[-0.13, 0.686, 0]} s={[0.76, 0.035, 0.755]} color={brass} />
      {sides.map((i) => (
        <group key={i}>
          <Piece box p={[-0.13, 0.83, i * 0.32]} s={[0.73, 0.07, 0.06]} color={teak} />
          <Piece box p={[-0.13 + i * 0.32, 0.83, 0]} s={[0.06, 0.07, 0.72]} color={teak} />
          {sides.map((z) => (
            <group key={z}>
              <Round
                p={[-0.13 + i * 0.32, 0.78, z * 0.32]}
                top={0.03}
                bottom={0.045}
                height={0.26}
                color={teak}
              />
              <Round
                p={[-0.13 + i * 0.32, 0.96, z * 0.32]}
                top={0}
                bottom={0.05}
                height={0.13}
                color={brass}
              />
            </group>
          ))}
        </group>
      ))}
    </group>
  )
}
function Driver() {
  return (
    <group name="mahout" position={[0.52, 0.49, 0]}>
      <Piece p={[0, 0.1, 0]} s={[0.105, 0.19, 0.116]} color={jade} rot={-0.13} />
      <Round p={[0.01, 0.056, 0]} top={0.118} bottom={0.118} height={0.049} color={brass} />
      <Piece p={[0.02, 0.341, 0]} s={[0.09, 0.11, 0.09]} color="#965639" />
      <Round p={[0.017, 0.433, 0]} top={0.045} bottom={0.13} height={0.095} color={teak} />
      <Round p={[0.017, 0.392, 0]} top={0.125} bottom={0.13} height={0.022} color={silk} />
      {sides.map((z) => (
        <group key={z}>
          <Piece p={[0.114, 0.166, z * 0.104]} s={[0.152, 0.043, 0.044]} rot={-0.41} color={teak} />
          <Piece
            p={[0.104, -0.045, z * 0.144]}
            s={[0.078, 0.19, 0.075]}
            rot={0.75}
            color="#3e2531"
          />
          <Piece p={[0.17, -0.196, z * 0.222]} s={[0.05, 0.135, 0.046]} rot={-0.25} color={teak} />
        </group>
      ))}
    </group>
  )
}
// The articulated chain uses local pivots. Changing LOD preserves both the
// pose and the attachment transform of the harness.
export function Elephant({ visible, reduced, swing, angle, zoom, onError, onReady }: Controls) {
  const { gl, invalidate, size } = useThree()
  const fine = size.width * zoom >= 460
  const segments = fine ? 24 : 12
  const root = useRef<Group>(null),
    body = useRef<Group>(null),
    head = useRef<Group>(null),
    tail = useRef<Group>(null)
  const feet = useRef<Group[]>([]),
    ears = useRef<Group[]>([]),
    trunk = useRef<Group[]>([])
  const phase = useRef(4)
  useEffect(() => {
    const el = gl.domElement
    const lost = (e: Event) => {
      e.preventDefault()
      onError(true)
    }
    el.addEventListener('webglcontextlost', lost)
    onReady(true)
    return () => {
      el.removeEventListener('webglcontextlost', lost)
      delete el.dataset.lod
      onReady(false)
    }
  }, [gl, onError, onReady])
  useLayoutEffect(() => {
    gl.domElement.dataset.weapon = visible ? 'W06' : 'none'
    gl.domElement.dataset.lod = fine ? 'near' : 'far'
    invalidate()
  }, [visible, fine, gl, invalidate])
  useLayoutEffect(() => {
    phase.current = swing && !reduced ? 0 : 4
    invalidate()
  }, [swing, reduced, invalidate])
  useFrame(({ clock }, delta) => {
    const time = reduced ? 0 : clock.elapsedTime
    if (!root.current || !body.current || !head.current || !tail.current) return
    const t = Math.min(4, phase.current + Math.min(delta, 0.09))
    phase.current = t
    const walking = t < 1.38 || (t > 2 && t < 3.6)
    const stride = walking ? Math.sin(Math.PI * (t < 2 ? t / 1.38 : (t - 2) / 1.6)) : 0
    const hit = t >= 1.24 && t <= 2 ? Math.sin(((t - 1.24) * Math.PI) / 0.76) : 0
    const travel = t < 1.38 ? t / 1.38 : t < 2 ? 1 : Math.max(0, 1 - (t - 2) / 1.6)
    gl.domElement.dataset.clip =
      t < 1.38 ? 'walk' : t < 2 ? 'impact' : t < 3.6 ? 'retreat' : reduced ? 'still' : 'idle'
    root.current.position.x = travel * 0.21 + hit * 0.07
    const lift = 0.028 * Math.abs(Math.sin(t * 9)) * stride
    body.current.position.y = lift + 0.012 * Math.sin(time * 1.7)
    head.current.rotation.z = 0.04 * Math.sin(time * 2) + hit * 0.27 - 0.075 * stride
    tail.current.rotation.x = 0.3 * Math.sin(time * 2.2)
    feet.current.forEach((leg, i) => {
      const step = travel * 8 + Math.floor(i / 2) * Math.PI + ((i % 2) * Math.PI) / 2
      leg.rotation.z = stride * Math.sin(step) * 0.23
      leg.position.y = -lift + stride * Math.max(0, Math.cos(step)) * 0.082
    })
    ears.current.forEach((ear, i) => {
      ear.rotation.y = (i ? 1 : -1) * (0.28 + 0.15 * Math.sin(time * 2) + hit * 0.47)
    })
    trunk.current.forEach((joint, i) => {
      joint.rotation.z =
        [0.25, -0.14, -0.25, 0.1, 0.48, 0.82][i] + 0.06 * Math.sin(time * 2 - i * 0.43) + hit * 0.27
    })
  })
  return (
    <group
      rotation-y={angle - 0.85}
      scale={zoom * 0.89 * Math.min(1, (size.width / Math.max(size.height, 1)) * 0.88)}
    >
      <Round p={[0, -1.21, 0]} top={1.33} bottom={1.39} height={0.098} color="#4b3426" />
      <Round p={[0, -1.168, 0]} top={1.34} bottom={1.34} height={0.021} color={brass} />
      <Round p={[0, -1.158, 0]} top={1.297} bottom={1.298} height={0.02} color="#332c27" />
      <group ref={root}>
        <Piece p={[0, -1.14, 0]} s={[1, 0.017, 0.57]} color="#191819" />
        <group ref={body} position-x={-0.21} position-y={-0.066}>
          <Piece p={[0, 0, 0]} s={[0.912, 0.634, 0.51]} segments={segments} color={slate} />
          <group ref={tail} position={[-0.83, 0.08, 0]}>
            <Round
              p={[-0.1, -0.36, 0]}
              top={0.034}
              bottom={0.018}
              height={0.774}
              color={fold}
              tilt={-0.25}
            />
            <Piece p={[-0.2, -0.758, 0]} s={[0.052, 0.115, 0.065]} color="#302722" />
          </group>
          {legs.map(([x, z], i) => (
            <group
              key={`${x},${z}`}
              position={[x, 0, z * 0.267]}
              ref={(g) => {
                if (g) feet.current[i] = g
              }}
            >
              <Piece p={[0, -0.255, 0]} s={[0.24, 0.42, 0.202]} color={slate} segments={segments} />
              <Round p={[0, -0.73, 0]} top={0.163} bottom={0.137} height={0.54} color={slate} />
              <Round p={[0, -0.99, 0]} top={0.137} bottom={0.171} height={0.15} color={fold} />
              {fine &&
                [-1, 0, 1].map((n) => (
                  <Piece
                    key={n}
                    p={[0.14 - 0.025 * Math.abs(n), -1.033, n * 0.092]}
                    s={[0.034, 0.039, 0.038]}
                    color="#bba695"
                  />
                ))}
            </group>
          ))}
          <Saddle visible={visible} fine={fine} />
          <Driver />
          <group ref={head} position={[0.914, 0.057, 0]}>
            <Piece p={[0, 0, 0]} s={[0.39, 0.45, 0.377]} color={slate} segments={segments} />
            {sides.map((z, i) => (
              <group key={z}>
                <group
                  position={[-0.044, 0.089, z * 0.278]}
                  ref={(g) => {
                    if (g) ears.current[i] = g
                  }}
                >
                  <Piece
                    p={[-0.15, -0.049, z * 0.115]}
                    s={[0.262, 0.317, 0.087]}
                    color={fold}
                    rot={-0.37}
                    segments={segments}
                  />
                  <Piece
                    p={[-0.15, -0.038, z * 0.156]}
                    s={[0.244, 0.285, 0.065]}
                    color="#767887"
                    rot={-0.37}
                  />
                </group>
                <Piece p={[0.282, 0.031, z * 0.25]} s={[0.03, 0.033, 0.033]} color="#141315" />
                <Piece
                  p={[0.273, 0.084, z * 0.247]}
                  s={[0.068, 0.022, 0.032]}
                  rot={-0.22}
                  color={fold}
                />
                <Round
                  p={[0.4, -0.252, z * 0.185]}
                  top={0.066}
                  bottom={0.047}
                  height={0.36}
                  color="#f4dcb5"
                  tilt={1.26}
                />
                <Round
                  p={[0.685, -0.273, z * 0.185]}
                  top={0}
                  bottom={0.048}
                  height={0.266}
                  color="#fff0c5"
                  tilt={-1.3}
                />
                {visible && (
                  <Piece
                    p={[0.05, 0.088, z * 0.371]}
                    s={[0.032, 0.26, 0.026]}
                    color={brass}
                    rot={0.43}
                  />
                )}
              </group>
            ))}
            {visible && (
              <group>
                <Piece p={[0.146, 0.316, 0]} s={[0.183, 0.129, 0.277]} color={jade} rot={-0.41} />
                <Piece p={[0.312, 0.26, 0]} s={[0.031, 0.112, 0.115]} color={brass} rot={-0.52} />
              </group>
            )}
            <group position={[0.299, -0.088, 0]}>
              {[0, 1, 2, 3, 4, 5].reduceRight<React.ReactNode>(
                (child, i) => (
                  <group
                    key={i}
                    position-y={i ? -0.146 : 0}
                    ref={(g) => {
                      if (g) trunk.current[i] = g
                    }}
                  >
                    <Round
                      p={[0, -0.073, 0]}
                      top={0.146 - i * 0.016}
                      bottom={0.13 - i * 0.016}
                      height={0.173}
                      color={slate}
                    />
                    <Piece
                      p={[0, -0.147, 0]}
                      s={[0.13 - i * 0.016, 0.078, 0.13 - i * 0.016]}
                      color={slate}
                    />
                    {child}
                  </group>
                ),
                null,
              )}
            </group>
          </group>
        </group>
      </group>
    </group>
  )
}
