import { expect, test } from "bun:test";
import { Window as DOMWindow } from "happy-dom";
import { canvas, connectCanvas, createCanvasProtocol, observeCanvasFit } from "meowbook/canvas";

test("canvas query round trips and preserves existing URL components", () => {
  const url = canvas.url("/canvas.html?existing=yes#section", {
    story: "a/b & c",
    view: true,
    theme: "iris",
    scheme: "dark",
    liveTheme: true,
    fit: true,
  });
  expect(url).toEndWith("#section");
  expect(canvas.parse(new URL(url, "https://example.test").search)).toEqual({
    story: "a/b & c",
    embedded: true,
    view: true,
    theme: "iris",
    scheme: "dark",
    liveTheme: true,
    fit: true,
  });
  expect(canvas.parse("?embedded&scheme=bad&liveTheme=0&fit=0")).toMatchObject({
    embedded: true,
    view: false,
    scheme: undefined,
    liveTheme: false,
    fit: false,
  });
});

test("canonical document attributes and live theme updates use the same contract", async () => {
  const dom = new DOMWindow();
  try {
    const root = dom.document.documentElement as unknown as HTMLElement;
    canvas.apply(root, canvas.parse("?view=1&theme=iris&scheme=dark&liveTheme=1&fit=1"));
    expect(root.getAttributeNames()).toEqual(
      expect.arrayContaining([
        "data-meowbook-embedded",
        "data-meowbook-view",
        "data-meowbook-live-theme",
        "data-meowbook-fit",
        "data-meowbook-theme",
        "data-meowbook-scheme",
      ]),
    );
    expect(root.getAttribute("data-meowcss-color-scheme")).toBe("dark");
    const themes: string[] = [];
    const stop = canvas.liveTheme(root, "standard", (theme) => themes.push(theme));
    canvas.appearance(root, { theme: "standard", scheme: "light" });
    await dom.happyDOM.whenAsyncComplete();
    expect(themes).toEqual(["iris", "standard"]);
    stop();
    canvas.appearance(root, { theme: "pine" });
    await dom.happyDOM.whenAsyncComplete();
    expect(themes).toEqual(["iris", "standard"]);
    canvas.apply(root, {});
    expect(root.hasAttribute("data-meowbook-view")).toBe(false);
  } finally {
    await dom.happyDOM.close();
  }
});

test("messages require the expected source, origin and channel", () => {
  const source = {} as Window;
  const data = canvas.envelope({ type: "fit", height: 420, story: "button" });
  const event = { source, origin: "https://example.test", data };
  expect(canvas.receive(event, source, event.origin)).toEqual(data);
  expect(canvas.receive(event, null, event.origin)).toBeUndefined();
  expect(canvas.receive(event, source, "https://other.test")).toBeUndefined();
  expect(
    canvas.receive({ ...event, data: { type: "ready", channel: "other" } }, source, event.origin),
  ).toBeUndefined();
});

test("host receives readiness and finite fit values, and activates lazy frames once", async () => {
  const dom = new DOMWindow({ url: "https://example.test" });
  try {
    const protocol = createCanvasProtocol();
    const frame = dom.document.createElement("iframe");
    frame.src = "about:blank";
    dom.document.body.append(frame);
    const target = frame as unknown as HTMLIFrameElement;
    const source = { postMessage() {} } as unknown as DOMWindow;
    Object.defineProperty(frame, "contentWindow", { value: source });
    const heights: number[] = [];
    const stop = protocol.bind(target, (height) => heights.push(height));
    const dispatch = (data: Record<string, unknown>) =>
      dom.dispatchEvent(
        new dom.MessageEvent("message", {
          source,
          origin: "https://example.test",
          data: { channel: "meowbook", ...data },
        }),
      );
    dispatch({ type: "ready" });
    expect(frame.hasAttribute("data-meowbook-ready")).toBe(true);
    dispatch({ type: "fit", height: -1 });
    dispatch({ type: "fit", height: Infinity });
    dispatch({ type: "fit", height: 480 });
    expect(heights).toEqual([480]);
    frame.setAttribute("data-meowbook-src", "about:blank#story");
    protocol.activate(target);
    expect(frame.getAttribute("src")).toBe("about:blank#story");
    expect(frame.hasAttribute("data-meowbook-src")).toBe(false);
    await dom.happyDOM.whenAsyncComplete();
    expect(frame.hasAttribute("data-meowbook-ready")).toBe(false);
    stop();
    dispatch({ type: "fit", height: 600 });
    expect(heights).toEqual([480]);
  } finally {
    await dom.happyDOM.close();
  }
});

