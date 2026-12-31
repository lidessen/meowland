import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry";
import {
  Alert,
  Button,
  Page,
  PageEyebrow,
  PageHeader,
  PageHeaderActions,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderHeading,
  PageHeaderLeading,
  PageHeaderTitle,
  PageHeading,
  PageNotice,
  PageToolbar,
  Section,
  SectionContent,
  SectionHeader,
  SectionTitle,
  Toolbar,
} from "../../../src/components";
import { AlertDescription } from "../../../src/components";
import { defineMeowtailTheme, uiTokens } from "../../../src/theme";

const theme = defineMeowtailTheme();
function web() {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime);
}

test("Page arranges the identity block, toolbar, notice and content column", () => {
  const html = web().renderToHtml(
    <Page className="host-page">
      <PageHeading>
        <PageEyebrow>Guide · Composition</PageEyebrow>
        <PageHeader>
          <PageHeaderCopy>
            <PageHeaderHeading>
              <PageHeaderLeading>
                <span data-mark>M</span>
              </PageHeaderLeading>
              <PageHeaderTitle>Build a page from regions</PageHeaderTitle>
            </PageHeaderHeading>
            <PageHeaderDescription>
              Page arranges the identity block and the page content rhythm.
            </PageHeaderDescription>
          </PageHeaderCopy>
          <PageHeaderActions>
            <Button>Copy page link</Button>
          </PageHeaderActions>
        </PageHeader>
      </PageHeading>
      <PageToolbar>
        <Toolbar aria-label="Page tools">
          <Button size="small" variant="quiet">
            Filter
          </Button>
        </Toolbar>
      </PageToolbar>
      <PageNotice>
        <Alert layout="bar">
          <AlertDescription>The draft is read-only while it is checked.</AlertDescription>
        </Alert>
      </PageNotice>
      <Section titled>
        <SectionHeader>
          <SectionTitle>{"Overview"}</SectionTitle>
        </SectionHeader>
        <SectionContent>The page arranges existing parts.</SectionContent>
      </Section>
    </Page>,
  );
  expect(html).toMatch(
    /<div(?=[^>]*class="host-page")(?=[^>]*data-slot="page")(?=[^>]*data-option-page-align="start")[^>]*>/,
  );
  for (const part of [
    "page",
    "page-heading",
    "page-eyebrow",
    "page-toolbar",
    "page-notice",
    "page-content",
  ])
    expect(html).toContain(`data-slot="${part}"`);
  expect(html).toContain('<h1 data-slot="page-header-title">Build a page from regions</h1>');
  expect(html).toContain('data-slot="page-header-description"');
  expect(html).toContain('data-slot="page-header-actions"');
  expect(html).toContain('data-slot="page-header-leading"');
  expect(html).toContain("data-mark");
  expect(html).toContain('data-slot="toolbar"');
  expect(html).toContain('role="status"');
  // The content column holds every region in source order: identity, tools, status, sections.
  expect(html.indexOf('data-slot="page-eyebrow"')).toBeLessThan(
    html.indexOf('data-slot="page-header-title"'),
  );
  expect(html.indexOf('data-slot="page-header-title"')).toBeLessThan(
    html.indexOf('data-slot="page-toolbar"'),
  );
  expect(html.indexOf('data-slot="page-toolbar"')).toBeLessThan(
    html.indexOf('data-slot="page-notice"'),
  );
  expect(html.indexOf('data-slot="page-notice"')).toBeLessThan(html.indexOf('data-slot="section"'));
  expect(html.indexOf('data-slot="page-content"')).toBeLessThan(
    html.indexOf('data-slot="page-heading"'),
  );
});

test("Page's identity region can hold host chrome and needs no PageHeader", () => {
  const html = web().renderToHtml(
    <Page>
      <PageHeading>
        <nav aria-label="Page chrome">Host chrome</nav>
      </PageHeading>
      <PageToolbar>
        <Button size="small">Filter</Button>
      </PageToolbar>
      Content
    </Page>,
  );
  expect(html).toContain('data-slot="page-heading"');
  expect(html).toContain('<nav aria-label="Page chrome">Host chrome</nav>');
  expect(html).toContain('data-slot="page-toolbar"');
  expect(html).not.toContain('data-slot="page-header"');
  expect(html).not.toContain('data-slot="page-eyebrow"');
  expect(html).not.toContain("<h1");
  expect(html).not.toContain("Ignored eyebrow");
  expect(html).not.toContain("Ignored description");
  expect(html).not.toContain("Ignored action");
});

