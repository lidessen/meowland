import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Badge, Inline, Tag } from "meowtail";
import { SchemePair } from "./scheme-pair";

export const TagStory = defineStory({
  id: "tag-facts",
  title: "Tag · Facts and paths",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "Tag",
  variant: "Neutral, accent and warning",
  description:
    "Tags label categories and facts next to content. Accent marks the current item, and the mono variant sets file paths, model IDs and versions in a monospace font.",
  covers: [
    "Tag tone neutral/accent/warning",
    "variant default/mono",
    "long path",
    "light and dark",
  ],
  render() {
    return (
      <SchemePair>
        {() => (
          <div style={{ display: "grid", gap: "16px" }}>
            <Inline gap="group" align="center">
              <Tag>Neutral tag</Tag>
              <Tag>2 completion conditions</Tag>
              <Tag tone="accent">Default</Tag>
              <Tag tone="warning">Needs attention</Tag>
            </Inline>
            <Inline gap="group" align="center">
              <Tag variant="mono">docs/records/x.md</Tag>
              <Tag variant="mono">deepseek-v4.1-flash</Tag>
              <Tag variant="mono">v0.1.0</Tag>
            </Inline>
            <div style={{ maxWidth: "260px" }}>
              <Tag variant="mono">
                docs/records/2026-10-09-ui-systematic-design/reference/original.png
              </Tag>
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
