/* The one flat ink each chapter prints in (theme.css --ink-chapter-*): post-game and any-time steps share the extra ink. */
export const chapterInk = (chapterNumber: number | null | undefined) =>
  chapterNumber == null || chapterNumber < 0 || chapterNumber > 5
    ? 'var(--ink-chapter-extra)'
    : `var(--ink-chapter-${chapterNumber})`;
