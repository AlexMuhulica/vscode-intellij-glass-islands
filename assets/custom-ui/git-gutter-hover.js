// IntelliJ Glass Islands — Contiguous block hover for the Git gutter indicator
// (paired with git-gutter-intellij.css). Wrapped in an IIFE to avoid global collisions.
(() => {
  'use strict';

  const HOVER_CLASS = 'git-linie-hover';
  let active = [];

  function findContiguousBlock(glyph) {
    const type = glyph.classList.contains('dirty-diff-added')
      ? 'dirty-diff-added'
      : 'dirty-diff-modified';
    const overlays = glyph.closest('.margin-view-overlays');
    if (!overlays) {
      return [];
    }
    // Virtualized editor rows are not guaranteed to appear in visual order in the DOM.
    const rows = [...overlays.querySelectorAll(`:scope > div > .${type}`)]
      .map((el) => ({ el, rect: el.getBoundingClientRect() }))
      .sort((a, b) => a.rect.top - b.rect.top);
    const touches = (a, b) => Math.abs(b.rect.top - a.rect.bottom) < 1.5;
    let start = rows.findIndex((row) => row.el === glyph);
    if (start === -1) {
      return [];
    }
    let end = start;
    while (start > 0 && touches(rows[start - 1], rows[start])) {
      start--;
    }
    while (end < rows.length - 1 && touches(rows[end], rows[end + 1])) {
      end++;
    }
    return rows.slice(start, end + 1).map((row) => row.el);
  }

  document.addEventListener(
    'mouseover',
    (event) => {
      const glyph = event.target?.closest?.(
        '.margin-view-overlays > div > :is(.dirty-diff-added, .dirty-diff-modified)'
      );
      if (glyph && active.includes(glyph) && active.every((el) => el.isConnected)) {
        return;
      }
      for (const el of active) {
        el.classList.remove(HOVER_CLASS);
      }
      active = glyph ? findContiguousBlock(glyph) : [];
      for (const el of active) {
        el.classList.add(HOVER_CLASS);
      }
    },
    { passive: true }
  );
})();
