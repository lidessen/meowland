import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h, keyed, raw, signal, type Component } from "../../src/index";
import { jsx } from "../../src/jsx-runtime";

function withNodeEnv<T>(value: string | undefined, run: () => T): T {
  const had = Object.hasOwn(process.env, "NODE_ENV");
  const previous = process.env.NODE_ENV;
  if (value === undefined) delete process.env.NODE_ENV;
  else process.env.NODE_ENV = value;
  try {
    return run();
  } finally {
    if (had) process.env.NODE_ENV = previous;
    else delete process.env.NODE_ENV;
  }
}

function caught(run: () => unknown): Error {
  try {
    run();
  } catch (error) {
    return error as Error;
  }
  throw new Error("expected the call to throw");
}

test("h rejects non-plain-object props in development with actionable guidance", () => {
  const window = new Window();
  try {
    class Thing {}
    const cases: Array<[string, unknown, string]> = [
      ["string", "text", "a string"],
      ["number", 42, "a number"],
      ["boolean", true, "a boolean"],
      ["symbol", Symbol("x"), "a symbol"],
      ["bigint", 1n, "a bigint"],
      ["function", () => null, "a function"],
      ["array", ["a", "b"], "an array"],
      ["VNode", h("span", null), "a VNode"],
      ["raw VNode", raw("span", null), "a VNode"],
      ["Signal", signal(1), "a Signal"],
      ["external SignalLike", { value: 1, subscribe: () => () => {} }, "a Signal"],
      [
        "keyed child",
        keyed(
          signal([1]),
          (item) => item,
          () => null,
        ),
        "a keyed child",
      ],
      ["DOM element", window.document.createElement("div"), "a DOM node"],
      ["DOM text node", window.document.createTextNode("x"), "a DOM node"],
      ["class instance", new Thing(), "an instance of Thing"],
    ];

    for (const [name, value, description] of cases) {
      const error = withNodeEnv("development", () => caught(() => h("div", value as never)));
      expect(error, name).toBeInstanceOf(TypeError);
      expect(error.message, name).toContain(description);
      expect(error.message, name).toContain('h("div")');
      expect(error.message, name).toContain("plain object");
      expect(error.message, name).toContain("children");
      expect(error.message, name).toContain('h("div", null, value)');
    }
  } finally {
    window.close();
  }
});

test("h names the component in its development error", () => {
  function Reader() {
    return null;
  }
  const message = withNodeEnv(
    "development",
    () => caught(() => h(Reader, "text" as never)).message,
  );
  expect(message).toContain("component Reader");
});

test("h allows null, undefined, plain objects and null-prototype props in development", () => {
  withNodeEnv("development", () => {
    expect(h("div", null, "text").props.children).toBe("text");
    expect(h("div", undefined, "text").props.children).toBe("text");
    expect(h("div", { id: "ok" }, "text").props.id).toBe("ok");

    const bare = Object.create(null) as Record<string, unknown>;
    bare["data-x"] = "1";
    expect(h("div", bare).props["data-x"]).toBe("1");

    // A Signal value inside a plain props object is a normal binding, not invalid props.
    const value = signal("bound");
    expect(h("div", { title: value }).props.title).toBe(value);
  });
});

test("runtime.h and the default runtime apply the same development guard", () => {
  withNodeEnv("development", () => {
    const runtime = createRuntime();
    expect(() => runtime.h("div", "text" as never)).toThrow(TypeError);
    const Custom: Component<{ readonly label: string }> = ({ label }) => h("span", null, label);
    expect(() => runtime.h(Custom, "text" as never)).toThrow(/component Custom/);
    expect(() => runtime.h("div", { id: "ok" }, "child")).not.toThrow();
  });
});

test("production skips the guard and keeps the h hot path unchecked", () => {
  withNodeEnv("production", () => {
    const node = h("div", "text" as never);
    expect(node.type).toBe("div");
    expect(node.props[0]).toBe("t");
    expect(() => h("div", ["a"] as never)).not.toThrow();
    expect(() => createRuntime().h("div", 1 as never)).not.toThrow();
  });
});

test("automatic JSX creates VNodes without paying for the h guard", () => {
  withNodeEnv("development", () => {
    expect(jsx("div", { id: "app", children: "text" }).props.id).toBe("app");
    // JSX props are always compiler-built plain objects; it bypasses the h guard entirely.
    expect(jsx("div", "text" as never).props[0]).toBe("t");
  });
});
