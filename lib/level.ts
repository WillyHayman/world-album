const STEP = 100;

/** Every hundred XP is a level. Levels only show how far someone has come. They unlock nothing. */
export function levelOf(xp: number) {
  const level = Math.floor(xp / STEP) + 1;
  return { level, goal: level * STEP, share: (xp % STEP) / STEP };
}
