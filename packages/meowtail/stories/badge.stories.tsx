import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Badge, Inline } from "meowtail";
import { SchemePair } from "./scheme-pair";

export const BadgeFactsStory = defineStory({
  id: "tag-facts",
  title: "Badge · Facts and paths",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "Badge",
  variant: "Neutral, accent and warning",
  description:
    "Badges label categories and facts next to content. Accent marks the current item, and the mono variant sets file paths, model IDs and versions in a monospace font.",
  covers: ["Badge tone neutral/accent/warning", "variant soft/mono", "long path", "light and dark"],
  render() {
    return (
      <SchemePair>
        {() => (
          <div style={{ display: "grid", gap: "16px" }}>
            <Inline gap="group" align="center">
              <Badge>Neutral label</Badge>
              <Badge>2 completion conditions</Badge>
              <Badge tone="accent">Default</Badge>
              <Badge tone="warning">Needs attention</Badge>
            </Inline>
            <Inline gap="group" align="center">
              <Badge variant="mono">docs/records/x.md</Badge>
              <Badge variant="mono">deepseek-v4.1-flash</Badge>
              <Badge variant="mono">v0.1.0</Badge>
            </Inline>
            <div style={{ maxWidth: "260px" }}>
              <Badge variant="mono">
                docs/records/2026-10-09-ui-systematic-design/reference/original.png
              </Badge>
            </div>
          </div>
        )}
      </SchemePair>
    );
  },
});

export const BadgeStory = defineStory({
  id: "badge-counts",
  title: "Badge · Count treatments",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "Badge",
  description: "Count badges keep the same tone across filled, soft, outlined and plain surfaces.",
  render() {
    return (
      <SchemePair>
        {() => (
          <div style={{ display: "grid", gap: "12px" }}>
            {(["soft", "outline", "solid", "quiet"] as const).map((variant) => (
              <Inline gap="group" aria-label={variant}>
                {(["neutral", "accent", "success", "warning", "danger"] as const).map(
                  (tone, index) => (
                    <Badge size="small" variant={variant} tone={tone}>
                      {index + 1}
                    </Badge>
                  ),
                )}
              </Inline>
            ))}
          </div>
        )}
      </SchemePair>
    );
  },
});
