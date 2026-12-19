import * as vscode from 'vscode';
import {
  ShowUsagesMode,
  SimpleSymbol,
  UsageTarget,
  collectUsageTargets,
  isLanguageSupportedForUsages
} from './usagesCore';

function toSimpleSymbols(
  raw: readonly (vscode.DocumentSymbol | vscode.SymbolInformation)[]
): SimpleSymbol[] {
  const result: SimpleSymbol[] = [];
  for (const item of raw) {
    if ('selectionRange' in item) {
      result.push({
        name: item.name,
        kind: item.kind,
        selectionLine: item.selectionRange.start.line,
        selectionCharacter: item.selectionRange.start.character,
        children: item.children?.length ? toSimpleSymbols(item.children) : undefined
      });
    } else {
      result.push({
        name: item.name,
        kind: item.kind,
        selectionLine: item.location.range.start.line,
        selectionCharacter: item.location.range.start.character
      });
    }
  }
  return result;
}

export function getShowUsagesMode(): ShowUsagesMode {
  const value = vscode.workspace
    .getConfiguration('intellijGlassIslands')
    .get<string>('showUsages.mode', 'inline');

  if (value === 'inline' || value === 'codelens' || value === 'off') {
    return value;
  }
  return 'inline';
}

async function getTargetsForDocument(
  document: vscode.TextDocument,
  range: vscode.Range,
  token: vscode.CancellationToken
): Promise<UsageTarget[]> {
  if (document.uri.scheme !== 'file' || !isLanguageSupportedForUsages(document.languageId)) {
    return [];
  }

  const rawSymbols = await vscode.commands.executeCommand<
    (vscode.DocumentSymbol | vscode.SymbolInformation)[] | undefined
  >('vscode.executeDocumentSymbolProvider', document.uri);

  if (token.isCancellationRequested || !rawSymbols || rawSymbols.length === 0) {
    return [];
  }

  return collectUsageTargets(toSimpleSymbols(rawSymbols), range.start.line, range.end.line);
}

export function registerShowUsagesFeature(context: vscode.ExtensionContext): void {
  const onDidChangeInlayHints = new vscode.EventEmitter<void>();
  const onDidChangeCodeLenses = new vscode.EventEmitter<void>();

  const isMac = process.platform === 'darwin';
  const clickModifierHint = isMac ? 'Cmd+Click' : 'Ctrl+Click';

  const inlayProvider: vscode.InlayHintsProvider = {
    onDidChangeInlayHints: onDidChangeInlayHints.event,
    async provideInlayHints(document, range, token) {
      if (getShowUsagesMode() !== 'inline') {
        return [];
      }

      const targets = await getTargetsForDocument(document, range, token);
      if (token.isCancellationRequested || targets.length === 0) {
        return [];
      }

      return targets.map((target) => {
        const lineText = document.lineAt(target.line).text;
        const hintPosition = new vscode.Position(target.line, lineText.length);
        const symbolPosition = new vscode.Position(target.line, target.character);

        const part = new vscode.InlayHintLabelPart('Show usages');
        part.tooltip = `Show usages of "${target.name}" (${clickModifierHint})`;
        part.command = {
          title: 'Show usages',
          command: 'intellijGlassIslands.showUsages',
          arguments: [document.uri, symbolPosition]
        };

        const hint = new vscode.InlayHint(hintPosition, [part]);
        hint.paddingLeft = true;
        return hint;
      });
    }
  };

  const codeLensProvider: vscode.CodeLensProvider = {
    onDidChangeCodeLenses: onDidChangeCodeLenses.event,
    async provideCodeLenses(document, token) {
      if (getShowUsagesMode() !== 'codelens') {
        return [];
      }

      const fullRange = new vscode.Range(0, 0, Math.max(0, document.lineCount - 1), 0);
      const targets = await getTargetsForDocument(document, fullRange, token);
      if (token.isCancellationRequested || targets.length === 0) {
        return [];
      }

      return targets.map((target) => {
        const symbolPosition = new vscode.Position(target.line, target.character);
        const lensRange = new vscode.Range(symbolPosition, symbolPosition);
        return new vscode.CodeLens(lensRange, {
          title: 'Show usages',
          tooltip: `Show usages of "${target.name}"`,
          command: 'intellijGlassIslands.showUsages',
          arguments: [document.uri, symbolPosition]
        });
      });
    }
  };

  const showUsagesCommand = vscode.commands.registerCommand(
    'intellijGlassIslands.showUsages',
    async (uri?: vscode.Uri, position?: vscode.Position) => {
      const editor = vscode.window.activeTextEditor;
      const targetUri = uri ?? editor?.document.uri;
      const targetPos = position ?? editor?.selection.active;

      if (!targetUri || !targetPos) {
        return;
      }

      const locations =
        (await vscode.commands.executeCommand<vscode.Location[]>(
          'vscode.executeReferenceProvider',
          targetUri,
          targetPos
        )) ?? [];

      const usageLocations = locations.filter(
        (loc) =>
          !(loc.uri.toString() === targetUri.toString() && loc.range.contains(targetPos))
      );

      if (usageLocations.length === 0) {
        vscode.window.setStatusBarMessage('No usages found', 3000);
        return;
      }

      await vscode.commands.executeCommand(
        'editor.action.showReferences',
        targetUri,
        targetPos,
        usageLocations
      );
    }
  );

  const configWatcher = vscode.workspace.onDidChangeConfiguration((event) => {
    if (event.affectsConfiguration('intellijGlassIslands.showUsages.mode')) {
      onDidChangeInlayHints.fire();
      onDidChangeCodeLenses.fire();
    }
  });

  const selector: vscode.DocumentSelector = { scheme: 'file' };
  context.subscriptions.push(
    onDidChangeInlayHints,
    onDidChangeCodeLenses,
    vscode.languages.registerInlayHintsProvider(selector, inlayProvider),
    vscode.languages.registerCodeLensProvider(selector, codeLensProvider),
    showUsagesCommand,
    configWatcher
  );
}
