import type { StoryDialogueGraph } from './types'
import type { StoryEvent } from '../story/types'

export interface StoryDialogueChoiceResult {
  nodeId: string | null
  event: StoryEvent | null
  closed: boolean
}

export function resolveStoryDialogueChoice(
  graph: StoryDialogueGraph,
  nodeId: string,
  choiceId: string,
): StoryDialogueChoiceResult {
  const node = graph.nodes[nodeId]
  const choice = node?.choices.find((item) => item.id === choiceId)
  if (!choice || (choice.nextNodeId && !graph.nodes[choice.nextNodeId])) {
    return { nodeId, event: null, closed: false }
  }
  return {
    nodeId: choice.nextNodeId ?? null,
    event: choice.event ?? null,
    closed: !choice.nextNodeId,
  }
}
