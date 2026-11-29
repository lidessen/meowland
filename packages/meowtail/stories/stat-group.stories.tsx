import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Stat, StatGroup, StatusDot, Inline } from "meowtail";

export const StatGroupStory = defineStory({
  id: "stat-group",
  title: "Stat Group · Run summary strip",
  group: "Records and surfaces",
  groupOrder: 60,
  component: "StatGroup",
  variant: "Four compact figures",
  description:
    "Related figures in one outlined strip divided by hairlines. The Stats inside use the compact size; the strip wraps to more rows on a narrow screen.",
  covers: ["hairline cells", "compact Stat", "a state as a value", "wrapping on a phone"],
  render: () => (
    <StatGroup label="Run summary">
      <Stat
        size="compact"
        label="Status"
        value={
          <Inline gap="compact" align="center">
            <StatusDot state="processing" appearance="glyph" />
            Running
          </Inline>
        }
      />
      <Stat size="compact" label="Duration" value="3m 11s" />
      <Stat size="compact" label="Agent" value="claude" detail="cell-claude-1" />
      <Stat size="compact" label="Steps" value="2 of 4" />
    </StatGroup>
  ),
});
