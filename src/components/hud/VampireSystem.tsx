import { AcademyNavigation } from './AcademyNavigation'
import { useState } from 'react'
import { academyTrainingQuests } from '../../content/quests/academyTraining'
import { getStoryChapter, storyChapters } from '../../content/story/chapters'
import { storyAbilityUnlocks } from '../../content/abilities/unlocks'
import { canUnlockAbility } from '../../content/abilities/unlocks'
import type { DialogueChoiceDefinition, DialogueDefinition } from '../../game/dialogue/types'
import { experienceIntoLevel, XP_PER_LEVEL } from '../../game/progression/progression'
import { getActiveStoryMission, getStoryTimedObjectives } from '../../game/story/StoryEngine'
import { useGameStore } from '../../stores/gameStore'
import { useProgressStore } from '../../stores/progressStore'
import './VampireSystem.css'

type SystemSection = 'Status' | 'Quests' | 'Skills' | 'Inventory'

export function VampireSystem({ onClose, onResetTarget }: { onClose: () => void; onResetTarget?: () => void }) {
  const [section, setSection] = useState<SystemSection>('Status')
  const level = useProgressStore((state) => state.level)
  const xp = useProgressStore((state) => state.xp)
  const attributes = useProgressStore((state) => state.attributes)
  const story = useProgressStore((state) => state.story)
  const resetProgress = useProgressStore((state) => state.resetProgress)
  const saveStatus = useProgressStore((state) => state.saveStatus)
  const recoveryMessage = useProgressStore((state) => state.recoveryMessage)
  const health = useGameStore((state) => state.playerHealth)
  const maxHealth = useGameStore((state) => state.playerMaxHealth)
  const stamina = useGameStore((state) => state.playerStamina)
  const maxStamina = useGameStore((state) => state.playerMaxStamina)
  const xpPercent = (experienceIntoLevel(xp) / XP_PER_LEVEL) * 100
  const currentChapter = getStoryChapter(story.chapterId)
  const currentMission = currentChapter ? getActiveStoryMission(currentChapter, story) : null

  return (
    <div className="system-backdrop" data-ui data-ui-modal>
    <section
      className="vampire-system"
      role="dialog"
      aria-modal="true"
      aria-labelledby="system-title"
      data-ui
      data-ui-modal
      onKeyDown={(event) => {
        const sections: SystemSection[] = ['Status', 'Quests', 'Skills', 'Inventory']
        const index = Number(event.key) - 1
        if (index >= 0 && index < sections.length) setSection(sections[index])
      }}
    >
      <header className="system-header">
        <div className="system-sigil" aria-hidden="true">V</div>
        <div><p className="system-kicker">MVS // CHARACTER INTERFACE</p><h2 id="system-title">VAMPIRE SYSTEM</h2></div>
        <button className="system-close" type="button" onClick={onClose} aria-label="Close Vampire System" autoFocus>× <kbd>ESC</kbd></button>
      </header>
      <nav className="system-tabs" aria-label="Vampire System sections">
        {(['Status', 'Quests', 'Skills', 'Inventory'] as const).map((tab) => (
          <button key={tab} className={section === tab ? 'selected' : ''} type="button" onClick={() => setSection(tab)} aria-pressed={section === tab}>{tab}</button>
        ))}
      </nav>
      <div className="system-content" key={section}>
        {section === 'Status' && (
          <div className="status-view">
            <div className="identity-block"><span className="identity-mark">Q</span><div><small>CHARACTER // INITIATE</small><h3>Quinn</h3><p>{currentMission?.title ?? currentChapter?.title ?? 'Story Mode'}</p></div><b className="system-level">LV <i>{String(level).padStart(2, '0')}</i></b></div>
            <div className="system-bars">
              <SystemMeter label="HEALTH" value={health} max={maxHealth} />
              <SystemMeter label="STAMINA" value={stamina} max={maxStamina} />
              <div className="system-meter"><div className="system-meter-label"><span>EXPERIENCE</span><span>{experienceIntoLevel(xp)} / {XP_PER_LEVEL} · {xp} TOTAL</span></div><div className="system-meter-track"><i style={{ width: xpPercent + '%' }} /></div></div>
            </div>
            <div className="attributes-block"><div className="system-subhead"><span>CHARACTER ATTRIBUTES</span><small>PROTOTYPE VALUES</small></div><div className="attribute-grid">{Object.entries(attributes).map(([key, value]) => <div key={key}><span>{key.toUpperCase()}</span><b>{value}</b></div>)}</div></div>
            <div className="canon-note">Story progress and arena quests save separately.</div>
            {recoveryMessage && <div className="canon-note">{recoveryMessage}</div>}
            <button className="reset-progress" type="button" onClick={() => { if (window.confirm('Start a new game and reset saved progress?')) resetProgress() }}>NEW GAME / RESET PROGRESS</button>
          </div>
        )}
        {section === 'Quests' && <QuestList />}
        {section === 'Skills' && <SkillsList />}
        {section === 'Inventory' && <div className="empty-system"><span>◇</span><h3>INVENTORY</h3><p>Equipment and item storage are planned for a later phase.</p></div>}
      </div>
      <AcademyNavigation onResetTarget={onResetTarget} />
      <footer className="system-footer"><span>LOCAL PROFILE // {saveStatus === 'unavailable' ? 'SAVE UNAVAILABLE' : saveStatus === 'recovered' ? 'SAVE RECOVERED' : saveStatus === 'unsupported' ? 'NEWER SAVE VERSION' : 'AUTOSAVE READY'}</span><span>1–4 SECTIONS · TAB / ESC TO RETURN</span></footer>
    </section>
    </div>
  )
}

