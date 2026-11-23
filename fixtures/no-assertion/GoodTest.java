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

class WaitAndHelperTest {
    @Test
    void explicitWait() {
        driver.get("/");
        wait.until(ExpectedConditions.titleIs("Home"));
    }

    @Test
    void awaitility() {
        service.start();
        await().atMost(5, SECONDS).untilAsserted(() -> assertEquals(1, 1));
    }

    @Test
    void sameClassHelper() {
        runElementStateTest("x");
    }

    void runElementStateTest(String id) {
        assertEquals(id, driver.findElement(By.id(id)).getText());
    }
}

class KarateRunners {
    @Test
    void runsFeature() {
        runFeatureTest("browse/subject-browse.feature");
    }

    @Test
    void runsFluent() {
        feature("classpath:promin/import.feature").run();
    }

    @Test
    void runsDirectory() {
        Results results = Runner.path("classpath:features").parallel(1);
    }
}

class KarateRunnerVariants {
    @Test
    void concatenatedPath() {
        runFeature(BASE_PATH + "mediated-requests.feature");
    }

    @Test
    void namedOnly() {
        runFeatureTest("capabilities");
    }

    @Test
    void severalFeatures() {
        runFeatures(Arrays.asList(FEATURES), 4, null);
    }
}
