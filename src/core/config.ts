import { readFile } from "node:fs/promises";
import { join } from "node:path";
import type { Severity } from "./types.js";

export interface Config {
  /** Glob-free for now: file or directory paths to scan. */
  include: string[];
  /** Path fragments to skip. */
  exclude: string[];
  /** Per-rule override: severity, or "off". */
  rules: Record<string, Severity | "off">;
  /** Also lint files that do not look like test code (default: false). */
  allFiles: boolean;
}

export const defaultConfig: Config = {
  include: ["."],
  exclude: ["node_modules", "dist", ".git"],
  rules: {},
  allFiles: false,
};

export const CONFIG_FILE = ".testlintrc.json";

export async function loadConfig(cwd: string): Promise<Config> {
  let raw: string;
  try {
    raw = await readFile(join(cwd, CONFIG_FILE), "utf8");
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === "ENOENT") return defaultConfig;
    throw err;
  }
  const parsed = JSON.parse(raw) as Partial<Config>;
  return {
    include: parsed.include ?? defaultConfig.include,
    exclude: parsed.exclude ?? defaultConfig.exclude,
    rules: parsed.rules ?? defaultConfig.rules,
    allFiles: parsed.allFiles ?? defaultConfig.allFiles,
  };
}
