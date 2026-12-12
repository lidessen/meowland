import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Badge,
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
  Grid,
  Item,
  ItemContent,
  ItemGroup,
  ItemLine,
  ItemTitle,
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

type Proposal = { source: string; text: string };

/** Keep edits and pending suggestions with the paragraph when the reader switches context. */
export function Docs03() {
  const paragraphs = initialParagraphs.map(({ title, text }) => ({
    title,
    text: signal<string>(text),
    proposal: signal<Proposal | undefined>(undefined),
    notice: signal(""),
  }));
  const selected = signal(paragraphs[0]!);
  const editor = createTextareaController();
  const current = derived(() => selected.value.text.value);
  const proposal = derived(() => selected.value.proposal.value);
  const stale = derived(
    () => proposal.value !== undefined && current.value !== proposal.value.source,
  );
  const propose = () => {
    const source = current.value;
    if (!source.trim()) return;
    const text = proposeRewrite(source);
    selected.value.proposal.value = text === source ? undefined : { source, text };
    selected.value.notice.value = text === source ? "No further wording changes suggested." : "";
  };
  function resolve(accept: boolean) {
    const paragraph = selected.value;
    const draft = paragraph.proposal.value;
    if (!draft || (accept && stale.value)) return;
    paragraph.proposal.value = undefined;
    if (accept) paragraph.text.value = draft.text;
    paragraph.notice.value = accept ? "Suggestion applied." : "Suggestion dismissed.";
    editor.focus();
  }
  return (
    <PageFrame scrollOwner="layout">
      <Container width="wide">
        <Stack gap="section">
          <PageHeader>
            <PageHeaderCopy>
              <PageHeaderTitle>Atlas 2.4 release notes</PageHeaderTitle>
              <PageHeaderDescription>
                Select a paragraph to edit it or review a shorter version.
              </PageHeaderDescription>
            </PageHeaderCopy>
          </PageHeader>
          <Grid minColumnWidth="wide" gap="section" align="start">
            <ItemGroup variant="inset" role="group" aria-label="Release announcement">
              {paragraphs.map((paragraph) => (
                <Item
                  role="button"
                  selected={derived(() => selected.value === paragraph)}
                  render={(props, state) => (
                    <button
                      {...props}
                      type="button"
                      aria-label={`Edit ${paragraph.title}`}
                      aria-description={paragraph.text}
                      aria-pressed={derived(() => String(state.selected.value))}
                      onClick={() => {
                        selected.value = paragraph;
                        editor.focus();
                      }}
                    />
                  )}
                >
                  <ItemLine render={(props) => <span {...props} />}>
                    <ItemContent>
                      <ItemTitle>{paragraph.title}</ItemTitle>
                      <span>{derived(() => paragraph.text.value || "Empty paragraph")}</span>
                    </ItemContent>
                  </ItemLine>
                </Item>
              ))}
            </ItemGroup>
            <Card>
              <CardHeader>
                <Inline gap="group" align="center" justify="between">
                  <CardTitle>Writing assistant</CardTitle>
                  <Badge>{derived(() => selected.value.title)}</Badge>
                </Inline>
              </CardHeader>
              <CardContent>
                <Stack gap="section">
                  <Textarea
                    aria-label={derived(() => `${selected.value.title} paragraph`)}
                    rows={5}
                    value={current}
                    controller={editor}
                    onValueChange={(value) => {
                      selected.value.text.value = value;
                      selected.value.notice.value = "";
                    }}
                  />
                  <div hidden={derived(() => !!proposal.value)}>
                    <Button
                      size="small"
                      variant="outline"
                      disabled={derived(() => !current.value.trim())}
                      onClick={propose}
                    >
                      Suggest a rewrite
                    </Button>
                  </div>
                  <div hidden={derived(() => !proposal.value)}>
                    <Stack gap="group">
                      <Text variant="label">Suggested wording</Text>
                      <Text>{derived(() => proposal.value?.text ?? "")}</Text>
                      <div hidden={derived(() => !stale.value)}>
                        <Text role="alert">
                          The source changed. Generate a new suggestion before applying it.
                        </Text>
                      </div>
                      <Inline gap="group" wrap>
                        <Button
                          size="small"
                          disabled={derived(() => stale.value || !proposal.value)}
                          onClick={() => resolve(true)}
                        >
                          Accept
                        </Button>
                        <Button size="small" variant="outline" onClick={() => resolve(false)}>
                          Decline
                        </Button>
                        <Button
                          size="small"
                          variant="quiet"
                          hidden={derived(() => !stale.value)}
                          disabled={derived(() => !current.value.trim())}
                          onClick={propose}
                        >
                          Re-propose
                        </Button>
                      </Inline>
                    </Stack>
                  </div>
                  <Text
                    variant="caption"
                    aria-live="polite"
                    hidden={derived(() => !selected.value.notice.value)}
                  >
                    {derived(() => selected.value.notice.value)}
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
