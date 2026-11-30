import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  ListGroup,
  ListRow,
  ListRowActions,
  ListRowCopy,
  ListRowDescription,
  ListRowHeading,
  ListRowLine,
  ListRowPanel,
  ListRowStatus,
  ListRowTags,
  ListRowTitle,
} from "meowtail";
import { Specimen, Specimens } from "./specimen";

export const ListGroupStory = defineStory({
  id: "list-group",
  title: "List Group · Records and details",
  component: "ListGroup",
  group: "Records and surfaces",
  groupOrder: 60,
  description: "Rows share a boundary while the host controls their actions and expanded details.",
  covers: ["ListGroup", "ListRow", "status", "actions", "expanded"],
  render: () => {
    const expanded = signal(false);
    return (
      <Specimens>
        <Specimen label="Connections" width="content">
          <ListGroup>
            <ListRow tone="accent">
              <ListRowLine>
                <ListRowCopy>
                  <ListRowHeading>
                    <ListRowTitle>{"Primary connection"}</ListRowTitle>
                    <ListRowTags>{"Default"}</ListRowTags>
                  </ListRowHeading>
                  <ListRowDescription>{"Used for new requests."}</ListRowDescription>
                </ListRowCopy>
                <ListRowStatus>{"Ready"}</ListRowStatus>
              </ListRowLine>
            </ListRow>
            <ListRow expanded={expanded}>
              <ListRowLine>
                <ListRowCopy>
                  <ListRowHeading>
                    <ListRowTitle>{"Backup connection"}</ListRowTitle>
                  </ListRowHeading>
                  <ListRowDescription>
                    {"Available when the primary connection is unavailable."}
                  </ListRowDescription>
                </ListRowCopy>
                <ListRowStatus>{"Standby"}</ListRowStatus>
                <ListRowActions>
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
                </ListRowActions>
              </ListRowLine>
              <ListRowPanel>
                Requests use this connection only when selected by the host.
              </ListRowPanel>
            </ListRow>
          </ListGroup>
        </Specimen>
        <Specimen label="Empty group">
          <ListGroup aria-label="No connections" />
        </Specimen>
      </Specimens>
    );
  },
});
