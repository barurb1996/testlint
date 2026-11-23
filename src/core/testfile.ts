// Directories that conventionally hold tests or test support code (page objects, step definitions).
const TEST_DIR = /(^|\/)(tests?|__tests__|e2e|specs?|cypress|playwright|integration|pages|page-?objects|steps|step-?definitions|features)(\/|$)/i;
// File names: foo.test.ts, foo.spec.js, foo.e2e.ts, FooTest.java, FooTests.java, FooIT.java, FooSteps.java, LoginPage.java
const TEST_FILE = /\.(?:test|spec|e2e)\.[cm]?[jt]sx?$|(?:Tests?|IT|Steps|Page)\.java$/i;

/** Whether a path looks like test code or test support code. */
export function looksLikeTestPath(path: string): boolean {
  return TEST_DIR.test(path) || TEST_FILE.test(path);
}
