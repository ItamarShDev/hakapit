import { expect, test } from "bun:test";

import { toDateString } from "./format-date";

test("toDateString should return formatted date string for valid Date", () => {
  const date = new Date("2024-01-15");
  const result = toDateString(date);
  expect(result).toBe("1/15/2024");
});

test("episode dates follow Israel time across midnight regardless of the rendering host", () => {
  expect(toDateString(new Date("2026-12-02T07:44:57Z"))).toBe("12/2/2026");
  expect(toDateString(new Date("2026-07-01T21:30:00Z"))).toBe("7/2/2026");
});

test("toDateString should return undefined for null", () => {
  const result = toDateString(null);
  expect(result).toBeUndefined();
});

test("toDateString should return undefined for undefined", () => {
  const result = toDateString(undefined);
  expect(result).toBeUndefined();
});
