import * as THREE from 'three'
import { clone } from 'three/addons/utils/SkeletonUtils.js'
import { loadModels } from '../../apps/web/src/rendering/models/load'

export async function benchmark() {
  const models = await loadModels(new AbortController().signal)
  const renderer = new THREE.WebGLRenderer({ antialias: false })
  renderer.setSize(960, 540)
  document.body.append(renderer.domElement)
  const scene = new THREE.Scene()
  const camera = new THREE.OrthographicCamera(-12, 12, 6.75, -6.75, 0.1, 100)
  camera.position.set(0, 19, 15)
  camera.lookAt(0, 0, 0)
  scene.add(new THREE.HemisphereLight(0xffffee, 0x808090, 2))
  const tiles = new THREE.InstancedMesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.15, 6),
    new THREE.MeshStandardMaterial({ color: '#315c49' }),
    144,
  )
  const mixers = []
  scene.add(tiles)
  for (let index = 0; index < 144; index++) {
    const row = Math.floor(index / 12)
    const x = ((index % 12) - 5.75 + (row % 2) * 0.5) * 0.99
    const z = (row - 5.5) * 0.86
    tiles.setMatrixAt(index, new THREE.Matrix4().makeTranslation(x, -0.075, z))
    if (index % 7 === 0 && mixers.length < 20) {
      const unit = clone(models.body)
      unit.getObjectByName('socket_weapon_r').add(models.weapons[mixers.length % 3].scene.clone())
      unit.position.set(x, 0, z)
      unit.scale.setScalar(0.68)
      scene.add(unit)
      const mixer = new THREE.AnimationMixer(unit)
      mixer.clipAction(models.idle).play()
      mixers.push(mixer)
    }
  }
  const samples = []
  let previous = 0
  for (let frame = 0; frame < 110; frame++) {
    const now = await new Promise(requestAnimationFrame)
    for (const mixer of mixers) mixer.update((now - previous) / 1000)
    renderer.render(scene, camera)
    if (frame >= 20) samples.push(now - previous)
    previous = now
  }
  const gl = renderer.getContext()
  const gpu = gl.getExtension('WEBGL_debug_renderer_info')
  const summary = {
    renderer: gpu ? gl.getParameter(gpu.UNMASKED_RENDERER_WEBGL) : 'unreported',
    tiles: tiles.count,
    units: mixers.length,
    frames: samples.length,
    fps: Math.round((samples.length * 10000) / samples.reduce((a, b) => a + b, 0)) / 10,
    p95Ms: +samples.sort((a, b) => a - b)[Math.ceil(samples.length * 0.95) - 1].toFixed(1),
    drawCalls: renderer.info.render.calls,
    triangles: renderer.info.render.triangles,
  }
  models.release()
  renderer.dispose()
  return summary
}
