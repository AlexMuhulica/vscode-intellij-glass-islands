import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  DARK_THEME_ID,
  LIGHT_THEME_ID,
  MANAGED_SETTING_KEYS,
  PROSE_LANGUAGE_SCOPE_KEY,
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
    assert.equal(settings['git.enableSmartCommit'], true);
    assert.equal(settings['git.smartCommitChanges'], 'tracked');
    assert.equal(settings['git.untrackedChanges'], 'separate');
    assert.equal(settings['scm.diffDecorationsGutterWidth'], 4);
    assert.deepEqual(settings['scm.diffDecorationsGutterPattern'], {
      added: false,
      modified: false
    });
    assert.equal(settings['editor.mouseMiddleClickAction'], 'ctrlLeftClick');
    assert.equal(settings['editor.fontLigatures'], true);
    assert.equal(
      settings['editor.fontFamily'],
      "'JetBrains Mono', 'Cascadia Code', Consolas, Menlo, Monaco, 'Courier New', monospace"
    );
    assert.deepEqual(settings[PROSE_LANGUAGE_SCOPE_KEY], {
      'editor.glyphMargin': false,
      'editor.lineDecorationsWidth': 16
    });
    assert.equal(settings['workbench.tree.indent'], 18);
    assert.equal(settings['workbench.experimental.modernUI'], true);
    assert.equal(settings['workbench.shadows'], false);
    assert.deepEqual(settings['workbench.sizeCustomizations'], {
      'panels.spacing': 5,
      'panels.cornerRadius': 8
    });
    assert.equal('custom-ui-style.electron' in settings, false);
    assert.equal('custom-ui-style.external.imports' in settings, false);
    assert.equal('custom-ui-style.stylesheet' in settings, false);
  });

  it('builds macOS full-glass settings with under-window vibrancy and seamless transparent shell', () => {
    const settings = buildSettingsForMode('full-glass', 'balanced', {
      useJetbrainsIcons: true,
      platform: 'darwin'
    });

    assert.equal(settings['workbench.iconTheme'], 'jetbrains-file-icon-theme-auto');
    assert.deepEqual(settings['custom-ui-style.electron'], {
      transparent: true,
      backgroundColor: '#00000000',
      vibrancy: 'under-window',
      visualEffectState: 'active'
    });

    const css = settings['custom-ui-style.stylesheet'] as Record<string, Record<string, string>>;
    assert.equal(css['.monaco-workbench.vs-dark.floating-panels']['background-color'], 'transparent !important');
    assert.equal(css['.monaco-workbench.vs.floating-panels']['background-color'], 'transparent !important');
    assert.equal(
      css['.monaco-workbench.vs-dark.floating-panels .part.sidebar, .monaco-workbench.vs-dark.floating-panels .part.auxiliarybar'][
        'background-color'
      ],
      'transparent !important'
    );
  });

  it('keeps the bottom panel opaque in every preset, theme and platform', () => {
    for (const platform of ['darwin', 'win32']) {
      for (const preset of ['subtle', 'balanced', 'ultra'] as const) {
        const css = buildGlassStylesheet(preset, 12, platform);
        for (const theme of ['vs-dark', 'vs']) {
          assert.equal(
            css[`.monaco-workbench.${theme}.floating-panels .part.panel`]['background-color'],
            'var(--vscode-panel-background, var(--vscode-editor-background)) !important'
          );
        }
      }
    }
  });

  it('builds Windows 11 full-glass settings with Acrylic backdrop, no transparent:true, and frosted shell tint', () => {
    const electron = buildElectronVibrancyConfig('win32');
    assert.deepEqual(electron, {
      backgroundColor: '#00000000',
      backgroundMaterial: 'acrylic'
    });
    assert.equal('transparent' in electron, false);
    assert.equal('vibrancy' in electron, false);

    const subtleCss = buildGlassStylesheet('subtle', 12, 'win32');
    const balancedCss = buildGlassStylesheet('balanced', 12, 'win32');
    const ultraCss = buildGlassStylesheet('ultra', 12, 'win32');

    // Shell must NOT be pure transparent on Windows and must vary across all three presets
    const subtleDarkShell = subtleCss['.monaco-workbench.vs-dark.floating-panels']['background-color'];
    const balancedDarkShell = balancedCss['.monaco-workbench.vs-dark.floating-panels']['background-color'];
    const ultraDarkShell = ultraCss['.monaco-workbench.vs-dark.floating-panels']['background-color'];

    assert.notEqual(subtleDarkShell, 'transparent !important');
    assert.notEqual(balancedDarkShell, 'transparent !important');
    assert.notEqual(ultraDarkShell, 'transparent !important');
    assert.notEqual(subtleDarkShell, balancedDarkShell);
    assert.notEqual(balancedDarkShell, ultraDarkShell);
  });

  it('returns an empty Electron config on unsupported platforms like Linux', () => {
    assert.deepEqual(buildElectronVibrancyConfig('linux'), {});
  });

  it('orders transparency presets from subtle (most opaque) to ultra (most translucent) on both macOS and Windows', () => {
    for (const osKey of ['darwin', 'win32'] as const) {
      const subtle = TRANSPARENCY_PRESETS.subtle[osKey];
      const balanced = TRANSPARENCY_PRESETS.balanced[osKey];
      const ultra = TRANSPARENCY_PRESETS.ultra[osKey];

      assert.ok(subtle.darkEditorAlpha > balanced.darkEditorAlpha);
      assert.ok(balanced.darkEditorAlpha > ultra.darkEditorAlpha);
      assert.ok(subtle.lightEditorAlpha > balanced.lightEditorAlpha);
      assert.ok(balanced.lightEditorAlpha > ultra.lightEditorAlpha);
    }

    assert.ok(TRANSPARENCY_PRESETS.subtle.win32.darkShellAlpha > TRANSPARENCY_PRESETS.balanced.win32.darkShellAlpha);
    assert.ok(TRANSPARENCY_PRESETS.balanced.win32.darkShellAlpha > TRANSPARENCY_PRESETS.ultra.win32.darkShellAlpha);
  });

  it('applies custom corner radius cleanly across all Modern UI radius tokens', () => {
    const css = buildGlassStylesheet('ultra', 14, 'darwin');
    const rootVars = css[':root, body .monaco-workbench'];

    assert.equal(rootVars['--vscode-cornerRadius-large'], '14px !important');
    assert.equal(rootVars['--vscode-editorArea-cornerRadius'], '14px !important');
    assert.equal(rootVars['--vscode-primarySideBar-cornerRadius'], '14px !important');
  });

  it('tracks every generated setting key in MANAGED_SETTING_KEYS for safe restore', () => {
    for (const platform of ['darwin', 'win32', 'linux']) {
      const fullSettings = buildSettingsForMode('full-glass', 'balanced', {
        useJetbrainsIcons: true,
        platform,
        managedExternalImports: ['file:///tmp/intellij-glass-islands/custom-ui/chat-sidebar.css'],
        existingExternalImports: ['file:///Users/demo/my-own.css']
      });

      for (const key of Object.keys(fullSettings)) {
        assert.ok(
          MANAGED_SETTING_KEYS.includes(key),
          `Expected MANAGED_SETTING_KEYS to include "${key}" for platform ${platform}`
        );
      }
    }
  });
});
