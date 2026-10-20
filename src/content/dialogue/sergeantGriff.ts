import type { StoryDialogueGraph } from '../../game/dialogue/types'

export const sergeantGriffDepartureDialogue: StoryDialogueGraph = {
  id: 'sergeant-griff-departure',
  startNodeId: 'departure',
  nodes: {
    departure: {
      id: 'departure',
      speaker: 'Sergeant Griff',
      portraitLabel: 'G',
      text: 'Griff says the vehicle is waiting and it is time for Quinn to leave for military school.',
      choices: [
        {
          id: 'depart-with-griff',
          label: 'Leave with Sergeant Griff',
          event: { kind: 'dialogueChoice', targetId: 'depart-with-griff' },
        },
      ],
    },
  },
}

export const openingStoryDialogues: Record<string, StoryDialogueGraph> = {
  [sergeantGriffDepartureDialogue.id]: sergeantGriffDepartureDialogue,
}
