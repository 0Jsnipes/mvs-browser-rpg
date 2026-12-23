import * as T from 'three'

export type Form = 'hunter' | 'duelist' | 'knight' | 'guard' | 'wraith'
export type Sheet = {
  width: number
  height: number
  front: number
  side: number
  back: number
  floor: number
}
export type Joint = { bone: T.Bone; index: number; origin: T.Vector3 }
export type Section = [y: number, x: number, halfWidth: number, halfDepth: number, depth?: number]
type Coord = [number, number]
type Projection = (x: number, y: number, z: number, back: boolean) => Coord
type Options = {
  side?: number
  profile?: boolean | ((y: number, z: number) => number)
  segments?: number
  uv?: Projection
  under?: Joint
  seam?: number
}

// All measurements are in turnaround pixels. In sheet space X points to the
// viewer's right, +Y down and +Z away. The model's neutral forward faces -Z.
export const sheets: Record<'hunter' | 'duelist' | 'knight', Sheet> = {
  hunter: { width: 1536, height: 1024, front: 293, side: 762, back: 1242, floor: 1007 },
  duelist: { width: 1536, height: 1024, front: 290, side: 762, back: 1243, floor: 1008 },
  knight: { width: 1774, height: 887, front: 337, side: 855, back: 1440, floor: 856 },
}

export function sculpt(form: Form) {
  const plate: keyof typeof sheets = form === 'hunter' || form === 'duelist' ? form : 'knight'
  const sheet = sheets[plate]
  const bones: T.Bone[] = []
  const xyz: number[] = [],
    normals: number[] = [],
    uv: number[] = []

  const joints: number[] = [],
    weights: number[] = [],
    indices: number[] = []
  const size = 1.9 / sheet.floor
  function joint(name: string, parent: Joint | null, x: number, y: number, z = 0): Joint {
    const bone = new T.Bone()
    bone.name = name
    const origin = new T.Vector3(-x, sheet.floor - y, z).multiplyScalar(size)
    bone.position.copy(origin)
    if (parent) {
      bone.position.sub(parent.origin)
      parent.bone.add(bone)
    }
    const index = bones.push(bone) - 1
    return { bone, index, origin }
  }
  const standard: Projection = (x, y, _z, back) => [back ? sheet.back - x : sheet.front + x, y]
  const rear: Projection = (x, y) => [sheet.back - x, y]
  const face: Projection = (x, y) => [sheet.front + x, y]
  const sample =
    (u: number, v: number): Projection =>
    () => [u, v]

  // Each ring controls both diameters and the depth of the spine. Separate UV
  // islands share normals at the seams. Blend joints at elbow and knee creases.
  function loft(bind: Joint, sections: Section[], options: Options = {}) {
    const { side = 1, segments = 16, profile = false, uv: project = standard, under, seam = 25 } = options
    const cuts = profile ? [0, 0.625, 1.375, 2, 2.625, 3.375, 4] : [0, 1, 2, 3, 4]
    const start = xyz.length / 3
    let circumference = 0
    const local: number[] = []
    const lengths = cuts.slice(1).map((cut, k) => {
      const len = Math.max(2, Math.round(((cut - cuts[k]) * segments) / 4))
      circumference += len
      return len
    })
    const stride = circumference + lengths.length
    for (let j = 0; j < sections.length; j++) {
      const [y, x, rx, rz, z = 0] = sections[j]
      const top = sections[Math.max(j - 1, 0)]
      const bottom = sections[Math.min(j + 1, sections.length - 1)]
      const mix = under ? T.MathUtils.clamp(0.5 + (y - sheet.floor + bind.origin.y / size) / seam, 0, 1) : 1
      let steps = 0
      lengths.forEach((len, k) => {
        for (let i = 0; i <= len; i++) {
          const a = ((cuts[k] + ((cuts[k + 1] - cuts[k]) * i) / len) * Math.PI) / 2
          const sin = Math.sin(a),
            cos = Math.cos(a)
          const px = x * side + rx * sin,
            pz = z - rz * cos
          const [u, v] =
            profile && (k === 1 || k === 4)
              ? [typeof profile === 'function' ? profile(y, pz) : sheet.side + pz, y]
              : project(px - rx * 0.09 * sin ** 5, y, pz, profile ? k >= 2 && k <= 3 : k === 1 || k === 2)
          uv.push(u / sheet.width, 1 - v / sheet.height)
          xyz.push(-px * size, (sheet.floor - y) * size, pz * size)
          const dx = (bottom[1] - top[1]) * side + (bottom[2] - top[2]) * sin
          const dz = (bottom[4] || 0) - (top[4] || 0) - (bottom[3] - top[3]) * cos
          const dy = Math.max(0.01, bottom[0] - top[0])
          const nx = -sin * rz * dy,
            nz = -cos * rx * dy,
            ny = sin * rz * dx - cos * rx * dz
          const d = Math.hypot(nx, ny, nz) || 1
          normals.push(nx / d, ny / d, nz / d)
          joints.push(mix === 0 ? 0 : bind.index, mix === 1 ? 0 : (under?.index ?? 0), 0, 0)
          weights.push(mix, 1 - mix, 0, 0)

          const p = start + j * stride + steps++
          if (j && i) indices.push(p - stride - 1, p - 1, p, p - stride - 1, p, p - stride)
          if (j === 0 && i !== len) local.push(p)
        }
      })
    }
    // Cap each end on its own small UV island. Triangles spanning unrelated
    // views would pull white atlas gutters onto the hands and soles.
    for (const bottom of [false, true]) {
      const offset = bottom ? (sections.length - 1) * stride : 0
      const first = xyz.length / 3
      const [y, x, rx, rz, z = 0] = sections[bottom ? sections.length - 1 : 0]
      for (const vertex of local) {
        const p = vertex + offset
        const [u, v] = project(x * side + (-xyz[3 * p] / size - x * side) * 0.4, y, z, false)
        uv.push(
          u / sheet.width,
          1 - (v + (xyz[3 * p + 2] / size - z) * Math.min(rx / rz, 0.4) * 0.22) / sheet.height,
        )
        xyz.push(xyz[3 * p], xyz[3 * p + 1], xyz[3 * p + 2])
        normals.push(0, bottom ? -1 : 1, 0)
        joints.push(joints[4 * p], joints[4 * p + 1], 0, 0)
        weights.push(weights[4 * p], weights[4 * p + 1], 0, 0)
      }
      for (let i = first + 2; i < first + local.length; i++) {
        if (bottom) indices.push(first, i, i - 1)
        else indices.push(first, i - 1, i)
      }
    }
  }

  function finish() {
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geometry.setAttribute('normal', new T.Float32BufferAttribute(normals, 3))
    geometry.setAttribute('uv', new T.Float32BufferAttribute(uv, 2))
    geometry.setAttribute('skinIndex', new T.Uint16BufferAttribute(joints, 4))
    geometry.setAttribute('skinWeight', new T.Float32BufferAttribute(weights, 4))
    geometry.setIndex(indices)
    geometry.computeBoundingSphere()
    return geometry
  }
  return { plate, sheet, form, joint, loft, rear, face, sample, finish, bones }
}
export type Sculpt = ReturnType<typeof sculpt>
