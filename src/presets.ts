export type SetupMode = 'full-glass' | 'native-islands';
export type TransparencyPresetId = 'subtle' | 'balanced' | 'ultra';
export type SupportedPlatform = 'darwin' | 'win32' | 'other';

import {
  mergeExternalImports,
  stripManagedExternalImports
} from './customUiImports';

export interface TransparencyLevels {
  darkShellAlpha: number;
  darkPanelAlpha: number;
  darkEditorAlpha: number;
  darkSidebarStickyAlpha: number;
  darkEditorStickyAlpha: number;
  lightShellAlpha: number;
  lightPanelAlpha: number;
  lightEditorAlpha: number;
  lightSidebarStickyAlpha: number;
  lightEditorStickyAlpha: number;
}

export interface TransparencyPreset {
  id: TransparencyPresetId;
  label: string;
  description: string;
  darwin: TransparencyLevels;
  win32: TransparencyLevels;
}

export const DARK_THEME_ID = 'IntelliJ Glass Islands Dark';
export const LIGHT_THEME_ID = 'IntelliJ Glass Islands Light';

export const COMPANION_EXTENSIONS = {
  customUiStyle: 'subframe7536.custom-ui-style',
  jetbrainsIcons: 'fogio.jetbrains-file-icon-theme'
} as const;

export function normalizePlatform(platform: string = process.platform): SupportedPlatform {
  if (platform === 'darwin') {
    return 'darwin';
  }
  if (platform === 'win32') {
    return 'win32';
  }
  return 'other';
}

export const TRANSPARENCY_PRESETS: Record<TransparencyPresetId, TransparencyPreset> = {
  subtle: {
    id: 'subtle',
    label: 'Subtle Glass',
    description: 'Higher contrast cards with gentle OS glass backdrop',
    darwin: {
      darkShellAlpha: 0,
      darkPanelAlpha: 0.36,
      darkEditorAlpha: 0.56,
      darkSidebarStickyAlpha: 0.65,
      darkEditorStickyAlpha: 0.80,
      lightShellAlpha: 0,
      lightPanelAlpha: 0.36,
      lightEditorAlpha: 0.52,
      lightSidebarStickyAlpha: 0.64,
      lightEditorStickyAlpha: 0.78
    },
    win32: {
      darkShellAlpha: 0.78,
      darkPanelAlpha: 0.55,
      darkEditorAlpha: 0.72,
      darkSidebarStickyAlpha: 0.88,
      darkEditorStickyAlpha: 0.92,
      lightShellAlpha: 0.80,
      lightPanelAlpha: 0.65,
      lightEditorAlpha: 0.78,
      lightSidebarStickyAlpha: 0.90,
      lightEditorStickyAlpha: 0.94
    }
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced Glass (Default)',
    description: 'Seamless frosted sidebar with crisp readable editor card',
    darwin: {
      darkShellAlpha: 0,
      darkPanelAlpha: 0.18,
      darkEditorAlpha: 0.28,
      darkSidebarStickyAlpha: 0.45,
      darkEditorStickyAlpha: 0.58,
      lightShellAlpha: 0,
      lightPanelAlpha: 0.22,
      lightEditorAlpha: 0.34,
      lightSidebarStickyAlpha: 0.48,
      lightEditorStickyAlpha: 0.62
    },
    win32: {
      darkShellAlpha: 0.62,
      darkPanelAlpha: 0.45,
      darkEditorAlpha: 0.60,
      darkSidebarStickyAlpha: 0.80,
      darkEditorStickyAlpha: 0.88,
      lightShellAlpha: 0.65,
      lightPanelAlpha: 0.52,
      lightEditorAlpha: 0.68,
      lightSidebarStickyAlpha: 0.82,
      lightEditorStickyAlpha: 0.88
    }
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra Glass',
    description: 'Maximum OS glass vibrancy across all surfaces',
    darwin: {
      darkShellAlpha: 0,
      darkPanelAlpha: 0.10,
      darkEditorAlpha: 0.18,
      darkSidebarStickyAlpha: 0.35,
      darkEditorStickyAlpha: 0.48,
      lightShellAlpha: 0,
      lightPanelAlpha: 0.12,
      lightEditorAlpha: 0.20,
      lightSidebarStickyAlpha: 0.38,
      lightEditorStickyAlpha: 0.50
    },
    win32: {
      darkShellAlpha: 0.42,
      darkPanelAlpha: 0.32,
      darkEditorAlpha: 0.48,
      darkSidebarStickyAlpha: 0.68,
      darkEditorStickyAlpha: 0.78,
      lightShellAlpha: 0.48,
      lightPanelAlpha: 0.38,
      lightEditorAlpha: 0.54,
      lightSidebarStickyAlpha: 0.72,
      lightEditorStickyAlpha: 0.80
    }
  }
};

function shellBackground(rgb: string, alpha: number): string {
  return alpha <= 0 ? 'transparent !important' : `rgba(${rgb}, ${alpha}) !important`;
}

