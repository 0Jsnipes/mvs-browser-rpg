import type { StoryDialogueGraph } from '../../game/dialogue/types'

function branchDialogue(id: string, speaker: string, portraitLabel: string, prompt: string, firstReply: string, secondReply: string, eventTargetId: string): StoryDialogueGraph {
  return {
    id,
    startNodeId: 'opening',
    nodes: {
      opening: {
        id: 'opening', speaker, portraitLabel, text: prompt,
        choices: [
          { id: 'ask-directly', label: 'Ask for a direct answer', nextNodeId: 'direct' },
          { id: 'ask-context', label: 'Ask what changed', nextNodeId: 'context' },
        ],
      },
      direct: {
        id: 'direct', speaker, portraitLabel, text: firstReply,
        choices: [{ id: 'continue-direct', label: 'Understood', event: { kind: 'dialogueChoice', targetId: eventTargetId } }],
      },
      context: {
        id: 'context', speaker, portraitLabel, text: secondReply,
        choices: [{ id: 'continue-context', label: 'Keep moving', event: { kind: 'dialogueChoice', targetId: eventTargetId } }],
      },
    },
  }
}

export const campaignDialogues: Record<string, StoryDialogueGraph> = {
  'assessment-guidance': branchDialogue(
    'assessment-guidance', 'Assessment Supervisor', 'A',
    'The cadets are being assessed. What does Quinn want to know?',
    'The tests are meant to record what each cadet can do today.',
    'The results will shape how the academy groups its cadets.',
    'assessment-guidance',
  ),
  'request-extraction': branchDialogue(
    'request-extraction', 'Squad Radio', 'R',
    'The squad is regrouping at the outpost. How should Quinn respond?',
    'Confirm the position and prepare to move.',
    'Keep the report short; the team needs a clear route out.',
    'request-extraction',
  ),
  'arrival-choice': branchDialogue(
    'arrival-choice', 'Squad Radio', 'R',
    'A call asks for help as the wider conflict reaches the area.',
    'Tell the squad to hold together and protect the route.',
    'Ask for the threat report before committing.',
    'arrival-choice',
  ),
  'council-choice': branchDialogue(
    'council-choice', 'Faction Representative', 'F',
    'A representative describes the struggle over leadership and asks Quinn to listen before choosing a path.',
    'The representative lays out their account of the dispute.',
    'The representative explains why they distrust the other side.',
    'council-choice',
  ),
  'return-briefing-choice': branchDialogue(
    'return-briefing-choice', 'Operations Aide', 'O',
    'The world has changed during Quinn’s absence. What does he ask first?',
    'The aide summarizes the current state of the human forces.',
    'The aide points to the latest warning and asks Quinn to review it.',
    'return-briefing-choice',
  ),
}
