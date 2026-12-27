// IntelliJ Glass Islands — Fades chat text out underneath the prompt pinned to the top.
// In a transparent window "backdrop-filter" cannot hide text: the blurred copy is itself
// translucent, so the sharp text stays visible. Masking the scrolled rows keeps the glass clean.
// (paired with chat-sidebar.css, whose "chat-sticky-prompt" animation announces the container)
(() => {
  'use strict';

  const FADE = 14;
  const MASKED_CLASS = 'glass-sticky-masked';
  const attached = new WeakSet();

  function attach(sticky) {
    const rows = sticky.parentElement?.querySelector(':scope > .monaco-list-rows');
    if (!rows) {
      return;
    }
    attached.add(sticky);
    let last = '';

    const update = () => {
      const height = sticky.offsetHeight;
      let mask = '';
      if (height > 0) {
        // The rows element is moved by a negative "top"; the mask has to move the other way.
        const start = sticky.offsetTop + height - (parseFloat(rows.style.top) || 0);
        mask = `linear-gradient(to bottom, transparent ${start}px, #000 ${start + FADE}px)`;
      }
      if (mask === last) {
        return;
      }
      last = mask;
      rows.style.maskImage = mask;
      sticky.classList.toggle(MASKED_CLASS, mask !== '');
    };

    // Observer callbacks run before the next paint, so the mask never lags behind scrolling.
    const observer = new MutationObserver(update);
    observer.observe(rows, { attributes: true, attributeFilter: ['style'] });
    observer.observe(sticky, {
      attributes: true,
      attributeFilter: ['style', 'class'],
      childList: true
    });
    new ResizeObserver(update).observe(sticky);
    update();
  }

  document.addEventListener(
    'animationstart',
    (event) => {
      if (event.animationName === 'chat-sticky-prompt' && !attached.has(event.target)) {
        attach(event.target);
      }
    },
    true
  );
  // Chats that were already rendered before this script loaded.
  document
    .querySelectorAll(
      '.part.auxiliarybar .interactive-list > .monaco-list > .monaco-scrollable-element > .monaco-tree-sticky-container'
    )
    .forEach(attach);
})();
