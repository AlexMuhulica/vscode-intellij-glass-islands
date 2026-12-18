import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DARK_THEME_ID,
  LIGHT_THEME_ID,
  MANAGED_SETTING_KEYS,
  TRANSPARENCY_PRESETS,
  buildElectronVibrancyConfig,
  buildGlassStylesheet,
  buildSettingsForMode
} from '../src/presets';

describe('IntelliJ Glass Islands presets', () => {
  it('builds native-islands settings without Custom UI Style keys', () => {
    const settings = buildSettingsForMode('native-islands');

    assert.equal(settings['window.autoDetectColorScheme'], true);
    assert.equal(settings['workbench.preferredDarkColorTheme'], DARK_THEME_ID);
    assert.equal(settings['workbench.preferredLightColorTheme'], LIGHT_THEME_ID);
    assert.equal(settings['workbench.tree.indent'], 18);
    assert.equal(settings['workbench.experimental.modernUI'], true);
    assert.equal(settings['workbench.shadows'], false);
    assert.deepEqual(settings['workbench.sizeCustomizations'], {
      'panels.spacing': 5,
      'panels.cornerRadius': 8
    });
    assert.equal('custom-ui-style.electron' in settings, false);
    assert.equal('custom-ui-style.stylesheet' in settings, false);
  });

  it('builds full-glass settings with Electron vibrancy and Dark/Light stylesheets', () => {
    const settings = buildSettingsForMode('full-glass', 'balanced', {
      useJetbrainsIcons: true
    });

    assert.equal(settings['workbench.iconTheme'], 'jetbrains-file-icon-theme-auto');
    assert.deepEqual(settings['custom-ui-style.electron'], buildElectronVibrancyConfig());

    const css = settings['custom-ui-style.stylesheet'] as Record<string, Record<string, string>>;
    assert.ok(css['.monaco-workbench.vs-dark.floating-panels']);
    assert.ok(css['.monaco-workbench.vs.floating-panels']);
    assert.equal(
      css['.monaco-workbench.vs-dark.floating-panels .part.sidebar, .monaco-workbench.vs-dark.floating-panels .part.auxiliarybar'][
        'background-color'
      ],
      'transparent !important'
    );
  });

  it('orders transparency presets from subtle (most opaque) to ultra (most translucent)', () => {
    const subtle = TRANSPARENCY_PRESETS.subtle.levels;
    const balanced = TRANSPARENCY_PRESETS.balanced.levels;
    const ultra = TRANSPARENCY_PRESETS.ultra.levels;

    assert.ok(subtle.darkEditorAlpha > balanced.darkEditorAlpha);
    assert.ok(balanced.darkEditorAlpha > ultra.darkEditorAlpha);
    assert.ok(subtle.lightEditorAlpha > balanced.lightEditorAlpha);
    assert.ok(balanced.lightEditorAlpha > ultra.lightEditorAlpha);
  });

  it('applies custom corner radius cleanly across all Modern UI radius tokens', () => {
    const css = buildGlassStylesheet('ultra', 14);
    const rootVars = css[':root, body .monaco-workbench'];

    assert.equal(rootVars['--vscode-cornerRadius-large'], '14px !important');
    assert.equal(rootVars['--vscode-editorArea-cornerRadius'], '14px !important');
    assert.equal(rootVars['--vscode-primarySideBar-cornerRadius'], '14px !important');
  });

  it('tracks every generated setting key in MANAGED_SETTING_KEYS for safe restore', () => {
    const fullSettings = buildSettingsForMode('full-glass', 'balanced', {
      useJetbrainsIcons: true
    });

    for (const key of Object.keys(fullSettings)) {
      assert.ok(
        MANAGED_SETTING_KEYS.includes(key),
        `Expected MANAGED_SETTING_KEYS to include "${key}"`
      );
    }
  });
});
