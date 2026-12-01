import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Alert,
  AlertActions,
  AlertDescription,
  AlertIcon,
  AlertTitle,
  Button,
  Form,
  FormActions,
  Page,
  PageHeader,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  Section,
  SectionContent,
  SectionHeader,
  SectionTitle,
} from "meowtail";
export const AlertHeaderContract = defineStory({
  id: "alert-header-v2-contract",
  title: "Alert and page header composition",
  render: () => {
    const error = signal<string | undefined>(undefined);
    return (
      <Page>
        <PageHeader>
          <PageHeaderCopy>
            <PageHeaderTitle>Review workspace</PageHeaderTitle>
            <PageHeaderDescription>One page title and nested sections.</PageHeaderDescription>
          </PageHeaderCopy>
        </PageHeader>
        <Section titled>
          <SectionHeader>
            <SectionTitle>Review details</SectionTitle>
          </SectionHeader>
          <SectionContent>
            <Section titled>
              <SectionHeader>
                <SectionTitle>Nested section</SectionTitle>
              </SectionHeader>
              <SectionContent>
                <Alert layout="bar" tone="warning" data-test="icon-alert">
                  <AlertIcon>!</AlertIcon>
                  <AlertDescription>A custom icon replaces the default marker.</AlertDescription>
                  <AlertActions>
                    <Button size="small">Review</Button>
                  </AlertActions>
                </Alert>
                <Alert layout="bar" data-test="dot-alert">
                  <AlertDescription>Default marker.</AlertDescription>
                </Alert>
                <Alert layout="bar" marker="none" data-test="plain-alert">
                  <AlertDescription>No marker.</AlertDescription>
                </Alert>
                <Button
                  onClick={() => {
                    error.value = "Could not save the review.";
                  }}
                >
                  Report failure
                </Button>
                <Form error={error} onSubmit={() => {}}>
                  <label>
                    Note <input name="note" />
                  </label>
                  <FormActions />
                </Form>
                <Alert tone="danger" priority="assertive">
                  <AlertTitle>Action required</AlertTitle>
                  <AlertDescription>The host reported a failure.</AlertDescription>
                </Alert>
              </SectionContent>
            </Section>
          </SectionContent>
        </Section>
      </Page>
    );
  },
});
