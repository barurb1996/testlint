test("waits properly", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("button")).toBeVisible();
  await page.waitForResponse("**/api");
  await driver.wait(until.elementLocated(By.id("x")), 5000);
  setTimeout(() => console.log("not awaited in a Promise"), 10);
});