function SystemMeter({ label, value, max }: { label: string; value: number; max: number }) {
  const percent = max ? Math.max(0, Math.min(100, value / max * 100)) : 0
  return <div className="system-meter"><div className="system-meter-label"><span>{label}</span><span>{Math.round(value)} / {max}</span></div><div className="system-meter-track"><i style={{ width: percent + '%' }} /></div></div>
}

function QuestList() {
  const quests = useProgressStore((state) => state.developerArena.quests)
  const story = useProgressStore((state) => state.story)
  const chapter = getStoryChapter(story.chapterId)
  const activeMission = chapter ? getActiveStoryMission(chapter, story) : null
  return <div className="quest-list">
    <div className="system-subhead"><span>STORY // {chapter?.title.toUpperCase() ?? 'CHAPTER'}</span><small>CHAPTER PROGRESS</small></div>
    {(chapter?.missions ?? []).map((mission) => {
      const progress = story.missions[mission.id]
      const objective = mission.objectives[Math.min(progress.objectiveIndex, mission.objectives.length - 1)]
      return <article className={'quest-entry quest-' + progress.status} key={mission.id}>
        <div className="quest-entry-heading"><h3>{mission.title}</h3><span>{progress.status === 'active' ? 'ACTIVE' : progress.status.toUpperCase()}</span></div>
        <p>{mission.summary}</p>
        <div className="quest-objective"><b>{progress.status === 'completed' ? '✓' : String(Math.min(progress.objectiveIndex + 1, mission.objectives.length)).padStart(2, '0')}</b>{progress.status === 'completed' ? 'Mission complete' : progress.status === 'locked' ? 'Complete the previous mission' : objective?.description}</div>
      </article>
    })}
    {storyChapters.flatMap(getStoryTimedObjectives).filter((definition) => story.timedObjectives[definition.id]).map((definition) => {
      const progress = story.timedObjectives[definition.id]
      return <article className={'quest-entry quest-' + (progress.completed ? 'completed' : 'active')} key={definition.id}>
        <div className="quest-entry-heading"><h3>Direct Sunlight</h3><span>{progress.completed ? 'COMPLETED' : 'ACTIVE'}</span></div>
        <p>{definition.description}</p>
        <div className="quest-objective"><b>{progress.completed ? '✓' : '08'}</b>{progress.completed ? 'Avoidance period complete' : 'Time outside direct sunlight is being tracked'}</div>
        <small>REWARD // {definition.xpReward} XP</small>
      </article>
    })}
    <div className="system-subhead"><span>DEVELOPER ARENA</span><small>SEPARATE PROTOTYPE QUESTS</small></div>
    {academyTrainingQuests.map((definition) => {
      const progress = quests[definition.id]
      const objective = definition.objectives[Math.min(progress.objectiveIndex, definition.objectives.length - 1)]
      return <article className={'quest-entry quest-' + progress.status} key={definition.id}>
        <div className="quest-entry-heading"><h3>{definition.title}</h3><span>{progress.status.toUpperCase()}</span></div>
        <p>{definition.summary}</p>
        <div className="quest-objective"><b>{progress.status === 'completed' ? '✓' : String(Math.min(progress.objectiveIndex + 1, definition.objectives.length)).padStart(2, '0')}</b>{progress.status === 'completed' ? 'Exercise complete' : progress.status === 'locked' ? 'Requires: ' + (definition.prerequisites?.join(', ') ?? '') : objective?.description}</div>
        <small>REWARD // {definition.rewardXp} XP {definition.prototypeOnly ? '· PROTOTYPE' : ''}</small>
      </article>
    })}
    <p className="quest-chronology-note">{activeMission ? `Current story location: ${activeMission.locationId.replaceAll('-', ' ')}.` : 'The current chapter is complete.'} Arena quest rewards remain independent of story objectives.</p>
  </div>
}

