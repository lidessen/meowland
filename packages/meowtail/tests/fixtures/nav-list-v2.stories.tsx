import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  NavList,
  NavListGroup,
  NavListGroupTitle,
  NavListList,
  NavListItem,
  NavListItemIcon,
  NavListItemLabel,
  NavListItemBadge,
  NavListItemDescription,
} from "meowtail";

export const NavListContract = defineStory({
  id: "nav-list-v2-contract",
  title: "Navigation composition contract",
  render: () => {
    const layout = signal<"list" | "rail" | "bar">("list");
    const current = signal(false);
    return (
      <div>
        <Button
          onClick={() => {
            layout.value = "rail";
          }}
        >
          Rail
        </Button>
        <Button
          onClick={() => {
            layout.value = "bar";
          }}
        >
          Bar
        </Button>
        <Button
          onClick={() => {
            current.value = !current.value;
          }}
        >
          Change current
        </Button>
        <div style={{ width: "140px" }}>
          <NavList aria-label="Section navigation" layout={layout}>
            <NavListGroup>
              <NavListGroupTitle>Sections</NavListGroupTitle>
              <NavListList>
                <NavListItem current={current} render={(props) => <a {...props} href="#rich" />}>
                  <NavListItemIcon>R</NavListItemIcon>
                  <NavListItemLabel>
                    <strong>Rich</strong> label
                  </NavListItemLabel>
                  <NavListItemBadge>4</NavListItemBadge>
                  <NavListItemDescription>More detail</NavListItemDescription>
                </NavListItem>
                <NavListItem
                  aria-label="Author name"
                  aria-current="location"
                  render={(props) => <a {...props} href="#location" />}
                >
                  <NavListItemIcon>A</NavListItemIcon>
                  <NavListItemLabel>Alternate label</NavListItemLabel>
                </NavListItem>
                <NavListItem disabled render={(props) => <a {...props} href="#blocked" />}>
                  <NavListItemIcon>D</NavListItemIcon>
                  <NavListItemLabel>Blocked</NavListItemLabel>
                </NavListItem>
                <NavListItem>
                  <NavListItemIcon>X</NavListItemIcon>
                  <NavListItemLabel>Action</NavListItemLabel>
                </NavListItem>
              </NavListList>
            </NavListGroup>
          </NavList>
        </div>
      </div>
    );
  },
});
