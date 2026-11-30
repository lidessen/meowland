import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  NavigationRail,
  NavigationRailDrawer,
  NavigationRailItem,
  NavigationRailItemIcon,
  NavigationRailItemLabel,
} from "meowtail";

const current = signal(false);
<NavigationRail aria-label="Project">
  <NavigationRailDrawer>
    <NavigationRailItem
      current={current}
      render={(props, state) => <a {...props} href="/project" data-live={state.current} />}
    >
      <NavigationRailItemIcon>Icon</NavigationRailItemIcon>
      <NavigationRailItemLabel>Project</NavigationRailItemLabel>
    </NavigationRailItem>
  </NavigationRailDrawer>
</NavigationRail>;
// @ts-expect-error Native destinations are supplied through render.
<NavigationRailItem href="/project">Project</NavigationRailItem>;
// @ts-expect-error Elements are supplied through render.
<NavigationRailItem as="a">Project</NavigationRailItem>;
// @ts-expect-error A current location is not a selected collection item.
<NavigationRailItem selected>Project</NavigationRailItem>;
// @ts-expect-error Visible item content names the item.
<NavigationRailItem label="Project" />;
