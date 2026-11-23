public class GoodTest {
    @Disabled("flaky, see JIRA-12")
    @Test
    void a() {}

    @Ignore("waiting for backend v2")
    @Test
    public void b() {}

    // TODO(JIRA-9): re-enable after the fix
    @Disabled
    @Test
    void c() {}

    @Test(enabled = false, description = "needs a licence key")
    public void d() {}
}
