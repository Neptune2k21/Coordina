/**
 * A scripted scene: a first frame and beats that change it at set times.
 * A scene is a pure function of time, so a player can start, pause or jump anywhere.
 */

export type StoryCursor = {
  /** The element the cursor rests on, by its `data-anchor`; null hides the cursor. */
  at: string | null
  isPressed: boolean
  note: string | null
}

export const idleCursor: StoryCursor = {
  at: null,
  isPressed: false,
  note: null,
}

export type Beat<F> = { at: number; to: (frame: F) => F }

export type Story<F> = {
  first: F
  length: number
  beats: ReadonlyArray<Beat<F>>
}

export function story<F>(
  first: F,
  length: number,
  beats: ReadonlyArray<Beat<F>>
): Story<F> {
  return { first, length, beats: [...beats].sort((a, b) => a.at - b.at) }
}

/** How many beats have played by `time`: the frame only changes when this does. */
export function beatsPlayed<F>(scene: Story<F>, time: number) {
  let count = 0
  while (count < scene.beats.length && scene.beats[count].at <= time) count++
  return count
}

export function frameAt<F>(scene: Story<F>, time: number) {
  return scene.beats
    .slice(0, beatsPlayed(scene, time))
    .reduce((frame, beat) => beat.to(frame), scene.first)
}

export function set<F>(at: number, patch: Partial<NoInfer<F>>): Beat<F> {
  return { at, to: (frame) => ({ ...frame, ...patch }) }
}

type WithCursors<K extends string> = {
  cursors: Record<K, StoryCursor>
}

export function cursor<K extends string, F extends WithCursors<K>>(
  at: number,
  id: K,
  patch: Partial<StoryCursor>
): Beat<F> {
  return {
    at,
    to: (frame) => ({
      ...frame,
      cursors: { ...frame.cursors, [id]: { ...frame.cursors[id], ...patch } },
    }),
  }
}

/** A hand going to `anchor`, pressing it, and letting go, then `then` happens. */
export function click<K extends string, F extends WithCursors<K>>(
  at: number,
  id: K,
  anchor: string,
  then: (frame: F) => F = (frame) => frame
): Array<Beat<F>> {
  return [
    cursor<K, F>(at, id, { at: anchor }),
    cursor<K, F>(at + 800, id, { isPressed: true }),
    {
      at: at + 950,
      to: (frame) => {
        const released = cursor<K, F>(0, id, { isPressed: false }).to(frame)
        return then(released)
      },
    },
  ]
}

/** One beat per letter, as someone typing `text` into `field`. */
export function typing<F>(
  at: number,
  text: string,
  write: (frame: F, typed: string) => F,
  perLetter = 45
): Array<Beat<F>> {
  return Array.from(text, (_, index) => ({
    at: at + index * perLetter,
    to: (frame: F) => write(frame, text.slice(0, index + 1)),
  }))
}
