import * as path from 'node:path';
import * as vscode from 'vscode';
import {
  ShowUsagesMode,
  SimpleSymbol,
  UsageTarget,
  collectUsageTargets,
  isLanguageSupportedForUsages
} from './usagesCore';

interface UsageQuickPickItem extends vscode.QuickPickItem {
  location: vscode.Location;
}

interface UsageEntry {
  location: vscode.Location;
  relPath: string;
  lineNum: number;
  snippet: string;
}

interface HintMeta {
  uri: vscode.Uri;
  position: vscode.Position;
  name: string;
}

const MAX_HOVER_USAGES = 12;

const SYMBOL_KIND_LABELS: Partial<Record<vscode.SymbolKind, string>> = {
  [vscode.SymbolKind.Class]: 'Class',
  [vscode.SymbolKind.Method]: 'Method',
  [vscode.SymbolKind.Constructor]: 'Constructor',
  [vscode.SymbolKind.Enum]: 'Enum',
  [vscode.SymbolKind.Interface]: 'Interface',
  [vscode.SymbolKind.Function]: 'Function',
  [vscode.SymbolKind.Struct]: 'Struct'
};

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
    .get<string>('showUsages.mode', 'codelens');

  if (value === 'inline' || value === 'codelens' || value === 'off') {
    return value;
  }
  return 'codelens';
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

async function resolveSymbolTitle(
  uri: vscode.Uri,
  position: vscode.Position,
  fallbackName?: string
): Promise<string> {
  const relFile = vscode.workspace.asRelativePath(uri, false);

  if (fallbackName) {
    return `${fallbackName} (${relFile})`;
  }

  const rawSymbols = await vscode.commands.executeCommand<
    (vscode.DocumentSymbol | vscode.SymbolInformation)[] | undefined
  >('vscode.executeDocumentSymbolProvider', uri);

  if (rawSymbols) {
    const findMatch = (
      list: readonly (vscode.DocumentSymbol | vscode.SymbolInformation)[]
    ): { name: string; kind: vscode.SymbolKind } | undefined => {
      for (const item of list) {
        if ('selectionRange' in item) {
          if (item.selectionRange.start.line === position.line) {
            return { name: item.name, kind: item.kind };
          }
          if (item.children?.length) {
            const nested = findMatch(item.children);
            if (nested) {
              return nested;
            }
          }
        } else if (item.location.range.start.line === position.line) {
          return { name: item.name, kind: item.kind };
        }
      }
      return undefined;
    };

    const match = findMatch(rawSymbols);
    if (match) {
      const kindLabel = SYMBOL_KIND_LABELS[match.kind];
      return kindLabel ? `${kindLabel} ${match.name} (${relFile})` : `${match.name} (${relFile})`;
    }
  }

  try {
    const doc = await vscode.workspace.openTextDocument(uri);
    const wordRange = doc.getWordRangeAtPosition(position);
    if (wordRange) {
      return `${doc.getText(wordRange)} (${relFile})`;
    }
  } catch {
    // Ignore read failures and fall back to filename.
  }

  return path.basename(uri.fsPath);
}

async function findUsageLocations(
  targetUri: vscode.Uri,
  targetPos: vscode.Position
): Promise<vscode.Location[]> {
  const locations =
    (await vscode.commands.executeCommand<vscode.Location[]>(
      'vscode.executeReferenceProvider',
      targetUri,
      targetPos
    )) ?? [];

  return locations.filter(
    (loc) => !(loc.uri.toString() === targetUri.toString() && loc.range.contains(targetPos))
  );
}

