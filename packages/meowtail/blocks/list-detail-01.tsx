import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { Button, Text } from "meowtail";
import { Icon } from "meowtail/icons";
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

/** What the detail shows for each request; a real app would load this for the selected id. */
const requests: Record<
  string,
  { title: string; building: string; reported: string; assignee: string; body: string }
> = {
  a: {
    title: "Replace the entrance door lock",
    building: "Building A",
    reported: "Reported Monday",
    assignee: "Assigned to Priya Nair",
    body: "The key no longer turns smoothly and two tenants have reported being locked out. A locksmith is booked for Thursday morning.",
  },
  b: {
    title: "Water stain on the second-floor ceiling",
    building: "Building B",
    reported: "Reported Tuesday",
    assignee: "Assigned to Marco Silva",
    body: "A brown stain about the size of a plate has appeared under unit 4's bathroom. A plumber will check the pipe joint before the ceiling is repainted.",
  },
  c: {
    title: "Repaint the stairwell",
    building: "Building A",
    reported: "Completed last week",
    assignee: "Assigned to Priya Nair",
    body: "Both coats are dry and the handrails are back in place. Tenants were told the stairwell is open again.",
  },
};

export function MaintenanceRequests() {
  const active = signal("a");
  const request = derived(() => requests[active.value] ?? requests.a!);
  return (
    <ListAndDetail
      searchLabel="Search requests"
      listLabel="Requests"
      groups={lists}
      activeId={active}
      onSelect={(item) => {
        active.value = item.id;
      }}
      detailTitle={derived(() => request.value.title)}
      metadata={derived(() => [
        { icon: <Icon name="folder" size={14} />, label: request.value.building },
        { icon: <Icon name="timer" size={14} />, label: request.value.reported },
        { icon: <Icon name="user-round" size={14} />, label: request.value.assignee },
      ])}
      actions={[
        <Button variant="quiet">Reassign</Button>,
        <Button variant="solid">Mark as done</Button>,
      ]}
    >
      <Text>{derived(() => request.value.body)}</Text>
    </ListAndDetail>
  );
}
