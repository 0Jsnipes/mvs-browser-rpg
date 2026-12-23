import { CuboidCollider, Physics, RigidBody, type RapierRigidBody } from '@react-three/rapier'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useMemo, useRef, type RefObject } from 'react'
import { Color, type Group, type Mesh } from 'three'
import { getStoryChapter, storyChapters } from '../../content/story/chapters'
import { storyInteractions } from '../../content/story/interactions'
import { useGameStore } from '../../stores/gameStore'
import { useProgressStore } from '../../stores/progressStore'
import { PlayerCharacter } from '../characters/PlayerCharacter'
import type { CharacterAnimationState } from '../characters/characterRegistry'
import { getActiveStoryMission, getActiveStoryObjective, getStoryTimedObjectives } from '../story/StoryEngine'
import { heading, turnTo } from './controls'
import { createFollowCamera } from './followCamera'
import type { CharacterRig } from '../characters/modelScene'
import { poseFighter } from '../characters/motion'
import { approachHorizontalVelocity, GAMEPLAY_PACING } from './pacing'
import { readCameraOrbit, readMovement, type GameInputState } from './input'
import { StoryEnvironment } from '../world/StoryEnvironment'
import type { StoryObjectiveDefinition } from '../story/types'

function resolveObjectiveInteraction(locationId: string | undefined, objective: StoryObjectiveDefinition | null | undefined) {
  if (!locationId || !objective) return undefined
  return storyInteractions.find((item) => {
    if (item.locationId !== locationId) return false
    if (objective.event.kind === 'interact') return item.kind === 'interact' && item.id === objective.event.targetId
    if (objective.event.kind === 'dialogueChoice') return item.kind === 'dialogue' && item.eventTargetId === objective.event.targetId
    if (objective.event.kind === 'enterZone') return item.kind === 'zone' && item.id === objective.event.targetId
    return false
  })
}

const storyTimedObjectives = storyChapters.flatMap(getStoryTimedObjectives)

interface StoryWorldProps {
  inputRef: RefObject<GameInputState>
}

