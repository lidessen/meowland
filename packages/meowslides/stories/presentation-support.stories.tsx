import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Field,
  FieldControl,
  FieldLabel,
  Grid,
  Input,
  Stack,
} from "meowtail";
import {
  Presentation,
  PresentationLayout,
  Reveal,
  usePresentationActivity,
  type SlideDefinition,
} from "meowslides";

function ActivityStatus({ name }: { name: string }) {
  const activity = usePresentationActivity();
  return (
    <small data-support-activity={name} data-active={mapSignal(activity, String)}>
      Activity: {mapSignal(activity, (value) => (value ? "allowed" : "stopped"))}
    </small>
  );
}

export const PresentationSupportStory = defineStory({
  id: "presentation-support",
  title: "Presentation show and hide · Withdrawable content areas",
  group: "Presentation and media",
  component: "Reveal",
  variant: "Controlled visibility and step composition",
  description:
    "when and at use the same lifecycle; hiding keeps layout and draft, and nested content follows the ancestor activity permission.",
  covers: [
    "controlled visibility",
    "retained geometry",
    "input identity",
    "nested activity",
    "focus fallback",
    "step composition",
  ],
  render: () => {
    const shown = signal(false);
    const nested = signal(true);
    const active = signal(false);
    const draft = signal("");
    let mounts = 0;
    const slides: readonly SlideDefinition[] = [
      {
        id: "support",
        title: "Optional detail",
        steps: 1,
        render: () => (
          <PresentationLayout
            header={<h2>Keep the reading surface steady.</h2>}
            footer={<small>Visibility, navigation and host activity remain separate inputs.</small>}
          >
            <Grid columns={2} align="start" data-support-grid>
              <Stack align="start" gap="section">
                <p>Show supporting detail, edit a draft, then hide and restore the same region.</p>
                <Button
                  data-support-toggle
                  aria-expanded={mapSignal(shown, String)}
                  aria-controls="presentation-support-detail"
                  onClick={() => (shown.value = !shown.value)}
                >
                  Toggle supporting detail
                </Button>
                <Button
                  data-support-nested-toggle
                  aria-pressed={mapSignal(nested, String)}
                  onClick={() => (nested.value = !nested.value)}
                >
                  Toggle nested detail
                </Button>
                <Button
                  data-support-host-toggle
                  aria-pressed={mapSignal(active, String)}
                  onClick={() => (active.value = !active.value)}
                >
                  Toggle host activity
                </Button>
                <Reveal when={true} transition="fade" data-support-initial>
                  <small>Visible on first render, without an entrance replay.</small>
                </Reveal>
                <p data-support-anchor>The neighboring reading column keeps its position.</p>
              </Stack>
              <Reveal
                id="presentation-support-detail"
                when={shown}
                transition={{ effect: "zoom", speed: "slow" }}
                data-support-controlled
              >
                <Card>
                  <CardHeader>
                    <CardTitle>Optional supporting detail</CardTitle>
                    <CardDescription>{"WORKSPACEIDENTIFIER".repeat(8)}</CardDescription>
                  </CardHeader>
                  <CardContent>
                    <Field>
                      <FieldLabel>Supporting draft</FieldLabel>
                      <FieldControl>
                        <Input
                          id="presentation-support-draft"
                          value={draft}
                          onInput={(event: Event) => {
                            draft.value = (event.currentTarget as HTMLInputElement).value;
                          }}
                          ref={(element: HTMLInputElement) => {
                            element.dataset.supportMount = String(++mounts);
                          }}
                        />
                      </FieldControl>
                    </Field>
                    <ActivityStatus name="controlled" />
                    <Reveal when={nested} transition="fade" data-support-nested>
                      <Stack gap="group" align="start">
                        <Button>Nested detail action</Button>
                        <ActivityStatus name="nested" />
                        <Reveal at={0} data-support-step-zero>
                          <small>Step zero still respects the outer condition.</small>
                        </Reveal>
                      </Stack>
                    </Reveal>
                    <Reveal at={1} transition="fade" data-support-step>
                      <p>A step-controlled detail shares the same retained region.</p>
                    </Reveal>
                  </CardContent>
                </Card>
              </Reveal>
            </Grid>
          </PresentationLayout>
        ),
      },
    ];
    return (
      <div style={{ height: "min(820px, 100dvh)", minHeight: 0 }}>
        <Presentation title="Controlled supporting detail" slides={slides} active={active} />
      </div>
    );
  },
});
