import { h, type Child, type Component } from "meowjsx";
import {
  Badge,
  Button,
  Card,
  Dialog,
  DialogContent,
  DialogActions,
  DialogHeader,
  DialogHeaderTitle,
  DialogHeaderIdentity,
  DialogPanel,
  Alert,
  EmptyState,
  EmptyStateAction,
  EmptyStateIllustration,
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  IconButton,
  Input,
  Inline,
  Link,
  NumberInput,
  NumberInputDecrement,
  NumberInputControl,
  NumberInputIncrement,
  Progress,
  Slider,
  SliderControl,
  SliderTrack,
  SliderThumb,
  SliderValue,
  Avatar,
  Accordion,
  AccordionItem,
  AccordionTrigger,
  AccordionContent,
  Autocomplete,
  AutocompleteInput,
  Combobox,
  ComboboxInput,
  Checkbox,
  CheckboxInput,
  Switch,
  SwitchInput,
  Table,
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
  ContextMenuTrigger,
  ContextMenu,
  NavItem,
  NavItemLabel,
  NavItemBadge,
  Separator,
  Textarea,
  Toolbar,
  TreeView,
  createTreeViewController,
  PageFrame,
  Drawer,
  DrawerContent,
  PageFrameHeader,
} from "../../src/components";
import { AlertDescription } from "../../src/components";

const checkboxMixed: JSX.Element = (
  <Checkbox checked="indeterminate">
    <CheckboxInput aria-label="Partial" />
  </Checkbox>
);
const switchBinary: JSX.Element = (
  <Switch checked>
    <SwitchInput aria-label="Enabled" />
  </Switch>
);
const switchMixed: JSX.Element = (
  // @ts-expect-error A switch has no mixed state.
  <Switch checked="indeterminate">
    <SwitchInput aria-label="Enabled" />
  </Switch>
);
const oldCheckboxLabel: JSX.Element = (
  // @ts-expect-error Checkbox accepts a label part.
  <Checkbox label="Old">
    <CheckboxInput />
  </Checkbox>
);
void checkboxMixed;
void switchBinary;
void switchMixed;
void oldCheckboxLabel;

