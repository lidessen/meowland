import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  Select,
  SelectContent,
  SelectIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
  Input,
  Link,
  NativeSelect,
  NativeSelectOption,
  Stack,
  Toolbar,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { Specimen, Note } from "./specimen";

export const IconActionStory = defineStory({
  id: "icon-button",
  title: "Button · Icon-only actions",
  group: "Actions and commands",
  groupOrder: 30,
  component: "Button",
  variant: "Actions and accessible names",
  description:
    "Icon-only buttons keep an explicit accessible name; by default they carry one compact action and do not stuff text into an icon.",
  covers: ["Button icon sizes", "label", "small / default", "disabled"],
  render: () => (
    <Stack gap="panel" className="workshop-constrained">
      <Toolbar aria-label="Attachment and view actions">
        <Button variant="quiet" size="icon-small" aria-label="Add attachment">
          <Icon name="paperclip" />
        </Button>
        <Button variant="quiet" size="icon-small" aria-label="Search">
          <Icon name="search" />
        </Button>
        <Button variant="quiet" size="icon" aria-label="Open details">
          <Icon name="arrow-up-right" />
        </Button>
        <Button variant="quiet" size="icon" aria-label="Unavailable action" disabled>
          <Icon name="settings" />
        </Button>
      </Toolbar>
      <Note>
        Pointer users see an icon; screen reader and keyboard users get an explicit action name.
      </Note>
    </Stack>
  ),
});

export const ToolbarStory = defineStory({
  id: "toolbar",
  title: "Toolbar · Related actions",
  group: "Actions and commands",
  groupOrder: 30,
  component: "Toolbar",
  variant: "Horizontal, vertical and mixed controls",
  description:
    "Actions move with the arrow keys; inputs and selects keep their own keyboard rules, and the toolbar wraps naturally when space runs out.",
  covers: ["Toolbar", "role=toolbar", "horizontal", "vertical", "mixed controls", "roving actions"],
  render: () => (
    <Stack gap="panel" className="workshop-constrained">
      <Specimen label="Preview actions" align="start">
        <Toolbar aria-label="Preview actions">
          <Button size="small">Desktop</Button>
          <Button variant="quiet" size="small">
            Mobile
          </Button>
          <Button variant="quiet" size="icon-small" aria-label="Reset preview">
            <Icon name="refresh-cw" />
          </Button>
        </Toolbar>
      </Specimen>
      <Specimen label="Filter and preview" align="start">
        <Toolbar aria-label="Filter and preview">
          <Button size="small">Update preview</Button>
          <Input
            aria-label="Filter preview"
            placeholder="Enter filter text"
            style={{ width: "18ch" }}
          />
          <NativeSelect
            aria-label="Preview annotations"
            defaultValue="off"
            style={{ width: "auto" }}
          >
            <NativeSelectOption value="off">Annotations off</NativeSelectOption>
            <NativeSelectOption value="controls">Control sizes</NativeSelectOption>
            <NativeSelectOption value="spacing">Spacing layout</NativeSelectOption>
          </NativeSelect>
          <Select
            id="toolbar-appearance"
            aria-label="Preview appearance"
            items={[
              { value: "light", label: "Light" },
              { value: "dark", label: "Dark" },
            ]}
            defaultValue="light"
          >
            <SelectTrigger>
              <SelectValue />
              <SelectIndicator />
            </SelectTrigger>
            <SelectContent>
              <SelectList />
            </SelectContent>
          </Select>
          <Button variant="quiet" size="small">
            Restore default preview
          </Button>
          <Link href="#toolbar-help">View toolbar notes</Link>
        </Toolbar>
        <Note id="toolbar-help">
          Actions share one Tab stop; editing controls remain independently reachable.
        </Note>
      </Specimen>
      <Specimen label="Standalone action group" align="start">
        <Toolbar aria-label="Editing and canvas">
          <Button size="small">Save layout</Button>
          <Button size="small" variant="outline" tabIndex={-1}>
            Programmatic entry point
          </Button>
          <Toolbar aria-label="Canvas zoom">
            <Button variant="quiet" size="icon-small" aria-label="Zoom out preview">
              <Icon name="minus" />
            </Button>
            <Button variant="quiet" size="icon-small" aria-label="Zoom in preview">
              <Icon name="plus" />
            </Button>
          </Toolbar>
          <Button size="small" variant="quiet">
            Cancel editing
          </Button>
        </Toolbar>
      </Specimen>
      <Specimen label="Vertical toolbar" align="start">
        <Toolbar aria-label="Canvas actions" orientation="vertical">
          <Button variant="quiet" size="icon-small" aria-label="Zoom out canvas">
            <Icon name="minus" />
          </Button>
          <Button variant="quiet" size="icon-small" aria-label="Zoom in canvas">
            <Icon name="plus" />
          </Button>
        </Toolbar>
      </Specimen>
    </Stack>
  ),
});
