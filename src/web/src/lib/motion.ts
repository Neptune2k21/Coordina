/**
 * The Feutre easings of `index.css`, for animations started from code, which
 * cannot read CSS variables.
 */
export const easeOut = "cubic-bezier(0.2, 0.8, 0.2, 1)"
export const springSoft = "cubic-bezier(0.25, 1.15, 0.5, 1)"

/** Whether to skip motion that CSS cannot collapse by itself. */
export const prefersStill = () =>
  window.matchMedia?.("(prefers-reduced-motion: reduce)").matches ?? false
