import { h } from "meowjsx/runtime";
import { defineStory } from "meowbook";
import {
  Card,
  Grid,
  Item,
  ItemTitle,
  ItemDescription,
  ItemContent,
  ItemTrailing,
  ItemGroup,
  Stack,
  Stat,
  StatLabel,
  StatValue,
  StatDetail,
  Status,
} from "meowtail";
import { Measure, Specimen, Specimens } from "./specimen";

export const StatStory = defineStory({
  id: "stat-summary",
  title: "Stat · Summary figures",
  group: "Records and surfaces",
  groupOrder: 60,
  component: "Stat",
  variant: "Figures, unknown values and linked records",
  description:
    "A summary strip of figures above the records they count. The figure is the largest text and stays uncolored; state goes in a Status, and an unreadable value says unknown.",
  render: () => (
    <Measure>
      <Specimens>
        <Specimen label="Summary strip" note="Each card links to the records it counts.">
          <Grid minColumnWidth="compact">
            <Card>
              <Stat render={(part) => <a {...part} href="#runs" />}>
                <StatLabel>{"Active runs"}</StatLabel>
                <StatValue>{"2"}</StatValue>
                <StatDetail>{"1 waiting on review"}</StatDetail>
              </Stat>
            </Card>
            <Card>
              <Stat render={(part) => <a {...part} href="#tasks" />}>
                <StatLabel>{"Open tasks"}</StatLabel>
                <StatValue>{"14"}</StatValue>
                <StatDetail>{"Across 3 projects"}</StatDetail>
              </Stat>
            </Card>
            <Card>
              <Stat>
                <StatLabel>{"Daemon"}</StatLabel>
                <StatValue>{"3h 12m"}</StatValue>
                <StatDetail>
                  <Status status="success">Running</Status>
                </StatDetail>
              </Stat>
            </Card>
            <Card>
              <Stat>
                <StatLabel>{"Goals needing attention"}</StatLabel>
                <StatValue>{"unknown"}</StatValue>
                <StatDetail>{"Board unavailable"}</StatDetail>
              </Stat>
            </Card>
          </Grid>
        </Specimen>
        <Specimen
          label="Linked rows"
          note="Item with href is a link; the selected row is the current page."
        >
          <ItemGroup>
            <Stack gap="none">
              <Item render={(part) => <a {...part} href="#t-101" />} current>
                <ItemContent>
                  <ItemTitle>{"Redesign the task workbench"}</ItemTitle>
                  <ItemDescription>{"t-101 · in progress"}</ItemDescription>
                </ItemContent>
                <ItemTrailing>{"3m"}</ItemTrailing>
              </Item>
              <Item render={(part) => <a {...part} href="#t-102" />}>
                <ItemContent>
                  <ItemTitle>{"Audit dark contrast"}</ItemTitle>
                  <ItemDescription>{"t-102 · pending"}</ItemDescription>
                </ItemContent>
                <ItemTrailing>{"40m"}</ItemTrailing>
              </Item>
            </Stack>
          </ItemGroup>
        </Specimen>
      </Specimens>
    </Measure>
  ),
});
