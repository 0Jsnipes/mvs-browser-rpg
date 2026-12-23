import { Vector2 } from 'three'
import type { Command } from './battle'

type Handlers = {
  playing: () => boolean
  command: (key: Command) => void
  menu: (id: string) => void
  rotate: (x: number, y: number) => void
  activateTouch: () => void
}

export function bindPointers(stage: HTMLElement, stick: HTMLElement, handlers: Handlers) {
  const axis = new Vector2()
  const knob = stick.firstElementChild as HTMLElement
  const held = new Map<number, HTMLElement>()
  let joystick: number | null = null
  let camera: { id: number; x: number; y: number; dragged: boolean } | null = null

  function steer(e: PointerEvent) {
    const r = stick.getBoundingClientRect()
    if (!r.width || !r.height) return
    axis.set(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2)
    const radius = r.width * 0.32
    // Suppress tiny movements at rest without losing the full analog range.
    axis.setLength(Math.min(1, Math.max(0, (axis.length() / radius - 0.13) / 0.87)))
    knob.style.transform = `translate(${axis.x * radius}px, ${axis.y * radius}px)`
  }

  function release(id: number) {
    const target = held.get(id)
    if (!target) return
    held.delete(id)
    if (joystick === id) {
      joystick = null
      axis.set(0, 0)
      knob.style.transform = ''
    }
    if (camera?.id === id) camera = null
    if (![...held.values()].includes(target)) target.classList.remove('pressed')
    if (target.hasPointerCapture(id)) target.releasePointerCapture(id)
  }

  function reset() {
    for (const id of held.keys()) release(id)
  }

  // Only a primary tap reliably generates a click. Dispatch each thumb's action
  // directly on its pointer, and keep a separate owner for the pad and camera.
  document.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'touch') handlers.activateTouch()
    if (!handlers.playing() || !(e.target instanceof HTMLElement) || !stage.contains(e.target)) return
    const button = e.target.closest('button')
    const canvas = e.target instanceof HTMLCanvasElement ? e.target : null
    e.preventDefault()
    if (canvas && e.button === 2) {
      handlers.command('heavy')
      return
    }
    if (e.button !== 0) return
    let target: HTMLElement
    if (stick.contains(e.target)) {
      if (joystick !== null) return
      joystick = e.pointerId
      target = stick
      steer(e)
    } else if (button) {
      target = button
      if (button.dataset.key) handlers.command(button.dataset.key as Command)
    } else if (canvas) {
      if (document.pointerLockElement === canvas) {
        handlers.command('strike')
        return
      }
      if (camera) return
      target = canvas
      camera = { id: e.pointerId, x: e.clientX, y: e.clientY, dragged: false }
    } else return
    held.set(e.pointerId, target)
    if (!canvas) target.classList.add('pressed')
    target.setPointerCapture(e.pointerId)
  })
  document.addEventListener('pointermove', (e) => {
    if (joystick === e.pointerId) steer(e)
    if (!camera || e.pointerId !== camera.id) return
    const dx = e.clientX - camera.x,
      dy = e.clientY - camera.y
    const touch = e.pointerType === 'touch'
    if (!camera.dragged && Math.hypot(dx, dy) < (touch ? 7 : 4)) return
    const scale = touch ? Math.max(1, Math.min(1.8, 740 / innerWidth)) : 1
    handlers.rotate(dx * scale, dy * scale)
    camera.dragged = true
    camera.x = e.clientX
    camera.y = e.clientY
  })
  document.addEventListener('pointerup', (e) => {
    const node = held.get(e.pointerId)
    if (!node) return
    const strike = camera?.id === e.pointerId && !camera.dragged
    release(e.pointerId)
    if (!handlers.playing()) return
    if (strike) handlers.command('strike')
    if (node.dataset.do && node.contains(document.elementFromPoint(e.clientX, e.clientY)))
      handlers.menu(node.dataset.do)
  })
  document.addEventListener('pointercancel', (e) => release(e.pointerId))
  document.addEventListener('lostpointercapture', (e) => {
    if (held.get(e.pointerId) === e.target) release(e.pointerId)
  })
  stage.addEventListener('contextmenu', (e) => e.preventDefault())
  return { axis, reset }
}
