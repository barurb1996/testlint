# Contributing

## Adding a rule

1. Create `src/rules/<rule-id>.ts` exporting a `Rule` (see `src/core/types.ts`).
2. Register it in `src/rules/index.ts`.
3. Add fixtures: `fixtures/<rule-id>/bad.*` (must report) and `good.*` (must stay silent).
4. Add a test in `test/` that runs the rule against both.
5. Prefer fewer false positives over catching everything: a noisy rule gets disabled.

Run `npm run check` before opening a PR.
