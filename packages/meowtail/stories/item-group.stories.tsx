import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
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
} from "meowtail";
import { Specimen, Specimens } from "./specimen";

export const ItemGroupStory = defineStory({
  id: "list-group",
  title: "Item Group · Records and details",
  component: "ItemGroup",
  group: "Records and surfaces",
  groupOrder: 60,
  description: "Rows share a boundary while the host controls their actions and expanded details.",
  covers: ["ItemGroup", "Item", "status", "actions", "expanded"],
  render: () => {
    const expanded = signal(false);
    return (
      <Specimens>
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
