import { CuboidCollider, Physics, RigidBody } from '@react-three/rapier'
import { useFrame, useThree } from '@react-three/fiber'
import { Suspense, useMemo, useRef, type RefObject } from 'react'
import { Color, Raycaster, Vector3, type Group, type Mesh, type MeshStandardMaterial, type Object3D } from 'three'
import type { RapierRigidBody } from '@react-three/rapier'
import { trainingDummy } from '../../content/characters/trainingDummy'
import { academyInstructor } from '../../content/characters/instructor'
import { basicMeleeAttacks } from '../../content/abilities/melee'
import { useGameStore } from '../../stores/gameStore'
import { useProgressStore } from '../../stores/progressStore'
import { TrainingDummy } from '../characters/TrainingDummy'
import { Instructor } from '../characters/Instructor'
import { PlayerCharacter } from '../characters/PlayerCharacter'
import { forwardFromYaw, NEUTRAL_CHARACTER_BODY_ROTATION, shortestYawDelta, yawForDirection, yawTowardPosition } from '../characters/orientation'
import { resolveEnemyAnimationState, resolvePlayerAnimationState } from '../characters/animationState'
import type { CharacterAnimationState } from '../characters/characterRegistry'
import { resolveCameraPosition } from './cameraCollision'
import { CombatEngine } from '../combat/CombatEngine'
import { cameraRelativeDirection } from './controls'
import type { GameInputState } from './input'
import { AcademyYard, AcademyYardColliders } from '../world/AcademyYard'
import { StoryWorld } from './StoryWorld'
import { approachHorizontalVelocity, GAMEPLAY_PACING } from './pacing'
import { getStoryChapter } from '../../content/story/chapters'
import { getActiveStoryMission, getActiveStoryObjective } from '../story/StoryEngine'
import { StoryEnvironment } from '../world/StoryEnvironment'
import type { StoryCombatEncounterDefinition } from '../story/types'

interface GameWorldProps {
  inputRef: RefObject<GameInputState>
}

type EnemyPhase = 'idle' | 'windup' | 'active' | 'recovery'

function StoryCombatBounds() {
  return <RigidBody type="fixed" colliders={false}>
    <CuboidCollider args={[10, 0.22, 8]} position={[0, -0.24, 0]} />
    <CuboidCollider args={[0.2, 2.4, 8]} position={[-10, 2, 0]} />
    <CuboidCollider args={[0.2, 2.4, 8]} position={[10, 2, 0]} />
    <CuboidCollider args={[10, 2.4, 0.2]} position={[0, 2, -8]} />
    <CuboidCollider args={[10, 2.4, 0.2]} position={[0, 2, 8]} />
  </RigidBody>
}

export function GameWorld({ inputRef }: GameWorldProps) {
  const developerArena = useGameStore((state) => state.developerArena)
  const story = useProgressStore((state) => state.story)
  const chapter = getStoryChapter(story.chapterId)
  const activeStoryMission = chapter ? getActiveStoryMission(chapter, story) : null
  const activeStoryObjective = chapter ? getActiveStoryObjective(chapter, story) : null
  const storyCombat = !developerArena && activeStoryMission?.activity === 'combat' && activeStoryObjective?.event.kind === 'combatCompleted'
  const storyOpponent = storyCombat ? activeStoryMission?.combatEncounter ?? trainingDummy : trainingDummy
  return developerArena || storyCombat
    ? <DeveloperArenaWorld
      key={storyCombat ? `${story.chapterId}:${activeStoryMission?.id}` : 'developer-arena'}
      inputRef={inputRef}
      storyEncounter={storyCombat}
      storyLocationId={activeStoryMission?.locationId ?? 'academy'}
      storyOpponent={storyOpponent}
    />
    : <StoryWorld inputRef={inputRef} />
}

