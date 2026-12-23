import * as T from 'three'
import { realms, seedRandom } from './palettes'

const turn = Math.PI * 2
const radius = 11.5

/** Paint a single atlas in world units. The joints, bevels and stone grain then
 * cost one filtered texture lookup per pixel, even on a low-end mobile GPU. */
function courtTexture(index: number) {
  const p = realms[index]
  const random = seedRandom(18 + index)
  const surface = document.createElement('canvas')
  surface.width = surface.height = 2048
  const ctx = surface.getContext('2d')!
  const px = surface.width / (2 * radius)
  ctx.translate(surface.width / 2, surface.height / 2)
  ctx.scale(px, px)
  ctx.fillStyle = '#1c1527'
  ctx.fillRect(-radius, -radius, radius * 2, radius * 2)

  // Broad rings of wedge-shaped stone. Each tile catches a small highlight
  // on one lip and has a slightly different mineral color.
  const rings = [0, 1.1, 2, 3.1, 4.18, 5.13, 6.15, 7.28, 8.25, 9.41, 10.37, 11.54]
  for (let i = 1; i < rings.length; i++) {
    const from = rings[i - 1]
    const to = rings[i]
    const count = 4 * Math.ceil(to * 1.07)
    for (let n = 0; n < count; n++) {
      const a = ((n + 0.5 * (i % 2)) * turn) / count
      const b = a + turn / count
      ctx.beginPath()
      ctx.arc(0, 0, to, a, b)
      ctx.arc(0, 0, from, b, a, true)
      ctx.closePath()
      ctx.fillStyle = p.paving
      ctx.fill()
      ctx.fillStyle = `rgba(3,2,17,${random() * 0.24 + 0.05})`
      ctx.fill()
      ctx.strokeStyle = '#fff9de38'
      ctx.lineWidth = 0.064
      ctx.stroke()
      ctx.strokeStyle = '#201830b8'
      ctx.lineWidth = 0.029
      ctx.stroke()
      ctx.strokeStyle = '#100d1a9a'
      ctx.lineWidth = 0.012
      ctx.stroke()
    }
  }

  // Mineral inclusions at three scales.
  const grain = document.createElement('canvas')
  grain.width = grain.height = 256
  const painter = grain.getContext('2d')!
  const pixels = painter.createImageData(256, 256)
  const data = pixels.data
  for (let i = 0; i < data.length; i += 4) {
    data[i] = data[i + 1] = data[i + 2] = random() * 255
    data[i + 3] = 255
  }
  painter.putImageData(pixels, 0, 0)
  ctx.globalCompositeOperation = 'overlay'
  for (const [n, opacity] of [
    [1, 0.09],
    [4, 0.11],
    [8, 0.15],
  ]) {
    ctx.globalAlpha = opacity
    const step = (2 * radius) / n
    for (let x = 0; x < n; x++)
      for (let y = 0; y < n; y++) {
        ctx.drawImage(grain, -radius + step * x, -radius + step * y, step, step)
      }
  }
  ctx.globalAlpha = 1
  ctx.globalCompositeOperation = 'source-over'

  const vignette = ctx.createRadialGradient(0, 0, 0, 0, 0, radius)
  vignette.addColorStop(0, '#ffffff13')
  vignette.addColorStop(0.67, '#713e9f00')
  vignette.addColorStop(1, '#130e23ac')
  ctx.fillStyle = vignette
  ctx.fillRect(-radius, -radius, 2 * radius, 2 * radius)

  function circle(r: number, width: number, color: string) {
    ctx.beginPath()
    ctx.arc(0, 0, r, 0, turn)
    ctx.strokeStyle = color
    ctx.lineWidth = width
    ctx.stroke()
  }
  function inlay(r: number, width: number) {
    circle(r, width + 0.032, '#1f1127b0')
    circle(r, width, p.ink + '84')
  }
  function diamond(r: number, width: number, height: number, fill: string) {
    ctx.beginPath()
    ctx.moveTo(r - height, 0)
    ctx.lineTo(r, width)
    ctx.lineTo(r + height, 0)
    ctx.lineTo(r, -width)
    ctx.closePath()
    ctx.fillStyle = fill
    ctx.fill()
    ctx.strokeStyle = p.ink + 'b5'
    ctx.lineWidth = 0.024
    ctx.stroke()
  }
  inlay(1.1, 0.04)
  inlay(3.04, 0.035)
  inlay(3.19, 0.045)
  inlay(7.28, 0.041)
  inlay(9.36, 0.048)
  inlay(9.49, 0.084)
  inlay(10.37, 0.04)
  inlay(10.84, 0.094)
  circle(9.94, 0.71, '#0b092899')
  for (let i = 0; i < 16; i++) {
    diamond(1.52, 0.178, i % 2 ? 0.94 : 1.41, '#261b31bc')
    if (i % 2 === 0) {
      diamond(1.52, 0.08, 0.74, p.ink + 'ca')
      diamond(7.28, 0.27, 0.88, '#211731')
      diamond(7.28, 0.109, 0.35, p.ink)
      diamond(9.94, 0.31, 0.48, '#20132b')
    }
    ctx.rotate(turn / 16)
  }
  for (let i = 0; i < 128; i++) {
    if (i % 16 > 0) {
      diamond(9.94, i % 4 ? 0.044 : 0.079, i % 4 ? 0.12 : 0.244, p.ink + (i % 4 ? '73' : 'ba'))
    }
    ctx.rotate(turn / 128)
  }
  circle(0.42, 0.8, '#281935')
  inlay(0.84, 0.047)
  circle(0.36, 0.12, p.ink)
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = p.ink + 'a3'
    ctx.fillRect(0.37, -0.02, 0.29, 0.04)
    ctx.rotate(turn / 8)
  }

  // Echo each setting in the paving: dry maple leaves, ice needles and
  // mineral fractures are baked into the atlas rather than drawn every frame.
  for (let i = 0; i < (index === 1 ? 280 : 56); i++) {
    ctx.save()
    ctx.rotate(random() * turn)
    ctx.translate(10.91 - 9.4 * random() ** 2.7, 0)
    ctx.rotate(random() * turn)
    if (index === 1) {
      const w = 0.036 + random() * 0.088
      ctx.fillStyle = random() > 0.42 ? '#c64c26d8' : '#f1a128bd'
      ctx.beginPath()
      for (let j = 0; j < 10; j++) {
        const r = j % 2 ? w * 0.36 : w
        ctx.lineTo(r * Math.cos((j * turn) / 10), r * Math.sin((j * turn) / 10))
      }
      ctx.closePath()
      ctx.fill()
      ctx.strokeStyle = '#5f2737'
      ctx.lineWidth = 0.012
      ctx.stroke()
    } else {
      ctx.beginPath()
      ctx.moveTo(0, 0)
      for (let n = 1; n < 7; n++) ctx.lineTo(n * 0.14, 0.24 * random() - 0.12)
      ctx.strokeStyle = ['#1008295e', '', '#aeeaffb3', '#cc463096', '#d6822f87'][index]
      ctx.lineWidth = 0.011 + 0.011 * random()
      ctx.stroke()
    }
    ctx.restore()
  }

  const texture = new T.CanvasTexture(surface)
  texture.anisotropy = 8
  texture.colorSpace = T.SRGBColorSpace
  return texture
}

