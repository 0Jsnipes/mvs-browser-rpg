import { mkdir, writeFile } from 'node:fs/promises'
import { dirname, resolve } from 'node:path'
import { BoxGeometry, CylinderGeometry, Group, Mesh, MeshStandardMaterial, Scene, SphereGeometry, TorusGeometry } from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js'

// GLTFExporter uses FileReader only when it packages the final binary. Node has
// Blob but no FileReader, so this small shim keeps the asset pipeline dependency-free.
globalThis.FileReader = class {
  result = null
  onloadend = null

  async readAsArrayBuffer(blob) {
    this.result = await blob.arrayBuffer()
    this.onloadend?.()
  }
}

const material = (color, options = {}) => new MeshStandardMaterial({ color, roughness: 0.84, ...options })
const geometries = new Map()
const geometry = (key, create) => {
  if (!geometries.has(key)) geometries.set(key, create())
  return geometries.get(key)
}
const mats = {
  skin: material('#c58d6d'),
  skinLight: material('#d19b78'),
  dark: material('#292d31'),
  boot: material('#3b3531'),
  bootTrim: material('#6b5a4d'),
  trouser: material('#353d3c'),
  trouserHighlight: material('#4b5550'),
  shirt: material('#b6b0a2'),
  teal: material('#4d7068'),
  tealDark: material('#344b48'),
  tealLight: material('#759087'),
  olive: material('#56634c'),
  oliveDark: material('#3d493a'),
  oliveLight: material('#76806a'),
  maroon: material('#603e47'),
  maroonDark: material('#3d3039'),
  maroonLight: material('#8c6265'),
  gold: material('#c5a66c', { metalness: 0.32, roughness: 0.58 }),
  goldDark: material('#887046', { metalness: 0.24, roughness: 0.66 }),
  hair: material('#29282b'),
  hairGray: material('#77736d'),
  eye: material('#292523', { roughness: 0.5 }),
  eyeWhite: material('#ede6d7', { roughness: 0.55 }),
  red: material('#a74e49'),
  wood: material('#795538'),
  woodLight: material('#a37b51'),
  straw: material('#b89560'),
  strawLight: material('#d3b276'),
  target: material('#c35c45'),
  cadetBlue: material('#627c80'),
  cadetDark: material('#3d5358'),
  cadetLight: material('#91a7a3'),
  bloodRed: material('#6e303b'),
  bloodDark: material('#402934'),
  bloodLight: material('#a45b62'),
  scale: material('#596e4d'),
  scaleDark: material('#354a3b'),
  scaleLight: material('#8d9b60'),
  claw: material('#c1b69a'),
  amber: material('#e3b554', { emissive: '#593212', emissiveIntensity: 0.38, roughness: 0.45 }),
}

function add(parent, name, geometry, mat, position, scale = [1, 1, 1], rotation = [0, 0, 0]) {
  const mesh = new Mesh(geometry, mat)
  mesh.name = name.replace(/[^a-zA-Z0-9_]/g, '')
  mesh.position.set(...position)
  mesh.scale.set(...scale)
  mesh.rotation.set(...rotation)
  mesh.castShadow = true
  mesh.receiveShadow = true
  parent.add(mesh)
  return mesh
}

function box(parent, name, size, mat, position, rotation) {
  const key = `box:${size.join(',')}`
  return add(parent, name, geometry(key, () => new BoxGeometry(...size)), mat, position, [1, 1, 1], rotation)
}

function roundedBox(parent, name, size, mat, position, rotation, radius = 0.045) {
  const key = `rounded-box:${size.join(',')}:${radius}`
  return add(parent, name, geometry(key, () => new RoundedBoxGeometry(...size, 1, radius)), mat, position, [1, 1, 1], rotation)
}

function sphere(parent, name, mat, position, scale, segments = 10) {
  const key = `sphere:${segments}`
  return add(parent, name, geometry(key, () => new SphereGeometry(1, segments, Math.max(6, segments - 2))), mat, position, scale)
}

