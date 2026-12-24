import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { Progress } from "../../../src/components/progress";
import { Spinner } from "../../../src/components/spinner";
import { createMeowtail } from "../../../src/registry/factory";
import { defineMeowtailTheme, standardOptions } from "../../../src/theme";

const theme = defineMeowtailTheme();
const host = document.getElementById("host")!;
for (const [name, value] of Object.entries(
  themeAttributes(theme, standardOptions.select({ scheme: "light" })),
)) {
  host.setAttribute(name, value);
}
const style = document.createElement("style");
style.textContent = theme.cssText;
document.head.append(style);

const runtime = createRuntime({ plugins: [createMeowtail()] });
createWebRenderer(runtime).render(
  <div style="display: grid; gap: 16px; width: 220px; padding: 12px;">
    <section id="bar-cases" style="display: grid; gap: 8px;">
      <Progress id="bar-nan" aria-label="Syncing" value={Number.NaN} max={100} />
      <Progress id="bar-max-zero" aria-label="Empty quota" value={5} max={0} />
      <Progress id="bar-over" aria-label="Over limit" value={150} max={100} />
      <Progress id="bar-indet-warn" aria-label="Retrying" tone="warning" />
      <div id="bar-rtl-wrap" dir="rtl">
        <Progress id="bar-rtl-indet" aria-label="RTL loading" />
      </div>
    </section>

    <section id="ring-cases" style="display: flex; align-items: center; gap: 8px; width: 180px;">
      <Progress id="ring-det" shape="ring" aria-label="Goal completion" value={42} max={100}>
        {"123456/999999"}
      </Progress>
      <Progress id="ring-indet" shape="ring" tone="danger" aria-label="Loading ring" />
      <span style="flex: 1 1 auto; min-width: 0; overflow-wrap: anywhere;">
        LongUnbreakableReportMetricIdentifierThatPressuresTheRow
      </span>
    </section>

    <section id="spinner-cases" style="display: grid; gap: 8px; width: 180px;">
      <div style="display: flex; align-items: flex-start;">
        <Spinner id="spinner-empty" />
      </div>
      <div style="display: flex; align-items: flex-start;">
        <Spinner id="spinner-long">
          Synchronizing_unbreakable_workspace_report_identifier_eu_west_04
        </Spinner>
      </div>
      <div style="display: flex; align-items: flex-start;">
        <Spinner id="spinner-labeled" aria-label="Background refresh" />
      </div>
    </section>
  </div>,
  host,
);
