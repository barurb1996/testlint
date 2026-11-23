# testlint

Linter for **test code**. Catches the mistakes that show up again and again in tests, especially AI-generated ones: no assertions, tautologies, hard sleeps, brittle selectors, swallowed errors, over-mocking.

> **Status: early development (phase 1).** TypeScript/JavaScript with Playwright, Jest, Vitest and Mocha-style tests is supported. Java, Selenium-Java and Cucumber come next. Not published yet.

## Planned support

| Area | Targets |
|---|---|
| Languages | TypeScript, JavaScript, Java, Gherkin |
| Frameworks | Playwright, Selenium, Cucumber, Jest/Vitest, JUnit/TestNG |

## Usage

```bash
npx testlint-cli ./tests
npx testlint-cli --format json
npx testlint-cli rules
```

Exit code is `1` when any error-level finding exists, so it can gate CI.

Config goes in `.testlintrc.json`:

```json
{
  "include": ["tests"],
  "exclude": ["node_modules"],
  "rules": { "no-hard-sleep": "error", "some-rule": "off" }
}
```

## Rules

| Rule | Default | Catches |
|---|---|---|
| `no-assertion` | error | Tests with no `expect`/`assert`/`verify*`/`check*` call, including empty tests |
| `tautological-assertion` | error | `expect(true).toBe(true)`, `expect(x).toBe(x)`, `assert(true)` |
| `no-hard-sleep` | warning | `waitForTimeout`, `sleep`, `await new Promise(r => setTimeout(r, n))` |
| `brittle-selector` | warning | Positional/absolute XPath, `:nth-child`, deep CSS chains, generated class names, `.nth(n)` |
| `skipped-test` | warning / error | `.skip`/`xit`/`.fixme` without a comment; `.only` is always an error |

`no-assertion` is a heuristic: a helper whose name does not start with `assert`, `verify`, `check`, `ensure`, `validate` or `expect` is not recognised as an assertion. Silence individual cases with a comment (below) or rename the helper.

## Suppressing findings

```ts
// testlint-disable-next-line no-hard-sleep -- waiting for a third-party widget
await page.waitForTimeout(1000);
await page.waitForTimeout(2000); // testlint-disable-line no-hard-sleep
// testlint-disable-file brittle-selector
```

Omit the rule ids to silence every rule. Put the reason after `--`.

## Roadmap

- [x] **Phase 0**: project skeleton, rule model, runner, console + JSON reporters, CI
- [x] **Phase 1**: TS/JS + Playwright/Jest/Vitest (no-assertion, tautology, hard-sleep, brittle-selector, skipped-test), tree-sitter parsing, suppression comments
- [ ] **Phase 2**: Java + Selenium + JUnit/TestNG
- [ ] **Phase 3**: Cucumber / Gherkin
- [ ] **Phase 4**: SARIF reporter, GitHub Action, `--fix`
- [ ] **Phase 5**: optional LLM-backed semantic rules

## Development

```bash
npm install
npm run check   # lint + typecheck + tests
npm run build
```

## License

MIT
