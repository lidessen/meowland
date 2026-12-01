import type { BrowserContext } from "@playwright/test";

/** WebKit accepts writes from trusted activation and only exposes the read grant. */
export function grantClipboard(context: BrowserContext, browserName: string): Promise<void> {
  return context.grantPermissions(
    browserName === "webkit" ? ["clipboard-read"] : ["clipboard-read", "clipboard-write"],
  );
}
