import { openingChapter } from './openingChapter'
import { campaignChapters } from './campaignChapters'
import type { StoryChapterDefinition } from '../../game/story/types'

// Register chapters here so saves and runtime progression can resolve content by id.
export const storyChapters: StoryChapterDefinition[] = [openingChapter, ...campaignChapters]

export function getStoryChapter(chapterId: string): StoryChapterDefinition | undefined {
  return storyChapters.find((chapter) => chapter.id === chapterId)
}
