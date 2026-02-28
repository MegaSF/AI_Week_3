import { describe, it, expect, beforeEach } from 'vitest';
import {
  registerStory,
  registerStories,
  getStoryMarkdown,
  hasStory,
  getAllTriggers,
  clearRegistry,
} from '../../cinematics/storyRegistry.js';

const MOCK_MARKDOWN_A = `---
id: story-a
character: Alpha
setting: Location A
pace: medium
trigger: trigger-a
---

## Beat 1
text: "Story A content"
speaker: narrator
mood: calm
duration: 3000
`;

const MOCK_MARKDOWN_B = `---
id: story-b
character: Beta
setting: Location B
pace: fast
trigger: trigger-b
---

## Beat 1
text: "Story B content"
speaker: narrator
mood: excited
duration: 2000
`;

describe('storyRegistry', () => {
  beforeEach(() => {
    clearRegistry();
  });

  it('registers and retrieves a story', () => {
    registerStory('trigger-a', MOCK_MARKDOWN_A);
    expect(getStoryMarkdown('trigger-a')).toBe(MOCK_MARKDOWN_A);
  });

  it('returns null for unregistered trigger', () => {
    expect(getStoryMarkdown('nonexistent')).toBeNull();
  });

  it('checks if a story exists', () => {
    registerStory('trigger-a', MOCK_MARKDOWN_A);
    expect(hasStory('trigger-a')).toBe(true);
    expect(hasStory('trigger-b')).toBe(false);
  });

  it('registers multiple stories at once', () => {
    registerStories([
      { trigger: 'trigger-a', markdown: MOCK_MARKDOWN_A },
      { trigger: 'trigger-b', markdown: MOCK_MARKDOWN_B },
    ]);
    expect(hasStory('trigger-a')).toBe(true);
    expect(hasStory('trigger-b')).toBe(true);
  });

  it('returns all trigger keys', () => {
    registerStories([
      { trigger: 'trigger-a', markdown: MOCK_MARKDOWN_A },
      { trigger: 'trigger-b', markdown: MOCK_MARKDOWN_B },
    ]);
    const triggers = getAllTriggers();
    expect(triggers).toContain('trigger-a');
    expect(triggers).toContain('trigger-b');
    expect(triggers).toHaveLength(2);
  });

  it('clears all stories', () => {
    registerStory('trigger-a', MOCK_MARKDOWN_A);
    clearRegistry();
    expect(hasStory('trigger-a')).toBe(false);
    expect(getAllTriggers()).toHaveLength(0);
  });

  it('overwrites existing story with same trigger', () => {
    registerStory('trigger-a', MOCK_MARKDOWN_A);
    registerStory('trigger-a', MOCK_MARKDOWN_B);
    expect(getStoryMarkdown('trigger-a')).toBe(MOCK_MARKDOWN_B);
  });
});
