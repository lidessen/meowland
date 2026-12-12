import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  Grid,
  Inline,
  PageFrame,
  PageHeader,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  Stack,
  Text,
  Textarea,
  createTextareaController,
} from "meowtail";

const initialParagraphs = [
  {
    title: "Overview",
    text: "With Atlas 2.4, teams can now collect release updates in one place so everyone can find the latest work without switching between different tools.",
  },
  {
    title: "Saved views",
    text: "You can now save filters and sort order in order to return to the records that are very important to your team.",
  },
  {
    title: "Availability",
    text: "Atlas 2.4 is available to workspace administrators. Share this update with your team when you are ready to roll it out.",
  },
] as const;

/** A deterministic local example of an agent's suggested wording. */
function proposeRewrite(text: string): string {
  return text
    .trim()
    .replace(/\s+/g, " ")
    .replace(
      /\bAtlas 2\.4 is available to workspace administrators\./g,
      "Workspace administrators can use Atlas 2.4.",
    )
    .replace(/\bteams can now collect\b/gi, "teams collect")
    .replace(/\b([Yy])ou can now\b/g, "$1ou can")
    .replace(/\bin one place\b/gi, "together")
    .replace(/\bin order to\b/gi, "to")
    .replace(/\bvery important\b/gi, "important")
    .replace(/\bwithout switching between different tools\b/gi, "without switching tools");
}

type Proposal = { index: number; source: string; text: string };

/** An editable document and local agent suggestion, with a guard against stale changes. */
export function Docs03() {
  const paragraphs = initialParagraphs.map((paragraph) => signal<string>(paragraph.text));
  const controllers = initialParagraphs.map(() => createTextareaController());
  const selected = signal(0);
  const proposal = signal<Proposal | undefined>(undefined);
  const notice = signal("");
  const current = derived(() => paragraphs[selected.value]!.value);
  const stale = derived(() => {
    const draft = proposal.value;
    return draft !== undefined && paragraphs[draft.index]!.value !== draft.source;
  });
  const propose = (index: number) => {
    const source = paragraphs[index]!.value;
    if (!source.trim()) return;
    selected.value = index;
    const text = proposeRewrite(source);
    if (text === source) {
      proposal.value = undefined;
      notice.value = "No further wording changes suggested.";
      return;
    }
    proposal.value = { index, source, text };
    notice.value = "Suggestion ready for review.";
  };
  const restoreFocus = (index: number) => {
    controllers[index]!.focus();
  };
  const accept = () => {
    const draft = proposal.value;
    if (!draft || paragraphs[draft.index]!.value !== draft.source) return;
    paragraphs[draft.index]!.value = draft.text;
    proposal.value = undefined;
    notice.value = "Suggestion applied to the document.";
    restoreFocus(draft.index);
  };
  const decline = () => {
    const draft = proposal.value;
    if (!draft) return;
    proposal.value = undefined;
    notice.value = "Suggestion dismissed.";
    restoreFocus(draft.index);
  };
  return (
    <PageFrame scrollOwner="layout">
      <Container width="wide">
        <Stack gap="section">
          <Inline gap="group">
            <Badge>Atlas</Badge>
            <Text variant="caption">Workspace / Release planning</Text>
          </Inline>
          <PageHeader>
            <PageHeaderCopy>
              <PageHeaderTitle>Atlas 2.4 release notes</PageHeaderTitle>
              <PageHeaderDescription>
                Draft the announcement and review wording alongside your document.
              </PageHeaderDescription>
            </PageHeaderCopy>
          </PageHeader>
          <Grid minColumnWidth="wide" gap="section" align="start">
            <Card>
              <CardHeader>
                <CardTitle>Release announcement</CardTitle>
                <CardDescription>Select a paragraph to review with the assistant.</CardDescription>
              </CardHeader>
              <CardContent>
                <Stack gap="section">
                  {initialParagraphs.map((paragraph, index) => (
                    <Stack gap="group">
                      <Inline gap="group" justify="between" align="center">
                        <Text variant="label">{paragraph.title}</Text>
                        <Button
                          size="small"
                          variant={derived(() => (selected.value === index ? "soft" : "quiet"))}
                          aria-pressed={derived(() => String(selected.value === index))}
                          onClick={() => {
                            if (selected.value !== index) {
                              proposal.value = undefined;
                              notice.value = "";
                              selected.value = index;
                            }
                          }}
                        >
                          {derived(() =>
                            selected.value === index ? "Selected as context" : "Select as context",
                          )}
                        </Button>
                      </Inline>
                      <Textarea
                        aria-label={`${paragraph.title} paragraph`}
                        rows={3}
                        value={paragraphs[index]}
                        controller={controllers[index]}
                        onValueChange={(value) => {
                          paragraphs[index]!.value = value;
                        }}
                      />
                    </Stack>
                  ))}
                </Stack>
              </CardContent>
            </Card>
            <Card>
              <CardHeader>
                <CardTitle>Writing assistant</CardTitle>
                <CardDescription>
                  Compare a shorter version with your original paragraph.
                </CardDescription>
              </CardHeader>
              <CardContent>
                <Stack gap="section">
                  <Stack gap="group">
                    <Inline align="center" gap="group">
                      <Text variant="label">Selected context</Text>
                      <Badge>{derived(() => initialParagraphs[selected.value]!.title)}</Badge>
                    </Inline>
                    <Text>{current}</Text>
                  </Stack>
                  <Button
                    size="small"
                    variant="outline"
                    disabled={derived(() => !current.value.trim())}
                    onClick={() => {
                      propose(selected.value);
                    }}
                  >
                    Suggest a rewrite
                  </Button>
                  <div hidden={derived(() => proposal.value === undefined)}>
                    <Stack gap="group">
                      <Inline gap="group">
                        <Text variant="label">Suggested wording</Text>
                        <Text variant="caption">
                          {derived(() =>
                            proposal.value ? initialParagraphs[proposal.value.index]!.title : "",
                          )}
                        </Text>
                      </Inline>
                      <Text>{derived(() => proposal.value?.text ?? "")}</Text>
                      <div hidden={derived(() => !stale.value)}>
                        <Text role="alert">
                          The source changed. Generate a new suggestion before applying it.
                        </Text>
                      </div>
                      <Inline gap="group" wrap>
                        <Button
                          size="small"
                          disabled={derived(() => stale.value || proposal.value === undefined)}
                          onClick={accept}
                        >
                          Accept
                        </Button>
                        <Button size="small" variant="outline" onClick={decline}>
                          Decline
                        </Button>
                        <span hidden={derived(() => !stale.value)}>
                          <Button
                            size="small"
                            variant="quiet"
                            disabled={derived(() => !current.value.trim())}
                            onClick={() => {
                              const draft = proposal.value;
                              if (draft) propose(draft.index);
                            }}
                          >
                            Re-propose
                          </Button>
                        </span>
                      </Inline>
                    </Stack>
                  </div>
                  <Text variant="caption" aria-live="polite">
                    {notice}
                  </Text>
                </Stack>
              </CardContent>
            </Card>
          </Grid>
        </Stack>
      </Container>
    </PageFrame>
  );
}
