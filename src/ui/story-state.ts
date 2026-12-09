import { isStoryId, storyBeats } from '../game/data/story';
import type { StoryId } from '../game/data/story';

export const debriefFlags = {
  metro: 'debrief-metro', slums: 'debrief-slums', iron: 'debrief-iron',
  rot: 'debrief-rot', data: 'debrief-data', zero: 'debrief-zero'
} as const;

const flags = ['intro', 'tutorial', 'briefing', 'campaign-briefing', 'recovery-pending', 'recovery-explained',
  ...Object.values(debriefFlags)] as const;
export type StoryFlag = typeof flags[number];
export type StoryState = { discovered: StoryId[]; read: StoryId[]; scenes: StoryId[]; flags: StoryFlag[] };
export const emptyStory = (): StoryState => ({ discovered: [], read: [], scenes: [], flags: [] });

export function readStory(value: unknown): StoryState {
  if (!value || typeof value !== 'object') return emptyStory();
  const raw = value as Partial<StoryState>;
  const ids = (list: unknown) => Array.isArray(list) ? [...new Set(list.filter(isStoryId))] : [];
  const discovered = ids(raw.discovered);
  const known = new Set(discovered);
  return {
    discovered,
    read: ids(raw.read).filter(id => known.has(id)),
    scenes: ids(raw.scenes).filter(id => known.has(id)),
    flags: Array.isArray(raw.flags) ? [...new Set(raw.flags.filter(flag => flags.includes(flag)))] : []
  };
}

export function readEntryMarkup(id: StoryId) {
  const { title, radio, scene } = storyBeats[id];
  const lines = [radio, ...(scene ?? [])];
  return `<details data-story-entry="${id}"><summary>${title}</summary>${lines.map(([voice, text]) =>
    `<p><b>${voice}</b><br>${text}</p>`).join('')}</details>`;
}
