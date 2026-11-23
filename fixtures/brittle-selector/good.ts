test("stable", async ({ page }) => {
  await page.locator("[data-testid=submit]").click();
  await page.locator("#login-form button[type=submit]").click();
  await page.getByRole("button", { name: "Save" }).click();
  await page.locator("text=Sign in").click();
  await page.locator("//button[@id='save']").click();
  await page.getByRole("row").first().click();
  await page.getByRole("row").nth(3).click();
  await driver.findElement(By.css("[data-test=ok]"));
  await page.locator(selectorFromVariable).click();
  await page.locator("xpath=ancestor::li[1]").click();
  await page.locator("tbody tr:first-child td").click();
  await driver.findElement(By.xpath("/html"));
});
