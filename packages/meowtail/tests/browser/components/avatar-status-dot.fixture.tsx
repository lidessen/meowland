import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { Avatar, StatusDot } from "../../../src/components";
import { createMeowtail } from "../../../src/registry/factory";
import { defineMeowtailTheme, standardOptions } from "../../../src/theme";

export interface MountOptions {
  scheme?: "light" | "dark";
}

export interface UpdateDots {
  src?: string;
  status?: "success" | "error";
}

const portrait =
  "data:image/svg+xml," +
  encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24"><rect width="24" height="24" fill="#c81e1e"/></svg>`,
  );
const broken = "data:image/png;base64,AAAA";

export function mountAvatarStatusDots({ scheme = "light" }: MountOptions = {}) {
  const theme = defineMeowtailTheme();
  const host = document.getElementById("host")!;
  for (const [name, value] of Object.entries(
    themeAttributes(theme, standardOptions.select({ scheme, density: "compact" })),
  ))
    host.setAttribute(name, value);
  const stylesheet = document.createElement("style");
  stylesheet.textContent = theme.cssText;
  document.head.append(stylesheet);

  const src = signal<string | undefined>(portrait);
  const status = signal<"success" | "error">("success");

  createWebRenderer(createRuntime({ plugins: [createMeowtail()] })).render(
    <div>
      <div
        id="report-row"
        style={{ display: "flex", alignItems: "center", gap: "8px", width: "220px" }}
      >
        <Avatar name="Ada Lovelace" src={src} size="small" />
        <span
          style={{
            flex: "1 1 auto",
            minWidth: "0",
            overflow: "hidden",
            textOverflow: "ellipsis",
            whiteSpace: "nowrap",
          }}
        >
          Ada Lovelace · quarterly reliability report
        </span>
        <StatusDot status={status} />
      </div>
      <div id="semantics">
        <Avatar name="Ada Lovelace" alt="" />
        <StatusDot status="error" />
        <StatusDot status="error" role="img" aria-label="Failed" />
      </div>
      <span
        id="token-success"
        style={{
          display: "inline-block",
          width: "8px",
          height: "8px",
          backgroundColor: "var(--ui-status-success)",
        }}
      />
      <span
        id="token-danger"
        style={{
          display: "inline-block",
          width: "8px",
          height: "8px",
          backgroundColor: "var(--ui-status-danger)",
        }}
      />
    </div>,
    host,
  );

  Object.assign(window, {
    updateAvatarStatusDots(next: UpdateDots) {
      if ("src" in next) src.value = next.src;
      if (next.status !== undefined) status.value = next.status;
    },
  });
}

Object.assign(window, { mountAvatarStatusDots });
