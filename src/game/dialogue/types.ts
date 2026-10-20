import type { StoryEvent } from '../story/types'

export interface DialogueChoiceDefinition {
  id: string
  label: string
  action: 'acceptQuest' | 'advanceQuest' | 'close'
  questId?: string
}

export interface StoryDialogueChoiceDefinition {
  id: string
  label: string
  nextNodeId?: string
  event?: StoryEvent
}

export interface StoryDialogueNode {
  id: string
  speaker: string
  portraitLabel: string
  text: string
  choices: StoryDialogueChoiceDefinition[]
}

export interface StoryDialogueGraph {
  id: string
  startNodeId: string
  nodes: Record<string, StoryDialogueNode>
}

export interface DialogueDefinition {
  id: string
  speaker: string
  portraitLabel: string
  text: string
  choices: DialogueChoiceDefinition[]
}