const button: JSX.Element = (
  <Button tone="danger" size="small" type="submit">
    Delete
  </Button>
);
const iconButton: JSX.Element = (
  <IconButton aria-label="Close" size="small">
    ×
  </IconButton>
);
const addButton: JSX.Element = <Button className="toolbar-add">Add</Button>;
const alert: JSX.Element = (
  <Alert tone="neutral" marker="none" layout="bar">
    <AlertDescription>Kept locally.</AlertDescription>
  </Alert>
);
void alert;
const invalidAlert: JSX.Element = (
  // @ts-expect-error Alert tones are neutral, info, success, warning, and danger.
  <Alert tone="quiet">
    <AlertDescription>No</AlertDescription>
  </Alert>
);
void invalidAlert;
const emptyState: JSX.Element = (
  <EmptyState title="Empty">
    <EmptyStateAction>{addButton}</EmptyStateAction>
  </EmptyState>
);
const illustratedEmptyState: JSX.Element = (
  <EmptyState title="Empty">
    <EmptyStateIllustration>
      <span>Mark</span>
    </EmptyStateIllustration>
  </EmptyState>
);
// @ts-expect-error The action is a part, not a prop.
const propEmptyState: JSX.Element = <EmptyState title="Empty" action={addButton} />;
void illustratedEmptyState;
void propEmptyState;
const compactEmptyState: JSX.Element = <EmptyState title="Empty" size="compact" />;
// @ts-expect-error Empty-state sizes describe two supported presentation roles.
const invalidEmptyState: JSX.Element = <EmptyState title="Empty" size="tiny" />;
void compactEmptyState;
void invalidEmptyState;
const card: JSX.Element = <Card render={(part) => <article {...part} />}>Content</Card>;
const inlineSlot: JSX.Element = (
  <Inline render={(part) => <span {...part} />}>Inline slot content</Inline>
);
void inlineSlot;
const badge: JSX.Element = <Badge tone="accent">{3}</Badge>;
// @ts-expect-error Badge accepts count data, not nested UI.
<Badge children={<button type="button">Open</button>} />;
// @ts-expect-error Textarea takes initial text through defaultValue.
<Textarea>Draft</Textarea>;
// @ts-expect-error Textarea uses the canonical readOnly prop.
<Textarea readonly />;
const field: JSX.Element = (
  <Field>
    <FieldLabel>Name</FieldLabel>
    <FieldDescription>Optional description</FieldDescription>
    <FieldControl>
      <Input name="name" />
    </FieldControl>
  </Field>
);
const progress: JSX.Element = <Progress aria-label="Copying" value={1} max={4} />;
const avatar: JSX.Element = <Avatar name="Ada Lovelace" size="small" />;
const link: JSX.Element = <Link href="#docs">Docs</Link>;
const slider: JSX.Element = (
  <Slider aria-label="Volume" defaultValue={40}>
    <SliderControl />
    <SliderTrack>
      <SliderThumb />
    </SliderTrack>
    <SliderValue />
  </Slider>
);
const numberInput: JSX.Element = (
  <NumberInput defaultValue={2} min={1} max={12}>
    <NumberInputDecrement />
    <NumberInputControl />
    <NumberInputIncrement />
  </NumberInput>
);
const emptyNumber: JSX.Element = (
  <NumberInput value={null}>
    <NumberInputControl />
  </NumberInput>
);
const invalidSlider: JSX.Element = (
  // @ts-expect-error A native range always has a numeric value.
  <Slider value={null}>
    <SliderControl />
  </Slider>
);
const oldSliderLabel: JSX.Element = (
  // @ts-expect-error Name a slider with FieldLabel or aria-label.
  <Slider label="Volume">
    <SliderControl />
  </Slider>
);
void emptyNumber;
void invalidSlider;
void oldSliderLabel;
const accordion: JSX.Element = (
  <Accordion>
    <AccordionItem value="general">
      <AccordionTrigger>General</AccordionTrigger>
      <AccordionContent>Body</AccordionContent>
    </AccordionItem>
  </Accordion>
);
const tree: JSX.Element = (
  <TreeView
    aria-label="Project files"
    mode="multiple"
    items={[]}
    defaultValue={["docs"]}
    controller={createTreeViewController("multiple")}
  />
);
const invalidTree: JSX.Element = (
  // @ts-expect-error Multiple selection requires an array or null.
  <TreeView aria-label="Files" mode="multiple" items={[]} value="docs" />
);
void tree;
void invalidTree;
const table: JSX.Element = (
  <Table
    aria-label="Files"
    columns={[{ id: "name", header: "Name", sortable: true }]}
    rows={[{ id: "a", cells: ["alpha.md"] }]}
  />
);
const editableChoices: JSX.Element = (
  <div>
    <Autocomplete items={[]} defaultValue="Any text">
      <AutocompleteInput aria-label="Draft title" />
    </Autocomplete>
    <Combobox items={[]} defaultValue={null}>
      <ComboboxInput aria-label="Search projects" />
    </Combobox>
  </div>
);
// @ts-expect-error Editable choices accept items through the shared collection contract.
const retiredSuggestions: JSX.Element = <Autocomplete items={[]} suggestions={[]} />;
void editableChoices;
void retiredSuggestions;
const menuButton: JSX.Element = (
  <Menu>
    <MenuTrigger>Export</MenuTrigger>
    <MenuContent>
      <MenuItem>Plain text</MenuItem>
    </MenuContent>
  </Menu>
);
const contextMenu: JSX.Element = (
  <ContextMenu>
    <ContextMenuTrigger>Region</ContextMenuTrigger>
    <MenuContent>
      <MenuItem>Open</MenuItem>
    </MenuContent>
  </ContextMenu>
);
void progress;
void avatar;
void link;
void slider;
void numberInput;
void accordion;
void table;
void menuButton;
void contextMenu;
// @ts-expect-error Avatar sizes are the three control scales.
const invalidAvatar: JSX.Element = <Avatar name="Ada" size="tiny" />;
void invalidAvatar;
const dialog: JSX.Element = (
  <Dialog>
    <DialogContent aria-labelledby="dialog-title">
      <DialogPanel render={(part) => <form {...part} />}>
        <PageFrameHeader>
          <DialogHeader>
            <DialogHeaderIdentity>
              <DialogHeaderTitle>{"Confirm"}</DialogHeaderTitle>
            </DialogHeaderIdentity>
          </DialogHeader>
        </PageFrameHeader>

        <Textarea name="reason" />
        <DialogActions>
          <Button variant="quiet">Cancel</Button>
        </DialogActions>
      </DialogPanel>
    </DialogContent>
  </Dialog>
);
const framedBody: JSX.Element = (
  <PageFrame variant="workspace" scrollOwner="layout">
    <PageFrameHeader>
      <DialogHeader>
        <DialogHeaderIdentity>
          <DialogHeaderTitle>{"Body"}</DialogHeaderTitle>
        </DialogHeaderIdentity>
      </DialogHeader>
    </PageFrameHeader>
    Content
  </PageFrame>
);
const drawer: JSX.Element = (
  <Drawer open={false} onOpenChange={() => {}}>
    <DrawerContent aria-label="Navigation">
      <PageFrame variant="workspace" scrollOwner="layout">
        <PageFrameHeader>
          <DialogHeader>
            <DialogHeaderIdentity>
              <DialogHeaderTitle>{"Navigation"}</DialogHeaderTitle>
            </DialogHeaderIdentity>
          </DialogHeader>
        </PageFrameHeader>
        Content
      </PageFrame>
    </DrawerContent>
  </Drawer>
);
// @ts-expect-error Main body scrolling retains finite ownership choices.
const invalidFrame: JSX.Element = <PageFrame scrollOwner="both">Content</PageFrame>;
void framedBody;
void drawer;
void invalidFrame;
const navItem: JSX.Element = (
  <NavItem current>
    <NavItemLabel>Event stream</NavItemLabel>
    <NavItemBadge>3</NavItemBadge>
  </NavItem>
);
const separator: JSX.Element = <Separator orientation="vertical" />;
const toolbar: JSX.Element = (
  <Toolbar aria-label="Edit tools" orientation="vertical">
    {iconButton}
  </Toolbar>
);

const ComponentWithChildren: Component<{ children?: Child }> = ({ children }) => children;
const composed: JSX.Element = (
  <ComponentWithChildren>
    {button}
    {iconButton}
    {emptyState}
    {card}
    {badge}
    {field}
    {dialog}
    {navItem}
    {separator}
    {toolbar}
  </ComponentWithChildren>
);

void composed;

// @ts-expect-error IconButton requires an accessible label.
const _missingLabel = <IconButton>×</IconButton>;
