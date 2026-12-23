import { useFrame } from '@react-three/fiber'
import { CapsuleCollider, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useRef, type RefObject } from 'react'
import type { Group } from 'three'
import { academyInstructor } from '../../content/characters/instructor'
import { heading, turnTo } from '../core/controls'
import { CharacterModel, type CharacterModelId } from './CharacterModel'

type PlayerRef = RefObject<RapierRigidBody | null>

interface ObserverProps {
  playerRef: PlayerRef
  position: [number, number, number]
  character: CharacterModelId
}

export function Observer({ playerRef, position, character }: ObserverProps) {
  const pivot = useRef<Group>(null)
  const [x, , z] = position
  useFrame((_, delta) => {
    const player = playerRef.current?.translation()
    if (player && pivot.current) {
      const rotation = pivot.current.rotation
      rotation.y = turnTo(rotation.y, player.x - x, player.z - z, delta, 10)
    }
  })
  return <group ref={pivot} position={position} rotation={[0, heading(-x, 2.2 - z), 0]}>
    <CharacterModel character={character} />
  </group>
}

export function Instructor({ playerRef }: { playerRef: PlayerRef }) {
  const [x, , z] = academyInstructor.position
  return (
    <>
      <RigidBody type="fixed" colliders={false} position={academyInstructor.position}>
        <CapsuleCollider args={[0.56, 0.3]} />
      </RigidBody>
      <Observer playerRef={playerRef} position={[x, 0, z]} character="instructor" />
    </>
  )
}
