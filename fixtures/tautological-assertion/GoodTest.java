public class GoodTest {
    @Test
    void real() {
        assertEquals(3, add(1, 2));
        assertEquals(expected, actual);
        assertEquals(foo(), foo());
        assertTrue(list.isEmpty());
        assertThat(result).isEqualTo(expected);
        assertThat(user.getName()).isEqualTo("bob");
    }
}

class DeliberateFailure {
    @Test
    void mustThrow() {
        try {
            service.run();
            assertTrue(false);
        } catch (IllegalStateException expected) {
            assertNotNull(expected);
        }
    }
}
