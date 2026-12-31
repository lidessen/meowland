import { expect, test } from "bun:test";
import "meowcss";

test("the realm sentinel is registered once by the public entry", () => {
  expect(Object.hasOwn(globalThis, Symbol.for("meowcss.realm"))).toBe(true);
});

test("loading a second meowcss module copy throws with importmap and ?external guidance", async () => {
  const duplicate = new URL("../../dist/src/realm.js?copy=2", import.meta.url).href;
  let failure: unknown;
  try {
    await import(duplicate);
  } catch (error) {
    failure = error;
  }
  expect(failure).toBeInstanceOf(Error);
  const message = (failure as Error).message;
  expect(message).toContain("Symbol.for('meowcss.realm')");
  expect(message).toMatch(/importmap/i);
  expect(message).toContain("?external");
  expect(message).toMatch(/same JavaScript realm/i);
});
