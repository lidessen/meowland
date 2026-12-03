import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry";
import {
  Button,
  Card,
  CardTitle,
  DetailSection,
  DetailSectionBody,
  DetailSectionHeader,
  DetailSectionTitle,
  Dialog,
  DialogHeader,
  DialogHeaderTitle,
  DialogHeaderIdentity,
  Page,
  PageHeader,
  PageHeaderCopy,
  PageHeaderTitle,
  ResourceCard,
  ResourceCardCopy,
  ResourceCardHead,
  ResourceCardTitle,
  Section,
  SectionActions,
  SectionContent,
  SectionDescription,
  SectionFooter,
  SectionHeader,
  SectionTitle,
} from "../../../src/components";
import { defineMeowtailTheme, uiTokens } from "../../../src/theme";

const theme = defineMeowtailTheme();
function web() {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime);
}

test("Section renders title, description, actions, content and footer as named parts", () => {
  const html = web().renderToHtml(
    <Section titled>
      <SectionHeader>
        <SectionTitle>{"Notifications"}</SectionTitle>
        <SectionDescription>{"Choose how the project reaches you."}</SectionDescription>
        <SectionActions>
          <Button size="small" variant="quiet">
            Reset
          </Button>
        </SectionActions>
      </SectionHeader>
      <SectionContent>
        <p>Email digests are sent once a day.</p>
      </SectionContent>
      <SectionFooter>{"Saved automatically when you leave the field."}</SectionFooter>
    </Section>,
  );
  expect(html).toContain('<section data-slot="section" data-option-section-variant="plain">');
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
  const standalone = web().renderToHtml(
    <Section titled>
      <SectionHeader>
        <SectionTitle>{"Standalone"}</SectionTitle>
      </SectionHeader>
      <SectionContent>Body</SectionContent>
    </Section>,
  );
  expect(standalone).toContain('<h2 data-slot="section-title">Standalone</h2>');

  const nested = web().renderToHtml(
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
            <SectionContent>
              <Section titled>
                <SectionHeader>
                  <SectionTitle>{"Third level"}</SectionTitle>
                </SectionHeader>
                <SectionContent>Body</SectionContent>
              </Section>
            </SectionContent>
          </Section>
        </SectionContent>
      </Section>
    </Page>,
  );
  expect(nested).toContain('<h2 data-slot="section-title">Direct section</h2>');
  expect(nested).toContain('<h3 data-slot="section-title">Nested section</h3>');
  expect(nested).toContain('<h4 data-slot="section-title">Third level</h4>');
});

test("Section heading depth stops at h6 instead of producing invalid heading tags", () => {
  const html = web().renderToHtml(
    <Page>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Page title</PageHeaderTitle>
        </PageHeaderCopy>
      </PageHeader>
      <Section titled>
        <SectionHeader>
          <SectionTitle>{"Two"}</SectionTitle>
        </SectionHeader>
        <SectionContent>
          <Section titled>
            <SectionHeader>
              <SectionTitle>{"Three"}</SectionTitle>
            </SectionHeader>
            <SectionContent>
              <Section titled>
                <SectionHeader>
                  <SectionTitle>{"Four"}</SectionTitle>
                </SectionHeader>
                <SectionContent>
                  <Section titled>
                    <SectionHeader>
                      <SectionTitle>{"Five"}</SectionTitle>
                    </SectionHeader>
                    <SectionContent>
                      <Section titled>
                        <SectionHeader>
                          <SectionTitle>{"Six"}</SectionTitle>
                        </SectionHeader>
                        <SectionContent>
                          <Section titled>
                            <SectionHeader>
                              <SectionTitle>{"Seven"}</SectionTitle>
                            </SectionHeader>
                            <SectionContent>Body</SectionContent>
                          </Section>
                        </SectionContent>
                      </Section>
                    </SectionContent>
                  </Section>
                </SectionContent>
              </Section>
            </SectionContent>
          </Section>
        </SectionContent>
      </Section>
    </Page>,
  );
  expect(html).not.toMatch(/<h7/);
  expect(html).toContain('<h6 data-slot="section-title">Six</h6>');
  expect(html).toContain('<h6 data-slot="section-title">Seven</h6>');
});

