import { Masonry as M } from './masonry'
import { tint } from './palettes'

const turn = Math.PI * 2

function lamp(m: M) {
  const { roof, accent, trim, ink } = m.p
  m.put('pillar', roof, 0, 0.53, 0, 0.28, 1.15, 0.28)
  m.put('pillar', accent, 0, 0.21, 0, 0.47, 0.42, 0.47)
  m.put('pillar', trim, 0, 1.08, 0, 0.56, 0.11, 0.56)
  m.put('pillar', roof, 0, 1.22, 0, 0.76, 0.18, 0.76)
  m.put('pillar', Number(ink.replace('#', '0x')), 0, 1.61, 0, 0.51, 0.64, 0.51, 0, 0, 0, true)
  for (let j = 0; j < 4; j++) {
    m.radial((j * turn) / 4 + Math.PI / 4, 0.259).put('slab', roof, 0, 1.6, 0, 0.044, 0.66, 0.053)
  }
  m.put('spire', roof, 0, 2.14, 0, 0.98, 0.46, 0.98)
  m.put('pillar', trim, 0, 1.93, 0, 0.88, 0.056, 0.88)
  m.put('spike', trim, 0, 2.47, 0, 0.21, 0.54, 0.21)
  m.halo(0, 1.6, 0.26, 3.84)
}

function column(m: M, height: number) {
  const { wall, accent, roof, trim, glow } = m.p
  m.put('pillar', wall, 0, height / 2, 0, 1.34, height, 1.34)
  for (const x of [-0.5, 0.5]) {
    m.put('pillar', accent, x, height / 2, 0.49, 0.21, height, 0.21)
    m.put('pillar', trim, x, height - 0.72, 0.49, 0.24, 0.18, 0.24)
  }
  for (const y of [0.2, height - 0.2]) {
    m.put('pillar', roof, 0, y, 0, 1.98, 0.38, 1.98)
    m.put('pillar', trim, 0, y + 0.26, 0, 1.81, 0.13, 1.81)
  }
  m.put('pillar', accent, 0, 0.67, 0, 1.59, 0.44, 1.59)
  m.put('spike', trim, 0, height - 1.52, 0.64, 0.5, 1.44, 0.14)
  m.put('spike', glow, 0, height - 1.54, 0.73, 0.24, 0.89, 0.05, 0, 0, 0, true)
}

function bridge(m: M, length: number, width: number, posts: number) {
  const { roof, wall, accent, trim } = m.p
  m.put('slab', wall, 0, -1.51, -length / 2, width, 2.98, length)
  // The chase camera can sweep out to radius 16. Omit the part of the
  // parapet closest to the court to keep the fighter visible during turns.
  const clear = 6.42
  const distance = length - clear
  const postCount = posts - 2
  for (const side of [-1, 1]) {
    m.put('slab', trim, side * (width / 2 - 0.34), -0.014, -length / 2, 0.09, 0.013, length)
    const edge = m.local(side * (width / 2 - 0.12), 0, -clear)
    edge.put('slab', accent, 0, 0.17, -distance / 2, 0.54, 0.42, distance)
    edge.put('slab', trim, 0, 0.99, -distance / 2, 0.45, 0.08, distance)
    edge.put('slab', roof, 0, 0.89, -distance / 2, 0.48, 0.17, distance)
    for (let j = 0; j < postCount; j++) {
      const post = edge.local(0, 0, (-j * distance) / postCount)
      post.put('slab', accent, 0, 0.49, 0, 0.79, 1.12, 0.79)
      post.put('slab', roof, 0, 1.09, 0, 0.94, 0.18, 0.94)
      if (j % 2 === 0) lamp(post.local(0, 1.16, 0, 0, 0.84))
      if (j % 3 === 0) post.put('pillar', wall, 0, -8, 0, 1.9, 16, 1.9)
      for (let k = 1; k < 5; k++) {
        post.put('slab', wall, 0, 0.52, (-k * distance) / (5 * postCount), 0.24, 0.88, 0.17)
      }
    }
  }
}

