import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Alert,
  Badge,
  Button,
  Container,
  ItemGroup,
  Item,
  ItemContent,
  ItemDescription,
  ItemHeading,
  ItemLine,
  ItemStatus,
  ItemTitle,
  Page,
  PageEyebrow,
  PageFrame,
  PageHeader,
  PageHeaderActions,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  PageHeading,
  PageNotice,
  PageToolbar,
  Section,
  SectionActions,
  SectionContent,
  SectionDescription,
  SectionFooter,
  SectionHeader,
  SectionTitle,
  Toolbar,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { AlertDescription, AlertActions } from "meowtail";

export const PageStory = defineStory({
  id: "page",
  title: "Page · Documentation page with sections",
  group: "Pages and layout",
  groupOrder: 10,
  component: "Page",
  variant: "Content page composition",
  description:
    "One content page inside a host region: identity, page tools, a status row and the section rhythm. The outer Container stands in for the host shell's page area; Page itself owns no viewport and no scrolling.",
  covers: [
    "page header",
    "eyebrow",
    "description",
    "page actions",
    "toolbar",
    "notice",
    "section rhythm",
    "card section",
    "nested section",
  ],
  render: () => (
    <Container width="page">
      <Page>
        <PageHeading>
          <PageEyebrow>Guide · Composition</PageEyebrow>
          <PageHeader>
            <PageHeaderCopy>
              <PageHeaderTitle>Build a page from regions</PageHeaderTitle>
              <PageHeaderDescription>
                Page arranges the page identity, optional tools and the content rhythm; Section
                names one part of that content and keeps its heading level.
              </PageHeaderDescription>
            </PageHeaderCopy>
            <PageHeaderActions>
              {[
                <Button variant="outline">Copy page link</Button>,
                <Button variant="quiet">Edit this page</Button>,
              ]}
            </PageHeaderActions>
          </PageHeader>
        </PageHeading>
        <PageToolbar>
          <Toolbar aria-label="Page tools">
            <Button variant="quiet" size="small">
              <Icon name="list-checks" />
              Filters
            </Button>
            <Button variant="quiet" size="small">
              <Icon name="list" />
              Outline
            </Button>
          </Toolbar>
        </PageToolbar>
        <PageNotice>
          <Alert layout="bar" tone="info">
            <AlertDescription>
              This guide is generated from the authoring templates; only the local controls run
              here.
            </AlertDescription>
            <AlertActions>
              {
                <Button variant="quiet" size="small">
                  View source
                </Button>
              }
            </AlertActions>
          </Alert>
        </PageNotice>
        <Section titled>
          <SectionHeader>
            <SectionTitle>{"Overview"}</SectionTitle>
            <SectionDescription>{"What the two compositions own."}</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <p>
              The page owns the identity block and the spacing between its sections; each section
              owns one titled region. Both arrangements compose primitives that already exist, so
              the page keeps one visual language instead of starting another one.
            </p>
          </SectionContent>
        </Section>

        <Section titled>
          <SectionHeader>
            <SectionTitle>{"Compose the identity"}</SectionTitle>
            <SectionDescription>
              {"Eyebrow, title, description and actions form one block."}
            </SectionDescription>
            <SectionActions>
              <Button variant="quiet" size="small">
                Open example
              </Button>
            </SectionActions>
          </SectionHeader>
          <SectionContent>
            <p>
              PageHeader renders the h1 and its supporting copy. The eyebrow names the area the page
              belongs to, and the actions act on the page rather than on one section.
            </p>
            <ItemGroup>
              <Item>
                <ItemLine>
                  <ItemContent>
                    <ItemHeading>
                      <ItemTitle>{"Eyebrow"}</ItemTitle>
                    </ItemHeading>
                    <ItemDescription>
                      {"A small label for the area the page belongs to."}
                    </ItemDescription>
                  </ItemContent>
                  <ItemStatus>{"Optional"}</ItemStatus>
                </ItemLine>
              </Item>
              <Item>
                <ItemLine>
                  <ItemContent>
                    <ItemHeading>
                      <ItemTitle>{"Actions"}</ItemTitle>
                    </ItemHeading>
                    <ItemDescription>
                      {"Controls that act on the whole page, aligned with the title."}
                    </ItemDescription>
                  </ItemContent>
                </ItemLine>
              </Item>
              <Item>
                <ItemLine>
                  <ItemContent>
                    <ItemHeading>
                      <ItemTitle>{"Notice"}</ItemTitle>
                    </ItemHeading>
                    <ItemDescription>
                      {"A status row between the identity and the content."}
                    </ItemDescription>
                  </ItemContent>
                  <ItemStatus>{[<Badge tone="accent">Current</Badge>]}</ItemStatus>
                </ItemLine>
              </Item>
            </ItemGroup>
          </SectionContent>
        </Section>

        <Section titled variant="card">
          <SectionHeader>
            <SectionTitle>{"Keep one section rhythm"}</SectionTitle>
            <SectionDescription>{"Sections stack at the page's spacing step."}</SectionDescription>
            <SectionActions>
              <Button variant="quiet" size="small">
                Reset
              </Button>
            </SectionActions>
          </SectionHeader>
          <SectionContent>
            <p>
              The card variant wraps the same section in the existing Card surface, so a card
              section and a plain section stay one visual language.
            </p>
            <Section titled>
              <SectionHeader>
                <SectionTitle>{"Nested section"}</SectionTitle>
              </SectionHeader>
              <SectionContent>
                <p>
                  A section inside a page renders h2; a section nested in another section renders
                  h3. The heading level comes from the surrounding region rather than from the
                  caller.
                </p>
              </SectionContent>
            </Section>
          </SectionContent>
          <SectionFooter>{"A nested section steps down one heading level."}</SectionFooter>
        </Section>

        <Section titled>
          <SectionHeader>
            <SectionTitle>{"Escapes stay available"}</SectionTitle>
            <SectionDescription>{"Custom chrome replaces identity only."}</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <p>
              A host that already renders its own header passes the header slot: the toolbar, notice
              and content stay, and the identity block is replaced rather than duplicated. Genuinely
              custom regions can still drop to PageFrame, Card or a layout primitive.
            </p>
          </SectionContent>
        </Section>
      </Page>
    </Container>
  ),
});

