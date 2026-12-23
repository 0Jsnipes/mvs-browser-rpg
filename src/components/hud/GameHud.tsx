import { modalTrigger } from './touch'
import { AcademyNavigation } from './AcademyNavigation'
import type { CSSProperties } from 'react'
import { useGameStore } from '../../stores/gameStore'
import { useProgressStore } from '../../stores/progressStore'
import { academyTrainingQuests } from '../../content/quests/academyTraining'
import { getStoryChapter } from '../../content/story/chapters'
import { getActiveStoryMission, getActiveStoryObjective } from '../../game/story/StoryEngine'
import { StoryHud } from './StoryHud'
import './GameHud.css'

function Meter({
  label,
  value,
  max,
  tone,
}: {
  label: string
  value: number
  max: number
  tone: 'health' | 'stamina' | 'enemy'
}) {
  const percent = max > 0 ? Math.max(0, Math.min(100, (value / max) * 100)) : 0
  return (
    <div className={`meter meter-${tone}`}>
      <div className="meter-meta"><span>{label}</span><span>{value} / {max}</span></div>
      <div className="meter-track" role="meter" aria-label={label} aria-valuenow={value} aria-valuemin={0} aria-valuemax={max}>
        <span className="meter-fill" style={{ '--meter-fill': `${percent}%` } as CSSProperties} />
      </div>
    </div>
  )
}

interface GameHudProps {
  onActivate: () => void
  onOpenSystem: () => void
  onResetEnemy: () => void
  onResetPlayer: () => void
}

