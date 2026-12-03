import { createRuntime, h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { createMeowtail } from "../../../src/registry/factory";
import { standardOptions, defineMeowtailTheme } from "../../../src/theme";
import {
  Badge,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuIcon,
  SidebarMenuItem,
  SidebarMenuLabel,
  SidebarProvider,
} from "../../../src/components";

const theme = defineMeowtailTheme();
const host = document.getElementById("host")!;
for (const [name, value] of Object.entries(
  themeAttributes(theme, standardOptions.select({ scheme: "light" })),
))
  host.setAttribute(name, value);
const sheet = document.createElement("style");
sheet.textContent = theme.cssText;
document.head.append(sheet);
const current = signal(false);
const attention = signal(false);
const renderer = createWebRenderer(runtime());
function runtime() {
  return createRuntime({ plugins: [createMeowtail()] });
}
renderer.render(
  <div style="height:300px">
    <SidebarProvider defaultOpen={false}>
      <Sidebar aria-label="Project navigation" collapsible="icon">
        <SidebarContent aria-label="Destinations">
          <SidebarGroup>
            <SidebarMenu>
              <SidebarMenuItem>
                <SidebarMenuButton id="first" render={(props) => <a {...props} href="#first" />}>
                  <SidebarMenuIcon>I</SidebarMenuIcon>
                  <SidebarMenuLabel>First</SidebarMenuLabel>
                </SidebarMenuButton>
              </SidebarMenuItem>
              <SidebarMenuItem>
                <SidebarMenuButton
                  id="destination"
                  current={current}
                  render={(props) => <a {...props} href="#destination" />}
                >
                  <SidebarMenuIcon>I</SidebarMenuIcon>
                  <SidebarMenuLabel>Destination</SidebarMenuLabel>
                  <SidebarMenuBadge hidden={mapSignal(attention, (value) => !value)}>
                    <Badge tone="warning">Review</Badge>
                  </SidebarMenuBadge>
                </SidebarMenuButton>
              </SidebarMenuItem>
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
    </SidebarProvider>
  </div>,
  host,
);
Object.assign(window, { railCurrent: current, railAttention: attention });