async function buildUsageEntries(
  locations: readonly vscode.Location[],
  maxSnippetLength = 88
): Promise<UsageEntry[]> {
  const docsByUri = new Map<string, vscode.TextDocument>();
  const uniqueUris = new Map<string, vscode.Uri>();
  for (const loc of locations) {
    uniqueUris.set(loc.uri.toString(), loc.uri);
  }

  await Promise.all(
    [...uniqueUris.entries()].map(async ([key, docUri]) => {
      try {
        const doc = await vscode.workspace.openTextDocument(docUri);
        docsByUri.set(key, doc);
      } catch {
        // Ignore unreadable files.
      }
    })
  );

  return locations.map((location) => {
    const relPath = vscode.workspace.asRelativePath(location.uri, false);
    const lineNum = location.range.start.line + 1;
    const doc = docsByUri.get(location.uri.toString());
    const rawLine =
      doc && location.range.start.line < doc.lineCount
        ? doc.lineAt(location.range.start.line).text.trim()
        : '';
    const snippet =
      rawLine.length > maxSnippetLength
        ? `${rawLine.slice(0, maxSnippetLength - 3)}...`
        : rawLine;

    return { location, relPath, lineNum, snippet };
  });
}

function escapeInlineCode(text: string): string {
  const cleaned = text.replace(/`/g, '\u2032').replace(/\|/g, '\\|');
  return `\`${cleaned}\``;
}

function encodeCommandUri(command: string, args: unknown[]): string {
  return `command:${command}?${encodeURIComponent(JSON.stringify(args))}`;
}

async function buildUsagesHoverMarkdown(
  targetUri: vscode.Uri,
  targetPos: vscode.Position,
  fallbackName: string
): Promise<vscode.MarkdownString> {
  const md = new vscode.MarkdownString('', true);
  md.isTrusted = {
    enabledCommands: [
      'intellijGlassIslands.jumpToLocation',
      'intellijGlassIslands.showUsages',
      'intellijGlassIslands.showPeekReferences'
    ]
  };

  const usageLocations = await findUsageLocations(targetUri, targetPos);
  const header = await resolveSymbolTitle(targetUri, targetPos);

  if (usageLocations.length === 0) {
    md.appendMarkdown(`**${header || fallbackName}** — *No usages found*`);
    return md;
  }

  const countLabel =
    usageLocations.length === 1 ? '1 usage' : `${usageLocations.length} usages`;
  md.appendMarkdown(`**${header || fallbackName}** &nbsp;&nbsp; \`${countLabel}\`\n\n---\n\n`);

  const visibleLocations = usageLocations.slice(0, MAX_HOVER_USAGES);
  const entries = await buildUsageEntries(visibleLocations, 68);

  for (const entry of entries) {
    const jumpCmd = encodeCommandUri('intellijGlassIslands.jumpToLocation', [
      entry.location.uri.toString(),
      entry.location.range.start.line,
      entry.location.range.start.character,
      entry.location.range.end.line,
      entry.location.range.end.character
    ]);
    const fileLabel = `$(file-code) **${entry.relPath}:${entry.lineNum}**`;
    const codePart = entry.snippet ? ` &nbsp; ${escapeInlineCode(entry.snippet)}` : '';
    md.appendMarkdown(`[${fileLabel}](${jumpCmd} "Jump to ${entry.relPath}:${entry.lineNum}")${codePart}\n\n`);
  }

  if (usageLocations.length > MAX_HOVER_USAGES) {
    const remaining = usageLocations.length - MAX_HOVER_USAGES;
    const filterCmd = encodeCommandUri('intellijGlassIslands.showUsages', [
      targetUri.toString(),
      targetPos.line,
      targetPos.character
    ]);
    md.appendMarkdown(`[$(ellipsis) +${remaining} more usages — open searchable list](${filterCmd})\n\n`);
  }

  const filterCmd = encodeCommandUri('intellijGlassIslands.showUsages', [
    targetUri.toString(),
    targetPos.line,
    targetPos.character
  ]);
  const peekCmd = encodeCommandUri('intellijGlassIslands.showPeekReferences', [
    targetUri.toString(),
    targetPos.line,
    targetPos.character
  ]);
  md.appendMarkdown(
    `---\n[$(search) Filter list](${filterCmd}) &nbsp;&nbsp;·&nbsp;&nbsp; [$(open-preview) Peek References](${peekCmd})`
  );

  return md;
}

async function revealLocation(
  location: vscode.Location,
  preserveFocus: boolean,
  preview: boolean
): Promise<vscode.TextEditor> {
  const doc = await vscode.workspace.openTextDocument(location.uri);
  const editor = await vscode.window.showTextDocument(doc, {
    selection: location.range,
    preserveFocus,
    preview
  });
  editor.revealRange(location.range, vscode.TextEditorRevealType.InCenterIfOutsideViewport);
  return editor;
}

let activeSingleUsageNotice: { dispose: () => void } | undefined;

function showOnlyUsageInlineNotice(editor: vscode.TextEditor, range: vscode.Range): void {
  activeSingleUsageNotice?.dispose();

  const isLight = vscode.window.activeColorTheme.kind === vscode.ColorThemeKind.Light;
  const decorationType = vscode.window.createTextEditorDecorationType({
    after: {
      contentText: "It's the only usage in Project Files",
      margin: '0 0 0 14px',
      color: isLight ? '#374151' : '#d7dce6',
      backgroundColor: isLight ? '#eef1f6' : '#252a34',
      border: isLight ? '1px solid #d1d7e0' : '1px solid #3a4252',
      textDecoration: 'none; padding: 1px 8px; border-radius: 6px; font-style: normal; font-size: 0.9em;'
    },
    isWholeLine: true
  });

  const lineRange = editor.document.lineAt(range.start.line).range;
  editor.setDecorations(decorationType, [lineRange]);
  vscode.window.setStatusBarMessage("It's the only usage in Project Files", 3500);

  let disposed = false;
  const dispose = (): void => {
    if (disposed) {
      return;
    }
    disposed = true;
    clearTimeout(timer);
    selectionSub.dispose();
    docSub.dispose();
    editorSub.dispose();
    decorationType.dispose();
    if (activeSingleUsageNotice?.dispose === dispose) {
      activeSingleUsageNotice = undefined;
    }
  };

  const timer = setTimeout(dispose, 3500);
  const selectionSub = vscode.window.onDidChangeTextEditorSelection((e) => {
    if (e.textEditor === editor && !e.selections[0]?.isEqual(editor.selection)) {
      dispose();
    }
  });
  const docSub = vscode.workspace.onDidChangeTextDocument((e) => {
    if (e.document === editor.document) {
      dispose();
    }
  });
  const editorSub = vscode.window.onDidChangeActiveTextEditor((next) => {
    if (next !== editor) {
      dispose();
    }
  });

  activeSingleUsageNotice = { dispose };
}

async function showIntelliJUsagesPopup(
  targetUri: vscode.Uri,
  targetPos: vscode.Position
): Promise<void> {
  const usageLocations = await findUsageLocations(targetUri, targetPos);

  if (usageLocations.length === 0) {
    vscode.window.setStatusBarMessage('No usages found', 3000);
    return;
  }

  // IntelliJ behavior: jump straight to the single usage and show the inline notice.
  if (usageLocations.length === 1) {
    const editor = await revealLocation(usageLocations[0], false, false);
    showOnlyUsageInlineNotice(editor, usageLocations[0].range);
    return;
  }

  const [headerLabel, entries] = await Promise.all([
    resolveSymbolTitle(targetUri, targetPos),
    buildUsageEntries(usageLocations, 96)
  ]);

  const items: UsageQuickPickItem[] = entries.map((entry) => ({
    label: `${entry.relPath}  ${entry.lineNum}`,
    description: entry.snippet,
    iconPath: vscode.ThemeIcon.File,
    resourceUri: entry.location.uri,
    location: entry.location
  }));

  const usageCountLabel = `${usageLocations.length} usages`;
  const openPeekButton: vscode.QuickInputButton = {
    iconPath: new vscode.ThemeIcon('open-preview'),
    tooltip: 'Open in VS Code Peek References'
  };

  const quickPick = vscode.window.createQuickPick<UsageQuickPickItem>();
  quickPick.title = `${headerLabel}  —  ${usageCountLabel}`;
  quickPick.placeholder = 'Filter usages by file or code… (Enter to jump, Esc to close)';
  quickPick.matchOnDescription = true;
  quickPick.buttons = [openPeekButton];
  quickPick.items = items;

  quickPick.onDidAccept(async () => {
    const selected = quickPick.selectedItems[0];
    quickPick.hide();
    if (selected) {
      await revealLocation(selected.location, false, false);
    }
  });

  quickPick.onDidTriggerButton(async (button) => {
    if (button === openPeekButton) {
      quickPick.hide();
      await vscode.commands.executeCommand(
        'editor.action.showReferences',
        targetUri,
        targetPos,
        usageLocations
      );
    }
  });

  quickPick.onDidHide(() => {
    quickPick.dispose();
  });

  quickPick.show();
}

function normalizeUriAndPosition(
  uriArg?: vscode.Uri | string,
  posOrLine?: vscode.Position | number,
  character?: number
): { uri: vscode.Uri; position: vscode.Position } | undefined {
  const editor = vscode.window.activeTextEditor;

  let uri: vscode.Uri | undefined;
  if (typeof uriArg === 'string') {
    uri = vscode.Uri.parse(uriArg);
  } else {
    uri = uriArg ?? editor?.document.uri;
  }

  let position: vscode.Position | undefined;
  if (typeof posOrLine === 'number') {
    position = new vscode.Position(posOrLine, character ?? 0);
  } else {
    position = posOrLine ?? editor?.selection.active;
  }

  if (!uri || !position) {
    return undefined;
  }
  return { uri, position };
}

export function registerShowUsagesFeature(context: vscode.ExtensionContext): void {
  const onDidChangeInlayHints = new vscode.EventEmitter<void>();
  const onDidChangeCodeLenses = new vscode.EventEmitter<void>();
  const hintMetaMap = new WeakMap<vscode.InlayHint, HintMeta>();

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
        part.command = {
          title: 'Show usages',
          command: 'intellijGlassIslands.showUsages',
          arguments: [document.uri, symbolPosition]
        };

        const hint = new vscode.InlayHint(hintPosition, [part]);
        hint.paddingLeft = true;
        hintMetaMap.set(hint, {
          uri: document.uri,
          position: symbolPosition,
          name: target.name
        });
        return hint;
      });
    },
    async resolveInlayHint(hint, token) {
      const meta = hintMetaMap.get(hint);
      if (!meta || token.isCancellationRequested) {
        return hint;
      }

      const md = await buildUsagesHoverMarkdown(meta.uri, meta.position, meta.name);
      if (token.isCancellationRequested) {
        return hint;
      }

      if (Array.isArray(hint.label) && hint.label.length > 0) {
        hint.label[0].tooltip = md;
      } else {
        hint.tooltip = md;
      }
      return hint;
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

  const jumpToLocationCommand = vscode.commands.registerCommand(
    'intellijGlassIslands.jumpToLocation',
    async (
      uriStr: string,
      startLine: number,
      startChar: number,
      endLine: number,
      endChar: number
    ) => {
      if (!uriStr) {
        return;
      }
      const location = new vscode.Location(
        vscode.Uri.parse(uriStr),
        new vscode.Range(startLine, startChar, endLine, endChar)
      );
      await revealLocation(location, false, false);
    }
  );

  const showPeekCommand = vscode.commands.registerCommand(
    'intellijGlassIslands.showPeekReferences',
    async (uriArg?: vscode.Uri | string, posOrLine?: vscode.Position | number, character?: number) => {
      const target = normalizeUriAndPosition(uriArg, posOrLine, character);
      if (!target) {
        return;
      }
      const usageLocations = await findUsageLocations(target.uri, target.position);
      await vscode.commands.executeCommand(
        'editor.action.showReferences',
        target.uri,
        target.position,
        usageLocations
      );
    }
  );

  const showUsagesCommand = vscode.commands.registerCommand(
    'intellijGlassIslands.showUsages',
    async (uriArg?: vscode.Uri | string, posOrLine?: vscode.Position | number, character?: number) => {
      const target = normalizeUriAndPosition(uriArg, posOrLine, character);
      if (!target) {
        return;
      }
      await showIntelliJUsagesPopup(target.uri, target.position);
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
    jumpToLocationCommand,
    showPeekCommand,
    showUsagesCommand,
    configWatcher,
    { dispose: () => activeSingleUsageNotice?.dispose() }
  );
}