function DeveloperArenaWorld({ inputRef, storyEncounter, storyLocationId, storyOpponent }: GameWorldProps & {
  storyEncounter: boolean
  storyLocationId: string
  storyOpponent: StoryCombatEncounterDefinition
}) {
  const playerBody = useRef<RapierRigidBody | null>(null)
  const enemyBody = useRef<RapierRigidBody | null>(null)
  const playerVisual = useRef<Group | null>(null)
  const enemyVisual = useRef<Group | null>(null)
  const instructorVisual = useRef<Group | null>(null)
  const leftArm = useRef<Object3D | null>(null)
  const rightArm = useRef<Object3D | null>(null)
  const leftLeg = useRef<Object3D | null>(null)
  const rightLeg = useRef<Object3D | null>(null)
  const playerAnimationState = useRef<CharacterAnimationState>('idle')
  const enemyAnimationState = useRef<CharacterAnimationState>('combatIdle')
  const wasGrounded = useRef(true)
  const dodgeGlow = useRef<Mesh | null>(null)
  const enemyTelegraph = useRef<Mesh | null>(null)
  const enemyChestMaterial = useRef<MeshStandardMaterial | null>(null)
  const trackedEnemyMaterial = useRef<MeshStandardMaterial | null>(null)
  const enemyBaseColor = useRef(new Color('#a37b51'))
  const enemyBaseEmissive = useRef(new Color('#000000'))
  const enemyBaseEmissiveIntensity = useRef(0)
  const enemyFlashColor = useMemo(() => new Color('#fff0be'), [])
  const enemyFlashEmissive = useMemo(() => new Color('#803d19'), [])
  const combat = useMemo(
    () => new CombatEngine(basicMeleeAttacks, { enemyMaxHealth: storyOpponent.maxHealth }),
    [storyOpponent.maxHealth],
  )
  const playerSpawnZ = storyEncounter ? 2.2 : 3.4
  const enemyBrain = useRef({ phase: 'idle' as EnemyPhase, phaseEndsAt: 0, nextAttackAt: 1500 })
  const enemyDisabled = useRef(false)
  const enemyHitUntil = useRef(0)
  const playerHitUntil = useRef(0)
  const lastHudUpdate = useRef(0)
  const lastInteractionUpdate = useRef(0)
  const lastMessageUntil = useRef(0)
  const cameraYaw = useRef(0)
  const cameraPitch = useRef(0.27)
  const pauseStartedAt = useRef<number | null>(null)
  const totalPausedMs = useRef(0)
  const cameraPosition = useMemo(() => new Vector3(), [])
  const cameraTarget = useMemo(() => new Vector3(), [])
  const cameraDirection = useMemo(() => new Vector3(), [])
  const cameraRaycaster = useMemo(() => new Raycaster(), [])
  const sunTint = useMemo(() => new Color('#ffd9a0'), [])
  const { camera, scene } = useThree()
  const setEnemyIntent = useGameStore((state) => state.setEnemyIntent)
  const simulationPaused = useGameStore((state) => state.activeOverlay !== null)

  useFrame((_, delta) => {
    const wallNow = performance.now()
    if (simulationPaused) {
      if (pauseStartedAt.current === null) pauseStartedAt.current = wallNow
      return
    }
    if (pauseStartedAt.current !== null) {
      totalPausedMs.current += wallNow - pauseStartedAt.current
      pauseStartedAt.current = null
    }
    const now = wallNow - totalPausedMs.current
    const input = inputRef.current
    const player = playerBody.current
    const enemy = enemyBody.current
    const playerPosition = player?.translation()
    const enemyPosition = enemy?.translation()

    if (!player || !enemy || !playerPosition || !enemyPosition) return

    const instructorDistance = Math.hypot(
      academyInstructor.position[0] - playerPosition.x,
      academyInstructor.position[2] - playerPosition.z,
    )
    if (now - lastInteractionUpdate.current >= 140) {
      lastInteractionUpdate.current = now
      useGameStore.getState().setInstructorInRange(instructorDistance <= academyInstructor.interactionRange)
    }
    if (instructorDistance <= academyInstructor.interactionRange && instructorVisual.current) {
      const currentYaw = instructorVisual.current.rotation.y
      const targetYaw = yawTowardPosition(
        { x: academyInstructor.position[0], z: academyInstructor.position[2] },
        { x: playerPosition.x, z: playerPosition.z },
        currentYaw,
      )
      instructorVisual.current.rotation.y += shortestYawDelta(currentYaw, targetYaw)
        * Math.min(1, delta * GAMEPLAY_PACING.characterTurnSpeed)
    }

    cameraYaw.current -= input.mouseDeltaX * 0.0025
    cameraPitch.current = Math.max(
      0.08,
      Math.min(0.88, cameraPitch.current + input.mouseDeltaY * 0.0018),
    )
    input.mouseDeltaX = 0
    input.mouseDeltaY = 0

    const movement = cameraRelativeDirection(input.keys, cameraYaw.current)
    const baseForward = { x: -Math.sin(cameraYaw.current), z: -Math.cos(cameraYaw.current) }
    const currentSnapshot = combat.getSnapshot(now)

    if (input.dodgeQueued) {
      input.dodgeQueued = false
      const direction = Math.hypot(movement.x, movement.z) > 0 ? movement : baseForward
      if (combat.requestDodge(now, direction)) {
        useGameStore.getState().setStatusMessage('EVADE • INVULNERABLE')
        lastMessageUntil.current = now + 850
      } else if (!currentSnapshot.dodgeReady) {
        useGameStore.getState().setStatusMessage('DODGE RECHARGING')
        lastMessageUntil.current = now + 600
      }
    }

    while (input.pendingAttacks.length > 0) {
      combat.requestAttack(input.pendingAttacks.shift()!, now)
    }

    const snapshot = combat.getSnapshot(now)
    const groundedBeforeJump = playerPosition.y <= 1.04 && player.linvel().y <= 0.25
    if (input.jumpQueued) {
      input.jumpQueued = false
      const velocity = player.linvel()
      if (groundedBeforeJump && snapshot.playerActionState !== 'dead') {
        player.setLinvel({ x: velocity.x, y: 6.2, z: velocity.z }, true)
      }
    }

    const grounded = playerPosition.y <= 1.04 && player.linvel().y <= 0.25
    const landing = grounded && !wasGrounded.current
    wasGrounded.current = grounded
    playerAnimationState.current = resolvePlayerAnimationState({
      actionState: snapshot.playerActionState,
      attackId: snapshot.currentAttackId,
      dodgeActive: snapshot.dodgeActive,
      dodgeReady: snapshot.dodgeReady,
      grounded,
      landing,
      verticalVelocity: player.linvel().y,
      moving: Math.hypot(movement.x, movement.z) > 0.05,
      combatEngaged: input.pointerLocked,
    })
    const dodgeDirection = snapshot.dodgeDirection
    const movementDirection = snapshot.dodgeActive ? dodgeDirection : movement
    const movementSpeed = snapshot.dodgeActive ? GAMEPLAY_PACING.dodgeSpeed : GAMEPLAY_PACING.combatWalkSpeed
    const playerVelocity = player.linvel()
    const isPlayerAlive = snapshot.playerActionState !== 'dead'
    const targetVelocity = {
      x: isPlayerAlive ? movementDirection.x * movementSpeed : 0,
      z: isPlayerAlive ? movementDirection.z * movementSpeed : 0,
    }
    const horizontalVelocity = snapshot.dodgeActive
      ? targetVelocity
      : approachHorizontalVelocity(
        { x: playerVelocity.x, z: playerVelocity.z },
        targetVelocity,
        GAMEPLAY_PACING.movementAcceleration,
        delta,
      )
    player.setLinvel({
      x: horizontalVelocity.x,
      y: playerVelocity.y,
      z: horizontalVelocity.z,
    }, true)

    if (playerVisual.current) {
      if (Math.hypot(movement.x, movement.z) > 0.05) {
        const currentYaw = playerVisual.current.rotation.y
        const wantedYaw = yawForDirection(movement, currentYaw)
        const angleDelta = shortestYawDelta(currentYaw, wantedYaw)
        playerVisual.current.rotation.y += angleDelta * Math.min(1, delta * GAMEPLAY_PACING.characterTurnSpeed)
      }
      playerVisual.current.position.y = -0.92 + (grounded && Math.hypot(movement.x, movement.z) > 0.05
        ? Math.max(0, Math.sin(now * 0.009)) * 0.03
        : 0)
      playerVisual.current.rotation.z = snapshot.dodgeActive ? 0.3 : 0
    }

    const attackingArm = snapshot.playerActionState === 'startup'
      ? 0.35
      : snapshot.playerActionState === 'active'
        ? -1.18
        : snapshot.playerActionState === 'recovery'
          ? -0.18
          : snapshot.playerActionState === 'stagger'
            ? 0.65
            : 0
    const walking = Math.hypot(movement.x, movement.z) > 0.05 && isPlayerAlive && !snapshot.dodgeActive
    const stride = walking ? Math.sin(now * 0.007) * 0.34 : 0
    const rightArmTarget = attackingArm || stride * 0.45
    const leftArmTarget = snapshot.currentAttackId === 'light-two' || snapshot.currentAttackId === 'light-three'
      ? attackingArm
      : -stride * 0.45
    if (rightArm.current) rightArm.current.rotation.x += (rightArmTarget - rightArm.current.rotation.x) * Math.min(1, delta * GAMEPLAY_PACING.armFollowSpeed)
    if (leftArm.current) {
      leftArm.current.rotation.x += (leftArmTarget - leftArm.current.rotation.x) * Math.min(1, delta * GAMEPLAY_PACING.armFollowSpeed)
    }
    if (leftLeg.current) leftLeg.current.rotation.x += (stride - leftLeg.current.rotation.x) * Math.min(1, delta * GAMEPLAY_PACING.armFollowSpeed)
    if (rightLeg.current) rightLeg.current.rotation.x += (-stride - rightLeg.current.rotation.x) * Math.min(1, delta * GAMEPLAY_PACING.armFollowSpeed)
    if (dodgeGlow.current) dodgeGlow.current.visible = snapshot.dodgeActive
    if (now < playerHitUntil.current && playerVisual.current) {
      playerVisual.current.scale.set(1.035, 0.96, 1.035)
    } else if (playerVisual.current) {
      playerVisual.current.scale.set(1, 1, 1)
    }

    const toEnemyX = enemyPosition.x - playerPosition.x
    const toEnemyZ = enemyPosition.z - playerPosition.z
    const playerEnemyDistance = Math.hypot(toEnemyX, toEnemyZ)
    if (snapshot.playerActionState === 'active' && playerEnemyDistance > 0) {
      const targetX = toEnemyX / playerEnemyDistance
      const targetZ = toEnemyZ / playerEnemyDistance
      const { x: forwardX, z: forwardZ } = forwardFromYaw(playerVisual.current?.rotation.y ?? 0)
      const dot = Math.max(-1, Math.min(1, forwardX * targetX + forwardZ * targetZ))
      const cross = forwardX * targetZ - forwardZ * targetX
      const angle = Math.atan2(cross, dot)
      const hit = combat.tryPlayerHit(playerEnemyDistance, angle, now)
      if (hit?.applied) {
        enemyHitUntil.current = now + 260
        useGameStore.getState().setStatusMessage(`${snapshot.currentAttackLabel ?? 'STRIKE'} • ${hit.amount} DAMAGE`)
        lastMessageUntil.current = now + 1100
      }
    }

    const afterPlayerHit = combat.getSnapshot(now)
    if (afterPlayerHit.enemyActionState === 'dead') {
      if (!enemyDisabled.current) {
        if (storyEncounter) {
          const state = useProgressStore.getState()
          const chapter = getStoryChapter(state.story.chapterId)
          const mission = chapter ? getActiveStoryMission(chapter, state.story) : null
          const objective = mission && state.story.missions[mission.id]
            ? mission.objectives[state.story.missions[mission.id].objectiveIndex]
            : undefined
          if (objective?.event.kind === 'combatCompleted') useProgressStore.getState().dispatchStoryEvent(objective.event)
        } else {
          useProgressStore.getState().dispatchQuestEvent({ kind: 'defeatEnemy', targetId: trainingDummy.id })
        }
        enemy.setLinvel({ x: 0, y: 0, z: 0 }, true)
        enemy.setEnabled(false)
        enemyDisabled.current = true
        enemyBrain.current.phase = 'idle'
        setEnemyIntent('idle')
      }
      if (enemyVisual.current) {
        enemyVisual.current.rotation.z += (-1.22 - enemyVisual.current.rotation.z) * Math.min(1, delta * 5)
      }
    } else {
      if (enemyDisabled.current) {
        enemy.setEnabled(true)
        enemy.setTranslation({ x: 0, y: 0.94, z: -2.0 }, true)
        enemy.setRotation(NEUTRAL_CHARACTER_BODY_ROTATION, true)
        enemy.setLinvel({ x: 0, y: 0, z: 0 }, true)
        enemyDisabled.current = false
        if (enemyVisual.current) enemyVisual.current.rotation.set(0, 0, 0)
      }

      const toPlayerX = playerPosition.x - enemyPosition.x
      const toPlayerZ = playerPosition.z - enemyPosition.z
      const distance = Math.hypot(toPlayerX, toPlayerZ)
      const brain = enemyBrain.current
      const desiredStopDistance = storyOpponent.meleeRange + 0.45
      if (enemyVisual.current && distance > 0.05) {
        const currentYaw = enemyVisual.current.rotation.y
        const targetYaw = yawTowardPosition(enemyPosition, playerPosition, currentYaw)
        enemyVisual.current.rotation.y += shortestYawDelta(currentYaw, targetYaw)
          * Math.min(1, delta * GAMEPLAY_PACING.characterTurnSpeed)
      }

      if (!input.pointerLocked) {
        brain.phase = 'idle'
        brain.phaseEndsAt = 0
        brain.nextAttackAt = now + 900
        setEnemyIntent('idle')
      }

      if (input.pointerLocked && brain.phase === 'idle' && distance <= desiredStopDistance && now >= brain.nextAttackAt) {
        brain.phase = 'windup'
        brain.phaseEndsAt = now + storyOpponent.attackWindupMs
        setEnemyIntent('windup')
      } else if (input.pointerLocked && brain.phase === 'windup' && now >= brain.phaseEndsAt) {
        brain.phase = 'active'
        brain.phaseEndsAt = now + storyOpponent.attackActiveMs
        setEnemyIntent('active')
        if (distance <= storyOpponent.meleeRange + 0.45) {
          const damage = combat.damagePlayer(storyOpponent.attackDamage, now)
          if (damage.applied) {
            playerHitUntil.current = now + 270
            useGameStore.getState().setStatusMessage(`YOU ARE HIT • ${damage.amount} DAMAGE`)
            lastMessageUntil.current = now + 1100
          } else if (combat.getSnapshot(now).playerInvulnerable) {
            useGameStore.getState().setStatusMessage('EVADE • ATTACK AVOIDED')
            lastMessageUntil.current = now + 850
          }
        }
      } else if (input.pointerLocked && brain.phase === 'active' && now >= brain.phaseEndsAt) {
        brain.phase = 'recovery'
        brain.phaseEndsAt = now + storyOpponent.attackRecoveryMs
        setEnemyIntent('recovery')
      } else if (input.pointerLocked && brain.phase === 'recovery' && now >= brain.phaseEndsAt) {
        brain.phase = 'idle'
        brain.nextAttackAt = now + 360
        setEnemyIntent('idle')
      }

      const enemyVelocity = enemy.linvel()
      const canPursue = input.pointerLocked && brain.phase === 'idle' && distance > desiredStopDistance
      const pursuitX = canPursue && distance > 0 ? (toPlayerX / distance) * storyOpponent.pursuitSpeed : 0
      const pursuitZ = canPursue && distance > 0 ? (toPlayerZ / distance) * storyOpponent.pursuitSpeed : 0
      enemy.setLinvel({ x: pursuitX, y: enemyVelocity.y, z: pursuitZ }, true)

      if (enemyTelegraph.current) {
        const windingUp = brain.phase === 'windup'
        enemyTelegraph.current.visible = windingUp
        enemyTelegraph.current.rotation.y += delta * 0.9
        enemyTelegraph.current.scale.setScalar(windingUp ? 1.15 + Math.sin(now * 0.008) * 0.1 : 1)
      }
      if (enemyChestMaterial.current) {
        if (trackedEnemyMaterial.current !== enemyChestMaterial.current) {
          trackedEnemyMaterial.current = enemyChestMaterial.current
          enemyBaseColor.current.copy(enemyChestMaterial.current.color)
          enemyBaseEmissive.current.copy(enemyChestMaterial.current.emissive)
          enemyBaseEmissiveIntensity.current = enemyChestMaterial.current.emissiveIntensity
        }
        const flash = now < enemyHitUntil.current
        enemyChestMaterial.current.color.copy(flash ? enemyFlashColor : enemyBaseColor.current)
        enemyChestMaterial.current.emissive.copy(flash ? enemyFlashEmissive : enemyBaseEmissive.current)
        enemyChestMaterial.current.emissiveIntensity = flash ? 0.85 : enemyBaseEmissiveIntensity.current
      }
      if (enemyVisual.current) {
        const pulse = now < enemyHitUntil.current ? 1 + Math.sin(now * 0.055) * 0.035 : 1
        enemyVisual.current.scale.set(pulse, pulse, pulse)
      }
    }

    if (input.resetEnemyQueued) {
      input.resetEnemyQueued = false
      combat.resetEnemy()
      enemyBrain.current = { phase: 'idle', phaseEndsAt: 0, nextAttackAt: now + 900 }
      setEnemyIntent('idle')
      enemyDisabled.current = false
      enemy.setEnabled(true)
      enemy.setTranslation({ x: 0, y: 0.94, z: -2.0 }, true)
      enemy.setRotation(NEUTRAL_CHARACTER_BODY_ROTATION, true)
      enemy.setLinvel({ x: 0, y: 0, z: 0 }, true)
      if (enemyVisual.current) enemyVisual.current.rotation.set(0, 0, 0)
      useGameStore.getState().setStatusMessage(storyEncounter ? `${storyOpponent.displayName.toUpperCase()} RESET` : 'TRAINING DUMMY RESET')
      lastMessageUntil.current = now + 850
    }

    if (input.resetPlayerQueued) {
      input.resetPlayerQueued = false
      combat.resetPlayer()
      player.setTranslation({ x: 0, y: 0.98, z: playerSpawnZ }, true)
      player.setLinvel({ x: 0, y: 0, z: 0 }, true)
      if (playerVisual.current) playerVisual.current.rotation.set(0, 0, 0)
      useGameStore.getState().setStatusMessage('TRAINEE RESTORED')
      lastMessageUntil.current = now + 850
    }

    const enemySnapshot = combat.getSnapshot(now)
    enemyAnimationState.current = resolveEnemyAnimationState(
      enemySnapshot.enemyActionState,
      enemyBrain.current.phase,
      enemyDisabled.current,
    )

    cameraTarget.set(playerPosition.x, playerPosition.y + 0.36, playerPosition.z)
    const cameraDistance = storyEncounter ? 5.2 : 7.2
    const pitch = cameraPitch.current
    cameraPosition.set(
      playerPosition.x + Math.sin(cameraYaw.current) * Math.cos(pitch) * cameraDistance,
      playerPosition.y + 1.2 + Math.sin(pitch) * cameraDistance,
      playerPosition.z + Math.cos(cameraYaw.current) * Math.cos(pitch) * cameraDistance,
    )
    resolveCameraPosition(
      cameraTarget,
      cameraPosition,
      cameraRaycaster,
      scene.children,
      playerVisual.current ? [playerVisual.current] : [],
      0.32,
      0.48,
      cameraDirection,
    )
    const cameraBlend = 1 - Math.exp(-GAMEPLAY_PACING.cameraFollowSpeed * delta)
    const cameraDistanceFromPlayer = cameraTarget.distanceTo(camera.position)
    const wantedCameraDistance = cameraTarget.distanceTo(cameraPosition)
    const followBlend = wantedCameraDistance < cameraDistanceFromPlayer ? Math.min(1, cameraBlend * 2) : cameraBlend
    camera.position.lerp(cameraPosition, followBlend)
    camera.lookAt(cameraTarget)

    if (now >= lastMessageUntil.current && useGameStore.getState().statusMessage) {
      useGameStore.getState().setStatusMessage('')
    }
    if (now - lastHudUpdate.current >= 140) {
      lastHudUpdate.current = now
      useGameStore.getState().setCombat(combat.getSnapshot(now))
    }
  })

  return (
    <>
      <color attach="background" args={['#aeb9b4']} />
      <fog attach="fog" args={['#aeb9b4', 18, 38]} />
      <ambientLight intensity={1.6} color="#d9dfd8" />
      <hemisphereLight args={['#e4ece6', '#59615b', 1.1]} />
      <directionalLight
        castShadow
        position={[-7, 12, 5]}
        intensity={3.15}
        color={sunTint}
        shadow-mapSize-width={1536}
        shadow-mapSize-height={1536}
        shadow-camera-left={-16}
        shadow-camera-right={16}
        shadow-camera-top={16}
        shadow-camera-bottom={-16}
        shadow-bias={-0.0002}
      />
      {storyEncounter
        ? <StoryEnvironment locationId={storyLocationId} activeTargetId={null} />
        : <AcademyYard />}
      <Suspense fallback={null}>
        <Physics gravity={[0, -9.81, 0]} colliders={false} paused={simulationPaused}>
          {storyEncounter ? <StoryCombatBounds /> : <AcademyYardColliders />}
          <PlayerCharacter
            bodyRef={playerBody}
            visualRef={playerVisual}
          leftArmRef={leftArm}
          rightArmRef={rightArm}
          leftLegRef={leftLeg}
          rightLegRef={rightLeg}
            dodgeGlowRef={dodgeGlow}
            animationStateRef={playerAnimationState}
            spawnPosition={[0, 0.98, playerSpawnZ]}
          />
          <TrainingDummy
            bodyRef={enemyBody}
            visualRef={enemyVisual}
            telegraphRef={enemyTelegraph}
            chestMaterialRef={enemyChestMaterial}
            animationStateRef={enemyAnimationState}
            modelId={storyOpponent.modelId}
          />
          {!storyEncounter && <Instructor visualRef={instructorVisual} />}
        </Physics>
      </Suspense>
    </>
  )
}
