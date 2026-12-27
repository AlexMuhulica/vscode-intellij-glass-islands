import * as path from 'node:path';
import { pathToFileURL } from 'node:url';

export const CUSTOM_UI_SUBDIR = 'custom-ui';

export const CUSTOM_UI_ASSET_FILES = [
  'git-before-warnings.css',
  'line-numbers-spacing.css',
  'git-gutter-intellij.css',
  'git-diff-popup.css',
  'chat-sidebar.css',
  'git-gutter-hover.js',
  'git-diff-popup.js',
  'chat-sticky-prompt.js'
] as const;

const LEGACY_LOCAL_IMPORT_SUFFIXES = [
  '/.vscode/git-vor-warnungen.css',
  '/.vscode/zeilennummern-abstand.css',
  '/.vscode/git-linie-intellij.css',
  '/.vscode/git-diff-popup.css',
  '/.vscode/chat-leiste.css',
  '/.vscode/git-linie-hover.js',
  '/.vscode/git-diff-popup.js'
] as const;

export function buildManagedImportUrls(targetDirFsPath: string): string[] {
  return CUSTOM_UI_ASSET_FILES.map((fileName) =>
    pathToFileURL(path.join(targetDirFsPath, fileName)).href
  );
}

export function isManagedCustomUiImport(entry: string): boolean {
  const normalized = entry.trim().replace(/\\/g, '/');
  if (normalized.includes(`intellij-glass-islands/${CUSTOM_UI_SUBDIR}/`)) {
    return true;
  }
  return LEGACY_LOCAL_IMPORT_SUFFIXES.some((suffix) => normalized.endsWith(suffix));
}

export function mergeExternalImports(
  existing: unknown,
  managedUrls: readonly string[]
): string[] {
  const preserved: string[] = [];
  const seen = new Set<string>();

  if (Array.isArray(existing)) {
    for (const item of existing) {
      if (typeof item !== 'string') {
        continue;
      }
      const trimmed = item.trim();
      if (!trimmed || isManagedCustomUiImport(trimmed) || seen.has(trimmed)) {
        continue;
      }
      seen.add(trimmed);
      preserved.push(trimmed);
    }
  }

  for (const url of managedUrls) {
    if (!seen.has(url)) {
      seen.add(url);
      preserved.push(url);
    }
  }

  return preserved;
}

export function stripManagedExternalImports(existing: unknown): string[] | undefined {
  if (!Array.isArray(existing)) {
    return undefined;
  }

  const remaining = existing.filter(
    (item): item is string => typeof item === 'string' && !isManagedCustomUiImport(item)
  );

  return remaining.length > 0 ? remaining : undefined;
}

export function backfillMissingBackupKeys(
  existingBackupValues: Record<string, unknown>,
  currentGlobalValues: Record<string, unknown>,
  managedKeys: readonly string[]
): { updated: boolean; values: Record<string, unknown> } {
  let updated = false;
  const values: Record<string, unknown> = { ...existingBackupValues };

  for (const key of managedKeys) {
    if (!(key in values)) {
      values[key] = currentGlobalValues[key];
      updated = true;
    }
  }

  return { updated, values };
}
