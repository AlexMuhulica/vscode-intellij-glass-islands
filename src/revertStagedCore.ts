export interface LineChange {
  readonly originalStartLineNumber: number;
  readonly originalEndLineNumber: number;
  readonly modifiedStartLineNumber: number;
  readonly modifiedEndLineNumber: number;
}

export type ReplacementPlan =
  | {
      readonly kind: 'after-previous-line';
      readonly previousLine: number;
      readonly endLine: number;
      readonly text: string;
    }
  | {
      readonly kind: 'from-start-before-line';
      readonly beforeLine: number;
      readonly text: string;
    }
  | {
      readonly kind: 'whole-document';
      readonly text: string;
    };

export function normalizeLf(text: string): string {
  return text.replace(/\r\n/g, '\n');
}

/**
 * Converts VS Code's 1-based line numbers into a 0-based `[startIndex, count]` slice.
 * In VS Code's diff model, `end === 0` denotes an empty range immediately after `start`.
 */
export function lineSpan(start: number, end: number): [startIndex: number, count: number] {
  return end === 0 ? [start, 0] : [start - 1, end - start + 1];
}

export function computeRevertedContent(
  currentText: string,
  headText: string,
  change: LineChange
): {
  revertedLf: string;
  currentLf: string;
  plan: ReplacementPlan;
} {
  const currentLf = normalizeLf(currentText);
  const lines = currentLf.split('\n');
  const [from, removed] = lineSpan(change.modifiedStartLineNumber, change.modifiedEndLineNumber);
  const [oldFrom, oldCount] = lineSpan(
    change.originalStartLineNumber,
    change.originalEndLineNumber
  );
  const oldLines = normalizeLf(headText).split('\n').slice(oldFrom, oldFrom + oldCount);
  const revertedLf = [
    ...lines.slice(0, from),
    ...oldLines,
    ...lines.slice(from + removed)
  ].join('\n');

  const last = from + removed;
  let plan: ReplacementPlan;
  if (from > 0) {
    plan = {
      kind: 'after-previous-line',
      previousLine: from - 1,
      endLine: last - 1,
      text: oldLines.map((line) => `\n${line}`).join('')
    };
  } else if (last < lines.length) {
    plan = {
      kind: 'from-start-before-line',
      beforeLine: last,
      text: oldLines.map((line) => `${line}\n`).join('')
    };
  } else {
    plan = {
      kind: 'whole-document',
      text: oldLines.join('\n')
    };
  }

  return { revertedLf, currentLf, plan };
}
