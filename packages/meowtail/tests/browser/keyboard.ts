/** macOS WebKit uses Option+Tab to include buttons in sequential keyboard navigation. */
export function fullTabKey(browserName: string): "Alt+Tab" | "Tab" {
  return browserName === "webkit" && process.platform === "darwin" ? "Alt+Tab" : "Tab";
}
