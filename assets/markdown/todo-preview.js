// IntelliJ Glass Islands — Highlights TODO/FIXME in orange inside Markdown Preview
// via the CSS Custom Highlight API (`::highlight(todo)` in markdown-preview.css).
(() => {
  'use strict';

  if (typeof CSS === 'undefined' || !('highlights' in CSS) || typeof Highlight === 'undefined') {
    return;
  }

  const WORD = /\b(?:todo|fixme)\b/gi;
  const REST_OF_LINE = /\b(?:todo|fixme)\b.*?(?=\s*(?:\*+\/|--%?>|"""|'''|$))/gim;

  function collectTextNodes(root) {
    const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
    const nodes = [];
    while (walker.nextNode()) {
      nodes.push(walker.currentNode);
    }
    return nodes;
  }

  function findMatches(nodes, regex, ranges) {
    const text = nodes.map((n) => n.data).join('');
    const locate = (offset) => {
      for (const node of nodes) {
        if (offset <= node.length) {
          return [node, offset];
        }
        offset -= node.length;
      }
      return undefined;
    };
    for (const match of text.matchAll(regex)) {
      const start = locate(match.index);
      const end = locate(match.index + match[0].length);
      if (!start || !end) {
        continue;
      }
      const range = new Range();
      range.setStart(...start);
      range.setEnd(...end);
      ranges.push(range);
    }
  }

  function highlight() {
    if (!document.body) {
      return;
    }
    const ranges = [];
    for (const comment of document.querySelectorAll('.hljs-comment')) {
      findMatches(collectTextNodes(comment), REST_OF_LINE, ranges);
    }
    for (const node of collectTextNodes(document.body)) {
      const parent = node.parentElement;
      if (!parent || parent.closest('script, style, .hljs-comment')) {
        continue;
      }
      // Inside syntax-highlighted code blocks, only comments count (matching the editor).
      if (parent.closest('pre')?.querySelector('[class*="hljs-"]')) {
        continue;
      }
      findMatches([node], WORD, ranges);
    }
    CSS.highlights.set('todo', new Highlight(...ranges));
  }

  let pending = false;
  function schedule() {
    if (pending) {
      return;
    }
    pending = true;
    requestAnimationFrame(() => {
      pending = false;
      highlight();
    });
  }

  new MutationObserver(schedule).observe(document.documentElement, {
    childList: true,
    subtree: true,
    characterData: true
  });
  schedule();
})();
