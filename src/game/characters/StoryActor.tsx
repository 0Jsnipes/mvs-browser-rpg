import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import type { RapierRigidBody } from '@react-three/rapier'
import type { Group } from 'three'
import { useGameStore } from '../../stores/gameStore'
import { CharacterModel } from './CharacterModel'
import type { CharacterAnimationState, CharacterModelId } from './characterRegistry'
import { shortestYawDelta, yawTowardPosition } from './orientation'

interface StoryActorProps {
  character: CharacterModelId
  position: [number, number, number]
  isInteractionTarget: boolean
  interactionRange: number
  playerBodyRef?: RefObject<RapierRigidBody | null>
}

export function StoryActor({ character, position, isInteractionTarget, interactionRange, playerBodyRef }: StoryActorProps) {
  const visualRef = useRef<Group | null>(null)
  const animationStateRef = useRef<CharacterAnimationState>('npcIdle')

  useFrame((_, delta) => {
    if (!visualRef.current || !playerBodyRef?.current) return
    const player = playerBodyRef.current.translation()
    const distance = Math.hypot(player.x - position[0], player.z - position[2])
    const shouldLookAtPlayer = isInteractionTarget && distance <= interactionRange
    animationStateRef.current = shouldLookAtPlayer
      ? useGameStore.getState().activeOverlay === 'dialogue' ? 'dialogueGesture' : 'lookAtPlayer'
      : 'npcIdle'
    if (!shouldLookAtPlayer) return

    const currentYaw = visualRef.current.rotation.y
    const targetYaw = yawTowardPosition(
      { x: position[0], z: position[2] },
      { x: player.x, z: player.z },
      currentYaw,
    )
    visualRef.current.rotation.y += shortestYawDelta(currentYaw, targetYaw) * Math.min(1, delta * 8)
  })

  return <group ref={visualRef} position={position}>
    <CharacterModel character={character} animationStateRef={animationStateRef} />
  </group>
}
