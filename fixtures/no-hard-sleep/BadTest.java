public class BadTest {
    @Test
    void sleeps() throws Exception {
        Thread.sleep(1000);
        TimeUnit.SECONDS.sleep(2);
        SECONDS.sleep(1);
        assertTrue(page.isOpen());
    }
}
