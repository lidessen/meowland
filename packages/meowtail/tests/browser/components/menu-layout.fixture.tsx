import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import {
  Button,
  Menu,
  MenuContent,
  MenuIcon,
  MenuItem,
  MenuLabel,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from "../../../src/components";
import { Icon } from "../../../src/icons";
import { createMeowtail } from "../../../src/registry/factory";
import { defineMeowtailTheme, standardOptions } from "../../../src/theme";

export function mountMenuLayout() {
  const theme = defineMeowtailTheme();
  const host = document.getElementById("host")!;
  for (const [name, value] of Object.entries(
    themeAttributes(theme, standardOptions.select({ scheme: "light", density: "comfortable" })),
  ))
    host.setAttribute(name, value);
  const stylesheet = document.createElement("style");
  stylesheet.textContent = theme.cssText;
  document.head.append(stylesheet);

  const status = signal("Idle");

  createWebRenderer(createRuntime({ plugins: [createMeowtail()] })).render(
    <div style={{ padding: "16px", display: "flex", gap: "12px", alignItems: "flex-start" }}>
      <Menu id="menu-layout-long">
        <MenuTrigger
          render={(bindings) => (
            <Button variant="outline" {...bindings}>
              Long actions
            </Button>
          )}
        />
        <MenuContent>
          <MenuItem
            onAction={() => {
              status.value = "Selected long labeled action.";
            }}
          >
            <MenuIcon>
              <Icon name="file" />
            </MenuIcon>
            <MenuLabel>
              Export quarterly financial reliability summary spreadsheet with full annotations
            </MenuLabel>
            <MenuShortcut>Ctrl+E</MenuShortcut>
          </MenuItem>
          <MenuItem
            onAction={() => {
              status.value = "Selected unbroken token.";
            }}
          >
            export_quarterly_financial_summary_2026_final_v2_unbroken_identifier.json
          </MenuItem>
          <MenuSub>
            <MenuSubTrigger>
              <MenuIcon>
                <Icon name="copy" />
              </MenuIcon>
              <MenuLabel>Export format</MenuLabel>
              <MenuShortcut>Ctrl+Shift+E</MenuShortcut>
            </MenuSubTrigger>
            <MenuSubContent>
              <MenuItem
                onAction={() => {
                  status.value = "Selected Markdown.";
                }}
              >
                <MenuLabel>
                  Markdown archive bundle containing linked assets and metadata manifest
                </MenuLabel>
              </MenuItem>
              <MenuSub>
                <MenuSubTrigger>
                  <MenuLabel>More formats</MenuLabel>
                </MenuSubTrigger>
                <MenuSubContent>
                  <MenuItem
                    onAction={() => {
                      status.value = "Selected Plain text.";
                    }}
                  >
                    Plain text
                  </MenuItem>
                </MenuSubContent>
              </MenuSub>
            </MenuSubContent>
          </MenuSub>
        </MenuContent>
      </Menu>

      <Menu id="menu-layout-compact">
        <MenuTrigger
          render={(bindings) => (
            <Button variant="outline" {...bindings}>
              Compact actions
            </Button>
          )}
        />
        <MenuContent>
          <MenuSub>
            <MenuSubTrigger>Export format</MenuSubTrigger>
            <MenuSubContent>
              <MenuItem
                onAction={() => {
                  status.value = "Selected compact Markdown.";
                }}
              >
                Markdown
              </MenuItem>
            </MenuSubContent>
          </MenuSub>
          <MenuItem>Copy</MenuItem>
        </MenuContent>
      </Menu>

      <p role="status" id="menu-layout-status">
        {status}
      </p>
    </div>,
    host,
  );
}

Object.assign(window, { mountMenuLayout });
