import { h } from "meowjsx";
import {
  AppBar,
  AppBarActions,
  AppBarIdentity,
  AppBarTitle,
  Badge,
  Button,
  Container,
  Icon,
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemHeading,
  ItemLine,
  ItemStatus,
  ItemTitle,
  PageFrame,
  PageFrameHeader,
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuIcon,
  SidebarMenuItem,
  SidebarMenuLabel,
  SidebarProvider,
  SidebarTrigger,
  Stack,
  Status,
  Text,
  type IconName,
} from "meowtail";

/* Scenario data. A real app supplies its own destinations and products. */
const destinations: readonly { id: string; label: string; icon: IconName; badge?: string }[] = [
  { id: "overview", label: "Overview", icon: "gauge" },
  { id: "orders", label: "Orders", icon: "list-checks", badge: "12" },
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

/**
 * A navigation sidebar that rests as a column of icons. Each icon shows its name in a tooltip, and
 * the trigger in the page header opens the sidebar to its full list. On a phone the same sidebar
 * opens as a drawer.
 */
export function RailWithDrawer() {
  return (
    <SidebarProvider defaultOpen={false}>
      <Sidebar aria-label="Store" collapsible="icon">
        <SidebarHeader>
          <Icon name="box" size={18} />
          <Text variant="label">Northwind</Text>
        </SidebarHeader>
        <SidebarContent aria-label="Destinations">
          <SidebarGroup>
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
                    {item.badge ? (
                      <SidebarMenuBadge>
                        <Badge tone="accent">{item.badge}</Badge>
                      </SidebarMenuBadge>
                    ) : null}
                  </SidebarMenuButton>
                </SidebarMenuItem>
              ))}
            </SidebarMenu>
          </SidebarGroup>
        </SidebarContent>
      </Sidebar>
      <SidebarInset>
        <PageFrame variant="workspace">
          <PageFrameHeader>
            <AppBar>
              <SidebarTrigger />
              <AppBarIdentity>
                <AppBarTitle>Products</AppBarTitle>
              </AppBarIdentity>
              <AppBarActions>
                <Button size="small" variant="solid">
                  <Icon name="plus" size={14} />
                  Add product
                </Button>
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
      </SidebarInset>
    </SidebarProvider>
  );
}
