import { describe, it, expect } from 'vitest';
import { parseStory, getPaceMultiplier, validateStory } from '../../cinematics/storyParser.js';

const SAMPLE_MARKDOWN = `---
id: test-story
character: Test Character
setting: A test location with interesting details
pace: medium
trigger: before-level-1
---

## Beat 1
text: "Hello, this is the first beat of the story."
speaker: narrator
mood: calm
duration: 3000

## Beat 2
text: "And this is the second beat with more content."
speaker: krakenor
mood: excited
duration: 4000

## Beat 3
text: "The final beat wraps it all up nicely."
speaker: narrator
mood: mysterious
duration: 3500
`;

const MINIMAL_MARKDOWN = `---
id: minimal
character: Min
setting: Nowhere
pace: fast
trigger: test
---

## Beat 1
text: "Just one beat."
speaker: narrator
mood: calm
duration: 2000
`;

describe('parseStory', () => {
  it('parses front-matter correctly', () => {
    const result = parseStory(SAMPLE_MARKDOWN);
    expect(result.meta.id).toBe('test-story');
    expect(result.meta.character).toBe('Test Character');
    expect(result.meta.setting).toBe('A test location with interesting details');
    expect(result.meta.pace).toBe('medium');
    expect(result.meta.trigger).toBe('before-level-1');
  });

  it('parses all beats', () => {
    const result = parseStory(SAMPLE_MARKDOWN);
    expect(result.beats).toHaveLength(3);
  });

  it('parses beat properties correctly', () => {
    const result = parseStory(SAMPLE_MARKDOWN);
    const beat1 = result.beats[0];
    expect(beat1.index).toBe(1);
    expect(beat1.text).toBe('Hello, this is the first beat of the story.');
    expect(beat1.speaker).toBe('narrator');
    expect(beat1.mood).toBe('calm');
    expect(beat1.duration).toBe(3000);
  });

  it('parses different speakers and moods', () => {
    const result = parseStory(SAMPLE_MARKDOWN);
    expect(result.beats[1].speaker).toBe('krakenor');
    expect(result.beats[1].mood).toBe('excited');
    expect(result.beats[2].mood).toBe('mysterious');
  });

  it('handles minimal story with one beat', () => {
    const result = parseStory(MINIMAL_MARKDOWN);
    expect(result.meta.id).toBe('minimal');
    expect(result.beats).toHaveLength(1);
    expect(result.beats[0].text).toBe('Just one beat.');
  });

  it('returns defaults for missing front-matter', () => {
    const result = parseStory('## Beat 1\ntext: "No front matter"\nspeaker: narrator\nmood: calm\nduration: 2000');
    expect(result.meta.id).toBe('unknown');
    expect(result.meta.pace).toBe('medium');
  });

  it('returns defaults for missing beat properties', () => {
    const md = `---
id: sparse
character: X
setting: Y
pace: slow
trigger: test
---

## Beat 1
text: "Only text provided"
`;
    const result = parseStory(md);
    expect(result.beats[0].text).toBe('Only text provided');
    expect(result.beats[0].speaker).toBe('narrator');
    expect(result.beats[0].mood).toBe('calm');
    expect(result.beats[0].duration).toBe(3000);
  });

  it('strips quotes from text values', () => {
    const result = parseStory(SAMPLE_MARKDOWN);
    // Text should not have surrounding quotes
    expect(result.beats[0].text).not.toMatch(/^"/);
    expect(result.beats[0].text).not.toMatch(/"$/);
  });

  it('handles empty markdown gracefully', () => {
    const result = parseStory('');
    expect(result.meta.id).toBe('unknown');
    expect(result.beats).toHaveLength(0);
  });
});

describe('getPaceMultiplier', () => {
  it('returns 1.2 for slow', () => {
    expect(getPaceMultiplier('slow')).toBe(1.2);
  });

  it('returns 1.0 for medium', () => {
    expect(getPaceMultiplier('medium')).toBe(1.0);
  });

  it('returns 0.75 for fast', () => {
    expect(getPaceMultiplier('fast')).toBe(0.75);
  });

  it('returns 1.0 for unknown pace', () => {
    expect(getPaceMultiplier('unknown')).toBe(1.0);
  });
});

describe('validateStory', () => {
  it('validates a correct story', () => {
    const story = parseStory(SAMPLE_MARKDOWN);
    const result = validateStory(story);
    expect(result.valid).toBe(true);
    expect(result.errors).toHaveLength(0);
  });

  it('reports missing id', () => {
    const story = parseStory('## Beat 1\ntext: "hi"\nspeaker: narrator\nmood: calm\nduration: 2000');
    const result = validateStory(story);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('id'))).toBe(true);
  });

  it('reports empty beats', () => {
    const story = { meta: { id: 'test' }, beats: [] };
    const result = validateStory(story);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('no beats'))).toBe(true);
  });

  it('reports beat with no text', () => {
    const story = {
      meta: { id: 'test' },
      beats: [{ index: 1, text: '', speaker: 'narrator', mood: 'calm', duration: 3000 }],
    };
    const result = validateStory(story);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('no text'))).toBe(true);
  });

  it('reports beat with too-short duration', () => {
    const story = {
      meta: { id: 'test' },
      beats: [{ index: 1, text: 'hi', speaker: 'narrator', mood: 'calm', duration: 100 }],
    };
    const result = validateStory(story);
    expect(result.valid).toBe(false);
    expect(result.errors.some((e) => e.includes('duration too short'))).toBe(true);
  });
});
