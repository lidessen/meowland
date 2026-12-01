import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  Icon,
  IconButton,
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
  ResourceCardIcon,
  ResourceCardIdentity,
  ResourceCardStatus,
  ResourceCardTitle,
  Stack,
  Status,
  Inline,
} from "meowtail";

const identity = "WORKSPACEIDENTIFIER".repeat(8);
const title = "Development workspace review and documentation service";
const status = "Waiting for administrator authorization";

export const ContentBoundariesStory = defineStory({
  id: "content-boundaries",
  title: "Content boundaries",
  render: () => {
    const expanded = signal(false);
    return (
      <Stack style="width:min(100%,280px)" data-content-boundaries>
        <Field>
          <FieldLabel>{identity}</FieldLabel>
          <FieldDescription>{identity}</FieldDescription>
          <FieldControl>
            <Input id="boundary-draft" defaultValue="Draft remains editable" />
          </FieldControl>
          <FieldError>{identity}</FieldError>
        </Field>
        <Card data-boundary-card>
          <CardHeader>
            <CardTitle>{title}</CardTitle>
            <CardDescription>Keep the title readable beside multiple actions.</CardDescription>
            <CardAction>
              {(["eye", "folder", "search", "settings", "list-checks"] as const).map(
                (name, index) => (
                  <IconButton aria-label={`Inspect ${index + 1}`}>
                    <Icon name={name} />
                  </IconButton>
                ),
              )}
            </CardAction>
          </CardHeader>
          <CardContent>
            <Card>
              <CardHeader>
                <CardTitle>Nested record</CardTitle>
                <CardAction>
                  <IconButton aria-label="Inspect nested record">
                    <Icon name="eye" />
                  </IconButton>
                </CardAction>
              </CardHeader>
            </Card>
          </CardContent>
        </Card>
        <CardHeader data-boundary-header>
          <CardTitle>{title}</CardTitle>
          <CardDescription>CardHeader also works without a Card ancestor.</CardDescription>
          <CardAction>
            <Button size="small">View details</Button>
            <Button size="small">Edit record</Button>
          </CardAction>
        </CardHeader>
        <ResourceCard>
          <ResourceCardHead>
            <ResourceCardIcon>
              <Icon name="folder" />
            </ResourceCardIcon>
            <ResourceCardCopy>
              <ResourceCardTitle>{title}</ResourceCardTitle>
            </ResourceCardCopy>
            <ResourceCardStatus>
              <Status status="warning" label={status} />
            </ResourceCardStatus>
          </ResourceCardHead>
          <ResourceCardActions>
            <Button size="small">Inspect resource</Button>
            <ResourceCardIdentity>{identity}</ResourceCardIdentity>
          </ResourceCardActions>
        </ResourceCard>
        <ResourceCard>
          <ResourceCardHead>
            <ResourceCardCopy>
              <ResourceCardTitle>Short title</ResourceCardTitle>
            </ResourceCardCopy>
            <ResourceCardStatus>
              <Status status="idle" label={identity} />
            </ResourceCardStatus>
          </ResourceCardHead>
        </ResourceCard>
        <ListGroup>
          <ListRow>
            <ListRowLine>
              <ListRowCopy>
                <ListRowHeading>
                  <ListRowTitle>{title}</ListRowTitle>
                </ListRowHeading>
                <ListRowDescription>
                  {mapSignal(expanded, (value) => (value ? identity : "A short description"))}
                </ListRowDescription>
              </ListRowCopy>
              <ListRowStatus>
                <Status status="warning" label={status} />
              </ListRowStatus>
              <ListRowActions>
                <Inline gap="group">
                  <Button size="small" onClick={() => (expanded.value = !expanded.value)}>
                    Toggle details
                  </Button>
                  <Button size="small">Inspect record</Button>
                </Inline>
              </ListRowActions>
            </ListRowLine>
          </ListRow>
        </ListGroup>
      </Stack>
    );
  },
});
