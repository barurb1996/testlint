import { mkdtemp, mkdir, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { collectFiles } from "../src/core/files.js";
import { runRules } from "../src/core/runner.js";
import { allRules } from "../src/rules/index.js";

let dir: string;
beforeAll(async () => {
  dir = await mkdtemp(join(tmpdir(), "testlint-"));
  await mkdir(join(dir, "src"));
  await mkdir(join(dir, "node_modules"));
  await writeFile(join(dir, "src", "a.test.ts"), "test('x', () => {});");
  await writeFile(join(dir, "node_modules", "b.ts"), "x");
  await writeFile(join(dir, "readme.md"), "x");
  await symlink(join(dir, "missing-target"), join(dir, "broken.ts"));
  await symlink(dir, join(dir, "src", "loop"));
});
afterAll(() => rm(dir, { recursive: true, force: true }));

describe("collectFiles", () => {
  it("skips broken symlinks, symlink loops, excluded dirs and unsupported files without failing", async () => {
    const { files } = await collectFiles(dir, ["."], ["node_modules"]);
    expect(files.map((f) => f.path)).toEqual(["src/a.test.ts"]);
  });

  it("accepts an explicit file path", async () => {
    const { files } = await collectFiles(dir, ["src/a.test.ts"], []);
    expect(files).toHaveLength(1);
  });
});

describe("test-file scoping", () => {
  const sleepy = "async function wait() { await page.waitForTimeout(1000); }";
  it("ignores production files that contain no tests", async () => {
    expect(await runRules([{ path: "src/utils/retry.ts", content: sleepy }], allRules, { rules: {} })).toEqual([]);
  });
  it("lints files in test directories and with test names", async () => {
    for (const path of ["tests/helpers.ts", "src/test/java/pages/Base.java", "pages/home.page.ts", "a.spec.ts"]) {
      const content = path.endsWith(".java") ? "class A { void w() throws Exception { Thread.sleep(1); } }" : sleepy;
      expect((await runRules([{ path, content }], allRules, { rules: {} })).length, path).toBe(1);
    }
  });
  it("lints everything with allFiles", async () => {
    expect(await runRules([{ path: "src/utils/retry.ts", content: sleepy }], allRules, { rules: {}, allFiles: true })).toHaveLength(1);
  });
});
