import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { installMeowtail, meowtailComponents } from "../../../src/registry";
import {
  Button,
  Card,
  CardTitle,
  DetailSection,
  Dialog,
  DialogHeader,
  Page,
  ResourceCard,
  Section,
} from "../../../src/components";
import { standardTheme, uiTokens } from "../../../src/theme";

function web() {
  const runtime = createRuntime();
  installMeowtail({ components: meowtailComponents }, runtime);
  return createWebRenderer(runtime);
}

test("Section renders title, description, actions, content and footer as named parts", () => {
  const html = web().renderToHtml(
    <Section
      title="Notifications"
      description="Choose how the project reaches you."
      actions={
        <Button size="small" variant="quiet">
          Reset
        </Button>
      }
      footer="Saved automatically when you leave the field."
    >
      <p>Email digests are sent once a day.</p>
    </Section>,
  );
  expect(html).toContain('<section data-variant="plain" data-slot="section">');
  for (const part of [
    "section",
    "section-header",
    "section-title",
    "section-description",
    "section-actions",
    "section-content",
    "section-footer",
  ])
    expect(html).toContain(`data-slot="${part}"`);
  expect(html).toContain('<h2 data-slot="section-title">Notifications</h2>');
  expect(html).toContain(
    '<p data-slot="section-description">Choose how the project reaches you.</p>',
  );
  expect(html).toContain('<footer data-slot="section-footer">');
  expect(html.indexOf('data-slot="section-header"')).toBeLessThan(
    html.indexOf('data-slot="section-content"'),
  );
});

test("Section derives its heading level from the surrounding region", () => {
  const standalone = web().renderToHtml(<Section title="Standalone">Body</Section>);
  expect(standalone).toContain('<h2 data-slot="section-title">Standalone</h2>');

  const nested = web().renderToHtml(
    <Page title="Page title">
      <Section title="Direct section">
        <Section title="Nested section">
          <Section title="Third level">Body</Section>
        </Section>
      </Section>
    </Page>,
  );
  expect(nested).toContain('<h2 data-slot="section-title">Direct section</h2>');
  expect(nested).toContain('<h3 data-slot="section-title">Nested section</h3>');
  expect(nested).toContain('<h4 data-slot="section-title">Third level</h4>');
});

test("Section heading depth stops at h6 instead of producing invalid heading tags", () => {
  const html = web().renderToHtml(
    <Page title="Page title">
      <Section title="Two">
        <Section title="Three">
          <Section title="Four">
            <Section title="Five">
              <Section title="Six">
                <Section title="Seven">Body</Section>
              </Section>
            </Section>
          </Section>
        </Section>
      </Section>
    </Page>,
  );
  expect(html).not.toMatch(/<h7/);
  expect(html).toContain('<h6 data-slot="section-title">Six</h6>');
  expect(html).toContain('<h6 data-slot="section-title">Seven</h6>');
});

test("A title-less grouping wrapper passes the heading level through", () => {
  const grouped = web().renderToHtml(
    <Page title="Page title">
      <Section>
        <Section title="Grouped child">Body</Section>
      </Section>
      <Section description="A grouping wrapper whose description is not a heading.">
        <Section title="Described grouped child">Body</Section>
      </Section>
    </Page>,
  );
  // Page h1 is followed by the grouped h2, not a skipped h3.
  expect(grouped).toContain('<h2 data-slot="section-title">Grouped child</h2>');
  expect(grouped).toContain('<h2 data-slot="section-title">Described grouped child</h2>');
  expect(grouped.match(/data-slot="section-title"/g)).toHaveLength(2);
  expect(grouped).not.toMatch(/<h3[\s>]/);

  const doubleGrouped = web().renderToHtml(
    <Page title="Page title">
      <Section>
        <Section>
          <Section title="Deep grouped child">Body</Section>
        </Section>
      </Section>
    </Page>,
  );
  expect(doubleGrouped).toContain('<h2 data-slot="section-title">Deep grouped child</h2>');
  expect(doubleGrouped).not.toMatch(/<h3[\s>]/);

  const standalone = web().renderToHtml(
    <Section>
      <Section title="Standalone grouped child">Body</Section>
    </Section>,
  );
  expect(standalone).toContain('<h2 data-slot="section-title">Standalone grouped child</h2>');
});