test("A title-less grouping wrapper passes the heading level through", () => {
  const grouped = web().renderToHtml(
    <Page>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Page title</PageHeaderTitle>
        </PageHeaderCopy>
      </PageHeader>
      <Section>
        <SectionContent>
          <Section titled>
            <SectionHeader>
              <SectionTitle>{"Grouped child"}</SectionTitle>
            </SectionHeader>
            <SectionContent>Body</SectionContent>
          </Section>
        </SectionContent>
      </Section>
      <Section>
        <SectionHeader>
          <SectionDescription>
            {"A grouping wrapper whose description is not a heading."}
          </SectionDescription>
        </SectionHeader>
        <SectionContent>
          <Section titled>
            <SectionHeader>
              <SectionTitle>{"Described grouped child"}</SectionTitle>
            </SectionHeader>
            <SectionContent>Body</SectionContent>
          </Section>
        </SectionContent>
      </Section>
    </Page>,
  );
  // Page h1 is followed by the grouped h2, not a skipped h3.
  expect(grouped).toContain('<h2 data-slot="section-title">Grouped child</h2>');
  expect(grouped).toContain('<h2 data-slot="section-title">Described grouped child</h2>');
  expect(grouped.match(/data-slot="section-title"/g)).toHaveLength(2);
  expect(grouped).not.toMatch(/<h3[\s>]/);

  const doubleGrouped = web().renderToHtml(
    <Page>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Page title</PageHeaderTitle>
        </PageHeaderCopy>
      </PageHeader>
      <Section>
        <SectionContent>
          <Section>
            <SectionContent>
              <Section titled>
                <SectionHeader>
                  <SectionTitle>{"Deep grouped child"}</SectionTitle>
                </SectionHeader>
                <SectionContent>Body</SectionContent>
              </Section>
            </SectionContent>
          </Section>
        </SectionContent>
      </Section>
    </Page>,
  );
  expect(doubleGrouped).toContain('<h2 data-slot="section-title">Deep grouped child</h2>');
  expect(doubleGrouped).not.toMatch(/<h3[\s>]/);

  const standalone = web().renderToHtml(
    <Section>
      <SectionContent>
        <Section titled>
          <SectionHeader>
            <SectionTitle>{"Standalone grouped child"}</SectionTitle>
          </SectionHeader>
          <SectionContent>Body</SectionContent>
        </Section>
      </SectionContent>
    </Section>,
  );
  expect(standalone).toContain('<h2 data-slot="section-title">Standalone grouped child</h2>');
});

test("Section without identity slots is a grouping wrapper with content only", () => {
  const html = web().renderToHtml(
    <Section>
      <SectionContent>
        <p>Only the content.</p>
      </SectionContent>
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
    <Section titled variant="card">
      <SectionHeader>
        <SectionTitle>{"Notification channels"}</SectionTitle>
      </SectionHeader>
      <SectionContent>
        <p>Choose where the project reaches you.</p>
      </SectionContent>
      <SectionFooter>{"Only one channel can be default."}</SectionFooter>
    </Section>,
  );
  expect(html.match(/data-slot="card"/g)).toHaveLength(1);
  expect(html).toContain('data-option-card-variant="surface"');
  expect(html).toContain('data-option-section-variant="card"');
  // The Card is the outer surface; the section keeps its own parts inside it.
  expect(html.indexOf('data-slot="card"')).toBeLessThan(html.indexOf('data-slot="section"'));
  expect(html).toContain('data-slot="section-content"');
  expect(html).toContain('data-slot="section-footer"');
});

test("Section can keep its plain variant inside an existing Card without a second surface", () => {
  const html = web().renderToHtml(
    <Card>
      <Section titled>
        <SectionHeader>
          <SectionTitle>{"Nested region"}</SectionTitle>
          <SectionDescription>{"A section inside an existing card surface."}</SectionDescription>
        </SectionHeader>
        <SectionContent>
          <p>Content.</p>
        </SectionContent>
      </Section>
    </Card>,
  );
  expect(html.match(/data-slot="card"/g)).toHaveLength(1);
  expect(html).toContain('<section data-slot="section" data-option-section-variant="plain">');
  expect(html).toContain('<h2 data-slot="section-title">Nested region</h2>');
});

test("the core theme paints every section part with the shared spacing step", () => {
  for (const part of [
    "section",
    "section-header",
    "section-title",
    "section-description",
    "section-actions",
    "section-content",
    "section-footer",
  ])
    expect(theme.cssText).toContain(`data-slot="${part}"`);
  expect(theme.cssText).toContain(uiTokens.space.group.name);
});

