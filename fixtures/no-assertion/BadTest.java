public class BadTest {
    @Test
    public void opensPage() {
        driver.get("http://localhost");
    }

    @Test
    void emptyTest() {}

    @ParameterizedTest
    void clicks() {
        driver.findElement(By.id("go")).click();
    }
}
