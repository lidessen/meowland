import { expect, test } from "bun:test";
import { h, defaultRuntime, createRuntime } from "meowjsx";
import { signal } from "meowjsx/signal";
import { renderToHtml } from "meowjsx/web";
import { mountComponent } from "./mount";
import {
  DetailSection,
  DetailSectionAside,
  DetailSectionBody,
  DetailSectionHeader,
  DetailSectionTitle,
} from "../../../src/components/detail-section";
import { Drawer, DrawerContent } from "../../../src/components/drawer";
import {
  ListGroup,
  ListRow,
  ListRowActions,
  ListRowStatus,
  ListRowTags,
  ListRowCopy,
  ListRowDescription,
  ListRowHeading,
  ListRowLine,
  ListRowPanel,
  ListRowTitle,
} from "../../../src/components/list-group";
import { PageHeader } from "../../../src/components/page-header";
import {
  PageHeaderCopy,
  PageHeaderTitle,
  PageHeaderDescription,
  PageHeaderActions,
  PageHeaderHeading,
  PageHeaderLeading,
} from "../../../src/components/page-header";
import {
  ResourceCard,
  ResourceCardActions,
  ResourceCardCopy,
  ResourceCardHead,
  ResourceCardIdentity,
  ResourceCardStatus,
  ResourceCardTitle,
} from "../../../src/components/resource-card";
import {
  ResourceLink,
  ResourceLinkIcon,
  ResourceLinkTitle,
  ResourceLinkDetail,
  ResourceLinkCopy,
  ResourceLinkTrailing,
} from "../../../src/components/resource-link";
import {
  Timeline,
  TimelineItem,
  TimelineItemMarker,
  TimelineItemContent,
  TimelineItemHead,
  TimelineItemTitle,
  TimelineItemStatus,
  TimelineItemDescription,
  TimelineItemActions,
} from "../../../src/components/timeline";
import { createMeowtail } from "../../../src/registry/factory";

defaultRuntime.use(createMeowtail());

test("detail sections keep a heading, an optional aside and their body", () => {
  const html = renderToHtml(
    <DetailSection>
      <DetailSectionHeader>
        <DetailSectionTitle>Delegated execution</DetailSectionTitle>
        <DetailSectionAside>2 times</DetailSectionAside>
      </DetailSectionHeader>
      <DetailSectionBody>
        <p>Content</p>
      </DetailSectionBody>
    </DetailSection>,
  );
  // Outside any page or section, the heading starts at h2.
  expect(html).toContain("<h2");
  expect(html).toContain("Delegated execution");
  expect(html).toContain("2 times");
  expect(html).toContain("<p>Content</p>");
  expect(
    renderToHtml(
      <DetailSection>
        <DetailSectionHeader>
          <DetailSectionTitle>Goal</DetailSectionTitle>
        </DetailSectionHeader>
        <DetailSectionBody></DetailSectionBody>
      </DetailSection>,
    ),
  ).not.toContain("detail-section-aside");
});

test("timeline items are list entries whose marker carries one state", () => {
  const html = renderToHtml(
    <Timeline>
      <TimelineItem status="running">
        <TimelineItemMarker />
        <TimelineItemContent>
          <TimelineItemHead>
            <TimelineItemTitle>{"Review the record format"}</TimelineItemTitle>
            <TimelineItemStatus>{"In progress"}</TimelineItemStatus>
          </TimelineItemHead>
          <TimelineItemDescription>{"Started at 09:46"}</TimelineItemDescription>
          <TimelineItemActions>
            <button type="button">View outcome</button>
          </TimelineItemActions>
        </TimelineItemContent>
      </TimelineItem>
      <TimelineItem status="returned">
        <TimelineItemMarker />
        <TimelineItemContent>
          <TimelineItemHead>
            <TimelineItemTitle>{"Draft the record body"}</TimelineItemTitle>
            <TimelineItemStatus>{"Returned"}</TimelineItemStatus>
          </TimelineItemHead>
        </TimelineItemContent>
      </TimelineItem>
    </Timeline>,
  );
  expect(html.startsWith("<ol")).toBe(true);
  expect(html.match(/<li/g)?.length).toBe(2);
  expect(html).toContain('data-status="running"');
  expect(html).toContain('data-status="returned"');
  expect(html).toContain("View outcome");
});

