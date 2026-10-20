export interface DialogueChoiceDefinition {
  id: string
  label: string
  action: 'acceptQuest' | 'advanceQuest' | 'close'
  questId?: string
}

export interface DialogueDefinition {
  id: string
  speaker: string
  portraitLabel: string
  text: string
  choices: DialogueChoiceDefinition[]
}
