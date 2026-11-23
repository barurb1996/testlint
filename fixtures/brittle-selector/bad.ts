test("brittle", async ({ page }) => {
  await page.locator("//div/div/div/span/a").click();
  await page.locator("//ul/li[3]").click();
  await page.locator("/html/body/div").click();
  await page.locator("ul > li:nth-child(2)").click();
  await page.locator(".css-1x2y3z4 button").click();
  await page.locator("div > div > div > div > span").click();
  await page.getByRole("row").nth(3).click();
  await page.click("#form > div:first-child");
  await driver.findElement(By.xpath("(//input)[2]"));
});
