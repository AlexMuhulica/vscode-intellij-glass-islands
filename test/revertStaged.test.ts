import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { computeRevertedContent, lineSpan } from '../src/revertStagedCore';

describe('Staged hunk revert planner', () => {
  it('computes 0-based line spans including VS Code empty-range (end === 0) sentinel', () => {
    assert.deepEqual(lineSpan(3, 5), [2, 3]);
    assert.deepEqual(lineSpan(2, 0), [2, 0]);
    assert.deepEqual(lineSpan(0, 0), [0, 0]);
  });

  it('reverts a modified middle block cleanly', () => {
    const head = 'line1\noldA\noldB\nline4';
    const current = 'line1\nnewA\nline4';
    const result = computeRevertedContent(current, head, {
      originalStartLineNumber: 2,
      originalEndLineNumber: 3,
      modifiedStartLineNumber: 2,
      modifiedEndLineNumber: 2
    });

    assert.equal(result.revertedLf, head);
    assert.deepEqual(result.plan, {
      kind: 'after-previous-line',
      previousLine: 0,
      endLine: 1,
      text: '\noldA\noldB'
    });
  });

  it('reverts a pure insertion at the start of the file', () => {
    const head = 'keep1\nkeep2';
    const current = 'added1\nadded2\nkeep1\nkeep2';
    const result = computeRevertedContent(current, head, {
      originalStartLineNumber: 0,
      originalEndLineNumber: 0,
      modifiedStartLineNumber: 1,
      modifiedEndLineNumber: 2
    });

    assert.equal(result.revertedLf, head);
    assert.deepEqual(result.plan, {
      kind: 'from-start-before-line',
      beforeLine: 2,
      text: ''
    });
  });

  it('reverts a pure deletion in the middle of a CRLF document', () => {
    const head = 'a\r\nb\r\nc\r\nd';
    const current = 'a\r\nd';
    const result = computeRevertedContent(current, head, {
      originalStartLineNumber: 2,
      originalEndLineNumber: 3,
      modifiedStartLineNumber: 1,
      modifiedEndLineNumber: 0
    });

    assert.equal(result.revertedLf, 'a\nb\nc\nd');
    assert.deepEqual(result.plan, {
      kind: 'after-previous-line',
      previousLine: 0,
      endLine: 0,
      text: '\nb\nc'
    });
  });

  it('reverts a whole-document replacement', () => {
    const head = 'alpha\nbeta';
    const current = 'only';
    const result = computeRevertedContent(current, head, {
      originalStartLineNumber: 1,
      originalEndLineNumber: 2,
      modifiedStartLineNumber: 1,
      modifiedEndLineNumber: 1
    });

    assert.equal(result.revertedLf, head);
    assert.deepEqual(result.plan, {
      kind: 'whole-document',
      text: 'alpha\nbeta'
    });
  });
});