test("Page without a title or header renders no identity block", () => {
  const html = web().renderToHtml(
    <Page>
      <Section titled>
        <SectionHeader>
          <SectionTitle>{"Direct section"}</SectionTitle>
        </SectionHeader>
        <SectionContent>Body</SectionContent>
      </Section>
    </Page>,
  );
  expect(html).toMatch(/^<div[^>]*data-slot="page"/);
  expect(html).not.toContain('data-slot="page-heading"');
  expect(html).not.toContain('data-slot="page-eyebrow"');
  expect(html).not.toContain('data-slot="page-header"');
  expect(html).not.toContain("<h1");
  expect(html).not.toContain("Ignored");
  expect(html).toContain('data-slot="page-content"');
  // The section context does not depend on the identity block.
  expect(html).toContain('<h2 data-slot="section-title">Direct section</h2>');
});

test("Page forwards its width to the existing Container and defaults to content", () => {
  const app = web();
  for (const width of ["narrow", "content", "wide", "full"] as const) {
    const html = app.renderToHtml(
      <Page width={width}>
        <PageHeader>
          <PageHeaderCopy>
            <PageHeaderTitle>Width</PageHeaderTitle>
          </PageHeaderCopy>
        </PageHeader>
      </Page>,
    );
    expect(html).toContain('data-slot="container"');
    expect(html).toContain(`data-option-container-width="${width}"`);
    expect(html).not.toContain(` width="${width}"`);
  }
  const defaultWidth = app.renderToHtml(
    <Page>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Default width</PageHeaderTitle>
        </PageHeaderCopy>
      </PageHeader>
    </Page>,
  );
  expect(defaultWidth).toContain('data-option-container-width="content"');
});

test("Page is a content composition: it renders no frame, viewport or scroll owner", () => {
  const html = web().renderToHtml(
    <Page>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Content only</PageHeaderTitle>
        </PageHeaderCopy>
      </PageHeader>
      Body
    </Page>,
  );
  expect(html).toMatch(/^<div[^>]*data-slot="page"/);
  expect(html).not.toContain('data-slot="page-frame"');
  // The host shell owns the viewport and scrolling; the page region adds neither.
  expect(html).not.toMatch(/page\/root"[^>]*(?:height|overflow|scroll)/);
});

test("Page provides the level-1 section context to its content", () => {
  const html = web().renderToHtml(
    <Page>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Page title</PageHeaderTitle>
        </PageHeaderCopy>
      </PageHeader>
      <Section titled>
        <SectionHeader>
          <SectionTitle>{"Direct section"}</SectionTitle>
        </SectionHeader>
        <SectionContent>
          <Section titled>
            <SectionHeader>
              <SectionTitle>{"Nested section"}</SectionTitle>
            </SectionHeader>
            <SectionContent>Body</SectionContent>
          </Section>
        </SectionContent>
      </Section>
    </Page>,
  );
  expect(html).toContain('<h2 data-slot="section-title">Direct section</h2>');
  expect(html).toContain('<h3 data-slot="section-title">Nested section</h3>');
  expect([...html.matchAll(/<h1[\s>]/g)]).toHaveLength(1);
});

test("the core theme paints every page part with the shared spacing step", () => {
  for (const part of [
    "page",
    "page-heading",
    "page-eyebrow",
    "page-toolbar",
    "page-notice",
    "page-content",
  ])
    expect(theme.cssText).toContain(`data-slot="${part}"`);
  expect(theme.cssText).toContain(uiTokens.space.section.name);
});

test("Page align is a style option that defaults to start", () => {
  const html = web().renderToHtml(<Page>Content</Page>);
  expect(html).toContain('data-option-page-align="start"');
  const centered = web().renderToHtml(<Page align="center">Content</Page>);
  expect(centered).toContain('data-option-page-align="center"');
  expect(centered).not.toContain(' align="center"');
});
