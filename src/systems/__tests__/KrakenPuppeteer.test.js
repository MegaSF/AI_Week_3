import { describe, it, expect, vi, beforeEach } from 'vitest';
import { KrakenPuppeteer } from '../../systems/KrakenPuppeteer.js';
import { Kraken } from '../../entities/Kraken.js';

/** Minimal House stub for testing. */
function makeHouse(id = 0) {
  return {
    id,
    x: 100,
    y: 100,
    width: 64,
    height: 64,
    highlighted: false,
    setHighlighted(v) {
      this.highlighted = v;
    },
  };
}

describe('KrakenPuppeteer', () => {
  /** @type {Kraken} */
  let kraken;
  /** @type {KrakenPuppeteer} */
  let puppet;

  beforeEach(() => {
    kraken = new Kraken(100, 100);
    puppet = new KrakenPuppeteer(kraken);
  });

  // ──────────────── Construction & idle ────────────────

  it('starts idle with an empty queue', () => {
    expect(puppet.isIdle()).toBe(true);
    expect(puppet.remaining).toBe(0);
    expect(puppet.activeCommand).toBeNull();
  });

  // ──────────────── enqueue / enqueueAll ────────────────

  it('enqueue returns the puppeteer for chaining', () => {
    const ret = puppet.enqueue({ type: 'wait', duration: 100 });
    expect(ret).toBe(puppet);
  });

  it('enqueueAll adds multiple commands', () => {
    puppet.enqueueAll([
      { type: 'wait', duration: 10 },
      { type: 'wait', duration: 10 },
      { type: 'wait', duration: 10 },
    ]);
    // Not yet started, so no active — all 3 queued
    expect(puppet.remaining).toBe(3);
  });

  // ──────────────── clear ────────────────

  it('clear empties the queue and cancels the active command', () => {
    puppet.wait(1000);
    puppet.update(16); // start the wait
    expect(puppet.isIdle()).toBe(false);

    puppet.clear();
    expect(puppet.isIdle()).toBe(true);
    expect(puppet.remaining).toBe(0);
  });

  // ──────────────── wait command ────────────────

  it('wait command completes after the specified duration', () => {
    puppet.wait(100);
    expect(puppet.isIdle()).toBe(false); // queued but not started

    puppet.update(50);
    expect(puppet.isIdle()).toBe(false); // still running

    puppet.update(51); // total = 101 >= 100
    expect(puppet.isIdle()).toBe(true);
  });

  it('wait(0) completes on the first update', () => {
    puppet.wait(0);
    puppet.update(1);
    expect(puppet.isIdle()).toBe(true);
  });

  // ──────────────── move command ────────────────

  it('moveTo interpolates kraken position over duration', () => {
    kraken.x = 0;
    kraken.y = 0;
    puppet.moveTo(200, 100, 200);

    puppet.update(100); // halfway
    expect(kraken.x).toBeCloseTo(100, 0);
    expect(kraken.y).toBeCloseTo(50, 0);

    puppet.update(100); // done
    expect(kraken.x).toBeCloseTo(200, 0);
    expect(kraken.y).toBeCloseTo(100, 0);
    expect(puppet.isIdle()).toBe(true);
  });

  it('moveTo snaps to target when dt overshoots', () => {
    kraken.x = 0;
    kraken.y = 0;
    puppet.moveTo(200, 200, 100);

    puppet.update(500); // way past duration
    expect(kraken.x).toBeCloseTo(200, 0);
    expect(kraken.y).toBeCloseTo(200, 0);
    expect(puppet.isIdle()).toBe(true);
  });

  it('moveTo defaults to 400ms duration', () => {
    kraken.x = 0;
    kraken.y = 0;
    puppet.moveTo(400, 0);

    puppet.update(200); // halfway through 400ms
    expect(kraken.x).toBeCloseTo(200, 0);
  });

  // ──────────────── aimAndSmash command ────────────────

  it('aimAndSmash starts kraken aiming and finishes when idle', () => {
    const house = makeHouse();
    puppet.aimAndSmash(house);

    puppet.update(1); // begin — kicks aimAt
    expect(kraken.state).toBe('aiming');
    expect(kraken.targetHouse).toBe(house);

    // Run through the kraken state machine timers:
    // aiming (400ms) → smashing (300ms) → recovering (500ms) → idle
    puppet.update(400); // aiming done → smashing
    expect(kraken.state).toBe('smashing');

    puppet.update(300); // smashing done → recovering
    expect(kraken.state).toBe('recovering');

    puppet.update(500); // recovering done → idle
    expect(kraken.state).toBe('idle');
    expect(puppet.isIdle()).toBe(true);
  });

  // ──────────────── highlight command ────────────────

  it('highlight sets the house as highlighted', () => {
    const house = makeHouse();
    puppet.highlight(house);

    puppet.update(1);
    expect(house.highlighted).toBe(true);
    expect(puppet.isIdle()).toBe(true); // instant command
  });

  // ──────────────── clearHighlights command ────────────────

  it('clearHighlights removes highlight from all houses', () => {
    const houses = [makeHouse(0), makeHouse(1), makeHouse(2)];
    houses.forEach((h) => (h.highlighted = true));

    puppet.clearHighlights(houses);
    puppet.update(1);

    for (const h of houses) {
      expect(h.highlighted).toBe(false);
    }
    expect(puppet.isIdle()).toBe(true);
  });

  // ──────────────── callback command ────────────────

  it('call invokes the function and completes immediately', () => {
    const fn = vi.fn();
    puppet.call(fn);

    puppet.update(1);
    expect(fn).toHaveBeenCalledOnce();
    expect(puppet.isIdle()).toBe(true);
  });

  // ──────────────── idle command ────────────────

  it('idle resets kraken to idle state', () => {
    kraken.state = 'smashing';
    kraken.timer = 200;
    puppet.idle();

    puppet.update(1);
    expect(kraken.state).toBe('idle');
    expect(kraken.timer).toBe(0);
    expect(kraken.targetHouse).toBeNull();
    expect(puppet.isIdle()).toBe(true);
  });

  // ──────────────── sequential execution ────────────────

  it('executes commands in FIFO order', () => {
    const order = [];
    puppet.call(() => order.push('A'));
    puppet.call(() => order.push('B'));
    puppet.call(() => order.push('C'));

    // All three are instant, but each needs an update tick to dequeue
    puppet.update(1);
    puppet.update(1);
    puppet.update(1);

    expect(order).toEqual(['A', 'B', 'C']);
  });

  it('executes mixed commands sequentially', () => {
    const order = [];

    puppet.call(() => order.push('start'));
    puppet.wait(100);
    puppet.call(() => order.push('afterWait'));

    puppet.update(1);   // executes 'start' callback, then dequeues wait
    puppet.update(1);   // wait begins
    expect(order).toEqual(['start']);

    puppet.update(100);  // wait completes
    puppet.update(1);   // callback dequeued and executed
    expect(order).toEqual(['start', 'afterWait']);
  });

  // ──────────────── chaining API ────────────────

  it('convenience methods are chainable', () => {
    const house = makeHouse();
    const result = puppet
      .moveTo(200, 200)
      .wait(100)
      .aimAndSmash(house)
      .highlight(house)
      .clearHighlights([house])
      .call(() => {})
      .idle();

    expect(result).toBe(puppet);
    expect(puppet.remaining).toBe(7);
  });

  // ──────────────── lifecycle hooks ────────────────

  it('fires onCommandStart when a command begins', () => {
    const spy = vi.fn();
    puppet.onCommandStart = spy;

    puppet.wait(50);
    puppet.update(1); // dequeue + begin
    expect(spy).toHaveBeenCalledOnce();
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ type: 'wait' }));
  });

  it('fires onCommandEnd when a command finishes', () => {
    const spy = vi.fn();
    puppet.onCommandEnd = spy;

    puppet.wait(50);
    puppet.update(50); // completes
    expect(spy).toHaveBeenCalledOnce();
    expect(spy).toHaveBeenCalledWith(expect.objectContaining({ type: 'wait' }));
  });

  it('fires onQueueEmpty when the last command finishes', () => {
    const spy = vi.fn();
    puppet.onQueueEmpty = spy;

    puppet.call(() => {});
    puppet.call(() => {});

    puppet.update(1); // first callback done — queue not empty yet
    expect(spy).not.toHaveBeenCalled();

    puppet.update(1); // second callback done — queue empty now
    expect(spy).toHaveBeenCalledOnce();
  });

  it('does not fire onQueueEmpty until queue is truly empty', () => {
    const spy = vi.fn();
    puppet.onQueueEmpty = spy;

    puppet.wait(50);
    puppet.wait(50);

    puppet.update(50); // first wait done
    expect(spy).not.toHaveBeenCalled();

    puppet.update(50); // second wait done
    expect(spy).toHaveBeenCalledOnce();
  });

  // ──────────────── edge cases ────────────────

  it('update does nothing when queue is empty', () => {
    // Should not throw
    puppet.update(100);
    puppet.update(100);
    expect(puppet.isIdle()).toBe(true);
  });

  it('unknown command type is skipped immediately', () => {
    puppet.enqueue({ type: 'unknown-xyz' });
    puppet.update(1);
    expect(puppet.isIdle()).toBe(true);
  });

  it('handles rapid successive updates', () => {
    puppet.wait(10);
    for (let i = 0; i < 100; i++) {
      puppet.update(1);
    }
    expect(puppet.isIdle()).toBe(true);
  });

  // ──────────────── integration: ShowScene-like sequence ────────────────

  describe('show-phase sequence simulation', () => {
    it('plays a highlight-then-clear sequence for 3 houses', () => {
      const houses = [makeHouse(0), makeHouse(1), makeHouse(2)];
      const sequence = [1, 0, 2]; // the order to highlight
      const pips = [];

      // Build a show-phase command queue (like ShowScene would)
      puppet.wait(500); // pre-show pause

      for (let i = 0; i < sequence.length; i++) {
        const house = houses[sequence[i]];
        puppet.highlight(house);
        puppet.call(() => pips.push(sequence[i]));
        puppet.wait(800); // showTimeMs
        puppet.clearHighlights(houses);
        if (i < sequence.length - 1) {
          puppet.wait(300); // inter-target gap
        }
      }

      puppet.wait(400); // post-show pause

      // Run through the entire queue
      const totalTime = 500 + 3 * 800 + 2 * 300 + 400;
      let elapsed = 0;
      while (elapsed < totalTime + 500) {
        puppet.update(16);
        elapsed += 16;
      }

      expect(puppet.isIdle()).toBe(true);
      expect(pips).toEqual([1, 0, 2]);
      // All highlights should be cleared
      for (const h of houses) {
        expect(h.highlighted).toBe(false);
      }
    });
  });

  // ──────────────── integration: AttemptScene-like flow ────────────────

  describe('attempt-phase aimAndSmash simulation', () => {
    it('processes aim→smash→recover cycle correctly', () => {
      const house = makeHouse(0);
      const results = [];

      puppet.aimAndSmash(house);
      puppet.call(() => results.push('smashDone'));

      // Run kraken through its full cycle: aim(400) + smash(300) + recover(500)
      let elapsed = 0;
      while (elapsed < 1300) {
        puppet.update(16);
        elapsed += 16;
      }

      expect(results).toEqual(['smashDone']);
      expect(puppet.isIdle()).toBe(true);
    });
  });
});
