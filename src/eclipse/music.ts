import type { FX } from './battle'

// Small original score. Schedule in audio time so the beat survives a slow draw.
let audio: AudioContext | undefined,
  bus: GainNode,
  beat = 0,
  next = 0
let theme: 'menu' | 'fight' | 'dawn' = 'menu'
let muted = false
try {
  muted = localStorage.getItem('eclipse.silence') === 'yes'
} catch {
  /* ephemeral */
}
export const silent = () => muted
function tone(
  hz: number,
  duration: number,
  volume: number,
  type: OscillatorType = 'sine',
  when = 0,
  end = hz,
) {
  if (!audio || muted) return
  const t = audio.currentTime + when
  const signal = audio.createOscillator(),
    envelope = audio.createGain()
  signal.type = type
  signal.frequency.setValueAtTime(hz, t)
  signal.frequency.exponentialRampToValueAtTime(end, t + duration)
  envelope.gain.setValueAtTime(0, t)
  envelope.gain.linearRampToValueAtTime(volume, t + Math.min(0.015, duration / 5))
  envelope.gain.exponentialRampToValueAtTime(0.0001, t + duration)
  signal.connect(envelope).connect(bus)
  signal.start(t)
  signal.stop(t + duration + 0.02)
}
function music() {
  if (document.hidden || !audio || muted || audio.state !== 'running') return
  if (next < audio.currentTime) next = audio.currentTime + 0.015
  while (next < audio.currentTime + 0.18) {
    const combat = theme === 'fight'
    const base = (theme === 'dawn' ? [65.406, 49, 55, 43.65] : [55, 43.65, 65.406, 49])[
      Math.floor(beat / 8) % 4
    ]
    const dt = next - audio.currentTime
    const index = beat % 8
    const chord = [1, 1.5, 2, base === 55 ? 2.38 : 2.52, 3, 2, 1.5, 2]
    if (!index) {
      tone(base, 2.3, 0.11, 'triangle', dt)
      tone(base * 3, 2.6, 0.045, 'sine', dt)
      tone(base * chord[3], 2.6, 0.045, 'sine', dt)
    }
    if (combat && (index % 2 === 0 || index === 7)) tone(136, 0.29, 0.13, 'sine', dt, 35)
    if (combat || index % 2 === 0) tone(base * chord[index] * 2, combat ? 0.46 : 1.15, 0.045, 'triangle', dt)
    if (index === 3 || index === 6) tone(base * (index === 3 ? 8 : 6), 1.57, 0.033, 'sine', dt)
    next += combat ? 0.215 : 0.348
    beat++
  }
}
export function unlock() {
  try {
    if (!audio) {
      audio = new AudioContext()
      bus = audio.createGain()
      bus.gain.value = muted ? 0 : 0.55
      bus.connect(audio.destination)
      window.setInterval(music, 85)
    }
    if (audio.state === 'suspended') void audio.resume()
  } catch {
    /* gameplay is available without audio */
  }
}
export function setTheme(value: typeof theme) {
  theme = value
}
export function silence() {
  muted = !muted
  if (bus) bus.gain.value = muted ? 0 : 0.55
  try {
    localStorage.setItem('eclipse.silence', muted ? 'yes' : 'no')
  } catch {
    /* ephemeral */
  }
}
export function sound(type: FX) {
  if (type === 'alert') tone(191, 0.25, 0.05, 'triangle', 0, 390)
  else if (type === 'hurt' || type === 'death' || type === 'boom') {
    tone(150, 0.35, 0.31, 'triangle', 0, 32)
    tone(92, 0.39, 0.14, 'sawtooth', 0, 26)
  } else if (type === 'slash' || type === 'step') tone(305, 0.15, 0.08, 'triangle', 0, 50)
  else if (type === 'spark') {
    tone(210, 0.19, 0.27, 'triangle', 0, 39)
    tone(1450, 0.095, 0.09, 'sine', 0, 475)
  } else if (type === 'chime') {
    tone(587, 0.3, 0.09)
    tone(880, 0.4, 0.07, 'sine', 0.06)
  } else if (type === 'power' || type === 'wave') {
    tone(42, 0.78, 0.19, 'triangle', 0, 350)
    tone(385, 0.68, 0.16, 'triangle', 0.12, 38)
  } else [330, 493.88, 659, 987.77].forEach((f, i) => tone(f, 0.65, 0.11, 'sine', i * 0.075))
}
