import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  ItemGroup,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemHeading,
  ItemLine,
  ItemPanel,
  ItemStatus,
  ItemTags,
  ItemTitle,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemLabel,
  SegmentedControlLabel,
  SegmentedControlList,
} from "meowtail";
import { Specimen, Specimens } from "./specimen";

export const ItemGroupStory = defineStory({
  id: "list-group",
  title: "Item Group · Records and details",
  component: "ItemGroup",
  group: "Records and surfaces",
  groupOrder: 60,
  description: "Compare continuous rows and inset highlights without moving the row contents.",
  covers: ["ItemGroup", "Item", "status", "actions", "expanded", "selected", "inset"],
  render: () => {
    const expanded = signal(false);
    const variant = signal<"continuous" | "inset">("inset");
    const active = signal("Production");
    return (
      <Specimens>
        <Specimen label="Selection" width="narrow">
          <SegmentedControl
            value={variant}
            onValueChange={(value) => {
              if (value === "continuous" || value === "inset") variant.value = value;
            }}
          >
            <SegmentedControlLabel>Row treatment</SegmentedControlLabel>
            <SegmentedControlList>
              <SegmentedControlItem value="continuous">
                <SegmentedControlItemLabel>Continuous</SegmentedControlItemLabel>
              </SegmentedControlItem>
              <SegmentedControlItem value="inset">
                <SegmentedControlItemLabel>Inset</SegmentedControlItemLabel>
              </SegmentedControlItem>
            </SegmentedControlList>
          </SegmentedControl>
          <ItemGroup variant={variant} role="group" aria-label="Environments">
            {["Development", "Production", "Staging"].map((name) => (
              <Item
                selected={derived(() => active.value === name)}
                role="button"
                render={(props, state) => (
                  <button
                    {...props}
                    type="button"
                    aria-pressed={derived(() => String(state.selected.value))}
                    onClick={() => {
                      active.value = name;
                    }}
                  />
                )}
              >
                <ItemLine render={(props) => <span {...props} />}>
                  <ItemTitle>{name}</ItemTitle>
                </ItemLine>
              </Item>
            ))}
          </ItemGroup>
        </Specimen>
        <Specimen label="Connections" width="content">
          <ItemGroup>
            <Item tone="accent">
              <ItemLine>
                <ItemContent>
                  <ItemHeading>
                    <ItemTitle>{"Primary connection"}</ItemTitle>
                    <ItemTags>{"Default"}</ItemTags>
                  </ItemHeading>
                  <ItemDescription>{"Used for new requests."}</ItemDescription>
                </ItemContent>
                <ItemStatus>{"Ready"}</ItemStatus>
              </ItemLine>
            </Item>
            <Item expanded={expanded}>
              <ItemLine>
                <ItemContent>
                  <ItemHeading>
                    <ItemTitle>{"Backup connection"}</ItemTitle>
                  </ItemHeading>
                  <ItemDescription>
                    {"Available when the primary connection is unavailable."}
                  </ItemDescription>
                </ItemContent>
                <ItemStatus>{"Standby"}</ItemStatus>
                <ItemActions>
                  {
                    <Button
                      size="small"
                      variant="quiet"
                      onClick={() => {
                        expanded.value = !expanded.value;
                      }}
                    >
                      Toggle details
                    </Button>
                  }
                </ItemActions>
              </ItemLine>
              <ItemPanel>Requests use this connection only when selected by the host.</ItemPanel>
            </Item>
          </ItemGroup>
        </Specimen>
        <Specimen label="Empty group">
          <ItemGroup aria-label="No connections" />
        </Specimen>
      </Specimens>
    );
  },
});
