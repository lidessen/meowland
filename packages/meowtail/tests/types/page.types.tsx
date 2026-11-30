import { h } from "meowjsx";
import {
  Button,
  Page,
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
  <Page
    title="Build a page from regions"
    description="One line of purpose."
    eyebrow="Guide"
    actions={<Button>Copy page link</Button>}
    leading={<span>M</span>}
    toolbar={<Button size="small">Filter</Button>}
    notice="The draft is read-only."
    width="wide"
  >
    <Section titled>
      <SectionHeader>
        <SectionTitle>{"Overview"}</SectionTitle>
      </SectionHeader>
      <SectionContent>Content.</SectionContent>
    </Section>
  </Page>
);
const escapedHeader: JSX.Element = (
  <Page header={<nav aria-label="Page chrome">Host chrome</nav>}>Content.</Page>
);
const contentOnly: JSX.Element = (
  <Page>
    <p>A content-only page without an identity block.</p>
  </Page>
);
const fullWidth: JSX.Element = <Page title="Full width column" width="full" />;
const markedHeader: JSX.Element = (
  <PageHeader>
    <PageHeaderCopy>
      <PageHeaderHeading>
        <PageHeaderLeading>{<span>M</span>}</PageHeaderLeading>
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

// @ts-expect-error Page widths are the four content columns; "page" belongs to Container.
const invalidWidth: JSX.Element = <Page title="Width" width="page" />;
void invalidWidth;
