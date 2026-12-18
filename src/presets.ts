export type SetupMode = 'full-glass' | 'native-islands';
export type TransparencyPresetId = 'subtle' | 'balanced' | 'ultra';

export interface TransparencyLevels {
  darkPanelAlpha: number;
  darkEditorAlpha: number;
  darkSidebarStickyAlpha: number;
  darkEditorStickyAlpha: number;
  lightPanelAlpha: number;
  lightEditorAlpha: number;
  lightSidebarStickyAlpha: number;
  lightEditorStickyAlpha: number;
}

export interface TransparencyPreset {
  id: TransparencyPresetId;
  label: string;
  description: string;
  levels: TransparencyLevels;
}

export const DARK_THEME_ID = 'IntelliJ Glass Islands Dark';
export const LIGHT_THEME_ID = 'IntelliJ Glass Islands Light';

export const COMPANION_EXTENSIONS = {
  customUiStyle: 'subframe7536.custom-ui-style',
  jetbrainsIcons: 'fogio.jetbrains-file-icon-theme',
  markdownGithubStyles: 'bierner.markdown-preview-github-styles'
} as const;

export const TRANSPARENCY_PRESETS: Record<TransparencyPresetId, TransparencyPreset> = {
  subtle: {
    id: 'subtle',
    label: 'Subtle Glass',
    description: 'Higher contrast cards with gentle macOS vibrancy',
    levels: {
      darkPanelAlpha: 0.36,
      darkEditorAlpha: 0.56,
      darkSidebarStickyAlpha: 0.65,
      darkEditorStickyAlpha: 0.80,
      lightPanelAlpha: 0.48,
      lightEditorAlpha: 0.72,
      lightSidebarStickyAlpha: 0.78,
      lightEditorStickyAlpha: 0.88
    }
  },
  balanced: {
    id: 'balanced',
    label: 'Balanced Glass (Default)',
    description: 'Seamless macOS Liquid Glass sidebar with crisp readable editor card',
    levels: {
      darkPanelAlpha: 0.18,
      darkEditorAlpha: 0.28,
      darkSidebarStickyAlpha: 0.45,
      darkEditorStickyAlpha: 0.58,
      lightPanelAlpha: 0.35,
      lightEditorAlpha: 0.56,
      lightSidebarStickyAlpha: 0.62,
      lightEditorStickyAlpha: 0.76
    }
  },
  ultra: {
    id: 'ultra',
    label: 'Ultra Glass',
    description: 'Maximum macOS vibrancy across all surfaces',
    levels: {
      darkPanelAlpha: 0.10,
      darkEditorAlpha: 0.18,
      darkSidebarStickyAlpha: 0.35,
      darkEditorStickyAlpha: 0.48,
      lightPanelAlpha: 0.22,
      lightEditorAlpha: 0.40,
      lightSidebarStickyAlpha: 0.50,
      lightEditorStickyAlpha: 0.66
    }
  }
};

export function buildGlassStylesheet(
  presetId: TransparencyPresetId = 'balanced',
  cornerRadiusPx = 12
): Record<string, Record<string, string>> {
  const { levels } = TRANSPARENCY_PRESETS[presetId];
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
      'background-color': 'transparent !important'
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
      'background-color': 'transparent !important'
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

export function buildElectronVibrancyConfig(): Record<string, unknown> {
  return {
    transparent: true,
    backgroundColor: '#00000000',
    vibrancy: 'under-window',
    visualEffectState: 'active'
  };
}

export function buildSettingsForMode(
  mode: SetupMode,
  presetId: TransparencyPresetId = 'balanced',
  options: { useJetbrainsIcons?: boolean } = {}
): Record<string, unknown> {
  const baseSettings: Record<string, unknown> = {
    'window.autoDetectColorScheme': true,
    'workbench.preferredDarkColorTheme': DARK_THEME_ID,
    'workbench.preferredLightColorTheme': LIGHT_THEME_ID,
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
    baseSettings['custom-ui-style.electron'] = buildElectronVibrancyConfig();
    baseSettings['custom-ui-style.stylesheet'] = buildGlassStylesheet(presetId);
  }

  return baseSettings;
}

export const MANAGED_SETTING_KEYS: readonly string[] = [
  'window.autoDetectColorScheme',
  'workbench.preferredDarkColorTheme',
  'workbench.preferredLightColorTheme',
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
  'custom-ui-style.stylesheet'
];
