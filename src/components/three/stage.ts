// Shared, mutable state between the page (which knows where you are) and the
// WebGL scene (which draws it). Written by components, read every frame by the scene.

export type StageMode = "field" | "home";

export const stage = {
  /** "home": hero coin + SIP coin stacks. "field": floating coins only. */
  mode: "field" as StageMode,
  /** Progress through the home hero, 0 → 1. */
  hero: 0,
  /** Scroll position (px) where the home hero ends; the field takes over below it. */
  heroEnd: 0,
  /** Coins per stack for the home hero's year-by-year SIP stacks. */
  stacks: [] as number[],
  /** 0 → 1: push the drifting coins back and shrink them, so dense content stays readable. */
  quiet: 0,
};
