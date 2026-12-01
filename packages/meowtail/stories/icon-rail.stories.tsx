import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Icon,
  NavigationRail,
  NavigationRailBrand,
  NavigationRailDrawer,
  NavigationRailFooter,
  NavigationRailItems,
  NavigationRailItem,
  NavigationRailItemIcon,
  NavigationRailItemIndicator,
  NavigationRailItemLabel,
  NavigationRailItemMeta,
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
  description:
    "A workspace rail expands over the page to show its name, navigation, activity and connection status.",
  render: () => (
    <SchemePair width={320}>
      {(scheme) => (
        <div style={{ position: "relative", height: "350px" }}>
          <NavigationRail aria-label={`Sample navigation rail ${scheme}`}>
            <NavigationRailDrawer>
              <NavigationRailBrand>
                <NavigationRailItemIcon>
                  <Icon name="folder" />
                </NavigationRailItemIcon>
                <NavigationRailItemLabel>Project workspace</NavigationRailItemLabel>
              </NavigationRailBrand>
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
                  <NavigationRailItemMeta tone="accent">Review</NavigationRailItemMeta>
                  <NavigationRailItemIndicator />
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
              <NavigationRailFooter>
                <NavigationRailItemIcon>
                  <Icon name="check" />
                </NavigationRailItemIcon>
                <NavigationRailItemLabel>Connected</NavigationRailItemLabel>
              </NavigationRailFooter>
            </NavigationRailDrawer>
          </NavigationRail>
        </div>
      )}
    </SchemePair>
  ),
});
