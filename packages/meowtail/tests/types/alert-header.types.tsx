import { h } from "meowjsx";
import {
  Alert,
  AlertIcon,
  AlertTitle,
  AlertDescription,
  AlertActions,
  PageHeader,
  PageHeaderCopy,
  PageHeaderHeading,
  PageHeaderLeading,
  PageHeaderTitle,
  PageHeaderDescription,
  PageHeaderActions,
} from "../../src/components";
const composed = (
  <div>
    <Alert priority="assertive" tone="danger">
      <AlertIcon>!</AlertIcon>
      <AlertTitle>Failed</AlertTitle>
      <AlertDescription>Try again.</AlertDescription>
      <AlertActions>
        <button>Retry</button>
      </AlertActions>
    </Alert>
    <PageHeader>
      <PageHeaderCopy>
        <PageHeaderHeading>
          <PageHeaderLeading>M</PageHeaderLeading>
          <PageHeaderTitle>Page</PageHeaderTitle>
        </PageHeaderHeading>
        <PageHeaderDescription>Purpose</PageHeaderDescription>
      </PageHeaderCopy>
      <PageHeaderActions>
        <button>Save</button>
      </PageHeaderActions>
    </PageHeader>
  </div>
);
void composed;
// @ts-expect-error Alert owns the role through priority.
const oldRole = <Alert role="alert" />;
// @ts-expect-error Alert content is composed as parts.
const oldTitle = <Alert title="Failed" />;
// @ts-expect-error Header title is a part.
const oldHeader = <PageHeader title="Page" />;
void [oldRole, oldTitle, oldHeader];
