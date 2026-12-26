// IntelliJ Glass Islands — Compact 2-line context sizing for the inline Git dirty-diff popup.
// Triggered by the `git-diff-popup` CSS animation in git-diff-popup.css.
(() => {
  'use strict';

  const CONTEXT_LINES = 2;

  const nextFrame = () => new Promise(requestAnimationFrame);
  let currentRun = 0;

  function measure(widget) {
    const editor = widget.querySelector('.editor.modified');
    const active = editor?.querySelector('.margin .active-line-number')?.getBoundingClientRect();
    if (!active?.height) {
      return undefined;
    }
    const line = active.height;
    const blocks = [];
    const rects = [
      ...editor.querySelectorAll('.view-overlays .line-insert, .view-zones .view-lines.line-delete')
    ]
      .map((el) => el.getBoundingClientRect())
      .filter((r) => r.height)
      .sort((a, b) => a.top - b.top);

    for (const { top, bottom } of rects) {
      const last = blocks.at(-1);
      if (last && top - last.bottom < 2) {
        last.bottom = Math.max(last.bottom, bottom);
      } else {
        blocks.push({ top, bottom });
      }
    }

    const block =
      blocks.find((b) => b.top < active.bottom - 2 && b.bottom > active.top + 2) ??
      blocks.find((b) => b.top < active.bottom + 2 && b.bottom > active.top - 2);
    if (!block) {
      return undefined;
    }

    const textEl = editor.querySelector('.view-lines:not(.line-delete)');
    if (!textEl) {
      return undefined;
    }
    const view = editor.getBoundingClientRect();
    const text = textEl.getBoundingClientRect();
    const rowsBelow = [...editor.querySelectorAll('.margin .line-numbers')].filter(
      (el) => el.getBoundingClientRect().top > block.bottom - 2
    ).length;
    const above = Math.min(CONTEXT_LINES, Math.round((block.top - text.top) / line));
    const below = Math.min(
      CONTEXT_LINES,
      text.height > view.height + 1 ? Math.round((text.bottom - block.bottom) / line) : rowsBelow
    );

    const zone = widget.getBoundingClientRect().height;
    const wanted = zone - view.height + block.bottom - block.top + (above + below) * line;
    const host = widget.closest('.editor-instance')?.clientHeight ?? 0;
    const limit = Math.min(34 * line, Math.max(zone, host / 2));
    return {
      line,
      grow: Math.ceil((Math.max(5.1 * line, Math.min(wanted, limit)) - zone) / line - 0.1),
      scroll: Math.round(block.top - view.top - above * line)
    };
  }

  function resizePopup(widget, lines, line) {
    const sash = widget.querySelector(':scope > .monaco-sash');
    if (!sash) {
      return;
    }
    const { left, top } = sash.getBoundingClientRect();
    const fire = (target, type, y) =>
      target.dispatchEvent(
        new MouseEvent(type, {
          clientX: left + 40,
          clientY: y,
          bubbles: true,
          cancelable: true,
          view: window
        })
      );
    const end = top + lines * line + Math.sign(lines);
    fire(sash, 'mousedown', top);
    fire(window, 'mousemove', end);
    fire(window, 'mouseup', end);
  }

  function scrollPopup(widget, delta) {
    const area = widget.querySelector('.editor.modified .editor-scrollable');
    if (!area) {
      return;
    }
    if (delta > 0) {
      area.scrollTop = delta;
      area.dispatchEvent(new Event('scroll'));
    } else {
      area.dispatchEvent(
        new WheelEvent('wheel', {
          deltaY: delta,
          wheelDeltaY: (-delta / 50) * 120,
          bubbles: true,
          cancelable: true
        })
      );
    }
  }

  async function fitPopup(widget) {
    if (!widget) {
      return;
    }
    const run = ++currentRun;
    let stopped = false;
    const stop = (event) => {
      if (event.isTrusted) {
        stopped = true;
      }
    };
    const events = ['wheel', 'keydown', 'mousedown'];
    for (const type of events) {
      window.addEventListener(type, stop, { capture: true, passive: true });
    }
    try {
      let last = '';
      let changes = 0;
      const end = performance.now() + 1500;
      while (performance.now() < end && changes < 30) {
        await nextFrame();
        if (stopped || run !== currentRun || !widget.isConnected) {
          return;
        }
        const m = measure(widget);
        const state = JSON.stringify(m);
        const stable = m && state === last;
        last = state;
        if (!stable) {
          continue;
        }
        if (!m.grow && Math.abs(m.scroll) <= 1) {
          continue;
        }
        if (m.grow) {
          resizePopup(widget, m.grow, m.line);
        }
        if (Math.abs(m.scroll) > 1) {
          scrollPopup(widget, m.scroll);
        }
        changes++;
        last = '';
      }
    } finally {
      for (const type of events) {
        window.removeEventListener(type, stop, { capture: true });
      }
    }
  }

  document.addEventListener('animationstart', (event) => {
    if (event.animationName === 'git-diff-popup') {
      fitPopup(event.target?.closest?.('.zone-widget'));
    }
  });
})();
