# testlint

Linter for **test code**. Catches the mistakes that show up again and again in tests, especially AI-generated ones: no assertions, tautologies, hard sleeps, brittle selectors, swallowed errors, over-mocking.

> **Status: early development (phase 0).** The engine, CLI and reporters work; the first rules land in phase 1. Not published yet.

## Planned support

| Area | Targets |
|---|---|
| Languages | TypeScript, JavaScript, Java, Gherkin |
| Frameworks | Playwright, Selenium, Cucumber, Jest/Vitest, JUnit/TestNG |

## Usage (once rules exist)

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

## Roadmap

- [x] **Phase 0**: project skeleton, rule model, runner, console + JSON reporters, CI
- [ ] **Phase 1**: TS/JS + Playwright (no-assertion, tautology, hard-sleep, brittle-selector, skipped-test)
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
