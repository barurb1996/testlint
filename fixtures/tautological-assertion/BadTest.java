public class BadTest {
    @Test
    void literals() {
        assertTrue(true);
        assertFalse(false);
        assertEquals(1, 1);
    }

    @Test
    void same() {
        assertEquals(value, value);
        assertEquals("message", actual, actual);
    }

    @Test
    void assertj() {
        assertThat(true).isTrue();
        assertThat(value).isEqualTo(value);
    }
}
