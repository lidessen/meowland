import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { createMeowtail } from "../../../src/registry/factory";
import { standardOptions, standardTheme } from "../../../src/theme";
import {
  NavigationRail,
  NavigationRailDrawer,
  NavigationRailItems,
  NavigationRailItem,
  NavigationRailItemIcon,
  NavigationRailItemLabel,
  NavigationRailSection,
  NavigationRailSectionLabel,
  NavigationRailSectionShortcut,
  NavigationRailSectionItems,
} from "../../../src/components/navigation-rail";

const host = document.getElementById("host")!;
for (const [name, value] of Object.entries(
  themeAttributes(standardTheme, standardOptions.select({ scheme: "light" })),
))
  host.setAttribute(name, value);
const sheet = document.createElement("style");
sheet.textContent = standardTheme.cssText;
document.head.append(sheet);
const current = signal(false);
const dot = signal<"warning" | "accent" | undefined>(undefined);
const renderer = createWebRenderer(createRuntime({ plugins: [createMeowtail()] }));
renderer.render(
  <div style="height:300px">
    <NavigationRail aria-label="Project navigation">
      <NavigationRailDrawer>
        <NavigationRailItems>
          <NavigationRailSection>
            <NavigationRailSectionShortcut>
              <NavigationRailItem id="shortcut" render={(props) => <a {...props} href="#group" />}>
                <NavigationRailItemIcon>I</NavigationRailItemIcon>
                <NavigationRailItemLabel>Group</NavigationRailItemLabel>
              </NavigationRailItem>
            </NavigationRailSectionShortcut>
            <NavigationRailSectionItems>
              <NavigationRailItem
                id="destination"
                current={current}
                dot={dot}
                render={(props) => <a {...props} href="#destination" />}
              >
                <NavigationRailItemIcon>I</NavigationRailItemIcon>
                <NavigationRailItemLabel>Destination</NavigationRailItemLabel>
              </NavigationRailItem>
            </NavigationRailSectionItems>
            <NavigationRailSectionLabel id="group-label">Group</NavigationRailSectionLabel>
          </NavigationRailSection>
        </NavigationRailItems>
      </NavigationRailDrawer>
    </NavigationRail>
  </div>,
  host,
);
Object.assign(window, { railCurrent: current, railDot: dot });
