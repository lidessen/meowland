import { h } from "meowjsx";
import {
  Button,
  Page,
  PageHeader,
  PageHeaderCopy,
  PageHeaderTitle,
  Section,
  SectionActions,
  SectionContent,
  SectionDescription,
  SectionFooter,
  SectionHeader,
  SectionTitle,
} from "../../src/components";

const plain: JSX.Element = (
  <Section titled>
    <SectionHeader>
      <SectionTitle>{"Notifications"}</SectionTitle>
      <SectionDescription>{"Choose how the project reaches you."}</SectionDescription>
      <SectionActions>
        <Button size="small">Reset</Button>
      </SectionActions>
    </SectionHeader>
    <SectionContent>
      <p>Email digests are sent once a day.</p>
    </SectionContent>
    <SectionFooter>{"Saved automatically."}</SectionFooter>
  </Section>
);
const card: JSX.Element = (
  <Section titled variant="card">
    <SectionHeader>
      <SectionTitle>{"Card section"}</SectionTitle>
    </SectionHeader>
    <SectionContent></SectionContent>
  </Section>
);
const grouping: JSX.Element = (
  <Section>
    <SectionContent>
      <p>A grouping wrapper without its own heading.</p>
    </SectionContent>
  </Section>
);
const nested: JSX.Element = (
  <Page>
    <PageHeader>
      <PageHeaderCopy>
        <PageHeaderTitle>Page title</PageHeaderTitle>
      </PageHeaderCopy>
    </PageHeader>
    <Section titled>
      <SectionHeader>
        <SectionTitle>{"Outer section"}</SectionTitle>
      </SectionHeader>
      <SectionContent>
        <Section titled>
          <SectionHeader>
            <SectionTitle>{"Inner section"}</SectionTitle>
          </SectionHeader>
          <SectionContent>Content.</SectionContent>
        </Section>
      </SectionContent>
    </Section>
  </Page>
);
void plain;
void card;
void grouping;
void nested;

// @ts-expect-error Section variants are the two supported presentations.
const invalidVariant: JSX.Element = <Section variant="surface" />;
void invalidVariant;