function tower(m: M, base: number, h: number, width: number, ornate: boolean) {
  const { wall, accent, trim, roof, glow } = m.p
  const top = m.local(0, h, 0)
  const height = h - base
  m.put('pillar', wall, 0, base + height / 2, 0, width, height, width, 0, Math.PI / 8)
  top.put('pillar', accent, 0, -0.54, 0, 1.18 * width, 0.91, 1.18 * width)
  top.put('pillar', trim, 0, -0.1, 0, 1.23 * width, 0.18, 1.23 * width)
  top.put('spire', roof, 0, width * 0.95, 0, width * 1.28, width * 1.99, width * 1.28)
  top.put('spike', trim, 0, 2 * width, 0, width * 0.087, 1.24, width * 0.087)
  for (let i = -2; i <= 2; i++) {
    const f = top.radial((i * turn) / 8, -0.463 * width)
    f.put('arch', glow, 0, -2.22, 0.02, 0.166 * width, 1.87, 1, 0, 0, 0, true)
    if (ornate) {
      f.put('pillar', roof, 0, -2.32, 0.046, 0.048, 1.77, 0.048)
      f.put('slab', roof, 0, -2.19, 0.053, 0.185 * width, 0.061, 0.048)
      f.put('spike', accent, 0, -4.11, 0.04, 0.152 * width, 1.69, 0.17)
      f.put('spike', trim, 0, -4.11, 0.131, 0.071 * width, 0.94, 0.09)
      f.halo(0, -2.14, 0.26, 0.88 * width)
      f.put('pillar', accent, width * 0.184, -height / 2, 0, 0.12 * width, height, 0.12 * width)
      f.put('spire', roof, width * 0.184, 0.76, 0, 0.25 * width, 1.66, 0.25 * width)
      for (let k = 0; k < 3; k++) {
        f.put('arch', glow, 0, -5.43 - k * 2.26, 0.016, 0.104 * width, 1.14, 1, 0, 0, 0, true)
      }
    }
  }
}

function rosette(m: M, d: number) {
  const { trim, roof, glow } = m.p
  m.put('disc', roof, 0, 0, 0, d, d, 1)
  m.put('rose', glow, 0, 0, 0.08, d, d, 1, 0, 0, 0, true)
  m.put('hoop', trim, 0, 0, 0.08, d * 1.12, d * 1.12, 0.67)
  m.put('rose', glow, 0, 0, 0.09, d * 0.41, d * 0.41, 1, 0, 0, 0, true)
  for (let i = 0; i < 12; i++) {
    const a = (i * turn) / 12
    m.put(
      'spike',
      glow,
      d * 0.32 * Math.sin(a),
      d * 0.32 * Math.cos(a),
      0.11,
      0.097 * d,
      0.2 * d,
      0.04,
      0,
      0,
      -a,
      true,
    )
  }
  m.put('spike', glow, 0, 0, 0.12, 0.14 * d, 0.33 * d, 0.04, 0, 0, 0, true)
  m.halo(0, 0, 0.4, d * 1.8)
}

function cathedral(m: M) {
  const { wall, accent, roof, trim, glow } = m.p
  m.put('slab', wall, 0, -2, -5, 17, 20, 10)
  m.put('roof', roof, 0, 9, -5, 19, 2.8, 12)
  m.put('slab', accent, 0, 7.96, 0, 18, 0.55, 0.84)
  m.put('slab', trim, 0, 7.55, 0, 18, 0.12, 0.86)
  m.put('arch', roof, 0, 2.19, 0.1, 3.77, 4.61, 1)
  m.put('arch', glow, 0, 1.9, 0.12, 3.18, 4.11, 1, 0, 0, 0, true)
  m.put('arch', roof, 0, 1.74, 0.15, 2.81, 3.88, 1)
  rosette(m.local(0, 6, 0.61), 2.52)
  m.put('slab', trim, 0, 5.69, 0.79, 0.085, 0.93, 0.08)
  m.put('slab', glow, -0.13, 6.48, 0.81, 0.065, 1.24, 0.08, 0, 0, 0.26, true)
  for (const s of [-1, 1]) {
    tower(m.local(s * 7.32, 0, 0.21), -12, 10, 3.68, true)
    tower(m.local(s * 2.39, 0, 0.21), -5, 6.84, 1.52, true)
    m.put('arch', roof, s * 4.39, 4.01, 0.06, 1.89, 5.52, 1)
    for (const col of [-1, 0, 1]) {
      m.put('arch', glow, s * 4.39 + col * 0.49, 3.87, 0.1, 0.29, col ? 4.07 : 4.84, 1, 0, 0, 0, true)
    }
  }
}

