import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Stat, StatLabel, StatValue, StatDetail, StatGroup, StatusDot, Inline } from "meowtail";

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
    <StatGroup aria-label="Run summary">
      <Stat size="compact">
        <StatLabel>{"Status"}</StatLabel>
        <StatValue>
          {
            <Inline gap="group" align="center">
              <StatusDot status="running" variant="glyph" />
              Running
            </Inline>
          }
        </StatValue>
      </Stat>
      <Stat size="compact">
        <StatLabel>{"Duration"}</StatLabel>
        <StatValue>{"3m 11s"}</StatValue>
      </Stat>
      <Stat size="compact">
        <StatLabel>{"Agent"}</StatLabel>
        <StatValue>{"claude"}</StatValue>
        <StatDetail>{"cell-claude-1"}</StatDetail>
      </Stat>
      <Stat size="compact">
        <StatLabel>{"Steps"}</StatLabel>
        <StatValue>{"2 of 4"}</StatValue>
      </Stat>
    </StatGroup>
  ),
});
