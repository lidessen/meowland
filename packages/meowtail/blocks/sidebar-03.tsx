import { h, type ComponentRenderContext } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import {
  AppBar,
  AppBarActions,
  AppBarIdentity,
  AppBarTitle,
  Button,
  Container,
  Drawer,
  DrawerContent,
  DrawerTrigger,
  Icon,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemHeading,
  ItemLine,
  ItemStatus,
  ItemTitle,
  NavigationRail,
  NavigationRailBrand,
  NavigationRailDrawer,
  NavigationRailItem,
  NavigationRailItemIcon,
  NavigationRailItemLabel,
  NavigationRailItemMeta,
  NavigationRailItems,
  PageFrame,
  PageFrameHeader,
  SidebarContent,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuIcon,
  SidebarMenuItem,
  SidebarMenuLabel,
  Stack,
  Status,
  type IconName,
} from "meowtail";

/* Scenario data. A real app supplies its own destinations and products. */
const destinations: readonly { id: string; label: string; icon: IconName; meta?: string }[] = [
  { id: "overview", label: "Overview", icon: "gauge" },
  { id: "orders", label: "Orders", icon: "list-checks", meta: "12" },
  { id: "products", label: "Products", icon: "box" },
  { id: "customers", label: "Customers", icon: "user-round" },
  { id: "reports", label: "Reports", icon: "notebook-tabs" },
  { id: "settings", label: "Settings", icon: "settings" },
];
const ACTIVE = "products";

const products = [
  ["Ceramic pour-over set", "Stock: 38 · Updated today", "success", "In stock"],
  ["Linen apron, olive", "Stock: 6 · Updated yesterday", "warning", "Low stock"],
  ["Walnut serving board", "Stock: 0 · Restock due Friday", "queued", "Back soon"],
  ["Enamel camp mug", "Stock: 112 · Updated today", "success", "In stock"],
] as const;

function PhoneNavigation() {
  return (
    <SidebarContent aria-label="Store">
      <SidebarMenu>
        {destinations.map((item) => (
          <SidebarMenuItem>
            <SidebarMenuButton
              current={item.id === ACTIVE}
              render={(bindings) => <a {...bindings} href={`#${item.id}`} />}
            >
              <SidebarMenuIcon>
                <Icon name={item.icon} />
              </SidebarMenuIcon>
              <SidebarMenuLabel>{item.label}</SidebarMenuLabel>
              {item.meta ? <SidebarMenuBadge>{item.meta}</SidebarMenuBadge> : null}
            </SidebarMenuButton>
          </SidebarMenuItem>
        ))}
      </SidebarMenu>
    </SidebarContent>
  );
}

/**
 * A navigation rail that rests as a column of icons and opens over the page to show its labels.
 * On a phone the rail gives way to a drawer behind a menu button in the app bar.
 */
export function RailWithDrawer(_props: unknown, context: ComponentRenderContext) {
  // This shell does not use SidebarProvider yet. Its wide presentation is a NavigationRail, which
  // is an icon rail rather than a collapsed Sidebar, so the provider has nothing to show beside
  // the page. It waits for the rail design (collapsible="icon" and the rail's hover and focus
  // overlay); until then the phone drawer and its matchMedia query stay here, and
  // tests/unit/blocks/block-source.test.ts names this block as the one exception.
  const compact = signal(false);
  const open = signal(false);
  const query =
    typeof window !== "undefined" && window.matchMedia
      ? window.matchMedia("(max-width: 640px)")
      : undefined;
  if (query) {
    const sync = () => {
      compact.value = query.matches;
      if (!query.matches) open.value = false;
    };
    sync();
    query.addEventListener("change", sync);
    context.onCleanup(() => query.removeEventListener("change", sync));
  }
  return (
    <div style={{ display: "flex", height: "100%", minHeight: 0 }}>
      <div
        style={{
          display: mapSignal(compact, (value) => (value ? "none" : "block")),
          flex: "none",
          position: "relative",
        }}
      >
        <NavigationRail aria-label="Store">
          <NavigationRailDrawer>
            <NavigationRailBrand>
              <NavigationRailItemIcon>
                <Icon name="box" />
              </NavigationRailItemIcon>
              <NavigationRailItemLabel>Northwind</NavigationRailItemLabel>
            </NavigationRailBrand>
            <NavigationRailItems>
              {destinations.map((item) => (
                <NavigationRailItem
                  current={item.id === ACTIVE}
                  render={(props) => <a {...props} href={`#${item.id}`} />}
                >
                  <NavigationRailItemIcon>
                    <Icon name={item.icon} />
                  </NavigationRailItemIcon>
                  <NavigationRailItemLabel>{item.label}</NavigationRailItemLabel>
                  {item.meta ? <NavigationRailItemMeta>{item.meta}</NavigationRailItemMeta> : null}
                </NavigationRailItem>
              ))}
            </NavigationRailItems>
          </NavigationRailDrawer>
        </NavigationRail>
      </div>
      <div style={{ flex: "1 1 0", minWidth: 0, minHeight: 0 }}>
        <PageFrame variant="workspace">
          <PageFrameHeader>
            <AppBar>
              <AppBarIdentity>
                <AppBarTitle>Products</AppBarTitle>
              </AppBarIdentity>
              <AppBarActions>
                <Button size="small" variant="solid">
                  <Icon name="plus" size={14} />
                  Add product
                </Button>
                <Drawer
                  open={open}
                  onOpenChange={(next) => {
                    open.value = next;
                  }}
                >
                  <DrawerTrigger
                    render={(bindings) => (
                      <Button
                        {...bindings}
                        variant="quiet"
                        size="icon"
                        aria-label="Open navigation"
                        hidden={mapSignal(compact, (value) => !value)}
                      >
                        <Icon name="menu" />
                      </Button>
                    )}
                  />
                  <DrawerContent aria-label="Navigation">
                    <PhoneNavigation />
                  </DrawerContent>
                </Drawer>
              </AppBarActions>
            </AppBar>
          </PageFrameHeader>
          <Container width="content">
            <Stack gap="section">
              <ItemGroup>
                {products.map(([title, description, status, label]) => (
                  <Item>
                    <ItemLine>
                      <ItemContent>
                        <ItemHeading>
                          <ItemTitle>{title}</ItemTitle>
                        </ItemHeading>
                        <ItemDescription>{description}</ItemDescription>
                      </ItemContent>
                      <ItemStatus>
                        <Status status={status}>{label}</Status>
                      </ItemStatus>
                    </ItemLine>
                  </Item>
                ))}
              </ItemGroup>
            </Stack>
          </Container>
        </PageFrame>
      </div>
    </div>
  );
}
