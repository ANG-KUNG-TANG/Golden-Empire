import { finish } from './grain'
import { surface } from './surface'
import { gunTube, longboat } from './shipyard'
import { forms } from './forms'
// Each joint writes to a shared primitive batch. No individual React components,
// draw calls or WebGL contexts per soldier, even across a full army.
import {
  BoxGeometry,
  Color,
  ConeGeometry,
  CylinderGeometry,
  DirectionalLight,
  DynamicDrawUsage,
  Euler,
  HemisphereLight,
  InstancedMesh,
  Matrix4,
  MeshPhongMaterial,
  MeshBasicMaterial,
  OrthographicCamera,
  Quaternion,
  Scene,
  SphereGeometry,
  Vector3,
  WebGLRenderer,
  type BufferGeometry,
  type Material,
} from 'three'

export type V = [number, number, number]
const up = new Vector3(0, 1, 0)

const cache = new Map<string, Color>()
function tint(hex: string) {
  let c = cache.get(hex)
  if (!c) {
    c = new Color(hex)
    cache.set(hex, c)
  }
  return c
}

class Batch {
  mesh: InstancedMesh
  constructor(
    private scene: Scene,
    public shape: BufferGeometry,
    public material: Material,
    size: number,
    public distant?: BufferGeometry,
  ) {
    this.mesh = this.create(size)
  }
  private create(n: number) {
    const mesh = new InstancedMesh(this.shape, this.material, n)
    mesh.instanceMatrix.setUsage(DynamicDrawUsage)
    mesh.frustumCulled = false
    mesh.count = 0
    this.scene.add(mesh)
    return mesh
  }
  add(matrix: Matrix4, color: string) {
    if (this.mesh.count === this.mesh.instanceMatrix.count) {
      const old = this.mesh
      this.mesh = this.create(old.count * 2)
      this.mesh.geometry = old.geometry
      this.mesh.instanceMatrix.array.set(old.instanceMatrix.array)
      this.mesh.setColorAt(0, tint(color))
      if (old.instanceColor) this.mesh.instanceColor?.array.set(old.instanceColor.array)
      this.mesh.count = old.count
      this.scene.remove(old)
      old.dispose()
    }
    this.mesh.setMatrixAt(this.mesh.count, matrix)
    this.mesh.setColorAt(this.mesh.count++, tint(color))
  }
  flush() {
    const mesh = this.mesh
    mesh.visible = mesh.count > 0
    if (!mesh.visible) return
    for (const [attr, size] of [
      [mesh.instanceMatrix, 16],
      [mesh.instanceColor, 3],
    ] as const) {
      if (!attr) continue
      attr.clearUpdateRanges()
      attr.addUpdateRange(0, mesh.count * size)
      attr.needsUpdate = true
    }
  }
}

