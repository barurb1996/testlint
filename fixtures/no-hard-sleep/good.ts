test("waits properly", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button")).toBeVisible();
  await page.waitForResponse("**/api");
  await driver.wait(until.elementLocated(By.id("x")), 5000);
  setTimeout(() => console.log("not awaited in a Promise"), 10);
});

test("flush queue and mocked latency are not sleeps", async () => {
  await new Promise((resolve) => setTimeout(resolve, 0));
  const slow = jest.fn().mockImplementation(() => new Promise((r) => setTimeout(r, 500)));
  expect(slow).toBeDefined();
});