function cylinder(parent, name, top, bottom, height, mat, position, radialSegments = 8, rotation) {
  const radius = Math.max(top, bottom)
  const normalizedTop = top / radius
  const normalizedBottom = bottom / radius
  const key = `cylinder:${normalizedTop}:${normalizedBottom}:${radialSegments}`
  return add(parent, name, geometry(key, () => new CylinderGeometry(normalizedTop, normalizedBottom, 1, radialSegments, 1)), mat, position, [radius, height, radius], rotation)
}

function makeHuman(name, palette) {
  const root = new Group()
  root.name = `model_${name}`

  // Feet, tapered legs and a compact belt make the silhouette read clearly at game distance.
  for (const side of [-1, 1]) {
    const pivot = new Group()
    pivot.name = side < 0 ? 'leg_L' : 'leg_R'
    pivot.position.set(side * 0.14, 0.76, 0)
    root.add(pivot)
    roundedBox(pivot, `${name}.boot.${side}`, [0.22, 0.16, 0.34], mats.boot, [0, -0.66, -0.035])
    roundedBox(pivot, `${name}.boot.toe.${side}`, [0.19, 0.075, 0.16], mats.bootTrim, [0, -0.64, -0.15], undefined, 0.028)
    cylinder(pivot, `${name}.leg.${side}`, 0.12, 0.145, 0.58, palette.trouser, [0, -0.28, 0.015], 8, [0, 0, side * -0.025])
    roundedBox(pivot, `${name}.knee.${side}`, [0.19, 0.12, 0.21], palette.trouserHighlight, [0, -0.28, -0.025], undefined, 0.035)
    roundedBox(pivot, `${name}.cuff.${side}`, [0.205, 0.055, 0.21], mats.dark, [0, -0.55, 0.008], undefined, 0.025)
  }
  roundedBox(root, `${name}.hips`, [0.45, 0.24, 0.31], palette.trouser, [0, 0.78, 0])
  roundedBox(root, `${name}.belt`, [0.49, 0.09, 0.34], palette.belt, [0, 0.82, -0.008], undefined, 0.025)
  roundedBox(root, `${name}.buckle`, [0.11, 0.09, 0.035], mats.gold, [0, 0.82, -0.185], undefined, 0.015)
  roundedBox(root, `${name}.jacket`, [palette.width, 0.6, 0.34], palette.coat, [0, 1.16, 0], undefined, 0.085)
  roundedBox(root, `${name}.jacket.hem`, [palette.width + 0.035, 0.11, 0.36], palette.coatDark, [0, 0.87, 0], undefined, 0.035)
  roundedBox(root, `${name}.shirt`, [0.21, 0.51, 0.035], mats.shirt, [0, 1.18, -0.184], undefined, 0.012)
  roundedBox(root, `${name}.collar.L`, [0.14, 0.12, 0.07], palette.coatLight, [-0.09, 1.48, -0.17], [0, 0, -0.34], 0.02)
  roundedBox(root, `${name}.collar.R`, [0.14, 0.12, 0.07], palette.coatLight, [0.09, 1.48, -0.17], [0, 0, 0.34], 0.02)
  roundedBox(root, `${name}.lapel`, [0.055, 0.38, 0.035], palette.coatLight, [0.025, 1.2, -0.21], [0, 0, -0.07], 0.015)
  roundedBox(root, `${name}.pocket.L`, [0.13, 0.14, 0.055], palette.coatDark, [-0.135, 1.22, -0.2], undefined, 0.025)
  roundedBox(root, `${name}.pocket.R`, [0.13, 0.14, 0.055], palette.coatDark, [0.135, 1.22, -0.2], undefined, 0.025)
  roundedBox(root, `${name}.pocket.flap.L`, [0.14, 0.045, 0.06], palette.coatLight, [-0.135, 1.31, -0.205], undefined, 0.018)
  roundedBox(root, `${name}.pocket.flap.R`, [0.14, 0.045, 0.06], palette.coatLight, [0.135, 1.31, -0.205], undefined, 0.018)
  for (const y of [1.0, 1.12, 1.24, 1.36]) {
    sphere(root, `${name}.button.${y}`, mats.goldDark, [0, y, -0.218], [0.018, 0.018, 0.012], 8)
  }

  // Shoulder pivots are real transform groups in the GLB so the existing combat
  // controller can swing the arms without touching the collider or damage rules.
  for (const side of [-1, 1]) {
    const pivot = new Group()
    pivot.name = side < 0 ? 'arm_L' : 'arm_R'
    pivot.position.set(side * (palette.width / 2 + 0.04), 1.4, 0)
    root.add(pivot)
    sphere(pivot, `${name}.shoulder.${side}`, palette.coatLight, [0, -0.015, 0], [0.145, 0.14, 0.17], 8)
    cylinder(pivot, `${name}.sleeve.${side}`, 0.105, 0.145, 0.38, palette.coat, [0, -0.23, 0], 8, [0, 0, side * -0.09])
    roundedBox(pivot, `${name}.sleeveBand.${side}`, [0.23, 0.07, 0.22], palette.coatDark, [0, -0.39, 0], undefined, 0.03)
    cylinder(pivot, `${name}.forearm.${side}`, 0.095, 0.11, 0.29, palette.coat, [0, -0.54, 0], 8, [0, 0, side * -0.04])
    roundedBox(pivot, `${name}.glove.${side}`, [0.17, 0.13, 0.17], mats.boot, [0, -0.75, -0.01], undefined, 0.04)
    sphere(pivot, `${name}.hand.${side}`, mats.skin, [0, -0.77, -0.07], [0.075, 0.08, 0.08], 8)
  }

  cylinder(root, `${name}.neck`, 0.09, 0.1, 0.15, mats.skin, [0, 1.52, 0])
  sphere(root, `${name}.head`, mats.skin, [0, 1.72, 0], [0.2, 0.245, 0.185], 12)
  sphere(root, `${name}.ear.L`, mats.skin, [-0.195, 1.72, -0.005], [0.045, 0.065, 0.055], 8)
  sphere(root, `${name}.ear.R`, mats.skin, [0.195, 1.72, -0.005], [0.045, 0.065, 0.055], 8)
  for (const side of [-1, 1]) {
    sphere(root, `${name}.eye.white.${side}`, mats.eyeWhite, [side * 0.071, 1.745, -0.165], [0.032, 0.022, 0.014], 8)
    sphere(root, `${name}.eye.${side}`, mats.eye, [side * 0.071, 1.744, -0.179], [0.014, 0.017, 0.008], 8)
    box(root, `${name}.brow.${side}`, [0.065, 0.018, 0.025], palette.hair, [side * 0.071, 1.788, -0.16], [0, 0, side * 0.1])
  }
  sphere(root, `${name}.nose`, mats.skinLight, [0, 1.69, -0.188], [0.035, 0.045, 0.035], 8)
  box(root, `${name}.mouth`, [0.065, 0.012, 0.018], palette.hair, [0, 1.62, -0.178])
  sphere(root, `${name}.hair.cap`, palette.hair, [0, 1.87, 0.012], [0.213, 0.115, 0.2], 10)
  box(root, `${name}.hair.fringe`, [0.32, 0.06, 0.09], palette.hair, [0, 1.81, -0.14])
  sphere(root, `${name}.hair.side.L`, palette.hair, [-0.175, 1.79, 0.01], [0.065, 0.12, 0.12], 8)
  sphere(root, `${name}.hair.side.R`, palette.hair, [0.175, 1.79, 0.01], [0.065, 0.12, 0.12], 8)

  if (palette.badge) {
    cylinder(root, `${name}.badge`, 0.055, 0.055, 0.025, palette.badge, [-0.15, 1.39, -0.21], 8, [Math.PI / 2, 0, 0])
    box(root, `${name}.shoulderTab.L`, [0.19, 0.05, 0.17], palette.coatLight, [-palette.width / 2 - 0.02, 1.41, 0])
    box(root, `${name}.shoulderTab.R`, [0.19, 0.05, 0.17], palette.coatLight, [palette.width / 2 + 0.02, 1.41, 0])
  }
  if (palette.cap) {
    cylinder(root, `${name}.cap.crown`, 0.18, 0.2, 0.14, palette.coatDark, [0, 1.94, 0.005], 10)
    cylinder(root, `${name}.cap.brim`, 0.22, 0.22, 0.035, palette.coatLight, [0, 1.89, -0.025], 10)
    box(root, `${name}.cap.badge`, [0.075, 0.065, 0.025], mats.gold, [0, 1.94, -0.193])
  }
  if (palette.sash) {
    box(root, `${name}.sash`, [0.075, 0.56, 0.04], palette.coatLight, [0.13, 1.17, -0.218], [0, 0, -0.38])
    const medal = new Mesh(new TorusGeometry(0.07, 0.018, 6, 12), mats.gold)
    medal.name = `${name}.medal`
    medal.position.set(-0.12, 1.38, -0.22)
    root.add(medal)
  }
  return root
}

