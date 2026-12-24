/**
 * What happens to one sheet, second by second: the key sentence is highlighted,
 * fields are dragged over the blanks, then the answers are filled in.
 * Pure functions of time, so any moment can be drawn (or skipped to).
 */
export interface WorkState {
  /** 0..1 — highlighter stroke over the key sentence. */
  readonly marker: number;
  /** 0..1 per field — how far the drag that creates it has gone. */
  readonly fields: readonly number[];
  /** 0..1 per answer — two typed answers, then the ticked box. */
  readonly answers: readonly number[];
  /** 0 = editing (crimson fields), 1 = filling in (blue fields). */
  readonly fillMode: number;
  /** Pointer travelling to / dragging a field; null when it is not on the page. */
  readonly pointer: { readonly field: number; readonly travel: number } | null;
}

const MARKER_AT = 0.25;
const MARKER_FOR = 0.65;
const DRAG_AT = MARKER_AT + MARKER_FOR + 0.15;
const TRAVEL_FOR = 0.24;
const DRAG_FOR = [0.5, 0.5, 0.26, 0.26] as const;
const DRAG_END = DRAG_AT + DRAG_FOR.reduce((sum, d) => sum + d + TRAVEL_FOR, 0);
const FILL_AT = DRAG_END + 0.15;
const FILL_SWITCH_FOR = 0.25;
const ANSWER_AT = FILL_AT + FILL_SWITCH_FOR;
const ANSWER_EVERY = 0.7;
const ANSWER_FOR = 0.55;
const HOLD_FOR = 1.7;

/** Time from the first stroke until the finished sheet has been readable for a moment. */
export const WORK_DURATION = ANSWER_AT + ANSWER_EVERY * 3 + HOLD_FOR;

export const clamp01 = (n: number) => Math.min(1, Math.max(0, n));
export const easeOut = (n: number) => 1 - Math.pow(1 - clamp01(n), 3);
export const easeInOut = (n: number) => {
  const c = clamp01(n);
  return c < 0.5 ? 4 * c * c * c : 1 - Math.pow(-2 * c + 2, 3) / 2;
};

export function workStateAt(time: number): WorkState {
  const fields: number[] = [];
  let pointer: WorkState["pointer"] = null;
  let from = DRAG_AT;
  DRAG_FOR.forEach((duration, i) => {
    const dragFrom = from + TRAVEL_FOR;
    fields.push(easeInOut((time - dragFrom) / duration));
    if (time >= from && time < dragFrom + duration) {
      pointer = { field: i, travel: easeInOut((time - from) / TRAVEL_FOR) };
    }
    from = dragFrom + duration;
  });
  return {
    marker: easeInOut((time - MARKER_AT) / MARKER_FOR),
    fields,
    answers: [0, 1, 2].map((i) => clamp01((time - ANSWER_AT - i * ANSWER_EVERY) / ANSWER_FOR)),
    fillMode: clamp01((time - FILL_AT) / FILL_SWITCH_FOR),
    pointer,
  };
}
