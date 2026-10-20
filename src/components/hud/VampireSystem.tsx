import { useState } from 'react'
import { academyTrainingQuests } from '../../content/quests/academyTraining'
import { futureAbilityUnlocks } from '../../content/abilities/unlocks'
import type { DialogueChoiceDefinition, DialogueDefinition } from '../../game/dialogue/types'
import { experienceIntoLevel, XP_PER_LEVEL } from '../../game/progression/progression'
import { useGameStore } from '../../stores/gameStore'
import { useProgressStore } from '../../stores/progressStore'
import './VampireSystem.css'

type SystemSection = 'Status' | 'Quests' | 'Skills' | 'Inventory'

export function VampireSystem({ onClose }: { onClose: () => void }) {
  const [section, setSection] = useState<SystemSection>('Status')
  const level = useProgressStore((state) => state.level)
  const xp = useProgressStore((state) => state.xp)
  const attributes = useProgressStore((state) => state.attributes)
  const resetProgress = useProgressStore((state) => state.resetProgress)
  const saveStatus = useProgressStore((state) => state.saveStatus)
  const recoveryMessage = useProgressStore((state) => state.recoveryMessage)
  const health = useGameStore((state) => state.playerHealth)
  const maxHealth = useGameStore((state) => state.playerMaxHealth)
  const stamina = useGameStore((state) => state.playerStamina)
  const maxStamina = useGameStore((state) => state.playerMaxStamina)
  const xpPercent = (experienceIntoLevel(xp) / XP_PER_LEVEL) * 100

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
      <div className="system-content">
        {section === 'Status' && (
          <div className="status-view">
            <div className="identity-block"><span className="identity-mark">Q</span><div><small>CHARACTER // INITIATE</small><h3>Quinn</h3><p>Academy Training Prototype</p></div><b className="system-level">LV <i>{String(level).padStart(2, '0')}</i></b></div>
            <div className="system-bars">
              <SystemMeter label="HEALTH" value={health} max={maxHealth} />
              <SystemMeter label="STAMINA" value={stamina} max={maxStamina} />
              <div className="system-meter"><div className="system-meter-label"><span>EXPERIENCE</span><span>{experienceIntoLevel(xp)} / {XP_PER_LEVEL} · {xp} TOTAL</span></div><div className="system-meter-track"><i style={{ width: xpPercent + '%' }} /></div></div>
            </div>
            <div className="attributes-block"><div className="system-subhead"><span>CHARACTER ATTRIBUTES</span><small>PROTOTYPE VALUES</small></div><div className="attribute-grid">{Object.entries(attributes).map(([key, value]) => <div key={key}><span>{key.toUpperCase()}</span><b>{value}</b></div>)}</div></div>
            <div className="canon-note">This training yard is a non-canon prototype. Character growth and chapter placement remain subject to the approved MVS outline.</div>
            {recoveryMessage && <div className="canon-note">{recoveryMessage}</div>}
            <button className="reset-progress" type="button" onClick={() => { if (window.confirm('Start a new game and reset saved progress?')) resetProgress() }}>NEW GAME / RESET PROGRESS</button>
          </div>
        )}
        {section === 'Quests' && <QuestList />}
        {section === 'Skills' && <SkillsList />}
        {section === 'Inventory' && <div className="empty-system"><span>◇</span><h3>INVENTORY</h3><p>Equipment and item storage are planned for a later phase.</p></div>}
      </div>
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
  return <div className="quest-list">
    <div className="system-subhead"><span>ACADEMY // PROTOTYPE</span><small>NON-CANON EXERCISES</small></div>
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
    <p className="quest-chronology-note">Story chapters and quest chronology will be connected after the canonical outline is approved.</p>
  </div>
}

function SkillsList() {
  const unlockedSkillIds = useProgressStore((state) => state.unlockedSkillIds)
  return <div className="skill-list">
    <div className="system-subhead"><span>SUPERNATURAL DISCIPLINES</span><small>LOCKED UNTIL STORY REQUIREMENTS</small></div>
    {futureAbilityUnlocks.map((ability) => <article className="skill-entry" key={ability.id}>
      <span className={'skill-rune rune-' + ability.discipline}>{ability.discipline === 'blood' ? 'B' : 'S'}</span>
      <div><h3>{ability.name} <small>{unlockedSkillIds.includes(ability.id) ? 'UNLOCKED' : 'LOCKED'}</small></h3><p>{ability.description}</p><span>Requires level {ability.requiredLevel}, {ability.requiredQuestIds[0]}, and approved chapter placement.</span></div>
    </article>)}
    <p className="quest-chronology-note">No blood or shadow abilities are available in this early training prototype.</p>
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
    <header><span className="dialogue-portrait">{dialogue.portraitLabel}</span><div><small>ACADEMY // PROTOTYPE</small><h2 id="dialogue-speaker">{dialogue.speaker}</h2></div><button type="button" onClick={onClose} aria-label="Close dialogue">×</button></header>
    <p className="dialogue-text">{dialogue.text}</p>
    <div className="dialogue-choices">{dialogue.choices.map((choice, index) => <button type="button" key={choice.id} autoFocus={index === 0} onClick={() => onChoice(choice)}><kbd>{index + 1}</kbd>{choice.label}<span>↗</span></button>)}</div>
    <footer>CLICK OR ENTER TO CHOOSE · ESC TO CLOSE</footer>
  </section></div>
}
