import { onBeforeUnmount, ref } from 'vue';
import type { Ref } from 'vue';

/** Milliseconds one forecast day stays on screen while playing. */
export const STEP_MS = 1800;

/** What the play loop reads and drives. */
export interface PlaybackInput {
  /** Whole part: the day shown; fraction: how far to the next. */
  readonly position: Ref<number>;
  /** The blend between the two frames on screen, 0..1. */
  readonly mix: Ref<number>;
  /** The last day index the run publishes. */
  readonly last: Ref<number>;
  readonly reducedMotion: boolean;
  /** Shows one whole day (frames for it and the next), resolving when drawn. */
  readonly show: (day: number) => Promise<void>;
}

/** The play state of the time axis. */
export interface Playback {
  readonly playing: Ref<boolean>;
  toggle(value?: boolean): void;
  stop(): void;
}

const frameWait = (): Promise<number> =>
  new Promise((resolve) => requestAnimationFrame(resolve));

/**
 * Plays the days as one continuous blend: each day eases into the next, the
 * pair of frames is swapped at the end of a step (where the two are identical),
 * and the loop wraps. A reader who prefers reduced motion gets whole-day steps,
 * no blend.
 */
export function useGlobePlayback(input: PlaybackInput): Playback {
  const playing = ref(false);
  let token = 0;

  const ease = async (run: number, from: number): Promise<boolean> => {
    if (input.reducedMotion) {
      await new Promise((resolve) => setTimeout(resolve, STEP_MS));
      return run === token;
    }
    const began = await frameWait();
    for (;;) {
      const now = await frameWait();
      if (run !== token) return false;
      const t = Math.min((now - began) / STEP_MS, 1);
      input.mix.value = t;
      input.position.value = from + t;
      if (t >= 1) return true;
    }
  };

  const loop = async (run: number): Promise<void> => {
    while (playing.value && run === token) {
      if (input.last.value <= 0) break;
      const from = Math.floor(input.position.value);
      if (from >= input.last.value) {
        await input.show(0);
        continue;
      }
      if (!(await ease(run, from))) return;
      await input.show(from + 1);
    }
    if (run === token) playing.value = false;
  };

  const stop = (): void => {
    token += 1;
    playing.value = false;
  };

  const toggle = (value?: boolean): void => {
    const next = value ?? !playing.value;
    if (!next) return stop();
    if (playing.value) return;
    playing.value = true;
    token += 1;
    void loop(token);
  };

  onBeforeUnmount(stop);
  return { playing, toggle, stop };
}
