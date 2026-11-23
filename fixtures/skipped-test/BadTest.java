public class BadTest {
    @Disabled
    @Test
    void a() {}

    @Ignore
    @Test
    public void b() {}

    @Test(enabled = false)
    public void c() {}
}