test("a resource link is an anchor for a destination and a button for an action", () => {
  expect(
    renderToHtml(
      <ResourceLink render={(part) => <a {...part} href="/records/a" />}>
        <ResourceLinkIcon />
        <ResourceLinkCopy>
          <ResourceLinkTitle>{"Record"}</ResourceLinkTitle>
        </ResourceLinkCopy>
        <ResourceLinkTrailing />
      </ResourceLink>,
    ).startsWith("<a"),
  ).toBe(true);
  const action = renderToHtml(
    <ResourceLink>
      <ResourceLinkIcon />
      <ResourceLinkCopy>
        <ResourceLinkTitle>{"Material"}</ResourceLinkTitle>
        <ResourceLinkDetail>{"Selected material"}</ResourceLinkDetail>
      </ResourceLinkCopy>
      <ResourceLinkTrailing />
    </ResourceLink>,
  );
  expect(action.startsWith("<button")).toBe(true);
  expect(action).toContain('type="button"');
  expect(action).toContain("Selected material");
});

test("page headers name the page and carry page-level actions", () => {
  const html = renderToHtml(
    <PageHeader>
      <PageHeaderCopy>
        <PageHeaderTitle id={"t"}>{"Expanded"}</PageHeaderTitle>
        <PageHeaderDescription>{"Description"}</PageHeaderDescription>
      </PageHeaderCopy>
      <PageHeaderActions>
        <button>Refresh</button>
      </PageHeaderActions>
    </PageHeader>,
  );
  expect(html).toContain('<h1 id="t"');
  expect(html).toContain("Description");
  expect(html).toContain("Refresh");
  expect(html).not.toContain('data-slot="page-header-leading"');
  expect(html).not.toContain('data-slot="page-header-heading"');
});

test("a page header can lead the title with a mark", () => {
  const html = renderToHtml(
    <PageHeader>
      <PageHeaderCopy>
        <PageHeaderHeading>
          <PageHeaderLeading>
            <span data-mark>M</span>
          </PageHeaderLeading>
          <PageHeaderTitle>{"Library"}</PageHeaderTitle>
        </PageHeaderHeading>
        <PageHeaderDescription>{"Local notes"}</PageHeaderDescription>
      </PageHeaderCopy>
    </PageHeader>,
  );
  expect(html).toContain('data-slot="page-header-leading"');
  expect(html).toContain('data-slot="page-header-heading"');
  expect(html).toContain("data-mark");
  expect(html.indexOf('data-slot="page-header-leading"')).toBeLessThan(
    html.indexOf('data-slot="page-header-title"'),
  );
  expect(html.indexOf('data-slot="page-header-title"')).toBeLessThan(
    html.indexOf('data-slot="page-header-description"'),
  );
});

test("list rows open their editor only when expanded", () => {
  const closed = renderToHtml(
    <ListGroup>
      <ListRow>
        <ListRowLine>
          <ListRowCopy>
            <ListRowHeading>
              <ListRowTitle>{"Codex"}</ListRowTitle>
            </ListRowHeading>
            <ListRowDescription>{"model-a"}</ListRowDescription>
          </ListRowCopy>
        </ListRowLine>
        <ListRowPanel>
          <p>Editor</p>
        </ListRowPanel>
      </ListRow>
    </ListGroup>,
  );
  expect(closed).toContain('role="list"');
  expect(closed).toContain('role="listitem"');
  expect(closed).toContain('hidden data-slot="list-row-panel"');
  const open = renderToHtml(
    <ListRow expanded>
      <ListRowLine>
        <ListRowCopy>
          <ListRowHeading>
            <ListRowTitle>{"Codex"}</ListRowTitle>
          </ListRowHeading>
        </ListRowCopy>
      </ListRowLine>
      <ListRowPanel>
        <p>Editor</p>
      </ListRowPanel>
    </ListRow>,
  );
  expect(open).toContain("Editor");
  expect(open).toContain('data-open=""');
});

