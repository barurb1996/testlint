import { readdir, readFile } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";
import type { SourceFile } from "./types.js";

export const SUPPORTED_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".java", ".feature"];

export interface CollectResult {
  files: SourceFile[];
  /** Paths that could not be read, with the reason. Never fatal. */
  skipped: { path: string; reason: string }[];
}

/**
 * Collects supported files under `include`. Symbolic links are not followed (avoids loops and
 * broken links), and unreadable entries are reported in `skipped` instead of aborting the scan.
 */
export async function collectFiles(cwd: string, include: string[], exclude: string[]): Promise<CollectResult> {
  const files: SourceFile[] = [];
  const skipped: CollectResult["skipped"] = [];

  const isExcluded = (abs: string): boolean => relative(cwd, abs).split("/").some((seg) => exclude.includes(seg));

  async function walk(abs: string): Promise<void> {
    if (isExcluded(abs)) return;
    let entries;
    try {
      entries = await readdir(abs, { withFileTypes: true });
    } catch (err) {
      const code = (err as NodeJS.ErrnoException).code;
      if (code === "ENOTDIR") return void (await addFile(abs));
      skipped.push({ path: relative(cwd, abs), reason: code ?? String(err) });
      return;
    }
    for (const entry of entries) {
      const child = join(abs, entry.name);
      if (entry.isSymbolicLink()) continue;
      if (entry.isDirectory()) await walk(child);
      else if (entry.isFile()) await addFile(child);
    }
  }

  async function addFile(abs: string): Promise<void> {
    if (isExcluded(abs) || !SUPPORTED_EXTENSIONS.includes(extname(abs))) return;
    try {
      files.push({ path: relative(cwd, abs), content: await readFile(abs, "utf8") });
    } catch (err) {
      skipped.push({ path: relative(cwd, abs), reason: (err as NodeJS.ErrnoException).code ?? String(err) });
    }
  }

  for (const p of include) await walk(resolve(cwd, p));
  files.sort((a, b) => a.path.localeCompare(b.path));
  return { files, skipped };
}
