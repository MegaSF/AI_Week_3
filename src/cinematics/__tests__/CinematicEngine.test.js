import { describe, it, expect, beforeEach } from 'vitest';
import { CinematicEngine } from '../../cinematics/CinematicEngine.js';
import { registerStory, clearRegistry } from '../../cinematics/storyRegistry.js';

const MOCK_STORY = `---
id: engine-test
character: Tester
setting: Test lab
pace: fast
trigger: test-trigger
---

## Beat 1
text: "First beat text for testing the engine."
speaker: narrator
mood: calm
duration: 2000

## Beat 2
text: "Second beat text."
speaker: krakenor
mood: excited
duration: 1500

## Beat 3
text: "Third and final beat."
speaker: narrator
mood: mysterious
duration: 1000
`;

describe('CinematicEngine', () => {
  let engine;

  beforeEach(() => {
    clearRegistry();
    registerStory('test-trigger', MOCK_STORY);
    engine = new CinematicEngine();
  });

  describe('isAvailable', () => {
    it('returns true for registered trigger', () => {
      expect(engine.isAvailable('test-trigger')).toBe(true);
    });

    it('returns false for unregistered trigger', () => {
      expect(engine.isAvailable('nonexistent')).toBe(false);
    });
  });

  describe('start', () => {
    it('starts a cinematic and enters fade-in state', () => {
      const result = engine.start('test-trigger');
      expect(result).toBe(true);
      expect(engine.state).toBe('fade-in');
      expect(engine.isPlaying).toBe(true);
    });

    it('returns false for missing story', () => {
      const result = engine.start('nonexistent');
      expect(result).toBe(false);
      expect(engine.isPlaying).toBe(false);
    });

    it('starts at beat index 0', () => {
      engine.start('test-trigger');
      expect(engine.beatIndex).toBe(0);
    });
  });

  describe('update — fade-in', () => {
    it('transitions from fade-in to typing after fade duration', () => {
      engine.start('test-trigger');
      expect(engine.state).toBe('fade-in');

      // Advance past fade duration (500ms)
      engine.update(600);
      expect(engine.state).toBe('typing');
    });

    it('stays in fade-in during transition', () => {
      engine.start('test-trigger');
      engine.update(200);
      expect(engine.state).toBe('fade-in');
    });
  });

  describe('update — typing', () => {
    it('transitions to waiting after all characters typed', () => {
      engine.start('test-trigger');
      engine.update(600); // past fade-in

      // fast pace = 60 CPS, beat text ~38 chars → ~633ms
      engine.update(800);
      expect(engine.state).toBe('waiting');
    });

    it('tap during typing reveals all text immediately', () => {
      engine.start('test-trigger');
      engine.update(600); // past fade-in
      expect(engine.state).toBe('typing');

      engine.handleTap();
      engine.update(16); // one frame
      expect(engine.state).toBe('waiting');
    });
  });

  describe('update — waiting', () => {
    function advanceToWaiting(eng) {
      eng.start('test-trigger');
      eng.update(600);  // fade-in
      eng.update(1000); // typing done
    }

    it('tap during waiting advances to next beat', () => {
      advanceToWaiting(engine);
      expect(engine.state).toBe('waiting');

      engine.handleTap();
      engine.update(16);
      expect(engine.state).toBe('beat-transition');
    });

    it('auto-advances after beat duration expires', () => {
      advanceToWaiting(engine);

      // Beat 1 duration = 2000ms * 0.75 (fast pace) = 1500ms
      engine.update(1600);
      expect(engine.state).toBe('beat-transition');
    });
  });

  describe('update — beat progression', () => {
    function advanceThroughBeat(eng) {
      eng.update(600);  // fade-in
      eng.update(1000); // typing
      eng.handleTap();  // advance
      eng.update(16);   // beat-transition
      eng.update(400);  // transition done → next fade-in
    }

    it('progresses through all beats to fade-out', () => {
      engine.start('test-trigger');
      expect(engine.beatIndex).toBe(0);

      // Beat 1 → 2
      advanceThroughBeat(engine);
      expect(engine.beatIndex).toBe(1);

      // Beat 2 → 3
      advanceThroughBeat(engine);
      expect(engine.beatIndex).toBe(2);

      // Beat 3 → fade-out (end)
      engine.update(600);  // fade-in
      engine.update(1000); // typing done
      engine.handleTap();
      engine.update(16);
      // Should now be at fade-out since beat 3 is the last
      expect(engine.state).toBe('fade-out');
    });
  });

  describe('completion callback', () => {
    it('calls onComplete when cinematic finishes', () => {
      let called = false;
      engine.start('test-trigger', () => {
        called = true;
      });

      // Fast-forward through everything
      for (let i = 0; i < 100; i++) {
        engine.handleTap();
        engine.update(100);
      }

      expect(called).toBe(true);
      expect(engine.state).toBe('done');
    });
  });

  describe('getRenderState', () => {
    it('returns null when idle', () => {
      expect(engine.getRenderState()).toBeNull();
    });

    it('returns state during playback', () => {
      engine.start('test-trigger');
      engine.update(600); // past fade-in
      const state = engine.getRenderState();

      expect(state).not.toBeNull();
      expect(state.beat).toBeDefined();
      expect(state.meta).toBeDefined();
      expect(state.meta.id).toBe('engine-test');
      expect(state.beatIndex).toBe(0);
      expect(state.totalBeats).toBe(3);
      expect(typeof state.fadeAlpha).toBe('number');
      expect(typeof state.typewriterChars).toBe('number');
    });

    it('returns null after done', () => {
      engine.start('test-trigger');
      for (let i = 0; i < 100; i++) {
        engine.handleTap();
        engine.update(100);
      }
      expect(engine.getRenderState()).toBeNull();
    });
  });

  describe('skip hold', () => {
    it('speeds up when holding', () => {
      engine.start('test-trigger');
      engine.update(600); // fade-in

      engine.handleHoldStart();

      // With 5x speed multiplier, should type faster
      engine.update(200);
      const state = engine.getRenderState();
      // At 60 CPS * 5x speed = 300 chars/sec, 200ms = ~60 chars typed
      expect(state.typewriterChars).toBeGreaterThan(10);

      engine.handleHoldEnd();
    });
  });

  describe('enter/exit (scene interface)', () => {
    it('enter starts cinematic with trigger data', () => {
      engine.enter({ trigger: 'test-trigger' });
      expect(engine.isPlaying).toBe(true);
    });

    it('exit resets state', () => {
      engine.enter({ trigger: 'test-trigger' });
      engine.exit();
      expect(engine.isPlaying).toBe(false);
      expect(engine.state).toBe('idle');
    });

    it('enter with missing trigger stays idle', () => {
      engine.enter({});
      expect(engine.isPlaying).toBe(false);
    });
  });
});
