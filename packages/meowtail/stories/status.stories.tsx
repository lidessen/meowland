import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  Field,
  FieldControl,
  FieldLabel,
  Inline,
  Input,
  ItemGroup,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemHeading,
  ItemLine,
  ItemStatus,
  ItemTitle,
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
    "Item status",
    "ResourceCard status",
    "long label",
    "light and dark",
  ],
  render: () => (
    <SchemePair>
      {(scheme) => (
        <Stack gap="panel">
          <Inline gap="section">
            <Status status="running">In progress</Status>
            <Status status="returned">Run returned</Status>
            <Status status="waiting">Waiting for answer</Status>
            <Status status="error">Connection failed</Status>
            <Status status="unknown">Status unconfirmed</Status>
          </Inline>
          <ItemGroup>
            <Item>
              <ItemLine>
                <ItemContent>
                  <ItemHeading>
                    <ItemTitle>{"Model source"}</ItemTitle>
                  </ItemHeading>
                  <ItemDescription>{"Choose an executable model connection"}</ItemDescription>
                </ItemContent>
                <ItemStatus>
                  <Status status="success">In use</Status>
                </ItemStatus>
                <ItemActions>
                  <Button size="small" variant="quiet">
                    Configure
                  </Button>
                </ItemActions>
              </ItemLine>
            </Item>
            <Item>
              <ItemLine>
                <ItemContent>
                  <ItemHeading>
                    <ItemTitle>{"Local service"}</ItemTitle>
                  </ItemHeading>
                </ItemContent>
                <ItemStatus>
                  <Status status="unknown">No version yet</Status>
                </ItemStatus>
              </ItemLine>
            </Item>
          </ItemGroup>
          <ResourceCard>
            <ResourceCardHead>
              <ResourceCardCopy>
                <ResourceCardTitle>Message extensions</ResourceCardTitle>
                <ResourceCardSubtitle>Channel</ResourceCardSubtitle>
              </ResourceCardCopy>
              <ResourceCardStatus>
                <Status status="success">Enabled</Status>
              </ResourceCardStatus>
            </ResourceCardHead>
            <ResourceCardActions>
              <Button size="small">View settings</Button>
            </ResourceCardActions>
          </ResourceCard>
          <Status status="error">
            Connection failed for development-workspace-with-a-long-identifier; retry after checking
            its configuration.
          </Status>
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
