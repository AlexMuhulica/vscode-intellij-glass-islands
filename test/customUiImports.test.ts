import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import {
  CUSTOM_UI_ASSET_FILES,
  backfillMissingBackupKeys,
  buildManagedImportUrls,
  mergeExternalImports,
  stripManagedExternalImports
} from '../src/customUiImports';

describe('Custom UI Style external.imports management', () => {
  it('generates valid RFC file:// URLs into version-independent globalStorage paths', () => {
    const urls = buildManagedImportUrls(
      '/Users/demo/Library/Application Support/Code/User/globalStorage/alexandermuhulica.intellij-glass-islands/custom-ui'
    );

    assert.equal(urls.length, CUSTOM_UI_ASSET_FILES.length);
    for (const url of urls) {
      assert.ok(url.startsWith('file:///'), `Expected valid file:/// URL, got ${url}`);
      // Must round-trip through Node's fileURLToPath (used internally by Custom UI Style)
      assert.ok(fileURLToPath(url).endsWith(url.split('/').at(-1)!));
    }
  });

  it('preserves unrelated user imports while replacing old managed and legacy .vscode prototype entries', () => {
    const existing = [
      'file:///Users/demo/custom/my-font.css',
      'file://${userHome}/.vscode/git-vor-warnungen.css',
      'file://${userHome}/.vscode/git-diff-popup.js',
      'file:///Users/demo/Library/Application%20Support/Code/User/globalStorage/alexandermuhulica.intellij-glass-islands/custom-ui/old-file.css',
      'https://example.com/team.css'
    ];
    const managed = [
      'file:///Users/demo/globalStorage/alexandermuhulica.intellij-glass-islands/custom-ui/git-before-warnings.css',
      'file:///Users/demo/globalStorage/alexandermuhulica.intellij-glass-islands/custom-ui/git-diff-popup.js'
    ];

    const merged = mergeExternalImports(existing, managed);
    assert.deepEqual(merged, [
      'file:///Users/demo/custom/my-font.css',
      'https://example.com/team.css',
      ...managed
    ]);
  });

  it('strips only managed imports when switching back to native-islands mode', () => {
    const onlyManaged = [
      'file://${userHome}/.vscode/chat-leiste.css',
      'file:///Users/demo/globalStorage/alexandermuhulica.intellij-glass-islands/custom-ui/chat-sidebar.css'
    ];
    assert.equal(stripManagedExternalImports(onlyManaged), undefined);

    const mixed = ['file:///Users/demo/keep-me.css', ...onlyManaged];
    assert.deepEqual(stripManagedExternalImports(mixed), ['file:///Users/demo/keep-me.css']);
  });

  it('backfills newly added managed setting keys into an existing pre-upgrade backup without overwriting older keys', () => {
    const oldBackup = {
      'workbench.tree.indent': 8
    };
    const currentGlobal = {
      'workbench.tree.indent': 18,
      'custom-ui-style.external.imports': ['file:///Users/demo/keep-me.css'],
      'scm.diffDecorationsGutterWidth': undefined
    };

    const result = backfillMissingBackupKeys(oldBackup, currentGlobal, [
      'workbench.tree.indent',
      'custom-ui-style.external.imports',
      'scm.diffDecorationsGutterWidth'
    ]);

    assert.equal(result.updated, true);
    assert.deepEqual(result.values, {
      'workbench.tree.indent': 8,
      'custom-ui-style.external.imports': ['file:///Users/demo/keep-me.css'],
      'scm.diffDecorationsGutterWidth': undefined
    });
  });
});
