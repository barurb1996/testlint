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

class NoAssertionHelpers {
    @Test
    void checkoutIsNotAssertion() {
        checkoutPage.open();
    }

    @Test
    void helperWithoutAssertion() {
        warmUp();
    }

    void warmUp() {
        driver.get("/");
    }
}
