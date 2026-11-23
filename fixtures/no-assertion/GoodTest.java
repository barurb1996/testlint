public class GoodTest {
    @Test
    void junit5() {
        assertEquals(3, add(1, 2));
    }

    @Test
    void assertj() {
        assertThat(result).isEqualTo(expected);
    }

    @Test
    void mockito() {
        service.run();
        verify(repo).save(any());
    }

    @Test
    void throwsCheck() {
        assertThrows(IllegalStateException.class, () -> service.fail());
    }

    @Test(expected = IllegalStateException.class)
    public void junit4Expected() {
        service.boom();
    }

    @Test(expectedExceptions = IllegalStateException.class)
    public void testngExpected() {
        service.boom();
    }

    @Test
    void helper() {
        loginPage.open();
        verifyLoggedIn();
    }

    @Test
    void restAssured() {
        given().when().get("/ping").then().statusCode(200);
    }

    @Disabled("flaky, see JIRA-12")
    @Test
    void notRunNoAssertion() {
        driver.get("/");
    }

    void notATest() {
        driver.get("/");
    }
}