export class Studio {
  private renderer: WebGLRenderer
  private scene = new Scene()
  private eye = new OrthographicCamera(-1, 1, 1, -1, 1, 30000)
  private metal = new MeshPhongMaterial({ shininess: 26, specular: 0x494135 })
  private matte = new MeshPhongMaterial({ shininess: 8, specular: 0x120e0c })
  private light = new MeshBasicMaterial()
  private contact = new MeshBasicMaterial({ transparent: true, opacity: 0.29, depthWrite: false })
  private stone = finish(true)
  private wood = finish(false)
  private lacquer = surface(true)
  private weave = surface(false)
  private batches = {
    barrel: new Batch(this.scene, forms.barrel(), this.matte, 64),
    crest: new Batch(this.scene, forms.crest(), this.matte, 64),
    equine: new Batch(this.scene, forms.equine(), this.matte, 64),
    bull: new Batch(this.scene, forms.bull(), this.matte, 32),
    pinna: new Batch(this.scene, forms.pinna(), this.matte, 64),
    fetlock: new Batch(this.scene, forms.fetlock(), this.matte, 256),
    haunch: new Batch(this.scene, forms.haunch(), this.matte, 256),
    trunk: new Batch(this.scene, forms.trunk(), this.matte, 192),
    textile: new Batch(this.scene, forms.textile(), this.weave, 128),
    hull: new Batch(this.scene, longboat(), this.matte, 32),
    ordnance: new Batch(this.scene, gunTube(), this.metal, 64),
    beam: new Batch(this.scene, new BoxGeometry(1, 1, 1), this.wood, 512),
    brick: new Batch(this.scene, new BoxGeometry(1, 1, 1), this.stone, 512),
    spark: new Batch(this.scene, new SphereGeometry(1, 8, 5), this.light, 128),
    face: new Batch(this.scene, forms.face(), this.matte, 96),
    cuirass: new Batch(this.scene, forms.cuirass(), this.lacquer, 96),
    shin: new Batch(this.scene, forms.shin(), this.matte, 256),
    cap: new Batch(this.scene, forms.cap(), this.metal, 96),
    wrap: new Batch(this.scene, forms.wrap(), this.weave, 96),
    dha: new Batch(this.scene, forms.dha(), this.metal, 96),
    fabric: new Batch(
      this.scene,
      new CylinderGeometry(1, 1, 1, 16),
      this.matte,
      512,
      new CylinderGeometry(1, 1, 1, 7),
    ),
    flesh: new Batch(
      this.scene,
      new SphereGeometry(1, 10, 7),
      this.matte,
      512,
      new SphereGeometry(1, 6, 4),
    ),
    ball: new Batch(
      this.scene,
      new SphereGeometry(1, 9, 6),
      this.metal,
      1024,
      new SphereGeometry(1, 6, 4),
    ),
    drum: new Batch(this.scene, new CylinderGeometry(1, 1, 1, 10), this.metal, 1024),
    rim: new Batch(
      this.scene,
      new CylinderGeometry(1, 1, 1, 32),
      this.metal,
      128,
      new CylinderGeometry(1, 1, 1, 14),
    ),
    cone: new Batch(this.scene, new ConeGeometry(1, 1, 10), this.metal, 256),
    skirt: new Batch(this.scene, new CylinderGeometry(0.69, 1, 1, 10), this.metal, 256),
    box: new Batch(this.scene, new BoxGeometry(1, 1, 1), this.metal, 512),
    shade: new Batch(this.scene, new CylinderGeometry(1, 1, 0.02, 16), this.contact, 128),
  }
  private stack = [new Matrix4()]
  private index = 0
  private node = new Matrix4()
  private rot = new Euler()
  private q = new Quaternion()
  private pos = new Vector3()
  private scale = new Vector3()
  private axis = new Vector3()
  private width = 0
  private height = 0
  constructor(
    readonly canvas: HTMLCanvasElement,
    context: WebGL2RenderingContext,
    private incline = 0.425,
  ) {
    this.renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: true })
    const sun = new DirectionalLight(0xffecd4, 2.02),
      edge = new DirectionalLight(0xffdfac, 2.04)
    sun.position.set(-4, 8, 5)
    edge.position.set(3, 4, -7)
    this.scene.add(new HemisphereLight(0xe6f1ff, 0x98806e, 1.29), sun, edge)
  }
  begin(w: number, h: number, pixels: number, small = false) {
    const scale = Math.min(pixels, 4096 / w, 4096 / h, Math.sqrt(4400000 / (w * h)))
    const pw = Math.max(1, Math.round(w * scale)),
      ph = Math.max(1, Math.round(h * scale))
    if (pw !== this.canvas.width || ph !== this.canvas.height) this.renderer.setSize(pw, ph, false)
    if (w !== this.width || h !== this.height) {
      this.width = w
      this.height = h
      const c = this.eye,
        depth = Math.sin(this.incline)
      c.left = -w / 2
      c.right = w / 2
      c.top = h / 2
      c.bottom = -h / 2
      c.position.set(w / 2, 11000 * depth, h / (2 * depth) + 11000 * Math.cos(this.incline))
      c.lookAt(w / 2, 0, h / (2 * depth))
      c.updateProjectionMatrix()
    }
    // Spend fewer triangles on subpixel curves at tactical zoom. Zooming
    // back in selects the original shape without allocating fresh buffers.
    for (const batch of Object.values(this.batches)) {
      batch.mesh.count = 0
      if (batch.distant) batch.mesh.geometry = small ? batch.distant : batch.shape
    }
  }
  finish() {
    for (const batch of Object.values(this.batches)) batch.flush()
    this.renderer.render(this.scene, this.eye)
  }
  dispose() {
    for (const b of Object.values(this.batches)) {
      b.mesh.dispose()
      b.shape.dispose()
      b.distant?.dispose()
    }
    this.matte.dispose()
    for (const surface of [this.lacquer, this.weave, this.stone, this.wood]) {
      surface.map?.dispose()
      surface.dispose()
    }
    this.metal.dispose()
    this.contact.dispose()
    this.light.dispose()
    this.renderer.dispose()
  }
  private matrix(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
  ) {
    this.q.setFromEuler(this.rot.set(rx, ry, rz, 'YXZ'))
    return this.node
      .compose(this.pos.set(x, y, z), this.q, this.scale.set(w, h, d))
      .premultiply(this.stack[this.index])
  }
  joint(x: number, y: number, z: number, rx = 0, ry = 0, rz = 0, k = 1) {
    const next = this.stack[this.index + 1] ?? new Matrix4()
    next.copy(this.matrix(x, y, z, k, k, k, rx, ry, rz))
    this.stack[++this.index] = next
  }
  pop() {
    this.index--
  }
  place(x: number, y: number, k: number) {
    this.joint(x, 0, y / Math.sin(this.incline), 0, 0, 0, k)
  }
  piece(
    shape: keyof Studio['batches'],
    color: string,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rz = 0,
    ry = 0,
    rx = 0,
  ) {
    this.batches[shape].add(this.matrix(x, y, z, w, h, d, rx, ry, rz), color)
  }
  rod(
    color: string,
    a: V,
    b: V,
    r: number,
    shape: 'haunch' | 'fetlock' | 'drum' | 'cone' | 'skirt' | 'shin' | 'fabric' = 'drum',
  ) {
    const v = this.axis.set(b[0] - a[0], b[1] - a[1], b[2] - a[2])
    const length = v.length()
    if (length < 0.001) return
    this.q.setFromUnitVectors(up, v.normalize())
    this.pos.set((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2)
    this.batches[shape].add(
      this.node
        .compose(this.pos, this.q, this.scale.set(r, length, r))
        .premultiply(this.stack[this.index]),
      color,
    )
  }
  shadow(x: number, z: number, w: number, d: number) {
    this.piece('shade', '#190e09', x, 0.05, z, w, 1, d)
  }
}
