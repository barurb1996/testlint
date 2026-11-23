public class GoodTest {
    @Test
    void waits() {
        new WebDriverWait(driver, Duration.ofSeconds(5)).until(ExpectedConditions.visibilityOfElementLocated(By.id("x")));
        cat.sleep();
        assertTrue(page.isOpen());
    }
}
