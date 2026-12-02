import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuItem,
  SidebarMenuButton,
  SidebarMenuLabel,
  SidebarMenuBadge,
  SidebarMenuIcon,
} from "../../src/components";
const current = signal(true);
const composed = (
  <SidebarContent aria-label="Documentation" layout="rail">
    <SidebarGroup>
      <SidebarGroupLabel>Components</SidebarGroupLabel>
      <SidebarMenu>
        <SidebarMenuItem>
          <SidebarMenuButton current={current} render={(props) => <a {...props} href="/page" />}>
            <SidebarMenuIcon>P</SidebarMenuIcon>
            <SidebarMenuLabel>Page</SidebarMenuLabel>
            <SidebarMenuBadge>New</SidebarMenuBadge>
          </SidebarMenuButton>
        </SidebarMenuItem>
        <SidebarMenuItem>
          <SidebarMenuButton onClick={() => {}}>
            <SidebarMenuLabel>Open command palette</SidebarMenuLabel>
          </SidebarMenuButton>
        </SidebarMenuItem>
      </SidebarMenu>
    </SidebarGroup>
  </SidebarContent>
);
void composed;
const oldHref = (
  <SidebarMenuItem>
    {/* @ts-expect-error Navigation items render native links explicitly. */}
    <SidebarMenuButton href="/page">
      <SidebarMenuLabel>Page</SidebarMenuLabel>
    </SidebarMenuButton>
  </SidebarMenuItem>
);
// @ts-expect-error Navigation groups are composed as children.
const oldGroups = <SidebarContent label="Docs" groups={[]} />;
void [oldHref, oldGroups];
