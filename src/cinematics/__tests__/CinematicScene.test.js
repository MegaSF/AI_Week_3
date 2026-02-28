import { describe, it, expect, beforeEach } from 'vitest';
import { CinematicScene } from '../../cinematics/CinematicScene.js';
import { registerStory, clearRegistry } from '../../cinematics/storyRegistry.js';

const MOCK_STORY = `---
id: scene-test
character: Tester
setting: Test location
pace: fast
trigger: scene-trigger
---

## Beat 1
text: "Scene test beat one."
speaker: narrator
mood: calm
duration: 2000

## Beat 2
text: "Scene test beat two."
speaker: krakenor
mood: excited
duration: 1500
`;

describe('CinematicScene', () => {
  let scene;

  beforeEach(() => {
    clearRegistry();
    registerStory('scene-trigger', MOCK_STORY);
    scene = new CinematicScene();
  });

  describe('enter', () => {
    it('starts the cinematic engine on enter', () => {
      scene.enter({ trigger: 'scene-trigger' });
      expect(scene.engine.isPlaying).toBe(true);
    });

    it('calls onComplete when no story found', () => {
      let called = false;
      scene.enter({ trigger: 'nonexistent', onComplete: () => { called = true; } });
      expect(called).toBe(true);
    });

    it('calls onComplete when no trigger provided', () => {
      let called = false;
      scene.enter({ onComplete: () => { called = true; } });
      expect(called).toBe(true);
    });
  });

  describe('exit', () => {
    it('stops the engine on exit', () => {
      scene.enter({ trigger: 'scene-trigger' });
      scene.exit();
      expect(scene.engine.isPlaying).toBe(false);
    });
  });

  describe('update', () => {
    it('advances the engine state', () => {
      scene.enter({ trigger: 'scene-trigger' });
      expect(scene.engine.state).toBe('fade-in');

      scene.update(600);
      expect(scene.engine.state).toBe('typing');
    });
  });

  describe('pointer interaction', () => {
    it('tap advances through beats', () => {
      scene.enter({ trigger: 'scene-trigger' });
      scene.update(600);  // fade-in
      scene.update(1000); // typing done

      scene.onPointerDown(100, 100);
      scene.onPointerUp(100, 100); // short tap
      scene.update(16); // process tap

      expect(scene.engine.state).toBe('beat-transition');
    });

    it('hold triggers skip mode', () => {
      scene.enter({ trigger: 'scene-trigger' });
      scene.update(600); // fade-in

      scene.onPointerDown(100, 100);
      // Simulate hold for 600ms
      scene.update(600);

      // Hold should have been detected
      expect(scene._isHolding).toBe(true);

      scene.onPointerUp(100, 100);
      expect(scene._isHolding).toBe(false);
    });
  });

  describe('completion callback integration', () => {
    it('calls onComplete when all beats finish', () => {
      let completed = false;
      scene.enter({
        trigger: 'scene-trigger',
        onComplete: () => { completed = true; },
      });

      // Fast-forward through everything
      for (let i = 0; i < 100; i++) {
        scene.onPointerDown(100, 100);
        scene.onPointerUp(100, 100);
        scene.update(100);
      }

      expect(completed).toBe(true);
    });
  });
});