test("frame connection restores the host scheme and reports ready", async () => {
  const dom = new DOMWindow({ url: "https://example.test/canvas.html" });
  try {
    const root = dom.document.documentElement;
    const connection = connectCanvas(dom as unknown as Window, {
      embedded: true,
      liveTheme: true,
      theme: "standard",
      scheme: "dark",
    });
    root.setAttribute("data-meowcss-color-scheme", "light");
    await dom.happyDOM.whenAsyncComplete();
    expect(root.getAttribute("data-meowcss-color-scheme")).toBe("dark");
    connection.ready();
    expect(root.hasAttribute("data-meowbook-ready")).toBe(true);
    connection.dispose();
    root.setAttribute("data-meowcss-color-scheme", "light");
    await dom.happyDOM.whenAsyncComplete();
    expect(root.getAttribute("data-meowcss-color-scheme")).toBe("light");
  } finally {
    await dom.happyDOM.close();
  }
});

test("fit observes the body and reports extent and dialog presence", async () => {
  const dom = new DOMWindow();
  try {
    const body = dom.document.body;
    Object.defineProperty(body, "scrollHeight", { value: 512 });
    body.append(dom.document.createElement("dialog"));
    const values: [number, boolean][] = [];
    const stop = observeCanvasFit(dom.document as unknown as Document, (height, dialog) =>
      values.push([height, dialog]),
    );
    await dom.happyDOM.whenAsyncComplete();
    expect(values).toEqual([[512, true]]);
    stop();
  } finally {
    await dom.happyDOM.close();
  }
});

test("frame accepts appearance from its parent and replays readiness and fit state", async () => {
  const dom = new DOMWindow({ url: "https://example.test/canvas.html" });
  try {
    const posted: unknown[] = [];
    const parent = {
      postMessage(data: unknown) {
        posted.push(data);
      },
    } as unknown as DOMWindow;
    Object.defineProperty(dom, "parent", { value: parent });
    const connection = connectCanvas(dom as unknown as Window, {
      story: "button",
      embedded: true,
      liveTheme: true,
      theme: "standard",
    });
    const dispatch = (type: string, fields = {}, origin = "https://example.test") =>
      dom.dispatchEvent(
        new dom.MessageEvent("message", {
          source: parent,
          origin,
          data: { channel: "meowbook", type, ...fields },
        }),
      );
    dispatch("appearance", { theme: "iris", scheme: "dark" }, "https://other.test");
    expect(dom.document.documentElement.getAttribute("data-meowbook-theme")).toBe("standard");
    dispatch("appearance", { theme: "iris", scheme: "dark" });
    expect(dom.document.documentElement.getAttribute("data-meowbook-theme")).toBe("iris");
    expect(dom.document.documentElement.getAttribute("data-meowcss-color-scheme")).toBe("dark");
    connection.ready();
    connection.send({ type: "fit", height: 456, dialog: false });
    const expected = [
      { channel: "meowbook", story: "button", type: "ready" },
      { channel: "meowbook", story: "button", type: "fit", height: 456, dialog: false },
    ];
    expect(posted).toEqual(expected);
    dispatch("state");
    expect(posted).toEqual([...expected, ...expected]);
    connection.dispose();
    dispatch("appearance", { theme: "pine" });
    expect(dom.document.documentElement.getAttribute("data-meowbook-theme")).toBe("iris");
  } finally {
    await dom.happyDOM.close();
  }
});
