import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuIcon,
  SidebarMenuLabel,
  SidebarMenuBadge,
  SidebarMenuDescription,
} from "meowtail";

export const SidebarContentContract = defineStory({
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
          <SidebarContent aria-label="Section navigation" layout={layout}>
            <SidebarGroup>
              <SidebarGroupLabel>Sections</SidebarGroupLabel>
              <SidebarMenu>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    current={current}
                    render={(props) => <a {...props} href="#rich" />}
                  >
                    <SidebarMenuIcon>R</SidebarMenuIcon>
                    <SidebarMenuLabel>
                      <strong>Rich</strong> label
                    </SidebarMenuLabel>
                    <SidebarMenuBadge>4</SidebarMenuBadge>
                    <SidebarMenuDescription>More detail</SidebarMenuDescription>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton
                    aria-label="Author name"
                    aria-current="location"
                    render={(props) => <a {...props} href="#location" />}
                  >
                    <SidebarMenuIcon>A</SidebarMenuIcon>
                    <SidebarMenuLabel>Alternate label</SidebarMenuLabel>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton disabled render={(props) => <a {...props} href="#blocked" />}>
                    <SidebarMenuIcon>D</SidebarMenuIcon>
                    <SidebarMenuLabel>Blocked</SidebarMenuLabel>
                  </SidebarMenuButton>
                </SidebarMenuItem>
                <SidebarMenuItem>
                  <SidebarMenuButton>
                    <SidebarMenuIcon>X</SidebarMenuIcon>
                    <SidebarMenuLabel>Action</SidebarMenuLabel>
                  </SidebarMenuButton>
                </SidebarMenuItem>
              </SidebarMenu>
            </SidebarGroup>
          </SidebarContent>
        </div>
      </div>
    );
  },
});
