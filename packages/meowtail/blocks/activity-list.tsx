import { h } from "meowjsx";
import {
  Item,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemHeading,
  ItemLine,
  ItemStatus,
  ItemTitle,
  Status,
} from "meowtail";

const activity = [
  ["Brand refresh", "Homepage mockups are ready for review.", "success", "Ready"],
  ["Spring campaign", "Two of five assets still need captions.", "running", "In progress"],
  ["Pricing page", "Waiting on legal sign-off for the new terms.", "queued", "Waiting"],
] as const;

export function ActivityList() {
  return (
    <ItemGroup>
      {activity.map(([title, description, status, label]) => (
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
  );
}