function citadel(m: M, flooded: boolean) {
  const { roof, accent, wall, trim, glow } = m.p
  if (flooded) {
    // The drowned gate is hollow so the rising red moon is framed by the
    // broken rampart. The most distant silhouette is kept below this sightline.
    const gate = m.local(0, 0, -25)
    gate.put('hoop', roof, 0, 6, 0, 14, 14, 28)
    gate.put('hoop', trim, 0, 6, 0.63, 13.3, 13.3, 7)
    gate.put('rose', glow, 0, 6, 0.2, 12.6, 12.6, 1, 0, 0, 0, true)
    for (let i = 0; i < 32; i++) {
      const a = (turn * i) / 32
      const x = Math.sin(a)
      const y = Math.cos(a)
      gate.put('spike', wall, x * 7.3, 6 + y * 7.3, 0, 0.97, i % 4 ? 2.03 : 6.1, 1.77, 0, 0, -a)
      gate.put('spike', glow, x * 7.3, 6 + y * 7.3, 0.94, 0.24, i % 4 ? 0.68 : 3.2, 0.29, 0, 0, -a, true)
    }
    for (const side of [-1, 1]) {
      // Brass anchor chains sink into the water beneath each hand of the gate.
      for (let j = 0; j < 34; j++) {
        const u = j / 33
        const y = 5.86 - 6.55 * Math.pow(u, 0.68)
        const tilt = side * (0.19 + 0.69 * u)
        gate.put(
          'link',
          j % 2 ? trim : roof,
          side * (6.6 + 6.44 * u),
          y,
          0.81 + u * 5.8,
          0.42,
          0.61,
          0.66,
          0.32,
          j % 2 ? 0.33 : -0.58,
          tilt,
        )
      }
      const rampart = gate.local(12 * side, 0, 0)
      rampart.put('slab', wall, 0, 0.84, 0, 10.1, 7, 2.25)
      rampart.put('slab', accent, 0, 4.21, 0, 10.8, 0.34, 2.8)
      rampart.put('slab', trim, 0, 3.62, 0, 10.8, 0.17, 2.4)
      tower(rampart.local(side * 1.54, 0, -3), -12, 8.39, 4.26, true)
      for (let j = 0; j < 5; j++) {
        const stake = rampart.local(j * 2 - 4, 0, 1.2)
        stake.put('pillar', roof, 0, 4, 0, 0.64, 4.2, 0.64)
        stake.put('spike', trim, 0, 6.55, 0, 0.47, 1.62, 0.47)
        stake.put('spike', glow, 0, 2.09, 0.44, 0.38, 3.67, 0.36, 0, 0, 0, true)
      }
    }
  } else {
    cathedral(m.local(0, 0, -36, 0, 0.84))
  }
  for (let j = 0; j < 4; j++) {
    const a = (j * turn) / 4
    if (!flooded) bridge(m.radial(a, 10.92), j === 0 ? 25.2 : 16.9, 6.92, j === 0 ? 8 : 6)
    if (j > 0) {
      const side = m.radial(a, 27)
      side.put('slab', wall, 0, -1, -1, 22, 12, 3)
      side.put('arch', roof, 0, 1.98, 0.58, 5, 6, 1)
      side.put('slab', accent, 0, 5, 0, 23, 0.61, 2)
      for (const s of [-1, 1]) tower(side.local(s * 7, 0, 1), -8, 8, 3.49, true)
      rosette(side.local(0, 3, 0.74), 2.66)
    }
    for (const side of [-1, 1]) {
      const banner = m.radial(a + side * (flooded ? 0.42 : 0.33), 17.2)
      column(banner, 6.34)
      banner.put('spire', roof, 0, 7.29, 0, 2.07, 2.22, 2.07)
      banner.put('slab', trim, -side, 5.92, 0, 3.89, 0.095, 0.095)
      banner.put('slab', flooded ? 0x801336 : 0x361f52, -side * 1.8, 4, 0, 1.64, 3.87, 0.07)
      banner.put('spike', trim, -side * 1.8, 4, 0.05, 1.19, 2.82, 0.06)
      banner.put('spike', glow, -side * 1.8, 4, 0.08, 0.44, 1.82, 0.05, 0, 0, 0, true)
      if (!flooded) {
        tower(m.radial(a + side * 0.61, 24), -13, 6.34, 3.81, true)
      } else {
        const ruins = m.radial(a + side * 0.88, 20, 0, 1.2)
        column(ruins, 5.81)
        ruins.put('spike', glow, 0, 6.89, 0, 0.56, 1.68, 0.52, 0, 0, 0, true)
        ruins.halo(0, 6.84, 0.18, 4.6)
      }
    }
  }

  // Silhouettes below the main bridge, then a second layer above the haze.
  for (let i = 0; i < 62; i++) {
    const a = (i * turn) / 62
    const r = 33 + m.random() * 31
    if (Math.cos(a) > 0.957) continue
    const h = 0.3 + m.random() * (flooded ? 6.5 : 10)
    tower(m.radial(a, r), -16, h, 2 + m.random() * 3.4, false)
  }

  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) * turn) / 16
    if (Math.abs(Math.cos(2 * a)) > 0.89) continue
    const t = m.radial(a, 17.54)
    if (flooded) {
      column(t.local(0, -2, 0), 1.61 + m.random() * 3)
    } else {
      t.put('slab', wall, 0, -6, -3, 6, 10.98, 7)
      t.put('roof', roof, 0, 0.16, -3, 6.8, 1.84, 7.15)
      lamp(t.local(0, 0.93, -3))
    }
  }
}

