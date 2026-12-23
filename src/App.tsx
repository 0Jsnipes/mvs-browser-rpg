import {
  Suspense,
  useEffect,
  useCallback,
  useRef,
  useState,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { Canvas } from '@react-three/fiber'
import { PCFShadowMap } from 'three'
import { TouchControls } from './components/hud/TouchControls'
import { GameHud } from './components/hud/GameHud'
import { DialoguePanel, VampireSystem } from './components/hud/VampireSystem'
import { StoryCutscenePanel } from './components/hud/StoryCutscenePanel'
import {
  instructorActiveQuestDialogue,
  instructorCompleteDialogue,
  instructorDialogue,
  instructorPostQuestDialogue,
} from './content/dialogue/instructor'
import { storyDialogues } from './content/dialogue/storyDialogues'
import { getStoryChapter } from './content/story/chapters'
import { openingChapter } from './content/story/openingChapter'
import { storyCutscenes } from './content/story/cutscenes'
import { storyInteractions } from './content/story/interactions'
import { resolveStoryDialogueChoice } from './game/dialogue/storyDialogue'
import { getActiveStoryObjective } from './game/story/StoryEngine'
import { GameWorld } from './game/core/GameWorld'
import { createGameInput, setInputActive, type GameInputState } from './game/core/input'
import type { AttackInput } from './game/combat/types'
import { useGameStore } from './stores/gameStore'
import { useProgressStore } from './stores/progressStore'
import './App.css'

function interact() {
  const store = useGameStore.getState()
  if (store.activeOverlay || !store.pointerLocked) return
  if (store.developerArena) {
    if (store.instructorInRange) store.setActiveOverlay('dialogue')
    return
  }
  const nearby = store.nearbyStoryInteraction
  if (!nearby) return
  const interaction = storyInteractions.find((entry) => entry.id === nearby.id)
  const graph = interaction?.dialogueId ? storyDialogues[interaction.dialogueId] : undefined
  if (interaction?.kind === 'dialogue' && graph) {
    store.setStoryDialogue({ graphId: graph.id, nodeId: graph.startNodeId })
    store.setActiveOverlay('dialogue')
  } else {
    useProgressStore.getState().dispatchStoryEvent({ kind: 'interact', targetId: nearby.id })
  }
}

function App() {
  const shellRef = useRef<HTMLDivElement>(null)
  const inputRef = useRef<GameInputState>(createGameInput())
  const lockRequestPending = useRef(false)
  const tabToggleDown = useRef(false)
  const touchSession = useRef(false)
  const [touch, setTouch] = useState(
    () => window.matchMedia('(pointer: coarse)').matches || !document.body.requestPointerLock,
  )
  const setActive = useCallback((active: boolean) => {
    setInputActive(inputRef.current, active)
    useGameStore.getState().setPointerLocked(active)
  }, [])
  const enableTouch = useCallback(() => {
    if (useGameStore.getState().activeOverlay) return
    setTouch(true)
    touchSession.current = true
    setActive(true)
  }, [setActive])

  useEffect(() => {
    const shell = shellRef.current
    const canvas = shell?.querySelector('canvas')
    if (!shell || !canvas) return

    const suspend = () => {
      lockRequestPending.current = false
      setActive(false)
      if (document.pointerLockElement === canvas) document.exitPointerLock()
    }
    const leave = () => {
      tabToggleDown.current = false
      touchSession.current = false
      suspend()
    }
    // Touch uses the same simulation flag as pointer lock. Temporarily
    // suspend it while a modal is open, then resume only a live session.
    const unsubscribe = useGameStore.subscribe((store, prev) => {
      if (
        prev.developerArena !== store.developerArena ||
        (prev.playerHealth > 0 && store.playerHealth <= 0)
      ) {
        leave()
        if (prev.developerArena !== store.developerArena) Object.assign(inputRef.current, createGameInput())
      } else if (store.activeOverlay !== prev.activeOverlay) {
        if (store.activeOverlay) suspend()
        else if (touchSession.current) setActive(true)
      }
    })
    const onPointerLockChange = () => {
      const locked = document.pointerLockElement === canvas
      lockRequestPending.current = false
      if (locked && useGameStore.getState().activeOverlay) suspend()
      else if (!touchSession.current) setActive(locked)
    }
    const onPointerLockError = () => {
      if (lockRequestPending.current) enableTouch()
      lockRequestPending.current = false
    }
    const onVisibility = () => {
      if (document.hidden) leave()
    }
    const onMouseMove = (event: MouseEvent) => {
      if (document.pointerLockElement !== canvas) return
      inputRef.current.mouseDeltaX += event.movementX
      inputRef.current.mouseDeltaY += event.movementY
    }
    const onMouseDown = (event: MouseEvent) => {
      if (document.pointerLockElement !== canvas) return
      let attack: AttackInput | null = null
      if (event.button === 0) attack = 'light'
      if (event.button === 2) attack = 'heavy'
      if (attack) {
        event.preventDefault()
        inputRef.current.pendingAttacks.push(attack)
      }
    }
    const onKeyDown = (event: KeyboardEvent) => {
      const store = useGameStore.getState()
      if (event.code === 'Tab' && !event.shiftKey && store.activeOverlay !== 'dialogue') {
        if (tabToggleDown.current) return
        tabToggleDown.current = true
        if (store.activeOverlay === null) {
          event.preventDefault()
          store.setActiveOverlay('system')
          return
        }
        if (store.activeOverlay === 'system') {
          event.preventDefault()
          store.setActiveOverlay(null)
          return
        }
      }
      if (event.code === 'Escape' && store.activeOverlay) {
        event.preventDefault()
        store.setActiveOverlay(null)
        return
      }
      if (store.activeOverlay) return
      if (event.code === 'KeyE' && !event.repeat && store.pointerLocked) {
        event.preventDefault()
        interact()
        return
      }
      if (event.code === 'Escape' && touchSession.current) {
        leave()
        return
      }
      if (event.code === 'KeyR' && !event.repeat && store.playerHealth <= 0) {
        inputRef.current.resetPlayerQueued = true
        return
      }
      if (event.code === 'Backquote' && !event.repeat) {
        store.setDeveloperArena(!store.developerArena)
        return
      }
      if (!inputRef.current.pointerLocked) return

      const keys = inputRef.current.keys
      if (['KeyW', 'ArrowUp'].includes(event.code)) keys.forward = true
      if (['KeyS', 'ArrowDown'].includes(event.code)) keys.backward = true
      if (['KeyA', 'ArrowLeft'].includes(event.code)) keys.left = true
      if (['KeyD', 'ArrowRight'].includes(event.code)) keys.right = true
      if (event.code === 'Space' && !event.repeat) inputRef.current.jumpQueued = true
      if ((event.code === 'ShiftLeft' || event.code === 'ShiftRight') && !event.repeat)
        inputRef.current.dodgeQueued = true
      if (event.code === 'KeyR' && !event.repeat) inputRef.current.resetEnemyQueued = true
      if (
        [
          'KeyW',
          'KeyA',
          'KeyS',
          'KeyD',
          'ArrowUp',
          'ArrowDown',
          'ArrowLeft',
          'ArrowRight',
          'Space',
          'KeyR',
        ].includes(event.code)
      ) {
        event.preventDefault()
      }
    }
    const onKeyUp = (event: KeyboardEvent) => {
      if (event.code === 'Tab') {
        tabToggleDown.current = false
        return
      }
      if (useGameStore.getState().activeOverlay) return
      const keys = inputRef.current.keys
      if (['KeyW', 'ArrowUp'].includes(event.code)) keys.forward = false
      if (['KeyS', 'ArrowDown'].includes(event.code)) keys.backward = false
      if (['KeyA', 'ArrowLeft'].includes(event.code)) keys.left = false
      if (['KeyD', 'ArrowRight'].includes(event.code)) keys.right = false
    }
    const onContextMenu = (event: MouseEvent) => event.preventDefault()

    document.addEventListener('pointerlockchange', onPointerLockChange)
    document.addEventListener('pointerlockerror', onPointerLockError)
    document.addEventListener('visibilitychange', onVisibility)
    window.addEventListener('blur', leave)
    document.addEventListener('mousemove', onMouseMove)
    window.addEventListener('mousedown', onMouseDown)
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)
    shell.addEventListener('contextmenu', onContextMenu)

    return () => {
      unsubscribe()
      document.removeEventListener('pointerlockchange', onPointerLockChange)
      document.removeEventListener('pointerlockerror', onPointerLockError)
      document.removeEventListener('visibilitychange', onVisibility)
      window.removeEventListener('blur', leave)
      document.removeEventListener('mousemove', onMouseMove)
      window.removeEventListener('mousedown', onMouseDown)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
      shell.removeEventListener('contextmenu', onContextMenu)
      if (document.pointerLockElement === canvas) document.exitPointerLock()
    }
  }, [enableTouch, setActive])

  const activateGame = () => {
    const canvas = shellRef.current?.querySelector('canvas')
    if (touch) return enableTouch()
    if (!canvas || document.pointerLockElement === canvas || lockRequestPending.current) return
    lockRequestPending.current = true
    const fallback = () => {
      if (lockRequestPending.current) enableTouch()
      lockRequestPending.current = false
    }
    try {
      void canvas.requestPointerLock()?.catch(fallback)
    } catch {
      fallback()
    }
    window.setTimeout(() => {
      if (document.pointerLockElement !== canvas) lockRequestPending.current = false
    }, 300)
  }

  const activateFromSurface = (event: ReactPointerEvent<HTMLElement>) => {
    const target = event.target as HTMLElement
    if (target.closest('[data-ui]') || useGameStore.getState().activeOverlay) return
    if (event.pointerType === 'touch') enableTouch()
    else activateGame()
  }

  const activeOverlay = useGameStore((state) => state.activeOverlay)
  const setActiveOverlay = useGameStore((state) => state.setActiveOverlay)
  const developerArena = useGameStore((state) => state.developerArena)
  const activeStoryDialogue = useGameStore((state) => state.activeStoryDialogue)
  const setStoryDialogue = useGameStore((state) => state.setStoryDialogue)
  const progress = useProgressStore((state) => state.developerArena.quests)
  const story = useProgressStore((state) => state.story)
  const storyChapter = getStoryChapter(story.chapterId) ?? openingChapter
  const storyObjective = getActiveStoryObjective(storyChapter, story)
  const combat = developerArena || storyObjective?.event.kind === 'combatCompleted'
  const playing = useGameStore((s) => s.pointerLocked && !s.activeOverlay && (!combat || s.playerHealth > 0))
  const requestedCutsceneId =
    storyObjective?.event.kind === 'cutsceneCompleted' ? storyObjective.event.targetId : null

  useEffect(() => {
    if (developerArena || activeOverlay !== null || !requestedCutsceneId) return
    const cutscene = storyCutscenes.find((item) => item.id === requestedCutsceneId)
    if (!cutscene) return
    setActiveOverlay('cutscene')
  }, [
    activeOverlay,
    developerArena,
    requestedCutsceneId,
    setActiveOverlay,
    story.chapterId,
    story.missionId,
    story.missions,
  ])

  const instructorDialogueState =
    progress['academy-training-review']?.status === 'completed'
      ? instructorCompleteDialogue
      : progress['academy-combat-training']?.status === 'completed'
        ? instructorPostQuestDialogue
        : progress['academy-combat-training']?.status === 'active'
          ? instructorActiveQuestDialogue
          : instructorDialogue

  const handleDialogueChoice = (choice: { action: string; questId?: string }) => {
    if (choice.action === 'acceptQuest' && choice.questId) {
      const accepted = useProgressStore.getState().startQuest(choice.questId)
      if (accepted && choice.questId === 'academy-training-review') {
        useProgressStore.getState().dispatchQuestEvent({ kind: 'talkToNpc', targetId: 'academy-instructor' })
      }
    }
    setActiveOverlay(null)
  }

  const storyDialogueGraph = activeStoryDialogue ? storyDialogues[activeStoryDialogue.graphId] : undefined
  const storyDialogueNode = storyDialogueGraph?.nodes[activeStoryDialogue?.nodeId ?? ''] ?? null
  const storyDialogue = storyDialogueNode
    ? {
        id: `${storyDialogueGraph?.id ?? 'story-dialogue'}-${storyDialogueNode.id}`,
        speaker: storyDialogueNode.speaker,
        portraitLabel: storyDialogueNode.portraitLabel,
        text: storyDialogueNode.text,
        choices: storyDialogueNode.choices.map((choice) => ({
          id: choice.id,
          label: choice.label,
          action: 'close' as const,
        })),
      }
    : null

  const handleStoryDialogueChoice = (choiceId: string) => {
    const current = useGameStore.getState().activeStoryDialogue
    const graph = current ? storyDialogues[current.graphId] : undefined
    if (!current || !graph) return
    const result = resolveStoryDialogueChoice(graph, current.nodeId, choiceId)
    if (result.event) useProgressStore.getState().dispatchStoryEvent(result.event)
    if (result.closed || result.nodeId === null) {
      setStoryDialogue(null)
      setActiveOverlay(null)
    } else {
      setStoryDialogue({ graphId: current.graphId, nodeId: result.nodeId })
    }
  }

  const completeCutscene = () => {
    if (requestedCutsceneId)
      useProgressStore
        .getState()
        .dispatchStoryEvent({ kind: 'cutsceneCompleted', targetId: requestedCutsceneId })
    setActiveOverlay(null)
  }

  return (
    <main
      className={touch ? 'game-shell has-touch' : 'game-shell'}
      onPointerDownCapture={(event) => {
        if (event.pointerType === 'touch' && !touch) setTouch(true)
      }}
      ref={shellRef}
      onPointerDown={activateFromSurface}
      aria-label={developerArena ? 'MVS Developer Combat Arena' : 'MVS Story Mode'}
    >
      <Canvas
        className="game-canvas"
        shadows={{ type: PCFShadowMap }}
        dpr={[1, touch ? 1.2 : 1.5]}
        gl={{ antialias: true, powerPreference: 'high-performance' }}
        camera={{ position: [0, 5, 10], fov: 48, near: 0.1, far: 80 }}
        fallback={<div className="webgl-fallback">Enable WebGL in your browser to play.</div>}
      >
        <Suspense fallback={null}>
          <GameWorld inputRef={inputRef} />
        </Suspense>
      </Canvas>
      {touch && playing && <TouchControls inputRef={inputRef} combat={combat} onInteract={interact} />}
      <GameHud
        onActivate={activateGame}
        onOpenSystem={() => setActiveOverlay('system')}
        onResetEnemy={() => {
          inputRef.current.resetEnemyQueued = true
        }}
        onResetPlayer={() => {
          inputRef.current.resetPlayerQueued = true
        }}
      />
      {activeOverlay === 'system' && (
        <VampireSystem
          onClose={() => setActiveOverlay(null)}
          onResetTarget={
            combat
              ? () => {
                  inputRef.current.resetEnemyQueued = true
                  setActiveOverlay(null)
                }
              : undefined
          }
        />
      )}
      {activeOverlay === 'dialogue' && developerArena && (
        <DialoguePanel
          dialogue={instructorDialogueState}
          onChoice={handleDialogueChoice}
          onClose={() => setActiveOverlay(null)}
        />
      )}
      {activeOverlay === 'dialogue' && !developerArena && storyDialogue && (
        <DialoguePanel
          dialogue={storyDialogue}
          onChoice={(choice) => handleStoryDialogueChoice(choice.id)}
          onClose={() => {
            setStoryDialogue(null)
            setActiveOverlay(null)
          }}
        />
      )}
      {activeOverlay === 'cutscene' && requestedCutsceneId && (
        <StoryCutscenePanel
          key={requestedCutsceneId}
          cutscene={storyCutscenes.find((item) => item.id === requestedCutsceneId)!}
          onComplete={completeCutscene}
        />
      )}
    </main>
  )
}

export default App
