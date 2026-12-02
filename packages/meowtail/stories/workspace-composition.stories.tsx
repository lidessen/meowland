import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Card,
  CardContent,
  Container,
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  Icon,
  Inline,
  Input,
  ListGroup,
  ListRow,
  ListRowCopy,
  ListRowDescription,
  ListRowHeading,
  ListRowLine,
  ListRowStatus,
  ListRowTitle,
  PageFrame,
  PageHeader,
  Popover,
  PopoverTrigger,
  PopoverContent,
  Stack,
  Toolbar,
  Status,
  PageFrameHeader,
} from "meowtail";
import { PageHeaderCopy, PageHeaderTitle, PageHeaderDescription } from "meowtail";

export const WorkspaceCompositionStory = defineStory({
  id: "workspace-composition",
  title: "Workspace Composition · Fixed header, form and dynamic body",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Shared layout and control composition",
  description:
    "One focused content page: keep the draft, inspect the checks, and finish with one action; a short narrow window still returns to the page header and never clips an overlay.",
  covers: [
    "fixed header",
    "layout scroll owner",
    "single content column",
    "dynamic checks",
    "form draft",
    "popover",
  ],
  render: () => {
    const expanded = signal(false);
    const draft = signal("");
    const feedback = signal("The local draft has not been checked yet.");
    return (
      <div
        style={{ height: "min(640px, var(--workshop-story-height))" }}
        data-workspace-composition
      >
        <PageFrame variant="page" scrollOwner="layout">
          <PageFrameHeader>
            <Container width="content">
              <PageHeader>
                <PageHeaderCopy>
                  <PageHeaderTitle>{"Check the draft"}</PageHeaderTitle>
                  <PageHeaderDescription>
                    {"Keep the current input, inspect the checks, and finish with one action."}
                  </PageHeaderDescription>
                </PageHeaderCopy>
              </PageHeader>
            </Container>
          </PageFrameHeader>

          <Container width="content">
            <Stack gap="panel">
              <Card>
                <CardContent>
                  <Field>
                    <FieldLabel>Composition draft</FieldLabel>
                    <FieldDescription>
                      The same input node stays mounted when the window or grid changes.
                    </FieldDescription>
                    <FieldControl>
                      <Input
                        id="workspace-composition-draft"
                        value={draft}
                        placeholder="Write the current composition draft"
                        onInput={(event: Event) => {
                          draft.value = (event.currentTarget as HTMLInputElement).value;
                        }}
                      />
                    </FieldControl>
                  </Field>
                </CardContent>
              </Card>

              <Stack gap="group" data-workspace-composition-content>
                <Inline justify="between" align="center">
                  <strong>Checks</strong>
                  <Toolbar aria-label="Check controls">
                    <Popover id="workspace-review-options">
                      <PopoverTrigger
                        render={(bindings) => (
                          <Button
                            variant="quiet"
                            size="icon"
                            {...bindings}
                            aria-label="Check options"
                          >
                            <Icon name="settings" />
                          </Button>
                        )}
                      />
                      <PopoverContent keepMounted>
                        <Stack gap="group" align="start">
                          <span>Keep checking the current draft after the window changes.</span>
                          <Button
                            size="small"
                            onClick={() => {
                              feedback.value = "Checked the current local draft.";
                            }}
                          >
                            Check current draft
                          </Button>
                        </Stack>
                      </PopoverContent>
                    </Popover>
                    <Button
                      variant="quiet"
                      size="small"
                      onClick={() => {
                        expanded.value = !expanded.value;
                      }}
                    >
                      <Icon name="list-checks" />
                      {mapSignal(expanded, (value) =>
                        value ? "Collapse checks" : "Expand checks",
                      )}
                    </Button>
                  </Toolbar>
                </Inline>
                <ListGroup>
                  {mapSignal(expanded, (value) =>
                    Array.from({ length: value ? 28 : 10 }, (_, index) => (
                      <ListRow>
                        <ListRowLine>
                          <ListRowCopy>
                            <ListRowHeading>
                              <ListRowTitle>{`Check ${index + 1}`}</ListRowTitle>
                            </ListRowHeading>
                            <ListRowDescription>
                              {
                                "Dynamic content grows in the natural text flow; the body keeps scrolling while the page header stays put."
                              }
                            </ListRowDescription>
                          </ListRowCopy>
                          <ListRowStatus>
                            <Status status="success">Ready</Status>
                          </ListRowStatus>
                        </ListRowLine>
                      </ListRow>
                    )),
                  )}
                </ListGroup>
              </Stack>

              <Inline render={(part) => <footer {...part} />}>
                <Button
                  onClick={() => {
                    feedback.value = "Checked the current local draft.";
                  }}
                >
                  Check the draft at the end
                </Button>
                <span role="status">{feedback}</span>
              </Inline>
            </Stack>
          </Container>
        </PageFrame>
      </div>
    );
  },
});
