import { modalTrigger } from './touch'
import { useRef, type PointerEvent, type RefObject } from 'react'
import type { GameInputState } from '../../game/core/input'
import { useGameStore } from '../../stores/gameStore'
import './TouchControls.css'

type Props = {
  inputRef: RefObject<GameInputState>
  combat: boolean
  onInteract: () => void
}

export function TouchControls({ inputRef, combat, onInteract }: Props) {
  const nearby = useGameStore((state) => state.nearbyStoryInteraction)
  const instructor = useGameStore((state) => state.developerArena && state.instructorInRange)
  const dodgeReady = useGameStore((state) => state.dodgeReady)
  const stick = useRef<number | null>(null)
  const look = useRef<{ id: number; x: number; y: number } | null>(null)
  const interaction = instructor ? 'Talk to Vale' : !combat ? nearby?.label : null

  const rotate = (event: PointerEvent<HTMLDivElement>) => {
    const start = look.current
    if (start?.id !== event.pointerId) return
    const input = inputRef.current
    input.mouseDeltaX += (event.clientX - start.x) * 3.25
    input.mouseDeltaY += (event.clientY - start.y) * 3.25
    start.x = event.clientX
    start.y = event.clientY
  }
  const move = (event: PointerEvent<HTMLDivElement>) => {
    if (stick.current !== event.pointerId) return
    const pad = event.currentTarget
    const rect = pad.getBoundingClientRect()
    const radius = rect.width * 0.35
    const dx = event.clientX - rect.left - rect.width / 2
    const dz = event.clientY - rect.top - rect.height / 2
    const length = Math.max(radius, Math.hypot(dx, dz))
    const value = inputRef.current.stick
    value.x = dx / length
    value.z = dz / length
    pad.style.setProperty('--dx', value.x * radius + 'px')
    pad.style.setProperty('--dz', value.z * radius + 'px')
  }
  const stop = (event: PointerEvent<HTMLDivElement>) => {
    if (stick.current === event.pointerId) {
      stick.current = null
      inputRef.current.stick = { x: 0, z: 0 }
      event.currentTarget.style.removeProperty('--dx')
      event.currentTarget.style.removeProperty('--dz')
    }
    if (look.current?.id === event.pointerId) look.current = null
  }
  const action = (type: 'jump' | 'dodge' | 'light' | 'heavy') => {
    const input = inputRef.current
    if (type === 'jump') input.jumpQueued = true
    else if (type === 'dodge') input.dodgeQueued = true
    else input.pendingAttacks.push(type)
  }
  return (
    <>
      <div
        data-ui
        className="academy-look"
        aria-label="Drag to turn the camera"
        onPointerDown={(event) => {
          if (look.current) return
          event.currentTarget.setPointerCapture(event.pointerId)
          look.current = { id: event.pointerId, x: event.clientX, y: event.clientY }
        }}
        onPointerMove={rotate}
        onLostPointerCapture={stop}
        onPointerCancel={stop}
        onPointerUp={stop}
      />
      <div
        data-ui
        className="academy-stick"
        role="group"
        aria-label="Movement joystick"
        onPointerDown={(event) => {
          if (stick.current !== null) return
          stick.current = event.pointerId
          event.currentTarget.setPointerCapture(event.pointerId)
          move(event)
        }}
        onPointerMove={move}
        onLostPointerCapture={stop}
        onPointerCancel={stop}
        onPointerUp={stop}
      >
        <span />
      </div>
      {interaction && (
        <button
          type="button"
          data-ui
          className={'academy-interact' + (combat ? ' instructor-action' : '')}
          {...modalTrigger(onInteract)}
        >
          {interaction}
        </button>
      )}
      {combat && (
        <div data-ui className="academy-actions" role="group" aria-label="Combat controls">
          {(['jump', 'heavy', 'dodge', 'light'] as const).map((type) => (
            <button
              key={type}
              type="button"
              className={type}
              aria-disabled={type === 'dodge' && !dodgeReady}
              onPointerDown={(event) => {
                event.preventDefault()
                action(type)
              }}
              onClick={(event) => {
                if (event.detail === 0) action(type)
              }}
            >
              {type}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
