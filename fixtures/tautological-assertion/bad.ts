import assert from "node:assert";

test("literal true", () => {
  expect(true).toBe(true);
});

test("literal number", () => {
  expect(1).toEqual(1);
});

test("same variable", () => {
  const result = compute();
  expect(result).toBe(result);
});

test("soft literal", () => {
  expect.soft("ok").toBeTruthy();
});

test("assert true", () => {
  assert(true);
  assert.ok(true);
});

test("assert same", () => {
  assert.strictEqual(value, value);
});
