import type { DialogueDefinition } from '../../game/dialogue/types'

export const instructorDialogue: DialogueDefinition = {
  id: 'academy-instructor',
  speaker: 'Instructor Vale',
  portraitLabel: 'V',
  text: 'This is a prototype training exercise. Defeat the sparring construct when you are ready.',
  choices: [
    { id: 'accept-training', label: 'Accept combat training', action: 'acceptQuest', questId: 'academy-combat-training' },
    { id: 'close', label: 'Close conversation', action: 'close' },
  ],
}

export const instructorPostQuestDialogue: DialogueDefinition = {
  id: 'academy-instructor-post-quest',
  speaker: 'Instructor Vale',
  portraitLabel: 'V',
  text: 'Training exercise complete. The next prototype objective is a short debrief. This yard is not part of the approved MVS story chronology.',
  choices: [
    { id: 'accept-review', label: 'Accept the prototype debrief', action: 'acceptQuest', questId: 'academy-training-review' },
    { id: 'close', label: 'Close conversation', action: 'close' },
  ],
}

export const instructorActiveQuestDialogue: DialogueDefinition = {
  id: 'academy-instructor-active-quest',
  speaker: 'Instructor Vale',
  portraitLabel: 'V',
  text: 'The sparring construct is ready when you are. Complete the exercise to continue.',
  choices: [{ id: 'close', label: 'Understood', action: 'close' }],
}

export const instructorCompleteDialogue: DialogueDefinition = {
  id: 'academy-instructor-prototype-complete',
  speaker: 'Instructor Vale',
  portraitLabel: 'V',
  text: 'That concludes this non-canon training prototype. MVS story progression will follow the approved chapter outline.',
  choices: [{ id: 'close', label: 'Close conversation', action: 'close' }],
}
