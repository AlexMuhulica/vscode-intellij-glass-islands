import * as fs from 'node:fs/promises';
import * as path from 'node:path';
import * as vscode from 'vscode';
import {
  CUSTOM_UI_ASSET_FILES,
  CUSTOM_UI_SUBDIR,
  buildManagedImportUrls
} from './customUiImports';

/**
 * Copies the bundled Custom UI CSS/JS files from the extension folder into
 * VS Code's version-independent `globalStorageUri` directory so that
 * `custom-ui-style.external.imports` URLs never break when the extension updates.
 */
export async function syncCustomUiAssetsToGlobalStorage(
  context: vscode.ExtensionContext
): Promise<string[]> {
  const sourceDir = path.join(context.extensionUri.fsPath, 'assets', CUSTOM_UI_SUBDIR);
  const targetDir = path.join(context.globalStorageUri.fsPath, CUSTOM_UI_SUBDIR);

  await fs.mkdir(targetDir, { recursive: true });

  await Promise.all(
    CUSTOM_UI_ASSET_FILES.map(async (fileName) => {
      const srcFile = path.join(sourceDir, fileName);
      const destFile = path.join(targetDir, fileName);
      const content = await fs.readFile(srcFile);
      try {
        const existing = await fs.readFile(destFile);
        if (Buffer.compare(existing, content) === 0) {
          return;
        }
      } catch {
        // Destination does not exist yet; write it below.
      }
      await fs.writeFile(destFile, content);
    })
  );

  return buildManagedImportUrls(targetDir);
}
