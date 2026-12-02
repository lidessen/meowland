import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { Button, Icon, Text } from "meowtail";
import { ListAndDetail } from "./list-and-detail";

const lists = [
  {
    id: "open",
    label: "Open",
    items: [
      {
        id: "a",
        label: "Replace the entrance door lock",
        description: "Building A · Reported Monday",
      },
      {
        id: "b",
        label: "Water stain on the second-floor ceiling",
        description: "Building B · Reported Tuesday",
      },
    ],
  },
  {
    id: "done",
    label: "Done",
    items: [
      { id: "c", label: "Repaint the stairwell", description: "Building A · Completed last week" },
    ],
  },
] as const;

export function MaintenanceRequests() {
  const active = signal("a");
  return (
    <ListAndDetail
      searchLabel="Search requests"
      listLabel="Requests"
      groups={lists}
      activeId={active}
      onSelect={(item) => {
        active.value = item.id;
      }}
      detailTitle="Replace the entrance door lock"
      metadata={[
        { icon: <Icon name="folder" size={14} />, label: "Building A" },
        { icon: <Icon name="timer" size={14} />, label: "Reported Monday" },
        { icon: <Icon name="user-round" size={14} />, label: "Assigned to Priya Nair" },
      ]}
      actions={[
        <Button variant="quiet">Reassign</Button>,
        <Button variant="solid">Mark as done</Button>,
      ]}
    >
      <Text>
        The key no longer turns smoothly and two tenants have reported being locked out. A locksmith
        is booked for Thursday morning.
      </Text>
    </ListAndDetail>
  );
}
