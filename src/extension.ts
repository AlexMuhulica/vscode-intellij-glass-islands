import * as vscode from 'vscode';
import { syncCustomUiAssetsToGlobalStorage } from './customUiAssets';
import { backfillMissingBackupKeys, mergeExternalImports } from './customUiImports';
import {
  COMPANION_EXTENSIONS,
  MANAGED_SETTING_KEYS,
  SetupMode,
  TRANSPARENCY_PRESETS,
  TransparencyPresetId,
  buildElectronVibrancyConfig,
  buildGlassStylesheet,
  buildSettingsForMode
} from './presets';
import { registerRevertStagedFeature } from './revertStaged';
import { registerShowUsagesFeature } from './usages';

const BACKUP_STATE_KEY = 'intellijGlassIslands.settingsBackup';

interface SettingsBackup {
  savedAt: string;
  values: Record<string, unknown>;
}

function readCurrentGlobalValues(config: vscode.WorkspaceConfiguration): Record<string, unknown> {
  const values: Record<string, unknown> = {};
  for (const key of MANAGED_SETTING_KEYS) {
    const inspected = config.inspect(key);
    values[key] = inspected?.globalValue;
  }
  return values;
}

async function saveBackupIfMissing(context: vscode.ExtensionContext): Promise<void> {
  const config = vscode.workspace.getConfiguration();
  const currentValues = readCurrentGlobalValues(config);
  const existing = context.globalState.get<SettingsBackup>(BACKUP_STATE_KEY);

  if (existing) {
    const { updated, values } = backfillMissingBackupKeys(
      existing.values,
      currentValues,
      MANAGED_SETTING_KEYS
    );
    if (updated) {
      await context.globalState.update(BACKUP_STATE_KEY, {
        savedAt: existing.savedAt,
        values
      } satisfies SettingsBackup);
    }
    return;
  }

  await context.globalState.update(BACKUP_STATE_KEY, {
    savedAt: new Date().toISOString(),
    values: currentValues
  } satisfies SettingsBackup);
}

async function applyGlobalSettings(settings: Record<string, unknown>): Promise<void> {
  const config = vscode.workspace.getConfiguration();
  for (const [key, value] of Object.entries(settings)) {
    await config.update(key, value, vscode.ConfigurationTarget.Global);
  }
}

async function offerCompanionExtensions(mode: SetupMode): Promise<void> {
  const missing: Array<{ id: string; name: string }> = [];

  if (mode === 'full-glass' && !vscode.extensions.getExtension(COMPANION_EXTENSIONS.customUiStyle)) {
    missing.push({
      id: COMPANION_EXTENSIONS.customUiStyle,
      name: 'Custom UI Style (required for 12px radius & OS glass backdrop)'
    });
  }

  if (!vscode.extensions.getExtension(COMPANION_EXTENSIONS.jetbrainsIcons)) {
    missing.push({
      id: COMPANION_EXTENSIONS.jetbrainsIcons,
      name: 'JetBrains New UI File Icon Theme'
    });
  }

  if (missing.length === 0) {
    return;
  }

  const names = missing.map((item) => item.name).join(', ');
  const choice = await vscode.window.showInformationMessage(
    `Install recommended companion extension(s) for the full IntelliJ Glass experience? (${names})`,
    'Install Now',
    'Skip'
  );

  if (choice !== 'Install Now') {
    return;
  }

  for (const ext of missing) {
    await vscode.commands.executeCommand('workbench.extensions.installExtension', ext.id);
  }
}

async function runApplySetup(context: vscode.ExtensionContext): Promise<void> {
  const isMac = process.platform === 'darwin';
  const isWin = process.platform === 'win32';
  const glassDescription = isMac
    ? 'Recommended on macOS (under-window vibrancy)'
    : isWin
      ? 'Windows 11 native Acrylic glass'
      : 'Requires Custom UI Style';

  const modePick = await vscode.window.showQuickPick<
    vscode.QuickPickItem & { mode: SetupMode }
  >(
    [
      {
        label: '$(sparkle) Full Glass + Islands',
        description: glassDescription,
        detail:
          'Native Modern UI Islands (5px gap), 12px corners, OS glass backdrop, IntelliJ Git gutter & diff popup, chat glass cards & Dark/Light auto-switch.',
        mode: 'full-glass'
      },
      {
        label: '$(layout) Native Islands Only',
        description: 'Zero patching — works on any OS & locked corporate machines',
        detail:
          'Uses only built-in VS Code settings: Dark & Light themes, Islands layout (5px gap), Explorer guides (18px indent) & IntelliJ Git colors.',
        mode: 'native-islands'
      }
    ],
    {
      title: 'IntelliJ Glass Islands — Choose Setup Mode',
      placeHolder: 'Select how you want to configure VS Code'
    }
  );

  if (!modePick) {
    return;
  }

  let presetId: TransparencyPresetId = 'balanced';
  if (modePick.mode === 'full-glass') {
    const presetPick = await vscode.window.showQuickPick<
      vscode.QuickPickItem & { id: TransparencyPresetId }
    >(
      Object.values(TRANSPARENCY_PRESETS).map((preset) => ({
        label: preset.label,
        detail: preset.description,
        id: preset.id
      })),
      {
        title: 'IntelliJ Glass Islands — Glass Transparency',
        placeHolder: 'Choose your preferred glass intensity'
      }
    );

    if (!presetPick) {
      return;
    }
    presetId = presetPick.id;
  }

  await saveBackupIfMissing(context);
  await offerCompanionExtensions(modePick.mode);

  const config = vscode.workspace.getConfiguration();
  const existingExternalImports = config.inspect('custom-ui-style.external.imports')?.globalValue;
  const managedExternalImports =
    modePick.mode === 'full-glass'
      ? await syncCustomUiAssetsToGlobalStorage(context)
      : undefined;

  const hasJetbrainsIcons = Boolean(
    vscode.extensions.getExtension(COMPANION_EXTENSIONS.jetbrainsIcons)
  );
  const settings = buildSettingsForMode(modePick.mode, presetId, {
    useJetbrainsIcons: hasJetbrainsIcons,
    platform: process.platform,
    managedExternalImports,
    existingExternalImports
  });

  await applyGlobalSettings(settings);

  if (modePick.mode === 'full-glass') {
    const restartHint = isMac
      ? 'fully restart VS Code (Cmd+Q)'
      : 'fully close and reopen VS Code';
    const action = await vscode.window.showInformationMessage(
      `IntelliJ Glass Islands applied! Run "Custom UI Style: Reload" and ${restartHint} so the OS glass effect and UI scripts take effect.`,
      'Run Custom UI Style: Reload',
      'Done'
    );

    if (action === 'Run Custom UI Style: Reload') {
      await vscode.commands.executeCommand('custom-ui-style.reload');
    }
  } else {
    vscode.window.showInformationMessage(
      'IntelliJ Glass Islands (Native mode) applied! Dark & Light themes now follow your OS appearance automatically.'
    );
  }
}

