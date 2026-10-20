import { describe, expect, it } from 'vitest'
import { resolveStoryDialogueChoice } from '../../../src/game/dialogue/storyDialogue'
import type { StoryDialogueGraph } from '../../../src/game/dialogue/types'

const graph: StoryDialogueGraph = {
  id: 'departure',
  startNodeId: 'griff',
  nodes: {
    griff: {
      id: 'griff',
      speaker: 'Sergeant Griff',
      portraitLabel: 'G',
      text: 'It is time to leave for military school.',
      choices: [{ id: 'depart', label: 'Go with Sergeant Griff', event: { kind: 'dialogueChoice', targetId: 'depart-with-griff' } }],
    },
  },
}

describe('story dialogue choices', () => {
  it('resolves the selected choice into its next node and story event', () => {
    expect(resolveStoryDialogueChoice(graph, 'griff', 'depart')).toEqual({
      nodeId: null,
      event: { kind: 'dialogueChoice', targetId: 'depart-with-griff' },
      closed: true,
    })
  })

  it('leaves the dialogue open for an unknown choice', () => {
    expect(resolveStoryDialogueChoice(graph, 'griff', 'unknown')).toEqual({ nodeId: 'griff', event: null, closed: false })
  })

  it('moves to the selected dialogue node without forcing a story event', () => {
    const branchingGraph: StoryDialogueGraph = {
      ...graph,
      nodes: {
        ...graph.nodes,
        griff: { ...graph.nodes.griff, choices: [{ id: 'continue', label: 'Continue', nextNodeId: 'response' }] },
        response: { id: 'response', speaker: 'Quinn', portraitLabel: 'Q', text: 'Response', choices: [] },
      },
    }
    expect(resolveStoryDialogueChoice(branchingGraph, 'griff', 'continue')).toEqual({
      nodeId: 'response',
      event: null,
      closed: false,
    })
  })
})