test("list rows follow expanded signals and preserve their panel", async () => {
  const expanded = signal(false);
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const view = mountComponent(
    <ListRow expanded={expanded}>
      <ListRowLine>
        <ListRowCopy>
          <ListRowHeading>
            <ListRowTitle>{"Codex"}</ListRowTitle>
          </ListRowHeading>
        </ListRowCopy>
      </ListRowLine>
      <ListRowPanel>
        <input value="Draft" />
      </ListRowPanel>
    </ListRow>,
    runtime,
  );
  try {
    const row = view.host.querySelector('[role="listitem"]')!;
    const panel = view.host.querySelector<HTMLElement>('[data-slot="list-row-panel"]')!;
    const input = panel.querySelector("input")!;
    expect(row.hasAttribute("data-closed")).toBe(true);
    expect(panel.hidden).toBe(true);
    input.value = "Edited";
    expanded.value = true;
    await Promise.resolve();
    expect(row.hasAttribute("data-open")).toBe(true);
    expect(panel.hidden).toBe(false);
    expect(panel.querySelector("input")).toBe(input);
    expect(input.value).toBe("Edited");
    expanded.value = false;
    await Promise.resolve();
    expect(row.hasAttribute("data-closed")).toBe(true);
    expect(panel.hidden).toBe(true);
  } finally {
    view.unmount();
  }
});

test("resource cards mark a muted capability and keep identity separate", () => {
  const html = renderToHtml(
    <ResourceCard variant="muted">
      <ResourceCardHead>
        <ResourceCardCopy>
          <ResourceCardTitle>Kimi Provider</ResourceCardTitle>
        </ResourceCardCopy>
        <ResourceCardStatus>Disabled</ResourceCardStatus>
      </ResourceCardHead>
      <ResourceCardActions>
        <ResourceCardIdentity>cell:kimi@1</ResourceCardIdentity>
      </ResourceCardActions>
    </ResourceCard>,
  );
  expect(html.startsWith("<article")).toBe(true);
  expect(html).toContain('data-option-resource-card-variant="muted"');
  expect(html).toContain("cell:kimi@1");
});

test("a drawer is a labelled native dialog around its panel", () => {
  const html = renderToHtml(
    <Drawer open={false} onOpenChange={() => {}}>
      <DrawerContent keepMounted aria-label="Main navigation">
        <nav>Navigation</nav>
      </DrawerContent>
    </Drawer>,
  );
  expect(html).toContain("<dialog");
  expect(html).toContain('aria-label="Main navigation"');
  expect(html).not.toContain(" open");
  expect(html).toContain("Navigation");
});

test("timeline parts can render host elements while retaining status and marker", () => {
  const html = renderToHtml(
    <Timeline>
      <TimelineItem status="waiting" render={(props) => <li {...props} data-host="yes" />}>
        <TimelineItemMarker />
        <TimelineItemContent>
          <TimelineItemHead>
            <TimelineItemTitle render={(props) => <b {...props} />}>Review</TimelineItemTitle>
            <TimelineItemStatus>Waiting for input</TimelineItemStatus>
          </TimelineItemHead>
        </TimelineItemContent>
      </TimelineItem>
    </Timeline>,
  );
  expect(html).toContain('data-host="yes"');
  expect(html).toContain('data-slot="timeline-item-title"');
  expect(html).toContain('data-status="waiting"');
  expect(html).toContain('data-slot="status-dot"');
  expect(html).toContain("Waiting for input");
});

test("list row parts forward render bindings and retain their expanded state", () => {
  const html = renderToHtml(
    <ListGroup render={(props) => <ul {...props} />}>
      <ListRow expanded render={(props) => <li {...props} />}>
        <ListRowLine render={(props) => <div {...props} />}>
          <ListRowCopy render={(props) => <div {...props} />}>
            <ListRowHeading render={(props) => <div {...props} />}>
              <ListRowTitle render={(props) => <b {...props} />}>Title</ListRowTitle>
              <ListRowTags render={(props) => <span {...props} />}>Tag</ListRowTags>
            </ListRowHeading>
            <ListRowDescription render={(props) => <p {...props} />}>
              Description
            </ListRowDescription>
          </ListRowCopy>
          <ListRowStatus render={(props) => <span {...props} />}>Ready</ListRowStatus>
          <ListRowActions render={(props) => <nav {...props} />}>Actions</ListRowActions>
        </ListRowLine>
        <ListRowPanel render={(props) => <section {...props} />}>Panel</ListRowPanel>
      </ListRow>
    </ListGroup>,
  );
  for (const part of [
    "list-group",
    "list-row",
    "list-row-line",
    "list-row-copy",
    "list-row-heading",
    "list-row-title",
    "list-row-tags",
    "list-row-description",
    "list-row-status",
    "list-row-actions",
    "list-row-panel",
  ]) {
    expect(html).toContain(`data-slot="${part}"`);
  }
  expect(html).toContain('role="list"');
  expect(html).toContain('role="listitem"');
  expect(html).toContain('<section data-slot="list-row-panel">Panel</section>');
});
