import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Alert,
  AppBar,
  PageFrame,
  AppBarIdentity,
  AppBarTitle,
  AppBarStatus,
  AppBarActions,
  PageFrameHeader,
  PageFrameNotice,
  PageFrameFooter,
} from "meowtail";
import { createMeowtail } from "meowtail/registry";
import { ChatStatus, ComposerPanel } from "meowtail/chat";
import { AlertDescription } from "meowtail";

function web() {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime);
}

test("PageFrame puts notice and footer in named parts around the body", () => {
  const html = web().renderToHtml(
    <PageFrame variant="workspace">
      <PageFrameHeader>
        <AppBar>
          <AppBarIdentity>
            <AppBarTitle>{"Studio"}</AppBarTitle>
            <AppBarStatus>{<ChatStatus>Offline</ChatStatus>}</AppBarStatus>
          </AppBarIdentity>
        </AppBar>
      </PageFrameHeader>
      <PageFrameNotice>
        <Alert tone="warning">
          <AlertDescription>Saved</AlertDescription>
        </Alert>
      </PageFrameNotice>
      <PageFrameFooter>
        <ComposerPanel placeholder="Message" />
      </PageFrameFooter>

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
    <AppBar>
      <AppBarIdentity>
        <AppBarTitle>{"Studio MacBook"}</AppBarTitle>
        <AppBarStatus>{<ChatStatus>Offline</ChatStatus>}</AppBarStatus>
      </AppBarIdentity>
      <AppBarActions>{<button>Reconnect</button>}</AppBarActions>
    </AppBar>,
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

test("AppBar parts preserve slots when their elements are supplied by the host", () => {
  const html = web().renderToHtml(
    <AppBar render={(props) => <section {...props} />}>
      <AppBarIdentity>
        <AppBarTitle render={(props) => <h2 {...props} />}>Workspace</AppBarTitle>
      </AppBarIdentity>
      <AppBarActions>
        <button>Open</button>
      </AppBarActions>
    </AppBar>,
  );
  expect(html.startsWith("<section")).toBe(true);
  expect(html).toContain('<h2 data-slot="app-bar-title">Workspace</h2>');
  expect(html).toContain('data-slot="app-bar-actions"');
});
