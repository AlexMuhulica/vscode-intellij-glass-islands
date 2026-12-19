import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  SimpleSymbol,
  collectUsageTargets,
  isLanguageSupportedForUsages
} from '../src/usagesCore';

describe('IntelliJ-style Show usages symbol filtering', () => {
  it('collects functions, classes, methods, and interfaces while skipping variables and anonymous callbacks', () => {
    const symbols: SimpleSymbol[] = [
      {
        name: 'ChatStore',
        kind: 4, // Class
        selectionLine: 1,
        selectionCharacter: 6,
        children: [
          { name: 'constructor', kind: 8, selectionLine: 3, selectionCharacter: 2 },
          { name: 'chatFile', kind: 5, selectionLine: 6, selectionCharacter: 2 },
          { name: 'cache', kind: 6, selectionLine: 2, selectionCharacter: 2 } // Property (ignored)
        ]
      },
      { name: 'helperFn', kind: 11, selectionLine: 15, selectionCharacter: 9 },
      { name: '<function>', kind: 11, selectionLine: 18, selectionCharacter: 4 },
      { name: 'configValue', kind: 12, selectionLine: 20, selectionCharacter: 6 }, // Variable (ignored)
      { name: 'ChatRecord', kind: 10, selectionLine: 24, selectionCharacter: 10 } // Interface
    ];

    const targets = collectUsageTargets(symbols, 0, 30);
    assert.deepEqual(
      targets.map((t) => `${t.name}@${t.line}`),
      ['ChatStore@1', 'constructor@3', 'chatFile@6', 'helperFn@15', 'ChatRecord@24']
    );
  });

  it('deduplicates multiple symbols on the same line and respects the visible range', () => {
    const symbols: SimpleSymbol[] = [
      { name: 'outer', kind: 11, selectionLine: 5, selectionCharacter: 0 },
      { name: 'innerOnSameLine', kind: 11, selectionLine: 5, selectionCharacter: 20 },
      { name: 'outsideRange', kind: 11, selectionLine: 50, selectionCharacter: 0 }
    ];

    const targets = collectUsageTargets(symbols, 0, 20);
    assert.deepEqual(targets, [{ name: 'outer', line: 5, character: 0 }]);
  });

  it('excludes non-code document languages and enables programming languages', () => {
    assert.equal(isLanguageSupportedForUsages('typescript'), true);
    assert.equal(isLanguageSupportedForUsages('python'), true);
    assert.equal(isLanguageSupportedForUsages('java'), true);
    assert.equal(isLanguageSupportedForUsages('cpp'), true);

    assert.equal(isLanguageSupportedForUsages('markdown'), false);
    assert.equal(isLanguageSupportedForUsages('json'), false);
    assert.equal(isLanguageSupportedForUsages('latex'), false);
  });
});
