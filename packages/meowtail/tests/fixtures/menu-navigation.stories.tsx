import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubTrigger,
  MenuSubContent,
  Stack,
} from "meowtail";
export const MenuNavigationStory = defineStory({
  id: "menu-navigation",
  title: "Menu · Keyboard exit from a form",
  component: "Menu",
  render() {
    const selected = signal(0),
      submitted = signal(0),
      controlled = signal(false),
      retained = signal(false);
    return (
      <form
        onSubmit={(event: Event) => {
          event.preventDefault();
          submitted.value++;
        }}
      >
        <Stack align="start">
          <Button>Before menu</Button>
          <Menu id="navigation-menu">
            <MenuTrigger render={(bindings) => <Button {...bindings}>Actions</Button>} />
            <MenuContent>
              <MenuItem
                onAction={() => {
                  selected.value++;
                }}
              >
                Remove item
              </MenuItem>
              <MenuSub>
                <MenuSubTrigger>Export format</MenuSubTrigger>
                <MenuSubContent>
                  <MenuItem
                    onAction={() => {
                      selected.value++;
                    }}
                  >
                    Plain text
                  </MenuItem>
                </MenuSubContent>
              </MenuSub>
            </MenuContent>
          </Menu>
          <Button>After menu</Button>
          <Button>Before controlled menu</Button>
          <Menu
            id="controlled-navigation-menu"
            open={controlled}
            onOpenChange={(next) => {
              controlled.value = next;
            }}
          >
            <MenuTrigger render={(bindings) => <Button {...bindings}>Controlled actions</Button>} />
            <MenuContent>
              <MenuItem
                onAction={() => {
                  selected.value++;
                }}
              >
                Controlled action
              </MenuItem>
            </MenuContent>
          </Menu>
          <Button>After controlled menu</Button>
          <Menu
            id="retained-menu"
            open={retained}
            onOpenChange={(next) => {
              if (next) retained.value = true;
            }}
          >
            <MenuTrigger render={(bindings) => <Button {...bindings}>Retained actions</Button>} />
            <MenuContent>
              <MenuItem
                onAction={() => {
                  selected.value++;
                }}
              >
                Retained action
              </MenuItem>
            </MenuContent>
          </Menu>
          <Button type="submit">Submit form</Button>
          <output aria-label="Menu action count">{selected}</output>
          <output aria-label="Form submit count">{submitted}</output>
        </Stack>
      </form>
    );
  },
});

export const MenuContractStory = defineStory({
  id: "menu-contract",
  title: "Menu · Native links and cancellation",
  component: "Menu",
  render() {
    const disabled = signal(true);
    const receipt = signal("None");
    return (
      <Stack align="start">
        <Button
          onAction={() => {
            disabled.value = false;
          }}
        >
          Enable menu item
        </Button>
        <Menu>
          <MenuTrigger>Native actions</MenuTrigger>
          <MenuContent>
            <MenuItem disabled={disabled}>Dynamic action</MenuItem>
            <MenuItem
              onAction={(details) => {
                details.cancel();
                receipt.value = `Canceled: ${details.source}`;
              }}
            >
              Canceled action
            </MenuItem>
            <MenuItem
              render={(bindings) => (
                <a {...bindings} href="#native-menu-target" target="_blank">
                  Native link
                </a>
              )}
            />
            <MenuItem
              onAction={(details) => {
                details.cancel();
                receipt.value = `Canceled link: ${details.source}`;
              }}
              render={(bindings) => (
                <a {...bindings} href="#canceled-link">
                  Canceled link
                </a>
              )}
            />
          </MenuContent>
        </Menu>
        <output aria-label="Action receipt">{receipt}</output>
      </Stack>
    );
  },
});