const quinn = makeHuman('quinn', {
  width: 0.48,
  trouser: mats.trouser,
  trouserHighlight: mats.trouserHighlight,
  belt: mats.bootTrim,
  coat: mats.teal,
  coatDark: mats.tealDark,
  coatLight: mats.tealLight,
  hair: mats.hair,
  badge: mats.red,
})
const griff = makeHuman('griff', {
  width: 0.58,
  trouser: mats.oliveDark,
  trouserHighlight: mats.olive,
  belt: mats.boot,
  coat: mats.olive,
  coatDark: mats.oliveDark,
  coatLight: mats.oliveLight,
  hair: mats.hairGray,
  badge: mats.gold,
})
griff.scale.set(1.06, 1.06, 1.06)
const instructor = makeHuman('instructor', {
  width: 0.56,
  trouser: mats.maroonDark,
  trouserHighlight: mats.maroon,
  belt: mats.boot,
  coat: mats.maroon,
  coatDark: mats.maroonDark,
  coatLight: mats.maroonLight,
  hair: mats.hair,
  badge: mats.gold,
  cap: true,
  sash: true,
})

const cadet = makeHuman('cadet', {
  width: 0.51,
  trouser: mats.trouser,
  trouserHighlight: mats.trouserHighlight,
  belt: mats.boot,
  coat: mats.cadetBlue,
  coatDark: mats.cadetDark,
  coatLight: mats.cadetLight,
  hair: mats.hair,
  badge: mats.gold,
})
cadet.getObjectByName('cadetjacket').name = 'combatant_torso'

