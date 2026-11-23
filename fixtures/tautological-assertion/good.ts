import assert from "node:assert";

test("real comparison", () => {
  expect(add(1, 2)).toBe(3);
  expect(result).toEqual(expected);
  expect(foo()).toBe(foo());
  expect(user.name).not.toBe(user.name2);
  assert.strictEqual(add(1, 2), 3);
  assert(isReady);
});

test("async matchers", async () => {
  await expect(fetchData()).resolves.toBe("x");
});

test("deliberate failure idiom", async () => {
  try {
    await mustThrow();
    expect(true).toBe(false);
  } catch (error) {
    expect(error).toBeDefined();
  }
});
