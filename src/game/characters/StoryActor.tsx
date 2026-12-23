import { useFrame } from '@react-three/fiber'
import { useRef, type RefObject } from 'react'
import type { RapierRigidBody } from '@react-three/rapier'
import type { Group } from 'three'
import { useGameStore } from '../../stores/gameStore'
import { CharacterModel } from './CharacterModel'
import type { CharacterAnimationState, CharacterModelId } from './characterRegistry'
import { heading, turnTo } from '../core/controls'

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
    const rotation = visualRef.current.rotation
    rotation.y = turnTo(rotation.y, player.x - position[0], player.z - position[2], delta, 10)
  })

  return <group ref={visualRef} position={position} rotation={[0, heading(-position[0], 2.2 - position[2]), 0]}>
    <CharacterModel character={character} animationStateRef={animationStateRef} />
  </group>
}