function SkillsList() {
  const unlockedSkillIds = useProgressStore((state) => state.unlockedSkillIds)
  const level = useProgressStore((state) => state.level)
  const story = useProgressStore((state) => state.story)
  const quests = useProgressStore((state) => state.developerArena.quests)
  const completedQuestIds = Object.entries(quests).filter(([, progress]) => progress.status === 'completed').map(([id]) => id)
  const completedMissionIds = [...new Set([...story.completedMissionIds, ...Object.entries(story.missions).filter(([, progress]) => progress.status === 'completed').map(([id]) => id)])]
  return <div className="skill-list">
    <div className="system-subhead"><span>SUPERNATURAL DISCIPLINES</span><small>STORY-GATED</small></div>
    {storyAbilityUnlocks.map((ability) => {
      const eligible = canUnlockAbility(ability, level, story.chapterId, completedQuestIds, completedMissionIds, story.flags)
      const unlocked = unlockedSkillIds.includes(ability.id) || eligible
      const requirements = [
        `Level ${ability.requiredLevel}`,
        ...(ability.requiredQuestIds.length ? [`Quest: ${ability.requiredQuestIds.join(', ')}`] : []),
        ...(ability.requiredMissionIds?.length ? [`Mission: ${ability.requiredMissionIds.join(', ')}`] : []),
        ...(ability.requiredStoryFlags?.length ? [`Story: ${ability.requiredStoryFlags.map((flag) => flag.replaceAll('-', ' ')).join(', ')}`] : []),
      ].join(' · ')
      return <article className="skill-entry" key={ability.id}>
      <span className={'skill-rune rune-' + ability.discipline}>{ability.discipline === 'blood' ? 'B' : 'S'}</span>
      <div><h3>{ability.name} <small>{unlocked ? 'UNLOCKED' : eligible ? 'AVAILABLE' : 'LOCKED'}</small></h3><p>{ability.description}</p><span>{unlocked ? 'Story progression requirement met.' : `Requires ${requirements}.`}</span></div>
    </article>})}
    <p className="quest-chronology-note">These are prototype story gates. Their labels persist across chapters; combat actions for these skills are not yet bound to player inputs.</p>
  </div>
}

export function DialoguePanel({
  dialogue,
  onChoice,
  onClose,
}: {
  dialogue: DialogueDefinition
  onChoice: (choice: DialogueChoiceDefinition) => void
  onClose: () => void
}) {
  return <div className="dialogue-backdrop" data-ui data-ui-modal onClick={(event) => {
    if (event.target === event.currentTarget) onClose()
  }}><section className="dialogue-panel" role="dialog" aria-modal="true" aria-labelledby="dialogue-speaker" data-ui data-ui-modal>
    <header><span className="dialogue-portrait">{dialogue.portraitLabel}</span><div><small>STORY MODE // INTERACTION</small><h2 id="dialogue-speaker">{dialogue.speaker}</h2></div><button type="button" onClick={onClose} aria-label="Close dialogue">×</button></header>
    <p className="dialogue-text">{dialogue.text}</p>
    <div className="dialogue-choices">{dialogue.choices.map((choice, index) => <button type="button" key={choice.id} autoFocus={index === 0} onClick={() => onChoice(choice)}><kbd>{index + 1}</kbd>{choice.label}<span>↗</span></button>)}</div>
    <footer>CLICK OR ENTER TO CHOOSE · ESC TO CLOSE</footer>
  </section></div>
}
