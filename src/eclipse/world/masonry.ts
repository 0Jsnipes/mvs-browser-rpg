import * as T from 'three'
import { realms, seedRandom } from './palettes'

function gothicWindow() {
  const path = new T.Shape()
  path.moveTo(-0.5, -0.5)
  path.lineTo(-0.5, 0.12)
  path.quadraticCurveTo(-0.48, 0.32, 0, 0.5)
  path.quadraticCurveTo(0.48, 0.32, 0.5, 0.12)
  path.lineTo(0.5, -0.5)
  return new T.ShapeGeometry(path, 4)
}

const geometries = {
  slab: () => new T.BoxGeometry(),
  pillar: () => new T.CylinderGeometry(0.5, 0.5, 1, 8),
  spire: () => new T.ConeGeometry(0.5, 1, 8),
  roof: () => new T.CylinderGeometry(0.34, 0.71, 1, 4).rotateY(Math.PI / 4),
  spike: () => new T.OctahedronGeometry(0.5),
  stone: () => new T.IcosahedronGeometry(0.5),
  leaf: () => new T.DodecahedronGeometry(0.5),
  arch: gothicWindow,
  rose: () => new T.RingGeometry(0.45, 0.5, 32),
  link: () => new T.TorusGeometry(0.43, 0.07, 4, 10),
  hoop: () => new T.TorusGeometry(0.478, 0.022, 5, 36),
  disc: () => new T.CircleGeometry(0.5, 36),
  body: () => new T.CylinderGeometry(0.5, 0.5, 1, 96),
}

type Shape = keyof typeof geometries
type Batch = {
  shape: Shape
  light: boolean
  transforms: T.Matrix4[]
  colors: T.Color[]
}

/** All static architecture, distant silhouettes, and foliage use the same
 * small set of primitives. Costs one draw per shape and shading mode. */
export class Masonry {
  index: number
  p: (typeof realms)[number]
  random: () => number
  lamps: number[]
  private batches: Map<string, Batch>
  private frame = new T.Matrix4()

  constructor(index: number, source?: Masonry) {
    this.index = index
    this.p = realms[index]
    this.random = source?.random ?? seedRandom(index)
    this.lamps = source?.lamps ?? []
    this.batches = source?.batches ?? new Map()
  }

  local(x: number, y: number, z: number, angle = 0, scale = 1) {
    const node = new Masonry(this.index, this)
    node.frame.makeRotationY(angle).setPosition(x, y, z)
    node.frame.scale(new T.Vector3(scale, scale, scale))
    node.frame.premultiply(this.frame)
    return node
  }

  radial(a: number, r: number, y = 0, scale = 1) {
    return this.local(r * Math.sin(a), y, -r * Math.cos(a), -a, scale)
  }

  put(
    shape: Shape,
    color: number,
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    rx = 0,
    ry = 0,
    rz = 0,
    light = false,
  ) {
    const name = light ? shape + 'Light' : shape
    let group = this.batches.get(name)
    if (!group) {
      group = { shape, light, transforms: [], colors: [] }
      this.batches.set(name, group)
    }
    const m = new T.Matrix4().makeRotationFromEuler(new T.Euler(rx, ry, rz))
    m.scale(new T.Vector3(w, h, d))
    m.setPosition(x, y, z).premultiply(this.frame)
    group.transforms.push(m)
    group.colors.push(new T.Color(color))
  }

  halo(x: number, y: number, z: number, size: number) {
    const c = new T.Vector3(x, y, z).applyMatrix4(this.frame)
    this.lamps.push(c.x, c.y, c.z, size * this.frame.getMaxScaleOnAxis())
  }

  flush(root: T.Group) {
    const stone = new T.MeshLambertMaterial({ flatShading: true })
    const bright = new T.MeshBasicMaterial({ side: T.DoubleSide })
    for (const { shape, light, transforms, colors } of this.batches.values()) {
      const batch = new T.InstancedMesh(geometries[shape](), light ? bright : stone, transforms.length)
      transforms.forEach((matrix, i) => {
        batch.setMatrixAt(i, matrix)
        batch.setColorAt(i, colors[i])
      })
      root.add(batch)
    }
    this.batches.clear()
  }
}
