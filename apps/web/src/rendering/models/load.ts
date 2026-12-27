import { Mesh, SkinnedMesh } from 'three'
import { GLTFLoader, type GLTF } from 'three/addons/loaders/GLTFLoader.js'
import { asset, kits, sword } from '../../catalog'

function dispose(model: GLTF) {
  model.scene.traverse((node) => {
    if (node instanceof SkinnedMesh) node.skeleton.dispose()
    if (node instanceof Mesh) {
      node.geometry.dispose()
      for (const material of [node.material].flat()) material.dispose()
    }
  })
}

// These four small, self-contained GLBs are the complete P1 preview set.
export async function loadModels(signal: AbortSignal) {
  const loader = new GLTFLoader()
  const ids = ['rig-h-practice', ...kits.map((kit) => kit.assetId)]
  const results = await Promise.allSettled(
    ids.map(async (id) => {
      const response = await fetch(asset(id).url, { signal })
      if (!response.ok) throw new Error(`Could not load ${id}`)
      return loader.parseAsync(await response.arrayBuffer(), '')
    }),
  )
  const models = results.flatMap((r) => (r.status === 'fulfilled' ? [r.value] : []))
  const release = () => models.forEach(dispose)
  if (signal.aborted || models.length !== ids.length) {
    release()
    throw new Error('Incomplete figure')
  }
  const [rig, ...weapons] = models
  const socket = rig.scene.getObjectByName(sword.socket)
  const idle = rig.animations.find((c) => c.name === 'idle')
  const attack = rig.animations.find((c) => c.name === 'attack_melee')
  if (!socket || !idle || !attack) {
    release()
    throw new Error('Incompatible rig')
  }
  return { body: rig.scene, socket, idle, attack, weapons, release }
}

export type Models = Awaited<ReturnType<typeof loadModels>>
