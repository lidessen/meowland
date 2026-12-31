import { expect, test } from "bun:test";
import * as root from "../../src/index";
import * as web from "../../web/index";

test("meowjsx/web re-exports the single-entry browser surface with shared identities", () => {
  expect(web.h).toBe(root.h);
  expect(web.Fragment).toBe(root.Fragment);
  expect(web.signal).toBe(root.signal);
  expect(web.derived).toBe(root.derived);
  expect(web.batch).toBe(root.batch);
  expect(web.tag).toBeDefined();
  expect(typeof web.tags.div).toBe("function");
  expect(web.render).toBe(web.defaultWebRenderer.render);
  expect("mount" in web).toBe(false);
});

test("the meowjsx/web surface renders tags, signals and derived values together", () => {
  const count = web.signal(2);
  const label = web.derived(() => `count: ${count.value}`);
  const view = web.tags.main({ id: "app" }, web.tags.span(label), web.tags.strong("!"));

  expect(web.renderToHtml(view)).toBe(
    '<main id="app"><span>count: 2</span><strong>!</strong></main>',
  );

  web.batch(() => {
    count.value = 5;
  });
  expect(web.renderToHtml(view)).toBe(
    '<main id="app"><span>count: 5</span><strong>!</strong></main>',
  );
});

test("meowjsx/web preserves its existing exports alongside the new ones", () => {
  expect(typeof web.defaultWebRenderer).toBe("object");
  for (const name of [
    "createWebRenderer",
    "render",
    "renderToHtml",
    "renderToHtmlAsync",
    "renderToHtmlStream",
    "renderToHtmlWithRuntime",
    "renderToHtmlAsyncWithRuntime",
    "renderToHtmlStreamWithRuntime",
    "useWebObservation",
    "bindElementPart",
    "getElementPart",
    "deferStaticAttribute",
    "createDomStrategy",
    "setDOMProperty",
    "createSkeletonController",
  ] as const) {
    expect(typeof web[name], name).toBe("function");
  }
});