function maple(m: M) {
  const trunk = 0x3b1c27
  m.put('pillar', trunk, 0, 2.09, 0, 0.65, 4.4, 0.65, 0, 0, -0.21)
  for (let i = 0; i < 7; i++) {
    const b = m.local(0.35, 2.7, 0, (i * turn) / 7)
    const h = 0.65 + 1.65 * b.random()
    b.put('pillar', trunk, 1.13, h * 0.55, 0, 0.24, Math.hypot(2.44, h), 0.24, 0, 0, -Math.atan2(2.44, h))
    const c = b.local(2.15, h, 0)
    const top = [0xffae19, 0xff731b, 0xcc2217, 0xfa400d][Math.floor(b.random() * 4)]
    c.put('leaf', tint(top, 0.44), 0, -0.38, 0, 3.25, 1.78, 2.62)
    c.put('leaf', top, 0, 0.12, 0, 3.05, 1.86, 2.83)
    for (let j = 0; j < 5; j++) {
      c.put(
        'stone',
        tint(top, 0.58 + 0.6 * c.random()),
        c.random() * 2 - 1,
        c.random(),
        c.random() * 2 - 1,
        1.1 + c.random(),
        0.9 + c.random(),
        1.45,
        0,
        c.random(),
        c.random() * 0.35,
      )
    }
  }
}

function pavilion(m: M, levels: number) {
  const { wall, accent, roof, trim, glow } = m.p
  for (let i = 0; i < levels; i++) {
    const level = m.local(0, i * 2.87, 0, 0, 1 - i * 0.095)
    level.put('slab', wall, 0, 1, 0, 5, 3.86, 5)
    level.put('roof', roof, 0, 2.84, 0, 8.6, 1.41, 8.6)
    level.put('slab', trim, 0, 2.05, 0, 8.72, 0.21, 8.72)
    for (let j = 0; j < 4; j++) {
      const front = level.local(0, 0, 0, (j * turn) / 4)
      front.put('slab', accent, 0, 1.74, 2.51, 6, 0.43, 0.47)
      for (const side of [-2, -1, 0, 1, 2]) {
        front.put('slab', accent, side, 1.01, 2.51, 0.22, 2.17, 0.23)
        if (side < 2) front.put('slab', glow, side + 0.5, 1.01, 2.53, 0.69, 1.18, 0.05, 0, 0, 0, true)
      }
      front.put('slab', roof, 3.56, 2.41, 3.56, 2.69, 0.41, 0.37, 0, -Math.PI / 4, 0.31)
    }
  }
  m.put('spire', roof, 0, levels * 2.87 + 0.98, 0, 4.26, 2.71, 4.26)
  m.put('spike', trim, 0, levels * 2.87 + 2, 0, 0.53, 3.22, 0.53)
}

