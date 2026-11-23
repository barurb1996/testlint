public class GoodTest {
    @FindBy(id = "name")
    WebElement name;

    @Test
    void stable() {
        driver.findElement(By.id("save"));
        driver.findElement(By.cssSelector("[data-test=ok]"));
        driver.findElement(By.xpath("//button[@id='save']"));
        driver.findElements(By.className("row")).get(0).click();
        driver.findElement(By.xpath(dynamicXpath));
    }
}