const longPageCopy = {
  eyebrow: "Guide · Authoring composition and host integration",
  title: "Keep a page readable when the title, description and action row are all long",
  description:
    "A long page identity stays inside the content column, the page tools wrap to their own row, and a long notice does not push the sections out of the reading order.",
  actionA: "Copy the permanent link to this page",
  actionB: "Open the source for this page",
  notice:
    "This page is rendered from fixed example content, so the notice can carry its longest status line without moving the content column.",
  overviewTitle: "The content column remains the reading column at every width",
  overviewDescription:
    "Width is chosen by the host shell: the page forwards narrow, content, wide or full to the existing Container and never insets the content a second time.",
  sectionTitle: "Sections stay readable when their headings are sentences rather than labels",
  sectionDescription:
    "The heading row keeps the description under the title and lets the action group wrap below it, so no control covers text on a narrow window.",
  paragraph:
    "A page is a region inside an application shell, not a shell of its own. The host owns the rail, the window bar and the scroll position; the page owns the identity, the tools, the status row and the rhythm between sections. Keeping that split means a page can be dropped into a documentation reader, a settings column or a standalone window without a second layout.",
};

export const PageLongContentStory = defineStory({
  id: "page-long-content",
  title: "Page · Long identity, tools and notice",
  group: "Pages and layout",
  groupOrder: 10,
  component: "Page",
  variant: "Long content and narrow window",
  description:
    "The same public page composition under content pressure: long eyebrow, title, description, actions and notice, then long section copy. No business request is simulated.",
  covers: ["long title", "long description", "action row", "toolbar", "notice", "narrow window"],
  render: () => (
    <Container width="page">
      <Page>
        <PageHeading>
          <PageEyebrow>{longPageCopy.eyebrow}</PageEyebrow>
          <PageHeader>
            <PageHeaderCopy>
              <PageHeaderTitle>{longPageCopy.title}</PageHeaderTitle>
              <PageHeaderDescription>{longPageCopy.description}</PageHeaderDescription>
            </PageHeaderCopy>
            <PageHeaderActions>
              {[
                <Button variant="outline">{longPageCopy.actionA}</Button>,
                <Button variant="quiet">{longPageCopy.actionB}</Button>,
              ]}
            </PageHeaderActions>
          </PageHeader>
        </PageHeading>
        <PageToolbar>
          <Toolbar aria-label="Page view tools">
            <Button variant="quiet" size="small">
              <Icon name="list" />
              Reading width: content
            </Button>
            <Button variant="quiet" size="small">
              <Icon name="settings" />
              Appearance: follow system
            </Button>
          </Toolbar>
        </PageToolbar>
        <PageNotice>
          <Alert layout="bar" tone="warning">
            <AlertDescription>{longPageCopy.notice}</AlertDescription>
            <AlertActions>
              {
                <Button variant="quiet" size="small">
                  Review the change
                </Button>
              }
            </AlertActions>
          </Alert>
        </PageNotice>
        <Section titled>
          <SectionHeader>
            <SectionTitle>{longPageCopy.overviewTitle}</SectionTitle>
            <SectionDescription>{longPageCopy.overviewDescription}</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <p>{longPageCopy.paragraph}</p>
          </SectionContent>
        </Section>
        <Section titled>
          <SectionHeader>
            <SectionTitle>{longPageCopy.sectionTitle}</SectionTitle>
            <SectionDescription>{longPageCopy.sectionDescription}</SectionDescription>
            <SectionActions>
              {[
                <Button variant="quiet" size="small">
                  Previous
                </Button>,
                <Button variant="quiet" size="small">
                  Next
                </Button>,
              ]}
            </SectionActions>
          </SectionHeader>
          <SectionContent>
            <p>{longPageCopy.paragraph}</p>
            <p>
              Long words such as
              {` ${"authoring-composition-with-regions".repeat(2)} `}
              wrap instead of forcing the content column wider than the host allows.
            </p>
          </SectionContent>
          <SectionFooter>
            {"The footer keeps a supporting note in a smaller line after the content."}
          </SectionFooter>
        </Section>
      </Page>
    </Container>
  ),
});

