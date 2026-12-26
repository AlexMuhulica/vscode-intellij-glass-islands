import { execFile } from 'node:child_process';
import * as fs from 'node:fs/promises';
import * as os from 'node:os';
import * as path from 'node:path';
import * as vscode from 'vscode';
import { LineChange, computeRevertedContent, normalizeLf } from './revertStagedCore';

interface GitRepository {
  readonly rootUri: vscode.Uri;
  status(): Promise<void>;
}

interface GitApi {
  readonly git: { readonly path: string };
  getRepository(uri: vscode.Uri): GitRepository | null;
}

interface GitExtensionExports {
  getAPI(version: 1): GitApi;
}

interface GitExecError extends Error {
  code?: number | string | null;
  stderr?: string;
}

function runGitText(
  gitPath: string,
  cwd: string,
  args: readonly string[],
  input: string | Buffer = ''
): Promise<string> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      gitPath,
      ['--literal-pathspecs', ...args],
      { cwd, maxBuffer: 1 << 28, encoding: 'utf8' },
      (error, stdout, stderr) => {
        if (error) {
          const enriched: GitExecError = Object.assign(error, { stderr });
          reject(enriched);
        } else {
          resolve(stdout);
        }
      }
    );
    child.stdin?.on('error', () => {});
    child.stdin?.end(input);
  });
}

function runGitBuffer(
  gitPath: string,
  cwd: string,
  args: readonly string[],
  input: string | Buffer = ''
): Promise<Buffer> {
  return new Promise((resolve, reject) => {
    const child = execFile(
      gitPath,
      ['--literal-pathspecs', ...args],
      { cwd, maxBuffer: 1 << 28, encoding: 'buffer' },
      (error, stdout, stderr) => {
        if (error) {
          const stderrText = Buffer.isBuffer(stderr) ? stderr.toString('utf8') : String(stderr ?? '');
          const enriched: GitExecError = Object.assign(error, { stderr: stderrText });
          reject(enriched);
        } else {
          resolve(stdout);
        }
      }
    );
    child.stdin?.on('error', () => {});
    child.stdin?.end(input);
  });
}

/**
 * Transfers the hunk revert (`base -> theirs`) onto `ours` (the staged index content).
 * Returns `undefined` when the hunk overlaps with unstaged edits.
 */
async function mergeIndexContent(
  gitPath: string,
  ours: string,
  base: string,
  theirs: string
): Promise<string | undefined> {
  if (ours === base) {
    return theirs;
  }
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), 'revert-staged-'));
  const files = ['ours', 'base', 'theirs'].map((name) => path.join(dir, name));
  try {
    const contents = [ours, base, theirs];
    await Promise.all(files.map((file, i) => fs.writeFile(file, contents[i], 'utf8')));
    return await runGitText(gitPath, dir, ['merge-file', '-p', ...files]);
  } catch (err) {
    const gitErr = err as GitExecError;
    if (typeof gitErr.code === 'number' && gitErr.code > 0 && gitErr.code < 128) {
      return undefined;
    }
    throw err;
  } finally {
    await fs.rm(dir, { recursive: true, force: true }).catch(() => {});
  }
}

async function revertStagedChange(
  uri?: vscode.Uri,
  changes?: readonly LineChange[],
  index?: number
): Promise<void> {
  const change = typeof index === 'number' ? changes?.[index] : undefined;
  const editor = vscode.window.visibleTextEditors.find(
    (e) => e.document.uri.toString() === uri?.toString()
  );
  const gitExtension = vscode.extensions.getExtension<GitExtensionExports>('vscode.git');
  const api = gitExtension?.isActive
    ? gitExtension.exports.getAPI(1)
    : (await gitExtension?.activate())?.getAPI(1);
  const repo = uri ? api?.getRepository(uri) : null;

  if (!uri || !change || !editor || !api || !repo) {
    return;
  }

  const doc = editor.document;
  const gitPath = api.git.path;
  const root = repo.rootUri.fsPath;
  const rel = path
    .relative(await fs.realpath(root), await fs.realpath(uri.fsPath))
    .split(path.sep)
    .join('/');

  const entry = await runGitText(gitPath, root, ['ls-tree', 'HEAD', '--', rel]);
  if (!entry.trim()) {
    vscode.window.showInformationMessage(
      'This file does not exist in HEAD yet, so there is no committed state to revert to.'
    );
    return;
  }

  const version = doc.version;
  const [head, staged] = await Promise.all(
    (['HEAD', ''] as const).map(async (ref) => {
      const raw = await runGitBuffer(gitPath, root, ['cat-file', 'blob', `${ref}:${rel}`]);
      return vscode.workspace.decode(raw, { encoding: doc.encoding });
    })
  );

  const { revertedLf, currentLf, plan } = computeRevertedContent(doc.getText(), head, change);
  const newIndex = await mergeIndexContent(gitPath, normalizeLf(staged), currentLf, revertedLf);
  if (newIndex === undefined) {
    vscode.window.showWarningMessage(
      'This hunk overlaps with unstaged changes. Please unstage the file first, then revert.'
    );
    return;
  }
  if (doc.version !== version) {
    return;
  }

  const eol = staged.includes('\r\n') ? '\r\n' : '\n';
  const encodedBytes = await vscode.workspace.encode(newIndex.replace(/\n/g, eol), {
    encoding: doc.encoding
  });
  const hash = (
    await runGitText(
      gitPath,
      root,
      ['hash-object', '-w', '--stdin', '--path', rel],
      Buffer.from(encodedBytes)
    )
  ).trim();
  const lsFilesOut = await runGitText(gitPath, root, ['ls-files', '-s', '--', rel]);
  const mode = lsFilesOut.split(' ')[0] || entry.split(' ')[0];

  let range: vscode.Range;
  if (plan.kind === 'after-previous-line') {
    range = new vscode.Range(
      doc.lineAt(plan.previousLine).range.end,
      doc.lineAt(plan.endLine).range.end
    );
  } else if (plan.kind === 'from-start-before-line') {
    range = new vscode.Range(0, 0, plan.beforeLine, 0);
  } else {
    range = new vscode.Range(
      new vscode.Position(0, 0),
      doc.lineAt(Math.max(0, doc.lineCount - 1)).range.end
    );
  }

  // Apply text edit first (undoable via Cmd/Ctrl+Z), then save and update the Git index.
  const applied = await editor.edit((editBuilder) => editBuilder.replace(range, plan.text));
  if (!applied) {
    return;
  }
  await doc.save();
  await runGitText(gitPath, root, ['update-index', '--cacheinfo', `${mode},${hash},${rel}`]);
  await repo.status();
}

export function registerRevertStagedFeature(context: vscode.ExtensionContext): void {
  context.subscriptions.push(
    vscode.commands.registerCommand(
      'intellijGlassIslands.revertStagedChange',
      async (uri?: vscode.Uri, changes?: readonly LineChange[], index?: number) => {
        try {
          await revertStagedChange(uri, changes, index);
        } catch (err) {
          const gitErr = err as GitExecError;
          const detail = gitErr.stderr?.trim() || gitErr.message || String(err);
          vscode.window.showErrorMessage(`Failed to revert staged change: ${detail}`);
        }
      }
    )
  );
}