export function StoryWorld({ inputRef }: StoryWorldProps) {
  const playerBody = useRef<RapierRigidBody | null>(null)
  const playerVisual = useRef<Group | null>(null)
  const obstacles = useRef<Group | null>(null)
  const playerAnimationState = useRef<CharacterAnimationState>('idle')
  const playerRig = useRef<CharacterRig | null>(null)
  const dodgeGlow = useRef<Mesh | null>(null)
  const lastInteractionUpdate = useRef(0)
  const lastZoneId = useRef<string | null>(null)
  const activeMissionId = useRef<string | null>(null)
  const orbit = useRef({ yaw: 0, pitch: 0.25, locked: false })
  const followCamera = useMemo(() => createFollowCamera(), [])
  const sunlight = useMemo(() => new Color('#f2dcae'), [])
  const { camera } = useThree()
  const shadowSize = window.matchMedia('(pointer: coarse)').matches ? 768 : 1024
  const story = useProgressStore((state) => state.story)
  const chapter = getStoryChapter(story.chapterId)
  const activeMission = chapter ? getActiveStoryMission(chapter, story) : null
  const activeLocationId = activeMission?.locationId ?? chapter?.missions.at(-1)?.locationId ?? 'academy'
  const activeObjective = chapter ? getActiveStoryObjective(chapter, story) : null
  const simulationPaused = useGameStore((state) => state.activeOverlay !== null)
  const activeTarget = resolveObjectiveInteraction(activeMission?.locationId, activeObjective)

  useFrame((_, delta) => {
    const player = playerBody.current
    if (!player) return
    const currentStory = useProgressStore.getState().story
    const currentChapter = getStoryChapter(currentStory.chapterId)
    const mission = currentChapter ? getActiveStoryMission(currentChapter, currentStory) : null
    const objective = currentChapter ? getActiveStoryObjective(currentChapter, currentStory) : null
    const missionKey = mission && currentChapter ? `${currentChapter.id}:${mission.id}` : null
    if (missionKey !== activeMissionId.current) {
      activeMissionId.current = missionKey
      lastZoneId.current = null
      orbit.current.yaw = 0
      orbit.current.pitch = 0.25
      player.setTranslation({ x: 0, y: 0.98, z: 2.2 }, true)
      player.setLinvel({ x: 0, y: 0, z: 0 }, true)
      if (playerVisual.current) playerVisual.current.rotation.set(0, 0, 0)
      useGameStore.getState().setNearbyStoryInteraction(null)
    }
    const playerPosition = player.translation()
    const input = inputRef.current
    const overlay = useGameStore.getState().activeOverlay
    if (overlay) {
      orbit.current.locked = false
      if (overlay === 'dialogue' && playerVisual.current && activeTarget?.characterId) {
        const [x, , z] = activeTarget.position
        playerVisual.current.rotation.y = heading(x - playerPosition.x, z - playerPosition.z, playerVisual.current.rotation.y)
      }
      return
    }

    // Exploration never consumes attacks or dodge requests. Do not allow
    // stale inputs from the previous mission to fire in the next encounter.
    input.pendingAttacks.length = 0
    input.jumpQueued = input.dodgeQueued = input.resetEnemyQueued = false

    readCameraOrbit(orbit.current, input)
    const movement = readMovement(input, orbit.current.yaw)
    const moving = Math.hypot(movement.x, movement.z) > 0.05
    playerAnimationState.current = moving ? 'walk' : 'idle'
    const velocity = player.linvel()
    const horizontalVelocity = approachHorizontalVelocity(
      { x: velocity.x, z: velocity.z },
      { x: movement.x * GAMEPLAY_PACING.storyWalkSpeed, z: movement.z * GAMEPLAY_PACING.storyWalkSpeed },
      GAMEPLAY_PACING.movementAcceleration,
      delta,
    )
    player.setLinvel({
      x: horizontalVelocity.x,
      y: velocity.y,
      z: horizontalVelocity.z,
    }, true)
    if (playerVisual.current) {
      const visual = playerVisual.current
      visual.rotation.y = turnTo(visual.rotation.y, movement.x, movement.z, delta, GAMEPLAY_PACING.characterTurnSpeed)
      poseFighter(visual, playerRig.current, { phase: 'idle', moving }, performance.now(), delta)
    }

    if (performance.now() - lastInteractionUpdate.current >= 120) {
      lastInteractionUpdate.current = performance.now()
      if (currentChapter) {
        for (const [id, timer] of Object.entries(currentStory.timedObjectives)) {
          const definition = storyTimedObjectives.find((item) => item.id === id)
          if (definition && !timer.completed && Date.now() >= timer.startedAt + definition.durationMs) {
            useProgressStore.getState().dispatchStoryEvent({ kind: 'timerElapsed', targetId: id })
            break
          }
        }
      }
      const nearbyZone = mission && objective?.event.kind === 'enterZone'
        ? storyInteractions.find((item) => item.locationId === mission.locationId && item.kind === 'zone' && item.id === objective.event.targetId)
        : undefined
      if (nearbyZone) {
        const distance = Math.hypot(nearbyZone.position[0] - playerPosition.x, nearbyZone.position[2] - playerPosition.z)
        if (distance <= nearbyZone.radius) {
          if (lastZoneId.current !== nearbyZone.id) {
            lastZoneId.current = nearbyZone.id
            useProgressStore.getState().dispatchStoryEvent({ kind: 'enterZone', targetId: nearbyZone.id })
          }
        } else if (lastZoneId.current === nearbyZone.id) {
          lastZoneId.current = null
        }
      }

      const target = resolveObjectiveInteraction(mission?.locationId, objective)
      if (target) {
        const distance = Math.hypot(target.position[0] - playerPosition.x, target.position[2] - playerPosition.z)
        useGameStore.getState().setNearbyStoryInteraction(target.kind !== 'zone' && distance <= target.radius ? { id: target.id, label: target.label } : null)
      } else {
        useGameStore.getState().setNearbyStoryInteraction(null)
      }
    }

    followCamera(camera, playerPosition, orbit.current.yaw, orbit.current.pitch, activeLocationId, delta, obstacles.current)
  })

  return <>
    <color attach="background" args={['#aeb9b4']} />
    <fog attach="fog" args={['#aeb9b4', 24, 48]} />
    <ambientLight intensity={1.55} color="#d9dfd8" />
    <hemisphereLight args={['#e4ece6', '#59615b', 1.1]} />
    <directionalLight castShadow position={[-7, 12, 5]} intensity={2.5} color={sunlight} shadow-mapSize-width={shadowSize} shadow-mapSize-height={shadowSize} />
    <StoryEnvironment obstacleRef={obstacles} playerBodyRef={playerBody} locationId={activeLocationId} activeTargetId={activeTarget?.id ?? null} />
    <Suspense fallback={null}>
      <Physics gravity={[0, -9.81, 0]} colliders={false} paused={simulationPaused}>
        <RigidBody type="fixed" colliders={false}>
          <CuboidCollider args={[10, 0.22, 8]} position={[0, -0.24, 0]} />
          <CuboidCollider args={[0.2, 2.4, 8]} position={[activeLocationId === 'bus' ? -5.6 : -9.8, 2, 0]} />
          <CuboidCollider args={[0.2, 2.4, 8]} position={[activeLocationId === 'bus' ? 5.6 : 9.8, 2, 0]} />
          <CuboidCollider args={[10, 2.4, 0.2]} position={[0, 2, -7.8]} />
          <CuboidCollider args={[10, 2.4, 0.2]} position={[0, 2, 7.8]} />
        </RigidBody>
        <PlayerCharacter
          bodyRef={playerBody}
          visualRef={playerVisual}
          rigRef={playerRig}
          dodgeGlowRef={dodgeGlow}
          animationStateRef={playerAnimationState}
          spawnPosition={[0, 0.98, 2.2]}
        />
      </Physics>
    </Suspense>
  </>
}
