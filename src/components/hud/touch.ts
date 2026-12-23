type PointerPress = Pick<PointerEvent, 'pointerType' | 'isPrimary' | 'preventDefault'>

// A primary tap must finish before mounting a new overlay. Otherwise its
// synthetic click can hit a button in the new screen. A secondary finger
// (e.g. when holding the stick) does not dispatch a click at all.
export function modalTrigger(open: () => void) {
  return {
    onClick: open,
    onPointerDown(event: PointerPress) {
      if (event.pointerType === 'touch' && !event.isPrimary) {
        event.preventDefault()
        open()
      }
    },
  }
}
