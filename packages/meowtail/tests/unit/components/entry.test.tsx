import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import {
  Entry,
  EntryTitle,
  EntryEyebrow,
  EntryLink,
  EntryDescription,
  EntryList,
  Page,
  PageHeader,
  PageHeaderCopy,
  PageHeaderTitle,
  Section,
  SectionContent,
  SectionHeader,
  SectionTitle,
} from "../../../src/components";
import { createMeowtail } from "../../../src/registry";

function html(node: Parameters<ReturnType<typeof createWebRenderer>["renderToHtml"]>[0]) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime).renderToHtml(node);
}

test("an entry is a list item in an EntryList and an article on its own", () => {
  const listed = html(
    <EntryList>
      <Entry>
        <EntryTitle>{"First"}</EntryTitle>
      </Entry>
      <Entry>
        <EntryTitle>{"Second"}</EntryTitle>
      </Entry>
    </EntryList>,
  );
  expect(listed).toMatch(/^<ul[^>]*data-slot="entry-list"/);
  expect(listed.match(/<li[^>]*data-slot="entry"/g)).toHaveLength(2);
  expect(listed).not.toContain("<article");

  const alone = html(
    <Entry>
      <EntryTitle>{"Lead"}</EntryTitle>
    </Entry>,
  );
  expect(alone).toMatch(/^<article[^>]*data-slot="entry"/);
});

test("an entry heading follows the surrounding region and links only when given href", () => {
  const page = html(
    <Page>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Notes</PageHeaderTitle>
        </PageHeaderCopy>
      </PageHeader>
      <Entry>
        <EntryEyebrow>{"Oct 26"}</EntryEyebrow>
        <EntryTitle>
          <EntryLink render={(part) => <a {...part} href="/lead" />}>{"Lead"}</EntryLink>
        </EntryTitle>
        <EntryDescription>{"Why it matters."}</EntryDescription>
      </Entry>
      <Section titled>
        <SectionHeader>
          <SectionTitle>{"Archive"}</SectionTitle>
        </SectionHeader>
        <SectionContent>
          <EntryList>
            <Entry>
              <EntryTitle>{"Older"}</EntryTitle>
            </Entry>
          </EntryList>
        </SectionContent>
      </Section>
    </Page>,
  );
  expect(page).toMatch(
    /<h2(?=[^>]*data-slot="entry-title")[^>]*><a(?=[^>]*href="\/lead")(?=[^>]*data-slot="entry-link")[^>]*>Lead<\/a><\/h2>/,
  );
  expect(page).toMatch(/<h3[^>]*entry-title[^>]*>Older<\/h3>/);
  expect(page).toContain("Oct 26");
  expect(page).toContain("Why it matters.");
  expect(page).not.toMatch(/entry-link[^>]*>Older/);
  // Empty slots render nothing.
  expect(
    html(
      <Entry>
        <EntryTitle>{"Bare"}</EntryTitle>
      </Entry>,
    ),
  ).not.toContain("entry-description");
});
