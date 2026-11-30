import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Alert,
  AppBar,
  ChatStatus,
  ComposerPanel,
  PageFrame,
  installMeowtail,
  meowtailComponents,
} from "meowtail";

function web() {
  const runtime = createRuntime();
  installMeowtail({ components: meowtailComponents }, runtime);
  return createWebRenderer(runtime);
}

test("PageFrame puts notice and footer in named parts around the body", () => {
  const html = web().renderToHtml(
    <PageFrame
      variant="workspace"
      header={<AppBar title="Studio" status={<ChatStatus label="Offline" />} />}
      notice={<Alert tone="warning">Saved</Alert>}
      footer={<ComposerPanel placeholder="Message" />}
    >
      <p>Body</p>
    </PageFrame>,
  );
  for (const part of [
    "page-frame",
    "page-frame-header",
    "page-frame-notice",
    "page-frame-body",
    "page-frame-footer",
  ])
    expect(html).toContain(`data-slot="${part}"`);
  expect(html.indexOf('data-slot="page-frame-notice"')).toBeLessThan(
    html.indexOf('data-slot="page-frame-body"'),
  );
  expect(html.indexOf('data-slot="page-frame-body"')).toBeLessThan(
    html.indexOf('data-slot="page-frame-footer"'),
  );
  expect(html).toContain('data-slot="app-bar"');
  expect(html).toContain('data-slot="alert"');
  expect(html).toContain('data-slot="composer-panel"');
});

test("AppBar exposes title, status and actions", () => {
  const html = web().renderToHtml(
    <AppBar
      title="Studio MacBook"
      status={<ChatStatus label="Offline" />}
      actions={<button>Reconnect</button>}
    />,
  );
  for (const part of [
    "app-bar",
    "app-bar-identity",
    "app-bar-title",
    "app-bar-status",
    "app-bar-actions",
  ])
    expect(html).toContain(`data-slot="${part}"`);
  expect(html).toContain('<h1 data-slot="app-bar-title">Studio MacBook</h1>');
});
