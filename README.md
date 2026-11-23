# testlint

Linter for **test code**. Catches the mistakes that show up again and again in tests, especially AI-generated ones: no assertions, tautologies, hard sleeps, brittle selectors, swallowed errors, over-mocking.

> **Status: early development (phase 3).** TypeScript/JavaScript (Playwright, Jest, Vitest, Mocha), Java (JUnit 4/5, TestNG, Selenium) and Cucumber/Gherkin are supported. Not published yet.

## Support

| Area | Targets |
|---|---|
| Languages | TypeScript, JavaScript, Java, Gherkin (`.feature`) |
| Frameworks | Playwright, Jest, Vitest, Mocha, JUnit 4/5, TestNG, Selenium (Java + JS), Selenide (basic), Cucumber (JVM, Java 8 lambdas, cucumber-js). Karate features are recognised and skipped |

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
  "rules": { "no-hard-sleep": "error", "some-rule": "off" },
  "allFiles": false
}
```

By default testlint only analyses files that look like test code (a `test`/`spec`/`e2e`/`pages`/`steps` directory, a `.test.`/`.spec.` file name, a `*Test.java`/`*Page.java` name, or any file that contains tests). Set `"allFiles": true` to lint everything.

## Rules

| Rule | Default | Catches |
|---|---|---|
| `no-assertion` | error | Tests with no `expect`/`assert`/`verify*`/`check*` call, including empty tests |
| `tautological-assertion` | error | `expect(true).toBe(true)`, `expect(x).toBe(x)`, `assert(true)` |
| `no-hard-sleep` | warning | `waitForTimeout`, `sleep`, `await new Promise(r => setTimeout(r, n))` |
| `brittle-selector` | warning | Positional/absolute XPath, `:nth-child`, deep CSS chains, generated class names (`.nth(n)` on semantic locators is deliberately not flagged) |
| `skipped-test` | warning / error | `.skip`/`xit`/`.fixme`/`@Disabled`/`@Ignore` and `@skip`/`@wip` Gherkin tags without a reason; `.only` is always an error |
| `duplicate-scenario` | warning | Gherkin scenarios with identical steps, doc strings and examples |
| `technical-step` | warning | Gherkin steps that expose XPath/CSS/DOM details instead of behaviour |
| `undefined-step` | warning | Feature step with no matching step definition (project-wide) |
| `unused-step-definition` | warning | Step definition that no scanned feature uses (project-wide) |

Gherkin notes: `no-assertion` reports a scenario with no `Then` step; `no-hard-sleep` reports steps such as `I wait for 5 seconds`. Step definitions are read from Java (`@Given("...")`, `Given("...", () -> ...)`) and TS/JS (`Given("...", fn)`, `Then(/regex/, fn)`), with Cucumber Expressions (`{int}`, `{string}`, `cucumber(s)`, `a/b`) converted to regular expressions. `undefined-step` stays quiet when no step definitions are in the scan, and `unused-step-definition` when no features are, so scan the feature files and the step definitions together. Kotlin/Scala/Groovy step definitions are not read.

Java specifics: tests are methods annotated `@Test`, `@ParameterizedTest` or `@RepeatedTest`. `@Test(expected = ...)` / `@Test(expectedExceptions = ...)` count as an assertion. `@Disabled`/`@Ignore`/`@Test(enabled = false)` need a reason or a nearby comment. JUnit 3 style (`testFoo()` methods) is not detected.

`no-assertion` is a heuristic. A test counts as asserting when it calls something named `expect*`, `assert*`, `verify*`, `ensure*`, `validate*`, `check*`, `should*` or `fail*` (also inside a camelCase name, e.g. `searchAndValidate`), or one of these that throws when its condition is not met:

- explicit waits (`wait.until`, `driver.wait(until...)`, `waitForURL`, Awaitility `untilAsserted`)
- Testing Library queries (`getByText`, `findByRole`) and Cypress `cy.get` / `cy.contains`
- page-object matchers (`page.toBeVisible()`), RestAssured `.then()`, `@Test(expected = ...)`
- Karate / Cucumber runners (`runFeature*`, any call passing a `.feature` path)
- a helper defined in the **same file** that itself contains one of the above (followed up to 3 levels)

Helpers defined in other files are not followed; rename them to `verify*`/`assert*` or silence the finding with a comment.

## Suppressing findings

```ts
// testlint-disable-next-line no-hard-sleep -- waiting for a third-party widget  (Java: same `//` comment)
await page.waitForTimeout(1000);
await page.waitForTimeout(2000); // testlint-disable-line no-hard-sleep
// testlint-disable-file brittle-selector
```

Omit the rule ids to silence every rule. Put the reason after `--`.

## Roadmap

- [x] **Phase 0**: project skeleton, rule model, runner, console + JSON reporters, CI
- [x] **Phase 1**: TS/JS + Playwright/Jest/Vitest (no-assertion, tautology, hard-sleep, brittle-selector, skipped-test), tree-sitter parsing, suppression comments
- [x] **Phase 2**: Java + Selenium + JUnit/TestNG (all five rules)
- [x] **Phase 3**: Cucumber / Gherkin (scenario rules + step bindings)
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
