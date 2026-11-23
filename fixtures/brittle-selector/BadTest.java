public class BadTest {
    @FindBy(xpath = "//div[2]")
    WebElement second;

    @Test
    void brittle() {
        driver.findElement(By.xpath("//ul/li[3]"));
        driver.findElement(By.cssSelector("ul > li:nth-child(2)"));
        driver.findElement(By.xpath("/html/body/div"));
        driver.findElements(By.className("row")).get(2).click();
        $x("(//input)[2]");
    }
}
