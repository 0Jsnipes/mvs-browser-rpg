import { Color } from 'three'

// The first three colors are the sky's zenith, skyline and atmospheric haze.
// Ground and trim are canvas sRGB values. The rest are linearized on import.
export const realms = [
  {
    sky: [0x090635, 0x294ca1, 0x6965ab],
    sun: 0xffffed,
    moon: [0.0, 0.193, 0.093],
    key: 0xc5dcff,
    fill: 0xdac3ff,
    wall: 0x3a3854,
    accent: 0x727083,
    roof: 0x203057,
    trim: 0xd9b164,
    paving: '#686884',
    ink: '#ffdc95',
    glow: 0xffbe62,
    rim: 0xffce79,
  },
  {
    sky: [0x483260, 0xfb815d, 0xffc498],
    sun: 0xfff3cb,
    moon: [-0.117, 0.152, 0.087],
    key: 0xffd693,
    fill: 0xffebe2,
    wall: 0xd7b686,
    accent: 0xa94323,
    roof: 0x342532,
    trim: 0xffc964,
    paving: '#ab907f',
    ink: '#ffe599',
    glow: 0xffbf48,
    rim: 0xffe58e,
  },
  {
    sky: [0x051130, 0x125589, 0x67a1d4],
    sun: 0xdeffff,
    moon: [0, 0.186, 0.066],
    key: 0xc6edff,
    fill: 0xcde4ff,
    wall: 0x6283a8,
    accent: 0xb9e0f5,
    roof: 0x1f3454,
    trim: 0xa7eefc,
    paving: '#6e9fbb',
    ink: '#e1ffff',
    glow: 0x69dcff,
    rim: 0x51edff,
  },
  {
    sky: [0x1c0a33, 0xab2642, 0xd93641],
    sun: 0xffab69,
    moon: [0, 0.117, 0.127],
    key: 0xffc09c,
    fill: 0xdfbdde,
    wall: 0x2a1836,
    accent: 0x654755,
    roof: 0x230f21,
    trim: 0xda9460,
    paving: '#634450',
    ink: '#ffb49a',
    glow: 0xff3217,
    rim: 0xff4c32,
  },
  {
    sky: [0x09081e, 0x521e5b, 0xf76555],
    sun: 0xffb644,
    moon: [0, 0.138, 0.119],
    key: 0xfed1c2,
    fill: 0xded4ff,
    wall: 0x2b1a41,
    accent: 0x714362,
    roof: 0x180b22,
    trim: 0xffbc49,
    paving: '#514360',
    ink: '#ffc259',
    glow: 0xff8365,
    rim: 0xffb941,
  },
]
export function tint(color: number, multiplier: number) {
  return new Color(color).multiplyScalar(multiplier).getHex()
}
export function seedRandom(index: number) {
  let seed = 91642 + index
  return () => {
    seed = (1664525 * seed + 1013904223) >>> 0
    return seed / 4294967296
  }
}