async function runTuneTransparency(context: vscode.ExtensionContext): Promise<void> {
  const presetPick = await vscode.window.showQuickPick<
    vscode.QuickPickItem & { id: TransparencyPresetId }
  >(
    Object.values(TRANSPARENCY_PRESETS).map((preset) => ({
      label: preset.label,
      detail: preset.description,
      id: preset.id
    })),
    {
      title: 'IntelliJ Glass Islands — Tune Glass Transparency',
      placeHolder: 'Pick a glass intensity preset (applies to Dark & Light mode)'
    }
  );

  if (!presetPick) {
    return;
  }

  await saveBackupIfMissing(context);
  const managedExternalImports = await syncCustomUiAssetsToGlobalStorage(context);
  const existingExternalImports = vscode.workspace
    .getConfiguration()
    .inspect('custom-ui-style.external.imports')?.globalValue;
  const electronConfig = buildElectronVibrancyConfig(process.platform);
  const stylesheet = buildGlassStylesheet(presetPick.id, 12, process.platform);
  await applyGlobalSettings({
    'custom-ui-style.electron': electronConfig,
    'custom-ui-style.external.imports': mergeExternalImports(
      existingExternalImports,
      managedExternalImports
    ),
    'custom-ui-style.stylesheet': stylesheet
  });

  const action = await vscode.window.showInformationMessage(
    `Updated glass transparency to "${presetPick.label}". Reload Custom UI Style (and restart VS Code on first Windows Acrylic switch) to apply.`,
    'Run Custom UI Style: Reload',
    'Later'
  );

  if (action === 'Run Custom UI Style: Reload') {
    await vscode.commands.executeCommand('custom-ui-style.reload');
  }
}

async function runResetSetup(context: vscode.ExtensionContext): Promise<void> {
  const backup = context.globalState.get<SettingsBackup>(BACKUP_STATE_KEY);
  if (!backup) {
    vscode.window.showInformationMessage(
      'No previous IntelliJ Glass Islands backup was found in global state.'
    );
    return;
  }

  const confirm = await vscode.window.showWarningMessage(
    `Restore settings backed up on ${new Date(backup.savedAt).toLocaleString()}?`,
    { modal: true },
    'Restore'
  );

  if (confirm !== 'Restore') {
    return;
  }

  const config = vscode.workspace.getConfiguration();
  for (const key of MANAGED_SETTING_KEYS) {
    await config.update(key, backup.values[key], vscode.ConfigurationTarget.Global);
  }

  await context.globalState.update(BACKUP_STATE_KEY, undefined);
  vscode.window.showInformationMessage(
    'Previous settings restored. If you used Custom UI Style, run "Custom UI Style: Rollback" and restart VS Code.'
  );
}

export function activate(context: vscode.ExtensionContext): void {
  // Keep globalStorage CSS/JS assets up to date across extension upgrades without blocking activation.
  void syncCustomUiAssetsToGlobalStorage(context).catch(() => {});

  context.subscriptions.push(
    vscode.commands.registerCommand('intellijGlassIslands.applySetup', () =>
      runApplySetup(context)
    ),
    vscode.commands.registerCommand('intellijGlassIslands.tuneTransparency', () =>
      runTuneTransparency(context)
    ),
    vscode.commands.registerCommand('intellijGlassIslands.resetSetup', () =>
      runResetSetup(context)
    )
  );
  registerShowUsagesFeature(context);
  registerRevertStagedFeature(context);
}

export function deactivate(): void {
  // No persistent resources to dispose beyond context.subscriptions.
}