export function buildGlassStylesheet(
  presetId: TransparencyPresetId = 'balanced',
  cornerRadiusPx = 12,
  platform: string = process.platform
): Record<string, Record<string, string>> {
  const normalized = normalizePlatform(platform);
  const preset = TRANSPARENCY_PRESETS[presetId];
  // macOS relies on native under-window vibrancy; Windows/other use frosted alpha tints.
  const levels = normalized === 'darwin' ? preset.darwin : preset.win32;
  const radius = `${cornerRadiusPx}px !important`;

  return {
    ':root, body .monaco-workbench': {
      '--vscode-cornerRadius-large': radius,
      '--vscode-editorArea-cornerRadius': radius,
      '--vscode-primarySideBar-cornerRadius': radius,
      '--vscode-secondarySideBar-cornerRadius': radius,
      '--vscode-toolsPanel-cornerRadius': radius,
      '--vscode-activityBar-cornerRadius': radius,
      '--vscode-surface-border': 'transparent !important',
      '--vscode-modernSideBar-border': 'transparent !important',
      '--vscode-modernPanel-border': 'transparent !important',
      '--vscode-editor-border': 'transparent !important'
    },
    'html, body, .monaco-workbench, .monaco-workbench.floating-panels > .monaco-grid-view, .monaco-workbench .part.titlebar, .monaco-workbench .part.statusbar': {
      'background-color': 'transparent !important'
    },
    '.monaco-workbench.vs-dark.floating-panels': {
      'background-color': shellBackground('18, 21, 28', levels.darkShellAlpha)
    },
    '.monaco-workbench.vs-dark.floating-panels .part.sidebar, .monaco-workbench.vs-dark.floating-panels .part.auxiliarybar': {
      'background-color': 'transparent !important',
      'box-shadow': 'none !important'
    },
    '.monaco-workbench.vs-dark .part.sidebar .monaco-tree-sticky-container': {
      'background-color': `rgba(24, 28, 36, ${levels.darkSidebarStickyAlpha}) !important`
    },
    '.monaco-workbench.vs-dark.floating-panels .part.panel': {
      'background-color': `rgba(28, 32, 40, ${levels.darkPanelAlpha}) !important`
    },
    '.monaco-workbench.vs-dark.floating-panels .part.editor:not(.modal-editor-part) > .content': {
      'background-color': `rgba(22, 26, 33, ${levels.darkEditorAlpha}) !important`
    },
    '.monaco-workbench.vs-dark .part.editor .monaco-editor .sticky-widget': {
      'background-color': `rgba(22, 26, 33, ${levels.darkEditorStickyAlpha}) !important`
    },
    '.monaco-workbench.vs.floating-panels': {
      'background-color': shellBackground('242, 244, 248', levels.lightShellAlpha)
    },
    '.monaco-workbench.vs.floating-panels .part.sidebar, .monaco-workbench.vs.floating-panels .part.auxiliarybar': {
      'background-color': 'transparent !important',
      'box-shadow': 'none !important'
    },
    '.monaco-workbench.vs .part.sidebar .monaco-tree-sticky-container': {
      'background-color': `rgba(250, 251, 253, ${levels.lightSidebarStickyAlpha}) !important`
    },
    '.monaco-workbench.vs.floating-panels .part.panel': {
      'background-color': `rgba(255, 255, 255, ${levels.lightPanelAlpha}) !important`
    },
    '.monaco-workbench.vs.floating-panels .part.editor:not(.modal-editor-part) > .content': {
      'background-color': `rgba(255, 255, 255, ${levels.lightEditorAlpha}) !important`
    },
    '.monaco-workbench.vs .part.editor .monaco-editor .sticky-widget': {
      'background-color': `rgba(255, 255, 255, ${levels.lightEditorStickyAlpha}) !important`
    },
    '.monaco-workbench.floating-panels .part.sidebar > .content, .monaco-workbench.floating-panels .part.auxiliarybar > .content, .monaco-workbench .part.sidebar > .header-or-footer, .monaco-workbench .part.auxiliarybar > .header-or-footer, .monaco-workbench .part.sidebar .title, .monaco-workbench.modern-ui .part.sidebar .monaco-pane-view .pane, .monaco-workbench.modern-ui .part.auxiliarybar .monaco-pane-view .pane, .monaco-workbench.modern-ui .part.sidebar .monaco-pane-view .pane > .pane-header, .monaco-workbench.modern-ui .part.auxiliarybar .monaco-pane-view .pane > .pane-header, .monaco-workbench .part.sidebar .pane-body, .monaco-workbench .part.sidebar .pane-header, .monaco-workbench .part.sidebar .monaco-list, .monaco-workbench .part.sidebar .monaco-list-rows': {
      'background-color': 'transparent !important'
    },
    '.monaco-workbench.floating-panels .part.panel > .content, .monaco-workbench.modern-ui .part.panel .monaco-pane-view .pane, .monaco-workbench.modern-ui .part.panel .monaco-pane-view .pane > .pane-header, .monaco-workbench .part.panel .terminal-outer-container, .monaco-workbench .part.panel .xterm-viewport': {
      'background-color': 'transparent !important'
    },
    '.monaco-workbench .part.editor .editor-group-container, .monaco-workbench .part.editor .editor-group-container > .tabs, .monaco-workbench .part.editor .tabs-and-actions-container, .monaco-workbench .part.editor .editor-container, .monaco-workbench .part.editor .editor-instance, .monaco-workbench .part.editor .monaco-editor, .monaco-workbench .part.editor .monaco-editor-background, .monaco-workbench .part.editor .monaco-editor .margin, .monaco-workbench .part.editor .monaco-breadcrumbs': {
      'background-color': 'transparent !important'
    }
  };
}