const focusedFrame = {
  height: "min(360px, var(--workshop-story-height))",
  border: "1px solid var(--ui-line-edge)",
  borderRadius: "var(--ui-radius-card)",
  overflow: "hidden",
};

export const PageFocusedStory = defineStory({
  id: "page-focused",
  title: "Page · Focused page centered in its space",
  group: "Pages and layout",
  groupOrder: 10,
  component: "Page",
  variant: "align center",
  description:
    "A page with one focused task centers its column on the block axis of the frame it sits in. A column taller than the frame starts at the top and scrolls with the frame instead of being clipped.",
  covers: ["align center", "focused task", "tall content stays reachable"],
  render: () => (
    <div style={{ display: "grid", gap: "var(--ui-space-section)" }}>
      <div style={focusedFrame}>
        <PageFrame variant="page" scrollOwner="layout">
          <Page align="center" width="narrow">
            <Section titled>
              <SectionHeader>
                <SectionTitle>Nothing here yet</SectionTitle>
                <SectionDescription>
                  Create a project to start tracking work with your team.
                </SectionDescription>
              </SectionHeader>
              <SectionActions>
                <Button variant="solid">Create project</Button>
              </SectionActions>
            </Section>
          </Page>
        </PageFrame>
      </div>
      <div style={focusedFrame}>
        <PageFrame variant="page" scrollOwner="layout">
          <Page align="center" width="narrow">
            <Section titled>
              <SectionHeader>
                <SectionTitle>A column taller than the frame</SectionTitle>
              </SectionHeader>
              <SectionContent>
                {Array.from({ length: 14 }, (_, index) => (
                  <p>Line {index + 1} stays reachable by scrolling the frame.</p>
                ))}
              </SectionContent>
            </Section>
          </Page>
        </PageFrame>
      </div>
    </div>
  ),
});
