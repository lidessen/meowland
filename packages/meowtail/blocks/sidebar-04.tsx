import { h } from "meowjsx";
import { Badge, Button, Card, CardContent, CardHeader, CardTitle, Stack, Text } from "meowtail";
import { Icon } from "meowtail/icons";
import { ConsoleShell } from "./console-shell";
import { ActivityList } from "./activity-list";

export function ConsoleHome() {
  return (
    <ConsoleShell
      workspace="Northwind"
      navigationLabel="Workspace"
      onCommand={() => {}}
      navigation={[
        {
          id: "work",
          items: [
            { id: "home", label: "Home", href: "#home", icon: <Icon name="gauge" /> },
            {
              id: "orders",
              label: "Orders",
              href: "#orders",
              icon: <Icon name="list-checks" />,
              badge: "12",
            },
            {
              id: "customers",
              label: "Customers",
              href: "#customers",
              icon: <Icon name="user-round" />,
            },
          ],
        },
        {
          id: "setup",
          label: "Setup",
          items: [
            {
              id: "settings",
              label: "Settings",
              href: "#settings",
              icon: <Icon name="settings" />,
            },
          ],
        },
      ]}
      tabs={[
        { id: "home", label: "Home", href: "#home", icon: <Icon name="gauge" /> },
        { id: "orders", label: "Orders", href: "#orders", icon: <Icon name="list-checks" /> },
        {
          id: "customers",
          label: "Customers",
          href: "#customers",
          icon: <Icon name="user-round" />,
        },
        { id: "settings", label: "Settings", href: "#settings", icon: <Icon name="settings" /> },
      ]}
      activeId="home"
      title="Home"
      actions={[
        <Button size="small" variant="solid">
          <Icon name="plus" size={14} />
          New order
        </Button>,
      ]}
      footer={<Text variant="caption">Store open until 18:00</Text>}
    >
      <Stack gap="panel">
        <Card>
          <CardHeader>
            <CardTitle>Today</CardTitle>
            <Badge>12 orders</Badge>
          </CardHeader>
          <CardContent>
            <ActivityList />
          </CardContent>
        </Card>
      </Stack>
    </ConsoleShell>
  );
}