const vampire = makeHuman('vampire', {
  width: 0.55,
  trouser: mats.maroonDark,
  trouserHighlight: mats.maroon,
  belt: mats.goldDark,
  coat: mats.bloodRed,
  coatDark: mats.bloodDark,
  coatLight: mats.bloodLight,
  hair: mats.hair,
  badge: mats.gold,
  sash: true,
})
vampire.getObjectByName('vampirejacket').name = 'combatant_torso'

function makeDalki() {
  const root = new Group()
  root.name = 'model_dalki'
  root.scale.set(0.78, 0.78, 0.78)

  for (const side of [-1, 1]) {
    box(root, `dalki.boot.${side}`, [0.3, 0.2, 0.46], mats.scaleDark, [side * 0.19, 0.11, -0.035])
    cylinder(root, `dalki.shin.${side}`, 0.17, 0.21, 0.68, mats.scale, [side * 0.19, 0.53, 0.02], 7, [0, 0, side * -0.04])
    box(root, `dalki.knee.${side}`, [0.31, 0.24, 0.32], mats.scaleLight, [side * 0.19, 0.58, -0.08])
    box(root, `dalki.thigh.${side}`, [0.34, 0.5, 0.37], mats.scaleDark, [side * 0.19, 0.92, 0.005])
  }
  box(root, 'dalki.hips', [0.72, 0.36, 0.48], mats.scaleDark, [0, 1.18, 0])
  box(root, 'dalki.belt', [0.76, 0.13, 0.51], mats.scale, [0, 1.19, -0.01])
  box(root, 'dalki_torso', [0.9, 0.78, 0.53], mats.scale, [0, 1.76, 0])
  box(root, 'dalki.underplate', [0.62, 0.52, 0.11], mats.scaleDark, [0, 1.72, -0.295])
  for (const side of [-1, 1]) {
    box(root, `dalki.pectoral.${side}`, [0.43, 0.31, 0.12], mats.scaleLight, [side * 0.22, 1.92, -0.305], [0, 0, side * -0.08])
    for (let row = 0; row < 3; row += 1) {
      sphere(root, `dalki.scale.${side}.${row}`, row % 2 ? mats.scaleLight : mats.scaleDark,
        [side * (0.14 + row * 0.12), 1.64 - row * 0.14, -0.365], [0.08, 0.07, 0.035], 6)
    }
  }

  // Low-count dorsal plates give the enemy a recognizable profile without a dense mesh.
  for (let index = 0; index < 6; index += 1) {
    const y = 1.36 + index * 0.19
    cylinder(root, `dalki.dorsal.${index}`, 0, 0.19 - index * 0.012, 0.42 - index * 0.02,
      index % 2 ? mats.scaleLight : mats.scaleDark, [0, y, 0.34], 5, [0.55, 0, 0])
  }
  for (const side of [-1, 1]) {
    const pivot = new Group()
    pivot.name = side < 0 ? 'arm_L' : 'arm_R'
    pivot.position.set(side * 0.52, 2.04, 0)
    root.add(pivot)
    sphere(pivot, `dalki.shoulder.${side}`, mats.scaleLight, [0, 0, 0], [0.29, 0.3, 0.31], 7)
    cylinder(pivot, `dalki.upperArm.${side}`, 0.19, 0.23, 0.55, mats.scale, [0, -0.31, 0], 7, [0, 0, side * -0.08])
    box(pivot, `dalki.elbow.${side}`, [0.28, 0.25, 0.28], mats.scaleDark, [0, -0.57, -0.005])
    cylinder(pivot, `dalki.forearm.${side}`, 0.14, 0.2, 0.45, mats.scaleLight, [0, -0.83, -0.015], 7, [0, 0, side * -0.05])
    sphere(pivot, `dalki.palm.${side}`, mats.scaleDark, [0, -1.1, -0.035], [0.19, 0.16, 0.13], 7)
    for (let finger = 0; finger < 3; finger += 1) {
      cylinder(pivot, `dalki.claw.${side}.${finger}`, 0, 0.07, 0.25, mats.claw,
        [(finger - 1) * 0.105, -1.29, -0.12], 5, [-0.36, 0, (finger - 1) * 0.18])
    }
    cylinder(pivot, `dalki.thumb.${side}`, 0, 0.06, 0.2, mats.claw,
      [side * -0.2, -1.14, -0.1], 5, [0, 0, side * -0.62])
    cylinder(root, `dalki.shoulderSpike.${side}`, 0, 0.16, 0.44, mats.scaleLight,
      [side * 0.5, 2.32, 0.1], 5, [0.25, 0, side * 0.42])
  }
  cylinder(root, 'dalki.neck', 0.18, 0.22, 0.28, mats.scaleDark, [0, 2.28, 0.015], 7)
  sphere(root, 'dalki.head', mats.scale, [0, 2.55, -0.015], [0.32, 0.38, 0.29], 8)
  box(root, 'dalki.brow', [0.53, 0.12, 0.2], mats.scaleDark, [0, 2.66, -0.25])
  box(root, 'dalki.snout', [0.35, 0.2, 0.37], mats.scaleLight, [0, 2.43, -0.27])
  box(root, 'dalki.jaw', [0.39, 0.12, 0.29], mats.scaleDark, [0, 2.31, -0.21])
  for (const side of [-1, 1]) {
    sphere(root, `dalki.eye.${side}`, mats.amber, [side * 0.16, 2.62, -0.267], [0.061, 0.039, 0.024], 8)
    cylinder(root, `dalki.templeSpike.${side}`, 0, 0.1, 0.28, mats.scaleDark,
      [side * 0.23, 2.85, 0.02], 5, [0.15, 0, side * -0.25])
  }
  for (let index = 0; index < 5; index += 1) {
    const t = index / 4
    sphere(root, `dalki.tail.${index}`, index % 2 ? mats.scale : mats.scaleDark,
      [0, 0.72 - t * 0.37, 0.42 + t * 0.68], [0.18 - t * 0.1, 0.18 - t * 0.1, 0.22], 7)
  }
  return root
}