test("Section without identity slots is a grouping wrapper with content only", () => {
  const html = web().renderToHtml(
    <Section>
      <p>Only the content.</p>
    </Section>,
  );
  expect(html).toContain('data-slot="section"');
  expect(html).toContain('data-slot="section-content"');
  expect(html).toContain("<p>Only the content.</p>");
  expect(html).not.toContain('data-slot="section-header"');
  expect(html).not.toContain('data-slot="section-title"');
  expect(html).not.toMatch(/<h[1-6][\s>]/);
});

test("the card variant wraps the plain section in the existing Card surface", () => {
  const html = web().renderToHtml(
    <Section title="Notification channels" variant="card" footer="Only one channel can be default.">
      <p>Choose where the project reaches you.</p>
    </Section>,
  );
  expect(html.match(/data-slot="card"/g)).toHaveLength(1);
  expect(html).toContain('data-option-card-variant="surface"');
  expect(html).toContain('data-variant="card"');
  // The Card is the outer surface; the section keeps its own parts inside it.
  expect(html.indexOf('data-slot="card"')).toBeLessThan(html.indexOf('data-slot="section"'));
  expect(html).toContain('data-slot="section-content"');
  expect(html).toContain('data-slot="section-footer"');
});

test("Section can keep its plain variant inside an existing Card without a second surface", () => {
  const html = web().renderToHtml(
    <Card>
      <Section title="Nested region" description="A section inside an existing card surface.">
        <p>Content.</p>
      </Section>
    </Card>,
  );
  expect(html.match(/data-slot="card"/g)).toHaveLength(1);
  expect(html).toContain('<section data-variant="plain" data-slot="section">');
  expect(html).toContain('<h2 data-slot="section-title">Nested region</h2>');
});

test("the standard theme paints every section part with the shared spacing step", () => {
  for (const part of [
    "section",
    "section-header",
    "section-title",
    "section-description",
    "section-actions",
    "section-content",
    "section-footer",
  ])
    expect(standardTheme.cssText).toContain(`data-slot="${part}"`);
  expect(standardTheme.cssText).toContain(uiTokens.space.group.name);
});

test("card titles, detail sections and resource cards take the next level below their region", () => {
  const headingOf = (html: string, text: string) =>
    new RegExp(`<(h[1-6])[^>]*>${text}</h[1-6]>`).exec(html)?.[1];
  const html = web().renderToHtml(
    <Page title="Workspace">
      <Section title="Overview">
        <Card>
          <CardTitle>Usage</CardTitle>
        </Card>
        <DetailSection title="Limits">
          <Section title="Monthly">Body</Section>
        </DetailSection>
        <ResourceCard title="Channel" />
      </Section>
      <Card>
        <CardTitle>Top card</CardTitle>
      </Card>
    </Page>,
  );
  expect(headingOf(html, "Overview")).toBe("h2");
  expect(headingOf(html, "Usage")).toBe("h3");
  expect(headingOf(html, "Limits")).toBe("h3");
  expect(headingOf(html, "Monthly")).toBe("h4");
  expect(headingOf(html, "Channel")).toBe("h3");
  expect(headingOf(html, "Top card")).toBe("h2");
  expect(headingOf(web().renderToHtml(<CardTitle as="h5">Explicit</CardTitle>), "Explicit")).toBe(
    "h5",
  );
});

test("content inside a dialog starts below the dialog's h2 title", () => {
  const html = web().renderToHtml(
    <Dialog>
      <DialogHeader title="Settings" />
      <Section title="Account">Body</Section>
    </Dialog>,
  );
  expect(html).toMatch(/<h2[^>]*>Settings<\/h2>/);
  expect(html).toMatch(/<h3[^>]*>Account<\/h3>/);
});
