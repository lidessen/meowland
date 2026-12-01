import { h } from "meowjsx";
import {
  Button,
  Page,
  PageEyebrow,
  PageHeaderActions,
  PageHeading,
  PageNotice,
  PageToolbar,
  PageHeader,
  Section,
  SectionContent,
  SectionHeader,
  SectionTitle,
} from "../../src/components";
import {
  PageHeaderCopy,
  PageHeaderTitle,
  PageHeaderHeading,
  PageHeaderLeading,
  PageHeaderDescription,
} from "../../src/components";

const page: JSX.Element = (
  <Page width="wide">
    <PageHeading>
      <PageEyebrow>Guide</PageEyebrow>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderHeading>
            <PageHeaderLeading>
              <span>M</span>
            </PageHeaderLeading>
            <PageHeaderTitle>Build a page from regions</PageHeaderTitle>
          </PageHeaderHeading>
          <PageHeaderDescription>One line of purpose.</PageHeaderDescription>
        </PageHeaderCopy>
        <PageHeaderActions>
          <Button>Copy page link</Button>
        </PageHeaderActions>
      </PageHeader>
    </PageHeading>
    <PageToolbar>
      <Button size="small">Filter</Button>
    </PageToolbar>
    <PageNotice>The draft is read-only.</PageNotice>
    <Section titled>
      <SectionHeader>
        <SectionTitle>{"Overview"}</SectionTitle>
      </SectionHeader>
      <SectionContent>Content.</SectionContent>
    </Section>
  </Page>
);
const escapedHeader: JSX.Element = (
  <Page>
    <PageHeading>
      <nav aria-label="Page chrome">Host chrome</nav>
    </PageHeading>
    Content.
  </Page>
);
const contentOnly: JSX.Element = (
  <Page>
    <p>A content-only page without an identity block.</p>
  </Page>
);
const fullWidth: JSX.Element = (
  <Page width="full">
    <PageHeader>
      <PageHeaderCopy>
        <PageHeaderTitle>Full width column</PageHeaderTitle>
      </PageHeaderCopy>
    </PageHeader>
  </Page>
);
const markedHeader: JSX.Element = (
  <PageHeader>
    <PageHeaderCopy>
      <PageHeaderHeading>
        <PageHeaderLeading>
          <span>M</span>
        </PageHeaderLeading>
        <PageHeaderTitle>{"Library"}</PageHeaderTitle>
      </PageHeaderHeading>
      <PageHeaderDescription>{"Local notes"}</PageHeaderDescription>
    </PageHeaderCopy>
  </PageHeader>
);
void markedHeader;
void page;
void escapedHeader;
void contentOnly;
void fullWidth;

const invalidWidth: JSX.Element = (
  // @ts-expect-error Page widths are the four content columns; "page" belongs to Container.
  <Page width="page">
    <PageHeader>
      <PageHeaderCopy>
        <PageHeaderTitle>Width</PageHeaderTitle>
      </PageHeaderCopy>
    </PageHeader>
  </Page>
);
void invalidWidth;

const removedProp: JSX.Element = (
  // @ts-expect-error Page takes its identity as PageHeader parts, not a title prop.
  <Page title="Removed" />
);
void removedProp;
