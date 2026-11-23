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
