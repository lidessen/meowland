import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteList,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxList,
  Select,
  SelectContent,
  SelectList,
  SelectTrigger,
  SelectValue,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "meowtail";

export const PositionedAnchorStory = defineStory({
  id: "positioned-anchor",
  title: "Select · Alternate overlay anchors",
  component: "Select",
  render() {
    let anchor: HTMLElement | undefined;
    const items = [{ value: "available", label: "Available" }];
    return (
      <div>
        <div
          id="alternate-anchor"
          style={{ position: "fixed", left: "310px", top: "260px", width: "92px", height: "24px" }}
          ref={(element: HTMLElement) => {
            anchor = element;
          }}
        >
          Anchor
        </div>
        <Select items={items}>
          <SelectTrigger id="anchor-select" aria-label="Select a value">
            <SelectValue />
          </SelectTrigger>
          <SelectContent anchor={() => anchor} sideOffset={10}>
            <SelectList />
          </SelectContent>
        </Select>
        <Combobox items={items}>
          <ComboboxInput id="anchor-combobox" aria-label="Pick a value" />
          <ComboboxContent anchor={() => anchor?.getBoundingClientRect()} sideOffset={10}>
            <ComboboxList />
          </ComboboxContent>
        </Combobox>
        <Autocomplete items={items}>
          <AutocompleteInput id="anchor-autocomplete" aria-label="Enter any value" />
          <AutocompleteContent anchor={{ x: 310, y: 284 }} sideOffset={10}>
            <AutocompleteList />
          </AutocompleteContent>
        </Autocomplete>
        <Tooltip delay={0}>
          <TooltipTrigger id="anchor-tooltip">Information</TooltipTrigger>
          <TooltipContent
            anchor={() =>
              anchor && {
                getBoundingClientRect: () => anchor!.getBoundingClientRect(),
                contextElement: anchor,
              }
            }
            sideOffset={10}
          >
            Information about the anchor
          </TooltipContent>
        </Tooltip>
      </div>
    );
  },
});
