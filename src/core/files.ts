import { readdir, readFile, stat } from "node:fs/promises";
import { extname, join, relative, resolve } from "node:path";
import type { SourceFile } from "./types.js";

export const SUPPORTED_EXTENSIONS = [".ts", ".tsx", ".js", ".jsx", ".mjs", ".cjs", ".java", ".feature"];

export async function collectFiles(cwd: string, include: string[], exclude: string[]): Promise<SourceFile[]> {
  const out: SourceFile[] = [];

  async function walk(abs: string): Promise<void> {
    const rel = relative(cwd, abs);
    if (exclude.some((e) => rel.split("/").includes(e))) return;
    const info = await stat(abs);
    if (info.isDirectory()) {
      for (const name of await readdir(abs)) await walk(join(abs, name));
    } else if (SUPPORTED_EXTENSIONS.includes(extname(abs))) {
      out.push({ path: rel, content: await readFile(abs, "utf8") });
    }
  }

  for (const p of include) await walk(resolve(cwd, p));
  return out.sort((a, b) => a.path.localeCompare(b.path));
}