export function buildCourt(root: T.Group, index: number) {
  const p = realms[index]
  const tiles = courtTexture(index)
  const floor = new T.Mesh(
    new T.CircleGeometry(radius, 160),
    new T.MeshStandardMaterial({
      roughness: index === 3 ? 0.35 : 0.69,
      metalness: 0.12,
      map: tiles,
    }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  root.add(floor)

  const clock = { value: 0 }
  const seal = new T.Mesh(
    new T.RingGeometry(9.36, 11.45, 160),
    new T.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: T.AdditiveBlending,
      uniforms: { tint: { value: new T.Color(p.rim) }, clock },
      vertexShader: `
        varying vec2 pos;
        void main(){
          pos=position.xy;
          gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.);
        }
      `,
      fragmentShader: `
        uniform float clock;
        uniform vec3 tint;
        varying vec2 pos;
        void main() {
          float r = length(pos);
          float a = atan(pos.y,pos.x);
          float head = .5+.5*sin(a*8.+clock*.72);
          float line = exp(-abs(r-10.97)*16.)+exp(-abs(r-10.97)*3.7)*.42;
          float dash = smoothstep(.6,.92,sin(a*128.))*smoothstep(.0,.05,.1-abs(r-9.94));
          float wave = .5+.5*sin(a*4.+clock*1.2);
          gl_FragColor = vec4(tint, (.74+.61*head)*line + pow(wave,9.)*.86*dash);
          #include <colorspace_fragment>
        }
      `,
    }),
  )
  seal.rotation.x = -Math.PI / 2
  seal.position.y = 0.012
  root.add(seal)
  return {
    update(t: number) {
      clock.value = t
    },
    dispose() {
      tiles.dispose()
    },
  }
}