export function GameHud({ onActivate, onOpenSystem, onResetEnemy, onResetPlayer }: GameHudProps) {
  const pointerLocked = useGameStore((state) => state.pointerLocked)
  const playerHealth = useGameStore((state) => state.playerHealth)
  const playerMaxHealth = useGameStore((state) => state.playerMaxHealth)
  const playerStamina = useGameStore((state) => state.playerStamina)
  const playerMaxStamina = useGameStore((state) => state.playerMaxStamina)
  const playerActionState = useGameStore((state) => state.playerActionState)
  const currentAttackLabel = useGameStore((state) => state.currentAttackLabel)
  const queuedInput = useGameStore((state) => state.queuedInput)
  const enemyHealth = useGameStore((state) => state.enemyHealth)
  const enemyMaxHealth = useGameStore((state) => state.enemyMaxHealth)
  const enemyActionState = useGameStore((state) => state.enemyActionState)
  const enemyIntent = useGameStore((state) => state.enemyIntent)
  const dodgeReady = useGameStore((state) => state.dodgeReady)
  const dodgeRemainingMs = useGameStore((state) => state.dodgeRemainingMs)
  const developerArena = useGameStore((state) => state.developerArena)
  const statusMessage = useGameStore((state) => state.statusMessage)
  const instructorInRange = useGameStore((state) => state.instructorInRange)
  const activeOverlay = useGameStore((state) => state.activeOverlay)
  const level = useProgressStore((state) => state.level)
  const story = useProgressStore((state) => state.story)
  const chapter = getStoryChapter(story.chapterId)
  const storyMission = chapter ? getActiveStoryMission(chapter, story) : null
  const objective = chapter ? getActiveStoryObjective(chapter, story) : null
  const storyCombat = !developerArena && storyMission?.activity === 'combat' && objective?.event.kind === 'combatCompleted'
  const targetName = storyCombat ? storyMission?.combatEncounter?.displayName : null
  const questStates = useProgressStore((state) => state.developerArena.quests)
  const trackedQuest = academyTrainingQuests.find((quest) => questStates[quest.id]?.status === 'active')
    ?? academyTrainingQuests.find((quest) => quest.prerequisites?.length && questStates[quest.id]?.status === 'available')
  const trackedProgress = trackedQuest ? questStates[trackedQuest.id] : null
  const trackedObjective = trackedQuest && trackedProgress
    ? trackedQuest.objectives[trackedProgress.objectiveIndex]
    : null

  const dummyLabel = enemyActionState === 'dead'
    ? 'DEFEATED'
    : enemyIntent === 'windup'
      ? 'TELEGRAPHING'
      : enemyIntent === 'active'
        ? 'STRIKING'
        : enemyIntent === 'recovery'
          ? 'RECOVERING'
          : 'SPARRING'

  if (!developerArena && !storyCombat) return <StoryHud onActivate={onActivate} onOpenSystem={onOpenSystem} />

  return (
    <div inert={!!activeOverlay} className={`hud ${pointerLocked ? 'hud-locked' : ''}`}>
      <header className="hud-header">
        <div className="academy-mark">
          <div className="academy-mark-icon" aria-hidden="true"><span /></div>
          <div>
            <p className="eyebrow">MVS / {storyCombat ? 'CAMPAIGN' : 'TRAINING'}</p>
            <p className="academy-name">{storyCombat ? storyMission?.locationId.replaceAll('-', ' ').toUpperCase() : 'THE ACADEMY'}</p>
          </div>
        </div>
        <div className="instance-tag"><span className="live-dot" /> SOLO INSTANCE <i /> {storyCombat ? 'STORY COMBAT' : 'DEVELOPER ARENA'}</div>
        <button className="system-open" data-ui type="button" {...modalTrigger(onOpenSystem)}><span>Vampire </span>System <kbd>TAB</kbd></button>
      </header>

      <section className="enemy-card" aria-label="Enemy status">
        <div className="card-heading">
          <div>
            <p className="eyebrow">TARGET // 001</p>
            <h1>{targetName?.toUpperCase() ?? 'SPARRING CONSTRUCT'}</h1>
          </div>
          <span className={`enemy-state state-${enemyActionState === 'dead' ? 'dead' : enemyIntent}`}>
            {dummyLabel}
          </span>
        </div>
        <Meter label="INTEGRITY" value={enemyHealth} max={enemyMaxHealth} tone="enemy" />
        <button className="text-button reset-dummy" data-ui type="button" onClick={onResetEnemy}>
          <span aria-hidden="true">↻</span> RESET TARGET
        </button>
      </section>

      {storyCombat && objective && (
        <aside className="quest-tracker" aria-label="Story objective">
          <div><span>MISSION</span></div>
          <h3>{storyMission?.title}</h3>
          <p>{objective.description}</p>
        </aside>
      )}

      {developerArena && trackedQuest && trackedObjective && (
        <aside className="quest-tracker" aria-label="Tracked quest">
          <div><span>{trackedProgress?.status === 'active' ? 'ACTIVE OBJECTIVE' : 'NEXT OBJECTIVE'}</span><b>ARENA</b></div>
          <h3>{trackedQuest.title}</h3>
          <p>{trackedObjective.description}</p>
        </aside>
      )}

      {developerArena && instructorInRange && !activeOverlay && pointerLocked && (
        <div className="interact-hint"><kbd>E</kbd><span>SPEAK WITH INSTRUCTOR VALE</span></div>
      )}

      <div className="reticle" aria-hidden="true"><i /><i /><i /><i /><span /></div>
      <div className="focus-note" aria-hidden="true">
        <span className="focus-line" />
        <span>ENGAGE TARGET</span>
        <span className="focus-line" />
      </div>

      <section className="player-card" aria-label="Player status">
        <div className="player-card-top">
          <div className="portrait-seal"><span>V</span></div>
          <div className="player-identity">
            <p className="eyebrow">TRAINEE // INITIATE</p>
            <h2>THE UNBOUND</h2>
          </div>
          <div className="level-stamp"><span>LVL</span><b>{String(level).padStart(2, '0')}</b></div>
        </div>
        <Meter label="VITALITY" value={playerHealth} max={playerMaxHealth} tone="health" />
        <Meter label="STAMINA" value={playerStamina} max={playerMaxStamina} tone="stamina" />
        <div className="combat-readout">
          <span className={`action-state state-${playerActionState}`}>
            <i /> {currentAttackLabel ?? playerActionState.toUpperCase()}
          </span>
          {queuedInput && <span className="queued-readout">NEXT <b>{queuedInput.toUpperCase()}</b></span>}
        </div>
      </section>

      <section className="action-tray" aria-label="Combat controls">
        <div className="action-slots">
          <div className="action-slot"><kbd>LMB</kbd><span><b>LIGHT</b><small>CHAIN</small></span><em>01</em></div>
          <div className="action-slot action-slot-heavy"><kbd>RMB</kbd><span><b>HEAVY</b><small>FINISHER</small></span><em>02</em></div>
          <div className={`action-slot action-slot-dodge ${dodgeReady ? '' : 'slot-cooling'}`}>
            <kbd>⇧</kbd><span><b>DODGE</b><small>{dodgeReady ? 'READY' : `${(dodgeRemainingMs / 1000).toFixed(1)} SEC`}</small></span><em>03</em>
          </div>
          <div className="action-slot action-slot-jump"><kbd>␣</kbd><span><b>JUMP</b><small>MOBILITY</small></span><em>04</em></div>
        </div>
        <div className="tray-label"><span>COMBAT DISCIPLINES</span><i /><span>ACADEMY ISSUE / 01</span></div>
      </section>

      <aside className="movement-hints">
        <span className="eyebrow">MOVEMENT</span>
        <div className="movement-keys"><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd></div>
        <span className="hint-divider" />
        <span className="mouse-hint"><b>⤢</b> MOUSE LOOK</span>
        {enemyActionState === 'dead' && <span className="defeat-hint">TARGET DOWN · RESET TO RETRY</span>}
      </aside>

      {developerArena && !pointerLocked && playerHealth > 0 && (
        <aside className="developer-panel" data-ui>
          <div className="developer-heading"><span>DEV ARENA</span><b>~ / CLOSE</b></div>
          <p>ABILITY TEST CHAMBER <i>PHASE 01</i></p>
          <div className="developer-slot"><span>01</span><b>BLOOD DISCIPLINE</b><em>PHASE 02</em></div>
          <div className="developer-slot"><span>02</span><b>SHADOW DISCIPLINE</b><em>PHASE 02</em></div>
          <small>COMBAT SANDBOX ONLINE · R RESETS TARGET</small>
        </aside>
      )}

      <div className={`toast ${statusMessage ? 'toast-visible' : ''}`} role="status" aria-live="polite">
        <span />{statusMessage}
      </div>

      {playerHealth <= 0 && !activeOverlay && (
        <div className="focus-overlay" data-ui>
          <div className="focus-card">
            <p className="eyebrow">MVS // COMBAT</p>
            <h2>DEFEATED</h2>
            <p className="focus-copy">Return to the fight with full vitality and stamina.</p>
            <button className="focus-enter" data-ui type="button" onClick={() => { onResetPlayer(); onActivate() }}>
              <span>Recover</span>
            </button>
            <a className="academy-title" href={window.location.pathname} aria-label="Return to title">Title</a>
          </div>
        </div>
      )}

      {!pointerLocked && playerHealth > 0 && !activeOverlay && (
        <div className="focus-overlay">
          <div className="focus-card">
            <div className="focus-crest">M</div>
            <p className="eyebrow">MVS // COMBAT</p>
            <h2>{storyCombat ? 'ENTER COMBAT' : 'ENTER THE YARD'}</h2>
            <p className="focus-copy">{storyCombat ? storyMission?.title : 'A separate arena for combat testing.'}</p>
            <button className="focus-enter" data-ui type="button" onClick={onActivate}>
              <span>Take control</span>
            </button>
            <div className="focus-footnote"><span className="desktop-help">ESC TO RELEASE · SOLO SESSION</span><span className="touch-help">Left stick to move · Swipe to look</span></div>
            <AcademyNavigation onResetTarget={onResetEnemy} />
          </div>
        </div>
      )}

      <footer className="hud-footer">
        <span>MVS // ACADEMY</span>
        <span>{storyCombat ? storyMission?.title.toUpperCase() : 'DEVELOPER ARENA'}</span>
        <button className="developer-toggle" data-ui type="button" onClick={() => useGameStore.getState().setDeveloperArena(!developerArena)}>
          {developerArena ? 'CLOSE LAB' : 'DEV LAB'} <kbd>~</kbd>
        </button>
      </footer>
    </div>
  )
}
