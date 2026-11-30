import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  CommandTrigger,
  CommandPalette,
  CommandPaletteTrigger,
  CommandPaletteContent,
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
} from "meowtail";

export const ShortcutsV2 = defineStory({
  id: "shortcuts-v2",
  title: "Shortcut contracts",
  component: "CommandPalette",
  render() {
    const receipt = signal("none");
    const mounted = signal(true);
    const firstDisabled = signal(false);
    return (
      <div>
        <input aria-label="Writing" />
        <button
          id="native-open"
          onClick={() => (document.querySelector("#native-modal") as HTMLDialogElement).showModal()}
        >
          Open native modal
        </button>
        <dialog id="native-modal">
          <button
            id="native-close"
            onClick={() => (document.querySelector("#native-modal") as HTMLDialogElement).close()}
          >
            Close native modal
          </button>
        </dialog>
        <button
          id="unmount"
          onClick={() => {
            mounted.value = false;
          }}
        >
          Unmount
        </button>
        <output id="receipt">{receipt}</output>
        <CommandTrigger
          shortcut="mod+g"
          disabled={firstDisabled}
          onClick={() => {
            receipt.value = "first";
          }}
        >
          First
        </CommandTrigger>
        <CommandTrigger
          shortcut="mod+g"
          onClick={() => {
            receipt.value = "second";
          }}
        >
          Second
        </CommandTrigger>
        <button
          id="disable-first"
          onClick={() => {
            firstDisabled.value = true;
          }}
        >
          Disable first
        </button>
        {mapSignal(mounted, (shown) =>
          shown ? (
            <CommandPalette
              items={[
                { id: "save", label: "Save", shortcut: "mod+s" },
                { id: "disabled", label: "Disabled", shortcut: "mod+d", disabled: true },
                { id: "create", label: "Create", shortcut: "c" },
              ]}
              onRun={(id, details) => {
                receipt.value = `${id}:${details.source}`;
              }}
            >
              <CommandPaletteTrigger
                shortcut="mod+k"
                render={(bindings) => <CommandTrigger {...bindings}>Open palette</CommandTrigger>}
              />
              <CommandPaletteContent />
            </CommandPalette>
          ) : null,
        )}
        <Menu>
          <MenuTrigger shortcut="mod+m">Open menu</MenuTrigger>
          <MenuContent>
            <MenuItem
              shortcut="mod+s"
              onAction={(details) => {
                receipt.value = `menu:${details.source}`;
              }}
            >
              Save menu
            </MenuItem>
            <MenuItem
              shortcut="mod+d"
              disabled
              onAction={() => {
                receipt.value = "bad";
              }}
            >
              Disabled menu
            </MenuItem>
          </MenuContent>
        </Menu>
        <Menu>
          <MenuTrigger shortcut="mod+j">Other menu</MenuTrigger>
          <MenuContent>
            <MenuItem
              shortcut="mod+s"
              onAction={(details) => {
                receipt.value = `other:${details.source}`;
              }}
            >
              Other save
            </MenuItem>
          </MenuContent>
        </Menu>
      </div>
    );
  },
});