function shrine(m: M, winter: boolean) {
  const { wall, accent, roof, trim, glow } = m.p
  for (let i = 0; i < 4; i++) {
    const gate = m.radial((i * turn) / 4, 17.4)
    bridge(m.radial((i * turn) / 4, 11), 18, 6.92, 5)
    for (const s of [-1, 1]) {
      gate.put('pillar', accent, s * 3.9, 2.6, 0, 0.76, 6.43, 0.76, 0, 0, s * 0.069)
      gate.put('pillar', roof, s * 4.04, 0.4, 0, 0.95, 0.97, 0.95)
      gate.put('pillar', trim, s * 3.77, 4.95, 0, 0.91, 0.22, 0.91)
      gate.put('slab', roof, s * 5.36, 6.15, 0, 3, 0.35, 1.24, 0, 0, s * 0.23)
      gate.put('slab', accent, s * 5.36, 5.95, 0, 2.8, 0.21, 1.11, 0, 0, s * 0.23)
      gate.put('spike', glow, s * 4.82, 4.81, 0, 0.31, 1.25, 0.31, 0, 0, 0, true)
      gate.halo(s * 4.82, 4.81, 0.12, 2.1)
    }
    gate.put('slab', accent, 0, 4.62, 0, 9.39, 0.31, 0.45)
    gate.put('slab', accent, 0, 5.61, 0, 8, 0.52, 0.91)
    gate.put('slab', roof, 0, 5.89, 0, 8, 0.42, 1.24)
    gate.put('slab', trim, 0, 5.06, 0, 1.02, 1.31, 0.61)
    gate.put('spike', glow, 0, 5.04, 0.35, 0.74, 1.07, 0.11, 0, 0, 0, true)
    const court = m.radial((i * turn) / 4, 30)
    court.put('slab', wall, 0, -3, 0, 13, 6, 9)
    if (!winter) {
      pavilion(court, 2)
      pavilion(court.local(12, 2, -3, 0.25, 1.31), 4)
      court.put('stone', roof, 12, -2, -3, 24, 15, 21)
    } else {
      const altar = court.local(0, 0, 1.3)
      for (let j = 0; j < 6; j++) altar.put('pillar', j % 2 ? roof : accent, 0, j * 0.3, 0, 9 - j, 0.3, 9 - j)
      altar.put('spike', glow, 0, 4.31, 0, 1.27, 4.66, 1.27, 0, 0, 0, true)
      altar.put('hoop', accent, 0, 4.31, 0, 5.52, 5.52, 9)
      altar.halo(0, 4.31, 0.58, 7.02)
      for (const side of [-1, 1]) {
        column(altar.local(side * 4, 0, 0), 6)
        altar.put('spike', glow, side * 4, 7.11, 0, 0.73, 2.15, 0.73, 0, 0, 0, true)
        const shrine = court.local(side * 12, 1, -4, side * 0.36, 1.4)
        pavilion(shrine, 3)
        shrine.put('stone', roof, 0, -3, 0, 12, 8, 17)
      }
    }
  }
  for (let i = 0; i < 32; i++) {
    const a = ((i + 0.5) * turn) / 32
    if (Math.abs(Math.cos(a * 2)) > 0.94) continue
    const bed = m.radial(a, 19.1 + m.random() * 2)
    bed.put('stone', roof, 0, -2.63, -2, 11, 6.02, 11)
    bed.put('stone', winter ? 0xebfaff : 0x796728, 0, -1.91, -2, 10.2, 4.98, 10.4)
    if (!winter) {
      // Beneath the main canopy, low trailing foliage fills the outer garden.
      for (let j = 0; j < 11; j++) {
        const c = [0x722439, 0xb13a1e, 0xd18e27, 0x8b621b][j % 4]
        bed.put(
          'leaf',
          c,
          bed.random() * 6 - 3,
          0.38 + bed.random() * 0.2,
          bed.random() * 5 - 4,
          2,
          1.2,
          1.71,
          0,
          j,
          0.13,
        )
      }
    }
    if (winter) {
      for (let j = 0; j < 7; j++) {
        const h = 2.36 + bed.random() * 8
        const x = (bed.random() - 0.5) * 5
        bed.put('spike', j % 2 ? 0x469dc4 : 0x9bd8f3, x, h * 0.24, -2, 1.89, h, 2.12, 0.13, 0.22, -x * 0.19)
        bed.put('spike', glow, x, h * 0.24, -1.07, 0.15, h * 0.69, 0.36, 0.13, 0.22, -x * 0.19, true)
        bed.halo(x, h * 0.24, -1.2, 3.8)
      }
    } else maple(bed.local(0, 0, -2, 0, 0.72 + bed.random() * 0.91))
  }
}

