import { execFile } from "node:child_process";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const run = promisify(execFile);
const CLI = join(process.cwd(), "dist", "cli.js");
let dir: string;

beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "testlint-cli-"));
  // Enough findings that the JSON output exceeds the 64 KiB pipe buffer.
  const body = Array.from({ length: 400 }, (_, i) => `it("empty ${i}", () => {});`).join("\n");
  await writeFile(join(dir, "big.test.ts"), body);
});
afterAll(() => rm(dir, { recursive: true, force: true }));

describe("cli", () => {
  it("does not truncate large output on a pipe and exits 1 on errors", async () => {
    const result = await run("node", [CLI, "--format", "json"], { cwd: dir, maxBuffer: 50 * 1024 * 1024 }).catch((e) => e);
    expect(result.code).toBe(1);
    const parsed = JSON.parse(result.stdout);
    expect(parsed.findings).toHaveLength(400);
    expect(result.stdout.length).toBeGreaterThan(65536);
  });
});