function makeDummy() {
  const root = new Group()
  root.name = 'model_dummy'
  cylinder(root, 'dummy.base', 0.34, 0.4, 0.18, mats.dark, [0, 0.09, 0], 8)
  cylinder(root, 'dummy.post', 0.13, 0.16, 0.53, mats.wood, [0, 0.41, 0], 8)
  box(root, 'dummy_chest', [0.67, 0.72, 0.39], mats.woodLight, [0, 0.95, 0])
  box(root, 'dummy.chest.pad', [0.56, 0.58, 0.045], mats.straw, [0, 0.95, -0.218])
  box(root, 'dummy.wrap.vertical', [0.11, 0.72, 0.06], mats.strawLight, [0, 0.95, -0.25])
  box(root, 'dummy.wrap.horizontal', [0.67, 0.095, 0.06], mats.strawLight, [0, 0.95, -0.252])
  for (const side of [-1, 1]) {
    cylinder(root, `dummy.arm.${side}`, 0.1, 0.13, 0.72, mats.wood, [side * 0.48, 0.96, 0], 7, [0, 0, side * -0.2])
    sphere(root, `dummy.hand.${side}`, mats.straw, [side * 0.58, 0.62, 0], [0.15, 0.12, 0.14], 8)
    box(root, `dummy.leg.${side}`, [0.17, 0.53, 0.2], mats.wood, [side * 0.16, 0.34, 0])
  }
  sphere(root, 'dummy.head', mats.straw, [0, 1.53, 0], [0.29, 0.29, 0.24], 8)
  cylinder(root, 'dummy.target.outer', 0.17, 0.17, 0.035, mats.eyeWhite, [0, 1.55, -0.235], 12, [Math.PI / 2, 0, 0])
  cylinder(root, 'dummy.target.ring', 0.115, 0.115, 0.04, mats.target, [0, 1.55, -0.26], 12, [Math.PI / 2, 0, 0])
  cylinder(root, 'dummy.target.center', 0.06, 0.06, 0.045, mats.eyeWhite, [0, 1.55, -0.29], 12, [Math.PI / 2, 0, 0])
  return root
}

const scene = new Scene()
scene.name = 'MVS Character Pack'
scene.add(quinn, griff, instructor, cadet, vampire, makeDummy(), makeDalki())

const glb = await new GLTFExporter().parseAsync(scene, { binary: true, trs: true, onlyVisible: true })
const destination = resolve('public/assets/characters.glb')
await mkdir(dirname(destination), { recursive: true })
await writeFile(destination, Buffer.from(glb))
console.log(`Wrote ${destination} (${(glb.byteLength / 1024).toFixed(1)} KiB)`)
