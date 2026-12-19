export type ShowUsagesMode = 'inline' | 'codelens' | 'off';

export interface SimpleSymbol {
  name: string;
  kind: number;
  selectionLine: number;
  selectionCharacter: number;
  children?: readonly SimpleSymbol[];
}

export interface UsageTarget {
  name: string;
  line: number;
  character: number;
}

/**
 * VS Code SymbolKind numeric values kept here so pure logic can be unit-tested
 * without loading the VS Code extension host runtime.
 */
export const USABLE_SYMBOL_KINDS: ReadonlySet<number> = new Set([
  4,  // Class
  5,  // Method
  8,  // Constructor
  9,  // Enum
  10, // Interface
  11, // Function
  22  // Struct
]);

export const EXCLUDED_LANGUAGE_IDS: ReadonlySet<string> = new Set([
  'markdown',
  'plaintext',
  'json',
  'jsonc',
  'yaml',
  'toml',
  'ini',
  'xml',
  'html',
  'css',
  'scss',
  'less',
  'latex',
  'tex',
  'bibtex',
  'log',
  'csv'
]);

const ANONYMOUS_SYMBOL_PATTERN = /^(<function>|<anonymous>|<class>|anonymous|callback|\(.*\))$/i;

export function isLanguageSupportedForUsages(languageId: string): boolean {
  return !EXCLUDED_LANGUAGE_IDS.has(languageId.toLowerCase());
}

export function collectUsageTargets(
  symbols: readonly SimpleSymbol[],
  startLine: number,
  endLine: number
): UsageTarget[] {
  const targets: UsageTarget[] = [];
  const seenLines = new Set<number>();

  const visit = (list: readonly SimpleSymbol[]): void => {
    for (const sym of list) {
      const line = sym.selectionLine;
      if (
        line >= startLine &&
        line <= endLine &&
        USABLE_SYMBOL_KINDS.has(sym.kind) &&
        !seenLines.has(line) &&
        sym.name.trim().length > 0 &&
        !ANONYMOUS_SYMBOL_PATTERN.test(sym.name.trim())
      ) {
        seenLines.add(line);
        targets.push({
          name: sym.name,
          line,
          character: sym.selectionCharacter
        });
      }

      if (sym.children && sym.children.length > 0) {
        visit(sym.children);
      }
    }
  };

  visit(symbols);
  return targets;
}