function throne(m: M) {
  const { roof, accent, wall, trim, glow } = m.p
  bridge(m.radial(0, 10.93), 12, 6, 5)
  const seat = m.local(0, 0, -23)
  seat.put('stone', wall, 0, -4, 0, 18, 9, 12)
  for (let i = 0; i < 7; i++) {
    seat.put('slab', i % 2 ? accent : roof, 0, i * 0.22, 0.5 - i * 0.16, 9 - i * 0.46, 0.29, 7 - i * 0.59)
  }
  seat.put('slab', wall, 0, 1.98, 0, 2.54, 1.11, 2.74)
  seat.put('slab', roof, 0, 3.05, -0.82, 2.64, 3.68, 0.69)
  seat.put('spike', trim, 0, 3.86, -0.33, 1.66, 3.7, 0.42)
  seat.put('spike', glow, 0, 3.86, -0.08, 0.45, 2.33, 0.18, 0, 0, 0, true)
  for (const s of [-1, 1]) {
    seat.put('pillar', trim, s * 1.25, 2.57, 0.95, 0.29, 1.41, 0.29)
    seat.put('spike', glow, s * 1.25, 3.69, 0.95, 0.53, 1.32, 0.53, 0, 0, 0, true)
    for (let i = 0; i < 7; i++) {
      const wing = seat.local(s * (2 + i * 0.66), 2.6, -1)
      wing.put('spike', i % 2 ? roof : wall, s * 1.1, i * 0.44, 0, 1.47, 6.7 + i * 0.99, 1.9, 0, 0, -s * 0.43)
      wing.put('spike', trim, s * 1.1, i * 0.44, 0.76, 0.43, 6.12 + i * 0.89, 0.52, 0, 0, -s * 0.43)
    }
  }
  for (let j = 1; j < 16; j++) {
    const r = 19 + m.random() * 8
    const a = (j * turn) / 16
    const isle = m.radial(a, r, -1.9 + m.random() * 4)
    isle.put('stone', wall, 0, -2.4, 0, 7, 5, 6.8)
    isle.put('spire', roof, 0, -4, 0, 5.72, 7.6, 5.41, Math.PI)
    column(isle, 3.8 + m.random() * 7)
    for (let k = 0; k < 9; k++) {
      const size = 0.23 + isle.random() ** 2 * 2.22
      isle.put(
        'stone',
        k % 2 ? accent : roof,
        isle.random() * 8 - 4,
        isle.random() * 14 - 5,
        -4,
        size,
        size * 1.3,
        size,
        0.75,
        k,
        0.53,
      )
    }
  }
}

export function architecture(m: M) {
  const { wall, roof, trim } = m.p
  m.put('body', wall, 0, -2.01, 0, 22.97, 4, 22.97)
  m.put('body', trim, 0, -0.18, 0, 23.08, 0.18, 23.08)
  m.put('body', roof, 0, -0.64, 0, 23.37, 0.58, 23.37)
  for (let i = 0; i < 16; i++) {
    const a = ((i + 0.5) * turn) / 16
    if (Math.abs(Math.cos(a * 2)) > 0.89) continue
    lamp(m.radial(a, 17.37, -0.09, 1.18))
    m.radial(a, 14.36).put('slab', wall, 0, -0.76, 0, 1.93, 1.43, 7.48)
  }
  if (m.index === 4) {
    for (let i = 0; i < 64; i++) {
      const afar = m.radial((turn * (i + 0.5)) / 64, 38 + m.random() * 20, -5 + m.random() * 10)
      const size = 1 + 4 * m.random()
      afar.put('stone', roof, 0, 0, 0, size, size * 0.73, size, 0.23, i, 0.34)
      afar.put('spire', wall, 0, -size * 0.78, 0, size * 0.86, size * 2, size, Math.PI)
      if (size > 3.4) {
        // Shards of the lower palace, carried upward by the eclipse.
        afar.put('pillar', roof, 0, size * 0.58, 0, size * 0.39, size * 0.92, size * 0.39)
        afar.put('spire', roof, 0, size * 1.31, 0, size * 0.48, size * 0.79, size * 0.48)
        afar.put('pillar', trim, 0, size * 0.95, 0, size * 0.48, 0.21, size * 0.48)
      }
    }
  }
  if (m.index !== 4) {
    for (let j = 0; j < 48; j++) {
      const a = (j * turn) / 48
      const h = Math.cos(a) > 0.93 ? 12 : 15 + m.random() * 31
      m.radial(a, 62 + m.random() * 21).put('stone', roof, 0, -5, 0, 29, h, 26, 0.19, 0.26, m.random() * 0.69)
    }
  }
  if (m.index === 0 || m.index === 3) citadel(m, m.index === 3)
  else if (m.index === 4) throne(m)
  else shrine(m, m.index === 2)
}
