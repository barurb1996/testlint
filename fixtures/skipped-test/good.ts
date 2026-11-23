// TODO(JIRA-123): flaky on CI, re-enable after the fix
it.skip("explained above", () => {});

it.skip("explained inline", () => {}); // waiting for backend v2

test("conditional skip", async ({ browserName }) => {
  test.skip(browserName === "webkit", "not supported");
});

it("normal", () => {});
