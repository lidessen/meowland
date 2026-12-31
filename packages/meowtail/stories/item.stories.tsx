import { h } from "meowjsx/runtime";
import { defineStory } from "meowbook";
import {
  Item,
  ItemTitle,
  ItemDescription,
  ItemContent,
  ItemTrailing,
  ItemLeading,
  ItemMeta,
  Stack,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { Measure } from "./specimen";

export const ItemStory = defineStory({
  id: "item-composition",
  title: "Item · Reading and navigation",
  group: "Records and surfaces",
  groupOrder: 60,
  component: "Item",
  variant: "Information hierarchy and states",
  description:
    "The same item carries files, sources, and navigation destinations. Content wraps naturally and actions use native buttons.",
  render: () => (
    <Measure>
      <Stack>
        <Item>
          <ItemLeading>{<Icon name="file-text" />}</ItemLeading>
          <ItemContent>
            <ItemMeta>{"Record"}</ItemMeta>
            <ItemTitle>{"Release check"}</ItemTitle>
            <ItemDescription>{"Static records show no clickable feedback."}</ItemDescription>
          </ItemContent>
        </Item>
        <Item render={(part) => <button {...part} type="button" />}>
          <ItemLeading>{<Icon name="network" />}</ItemLeading>
          <ItemContent>
            <ItemMeta>{"Project"}</ItemMeta>
            <ItemTitle>{"Design system"}</ItemTitle>
            <ItemDescription>
              {"Shared conventions for type, typography, and theme"}
            </ItemDescription>
          </ItemContent>
          <ItemTrailing>{<Icon name="arrow-right" />}</ItemTrailing>
        </Item>
        <Item size="small" variant="outline" render={(part) => <button {...part} type="button" />}>
          <ItemLeading>{<Icon name="file-text" />}</ItemLeading>
          <ItemContent>
            <ItemTitle>{"very-long-source-reference-component.tsx"}</ItemTitle>
            <ItemDescription>{"packages/meowtail/src/components/"}</ItemDescription>
          </ItemContent>
          <ItemTrailing>{"L24–48"}</ItemTrailing>
        </Item>
        <Item selected render={(part) => <button {...part} type="button" />}>
          <ItemContent>
            <ItemTitle>{"Selected source"}</ItemTitle>
            <ItemDescription>{"Keeps position and reading context"}</ItemDescription>
          </ItemContent>
          <ItemTrailing>{<Icon name="arrow-right" />}</ItemTrailing>
        </Item>
        <Item disabled render={(part) => <button {...part} type="button" />}>
          <ItemContent>
            <ItemTitle>{"Unavailable file"}</ItemTitle>
            <ItemDescription>{"File is not synced yet"}</ItemDescription>
          </ItemContent>
        </Item>
      </Stack>
    </Measure>
  ),
});