export function buildElectronVibrancyConfig(
  platform: string = process.platform
): Record<string, unknown> {
  const normalized = normalizePlatform(platform);

  if (normalized === 'darwin') {
    return {
      transparent: true,
      backgroundColor: '#00000000',
      vibrancy: 'under-window',
      visualEffectState: 'active'
    };
  }

  if (normalized === 'win32') {
    // Windows 11 native Acrylic backdrop. Deliberately omits `transparent: true`
    // because combining it with `backgroundMaterial` disables DWM blur and leaves
    // a completely clear see-through window.
    return {
      backgroundColor: '#00000000',
      backgroundMaterial: 'acrylic'
    };
  }

  return {};
}

export const PROSE_LANGUAGE_SCOPE_KEY = '[markdown][latex][tex][bibtex][plaintext]';

export function buildSettingsForMode(
  mode: SetupMode,
  presetId: TransparencyPresetId = 'balanced',
  options: {
    useJetbrainsIcons?: boolean;
    platform?: string;
    managedExternalImports?: readonly string[];
    existingExternalImports?: unknown;
  } = {}
): Record<string, unknown> {
  const platform = options.platform ?? process.platform;

  const baseSettings: Record<string, unknown> = {
    'window.autoDetectColorScheme': true,
    'workbench.preferredDarkColorTheme': DARK_THEME_ID,
    'workbench.preferredLightColorTheme': LIGHT_THEME_ID,
    'git.enableSmartCommit': true,
    'git.smartCommitChanges': 'tracked',
    'git.untrackedChanges': 'separate',
    'scm.diffDecorationsGutterWidth': 4,
    'scm.diffDecorationsGutterPattern': {
      added: false,
      modified: false
    },
    'editor.mouseMiddleClickAction': 'ctrlLeftClick',
    'editor.fontFamily':
      "'JetBrains Mono', 'Cascadia Code', Consolas, Menlo, Monaco, 'Courier New', monospace",
    'editor.fontLigatures': true,
    'editor.lineHeight': 1.6,
    [PROSE_LANGUAGE_SCOPE_KEY]: {
      'editor.glyphMargin': false,
      'editor.lineDecorationsWidth': 16
    },
    'workbench.tree.indent': 18,
    'workbench.tree.renderIndentGuides': 'always',
    'workbench.tree.enableStickyScroll': true,
    'workbench.experimental.modernUI': true,
    'workbench.experimental.modernUIEditorTabStyle': 'pill',
    'workbench.shadows': false,
    'workbench.activityBar.location': 'top',
    'workbench.sizeCustomizations': {
      'panels.spacing': 5,
      'panels.cornerRadius': 8
    }
  };

  if (options.useJetbrainsIcons) {
    baseSettings['workbench.iconTheme'] = 'jetbrains-file-icon-theme-auto';
  }

  if (mode === 'full-glass') {
    baseSettings['custom-ui-style.electron'] = buildElectronVibrancyConfig(platform);
    baseSettings['custom-ui-style.stylesheet'] = buildGlassStylesheet(presetId, 12, platform);
    if (options.managedExternalImports) {
      baseSettings['custom-ui-style.external.imports'] = mergeExternalImports(
        options.existingExternalImports,
        options.managedExternalImports
      );
    }
  } else if (options.existingExternalImports !== undefined) {
    baseSettings['custom-ui-style.external.imports'] = stripManagedExternalImports(
      options.existingExternalImports
    );
  }

  return baseSettings;
}

export const MANAGED_SETTING_KEYS: readonly string[] = [
  'window.autoDetectColorScheme',
  'workbench.preferredDarkColorTheme',
  'workbench.preferredLightColorTheme',
  'git.enableSmartCommit',
  'git.smartCommitChanges',
  'git.untrackedChanges',
  'scm.diffDecorationsGutterWidth',
  'scm.diffDecorationsGutterPattern',
  'editor.mouseMiddleClickAction',
  'editor.fontFamily',
  'editor.fontLigatures',
  'editor.lineHeight',
  PROSE_LANGUAGE_SCOPE_KEY,
  'workbench.iconTheme',
  'workbench.tree.indent',
  'workbench.tree.renderIndentGuides',
  'workbench.tree.enableStickyScroll',
  'workbench.experimental.modernUI',
  'workbench.experimental.modernUIEditorTabStyle',
  'workbench.shadows',
  'workbench.activityBar.location',
  'workbench.sizeCustomizations',
  'custom-ui-style.electron',
  'custom-ui-style.external.imports',
  'custom-ui-style.stylesheet'
];
