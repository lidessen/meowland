import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Icon,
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
} from "meowtail";
import { SchemePair } from "./scheme-pair";

export const NavigationRailStory = defineStory({
  id: "icon-rail",
  title: "Navigation Rail · Expansion and item states",
  group: "Navigation",
  groupOrder: 20,
  component: "NavigationRail",
  variant: "Component parts and states",
  description: "A compact navigation rail expands over the page for pointer and keyboard users.",
  render: () => (
    <SchemePair width={320}>
      {(scheme) => (
        <div style={{ position: "relative", height: "300px" }}>
          <NavigationRail aria-label={`Sample navigation rail ${scheme}`}>
            <NavigationRailDrawer>
              <NavigationRailItems>
                <NavigationRailItem current render={(props) => <a {...props} href="#first" />}>
                  <NavigationRailItemIcon>
                    <Icon name="folder" />
                  </NavigationRailItemIcon>
                  <NavigationRailItemLabel>Current item</NavigationRailItemLabel>
                </NavigationRailItem>
                <NavigationRailItem
                  dot="warning"
                  render={(props) => <a {...props} href="#second" />}
                >
                  <NavigationRailItemIcon>
                    <Icon name="file" />
                  </NavigationRailItemIcon>
                  <NavigationRailItemLabel>Item with reminder</NavigationRailItemLabel>
                </NavigationRailItem>
                <NavigationRailSection>
                  <NavigationRailSectionLabel>Sample group</NavigationRailSectionLabel>
                  <NavigationRailSectionShortcut>
                    <NavigationRailItem render={(props) => <a {...props} href="#group" />}>
                      <NavigationRailItemIcon>
                        <Icon name="folder" />
                      </NavigationRailItemIcon>
                      <NavigationRailItemLabel>Sample group</NavigationRailItemLabel>
                    </NavigationRailItem>
                  </NavigationRailSectionShortcut>
                  <NavigationRailSectionItems>
                    <NavigationRailItem render={(props) => <a {...props} href="#child" />}>
                      <NavigationRailItemIcon>
                        <Icon name="file" />
                      </NavigationRailItemIcon>
                      <NavigationRailItemLabel>Group item</NavigationRailItemLabel>
                    </NavigationRailItem>
                  </NavigationRailSectionItems>
                </NavigationRailSection>
              </NavigationRailItems>
            </NavigationRailDrawer>
          </NavigationRail>
        </div>
      )}
    </SchemePair>
  ),
});
