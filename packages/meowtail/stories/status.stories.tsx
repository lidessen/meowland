import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  Field,
  FieldControl,
  FieldLabel,
  Inline,
  Input,
  ListGroup,
  ListRow,
  ListRowActions,
  ListRowCopy,
  ListRowDescription,
  ListRowHeading,
  ListRowLine,
  ListRowStatus,
  ListRowTitle,
  ResourceCard,
  ResourceCardActions,
  ResourceCardCopy,
  ResourceCardHead,
  ResourceCardStatus,
  ResourceCardSubtitle,
  ResourceCardTitle,
  Stack,
  Status,
} from "meowtail";
import { SchemePair } from "./scheme-pair";

export const StatusStory = defineStory({
  id: "status",
  title: "Status · Text, indicator, and page slots",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "Status",
  covers: [
    "required visible label",
    "ListRow status",
    "ResourceCard status",
    "long label",
    "light and dark",
  ],
  render: () => (
    <SchemePair>
      {(scheme) => (
        <Stack gap="panel">
          <Inline gap="section">
            <Status status="running" label="In progress" />
            <Status status="returned" label="Run returned" />
            <Status status="waiting" label="Waiting for answer" />
            <Status status="error" label="Connection failed" />
            <Status status="unknown" label="Status unconfirmed" />
          </Inline>
          <ListGroup>
            <ListRow>
              <ListRowLine>
                <ListRowCopy>
                  <ListRowHeading>
                    <ListRowTitle>{"Model source"}</ListRowTitle>
                  </ListRowHeading>
                  <ListRowDescription>{"Choose an executable model connection"}</ListRowDescription>
                </ListRowCopy>
                <ListRowStatus>
                  <Status status="success" label="In use" />
                </ListRowStatus>
                <ListRowActions>
                  <Button size="small" variant="quiet">
                    Configure
                  </Button>
                </ListRowActions>
              </ListRowLine>
            </ListRow>
            <ListRow>
              <ListRowLine>
                <ListRowCopy>
                  <ListRowHeading>
                    <ListRowTitle>{"Local service"}</ListRowTitle>
                  </ListRowHeading>
                </ListRowCopy>
                <ListRowStatus>
                  <Status status="unknown" label="No version yet" />
                </ListRowStatus>
              </ListRowLine>
            </ListRow>
          </ListGroup>
          <ResourceCard>
            <ResourceCardHead>
              <ResourceCardCopy>
                <ResourceCardTitle>Message extensions</ResourceCardTitle>
                <ResourceCardSubtitle>Channel</ResourceCardSubtitle>
              </ResourceCardCopy>
              <ResourceCardStatus>
                <Status status="success" label="Enabled" />
              </ResourceCardStatus>
            </ResourceCardHead>
            <ResourceCardActions>
              <Button size="small">View settings</Button>
            </ResourceCardActions>
          </ResourceCard>
          <Status
            status="error"
            label="Connection failed for development-workspace-with-a-long-identifier; retry after checking its configuration."
          />
          <Field>
            <FieldLabel>Connection name</FieldLabel>
            <FieldControl>
              <Input id={`status-connection-${scheme}`} defaultValue="Development workspace" />
            </FieldControl>
          </Field>
        </Stack>
      )}
    </SchemePair>
  ),
});