test("card titles, detail sections and resource cards take the next level below their region", () => {
  const headingOf = (html: string, text: string) =>
    new RegExp(`<(h[1-6])[^>]*>${text}</h[1-6]>`).exec(html)?.[1];
  const html = web().renderToHtml(
    <Page>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Workspace</PageHeaderTitle>
        </PageHeaderCopy>
      </PageHeader>
      <Section titled>
        <SectionHeader>
          <SectionTitle>{"Overview"}</SectionTitle>
        </SectionHeader>
        <SectionContent>
          <Card>
            <CardTitle>Usage</CardTitle>
          </Card>
          <DetailSection>
            <DetailSectionHeader>
              <DetailSectionTitle>Limits</DetailSectionTitle>
            </DetailSectionHeader>
            <DetailSectionBody>
              <Section titled>
                <SectionHeader>
                  <SectionTitle>{"Monthly"}</SectionTitle>
                </SectionHeader>
                <SectionContent>Body</SectionContent>
              </Section>
            </DetailSectionBody>
          </DetailSection>
          <ResourceCard>
            <ResourceCardHead>
              <ResourceCardCopy>
                <ResourceCardTitle>Channel</ResourceCardTitle>
              </ResourceCardCopy>
            </ResourceCardHead>
          </ResourceCard>
        </SectionContent>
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
  expect(
    headingOf(
      web().renderToHtml(<CardTitle render={(part) => <h5 {...part} />}>Explicit</CardTitle>),
      "Explicit",
    ),
  ).toBe("h5");
});

test("content inside a dialog starts below the dialog's h2 title", () => {
  const html = web().renderToHtml(
    <Dialog>
      <DialogHeader>
        <DialogHeaderIdentity>
          <DialogHeaderTitle>{"Settings"}</DialogHeaderTitle>
        </DialogHeaderIdentity>
      </DialogHeader>
      <Section titled>
        <SectionHeader>
          <SectionTitle>{"Account"}</SectionTitle>
        </SectionHeader>
        <SectionContent>Body</SectionContent>
      </Section>
    </Dialog>,
  );
  expect(html).toMatch(/<h2[^>]*>Settings<\/h2>/);
  expect(html).toMatch(/<h3[^>]*>Account<\/h3>/);
});

test("each Section part forwards its bindings and children through render", () => {
  const html = web().renderToHtml(
    <Section titled render={(props) => <article {...props} />}>
      <SectionHeader render={(props) => <div {...props} />}>
        <SectionTitle render={(props) => <h2 {...props} />}>Title</SectionTitle>
        <SectionDescription render={(props) => <span {...props} />}>Description</SectionDescription>
        <SectionActions render={(props) => <nav {...props} />}>Actions</SectionActions>
      </SectionHeader>
      <SectionContent render={(props) => <main {...props} />}>Content</SectionContent>
      <SectionFooter render={(props) => <aside {...props} />}>Footer</SectionFooter>
    </Section>,
  );
  expect(html).toContain('<article data-slot="section" data-option-section-variant="plain">');
  expect(html).toContain('<div data-slot="section-header">');
  expect(html).toContain('<h2 data-slot="section-title">Title</h2>');
  expect(html).toContain('<span data-slot="section-description">Description</span>');
  expect(html).toContain('<nav data-slot="section-actions">Actions</nav>');
  expect(html).toContain('<main data-slot="section-content">Content</main>');
  expect(html).toContain('<aside data-slot="section-footer">Footer</aside>');
});

test("SectionTitle requires a titled parent even through an author wrapper", () => {
  function AuthorHeading() {
    return <SectionTitle>Heading</SectionTitle>;
  }
  expect(() =>
    web().renderToHtml(
      <Section>
        <AuthorHeading />
      </Section>,
    ),
  ).toThrow("SectionTitle requires a titled Section");
  const html = web().renderToHtml(
    <Page>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Page</PageHeaderTitle>
        </PageHeaderCopy>
      </PageHeader>
      <Section>
        <Section titled>
          <AuthorHeading />
          <SectionContent>
            <Section titled>
              <SectionTitle>Nested</SectionTitle>
            </Section>
          </SectionContent>
        </Section>
      </Section>
    </Page>,
  );
  expect(html).toContain('<h2 data-slot="section-title">Heading</h2>');
  expect(html).toContain('<h3 data-slot="section-title">Nested</h3>');
});
