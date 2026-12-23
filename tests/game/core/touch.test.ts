import { describe, expect, it, vi } from 'vitest'
import { modalTrigger } from '../../../src/components/hud/touch'

describe('Academy menu input', () => {
  it('waits for the primary click so a tap cannot also close the new panel', () => {
    const open = vi.fn()
    const trigger = modalTrigger(open)
    const preventDefault = vi.fn()
    trigger.onPointerDown({ pointerType: 'touch', isPrimary: true, preventDefault })
    expect(open).not.toHaveBeenCalled()
    expect(preventDefault).not.toHaveBeenCalled()
    trigger.onClick()
    expect(open).toHaveBeenCalledTimes(1)
  })

  it('acts immediately with a second thumb while the first holds the stick', () => {
    const open = vi.fn()
    const preventDefault = vi.fn()
    modalTrigger(open).onPointerDown({ pointerType: 'touch', isPrimary: false, preventDefault })
    expect(open).toHaveBeenCalledTimes(1)
    expect(preventDefault).toHaveBeenCalledTimes(1)
  })
})
