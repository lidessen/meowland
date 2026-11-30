import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteInput,
  AutocompleteItem,
  AutocompleteList,
  Combobox,
  ComboboxContent,
  ComboboxInput,
  ComboboxItem,
  ComboboxList,
  ComboboxTrigger,
  Select,
  SelectContent,
  SelectItem,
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
    const receipt = signal("");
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
        <Select
          items={items}
          onValueChange={(value, details) => {
            receipt.value = `select:${value}:${details.source}`;
          }}
        >
          <SelectTrigger id="anchor-select" aria-label="Select a value" shortcut="mod+j">
            <SelectValue />
          </SelectTrigger>
          <SelectContent anchor={() => anchor} sideOffset={10}>
            <SelectList>
              <SelectItem value="available" shortcut="mod+l" />
            </SelectList>
          </SelectContent>
        </Select>
        <Combobox
          items={items}
          onValueChange={(value, details) => {
            receipt.value = `combobox:${value}:${details.source}`;
          }}
        >
          <ComboboxInput id="anchor-combobox" aria-label="Pick a value" />
          <ComboboxTrigger shortcut="mod+b">Show options</ComboboxTrigger>
          <ComboboxContent anchor={() => anchor?.getBoundingClientRect()} sideOffset={10}>
            <ComboboxList>
              <ComboboxItem value="available" shortcut="mod+l" />
            </ComboboxList>
          </ComboboxContent>
        </Combobox>
        <Autocomplete
          items={items}
          onValueChange={(value, details) => {
            if (details.reason === "item-press")
              receipt.value = `autocomplete:${value}:${details.source}`;
          }}
        >
          <AutocompleteInput
            id="anchor-autocomplete"
            aria-label="Enter any value"
            style={{ width: "140px" }}
          />
          <AutocompleteContent anchor={{ x: 310, y: 284 }} sideOffset={10}>
            <AutocompleteList>
              <AutocompleteItem value="available" shortcut="mod+l" />
            </AutocompleteList>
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
        <output id="shortcut-receipt">{receipt}</output>
      </div>
    );
  },
});
