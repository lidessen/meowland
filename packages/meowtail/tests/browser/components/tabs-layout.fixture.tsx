import { createRuntime, h, keyed } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { Tabs, TabsIndicator, TabsList, TabsTab } from "../../../src/components/tabs";
import { defineMeowtailTheme, standardOptions } from "../../../src/theme";

export function mountTabs({
  orientation = "horizontal",
  direction = "ltr",
  indicator = true,
}: {
  orientation?: "horizontal" | "vertical";
  direction?: "ltr" | "rtl";
  indicator?: boolean;
}) {
  const theme = defineMeowtailTheme();
  const host = document.getElementById("host")!;
  host.dir = direction;
  for (const [name, value] of Object.entries(
    themeAttributes(theme, standardOptions.select({ scheme: "light" })),
  ))
    host.setAttribute(name, value);
  const stylesheet = document.createElement("style");
  stylesheet.textContent = theme.cssText;
  document.head.append(stylesheet);

  const items = signal(["a", "settings", "files", "notes"]);
  const value = signal<string | null>("a");
  const badge = signal("");
  const labels: Record<string, string> = {
    a: "A",
    settings: "Project notification settings",
    files: "Files",
    notes: "Notes",
    activity: "Activity",
  };
  createWebRenderer(createRuntime()).render(
    <Tabs value={value} activation="manual" orientation={orientation}>
      <TabsList aria-label="Project views">
        {indicator && <TabsIndicator />}
        {keyed(
          items,
          (item) => item,
          (item) => {
            const key = item.value;
            return (
              <TabsTab value={key} id={key}>
                {labels[key]}
                {key === "a" && <span>{badge}</span>}
              </TabsTab>
            );
          },
        )}
      </TabsList>
    </Tabs>,
    host,
  );
  Object.assign(window, {
    updateTabs(next: { value?: string; items?: string[]; badge?: string }) {
      if (next.value !== undefined) value.value = next.value;
      if (next.items !== undefined) items.value = next.items;
      if (next.badge !== undefined) badge.value = next.badge;
    },
  });
}
Object.assign(window, { mountTabs });
