import { expect, test } from "bun:test";
import { h } from "meowjsx";
import { RequestsInspectorPage } from "../../../blocks/list-detail-05";
import { ProxyRulesPage } from "../../../blocks/table-03";
import { exchanges } from "../../../blocks/proxy-gateway-data";
import { mountComponent } from "./mount";

function button(host: HTMLElement, label: string): HTMLButtonElement {
  const found = Array.from(host.querySelectorAll("button")).find(
    (node) => node.textContent?.replace(/\s+/g, "") === label.replace(/\s+/g, ""),
  );
  if (!found) throw new Error(`Missing button: ${label}`);
  return found;
}

test("request inspector selects the first failure and filters and replays the visible request", async () => {
  const replayed: string[] = [];
  const view = mountComponent(
    <RequestsInspectorPage onReplay={(exchange) => replayed.push(exchange.id)} />,
  );
  try {
    const failed = view.host.querySelector<HTMLButtonElement>('button[aria-label*="anthropic"]')!;
    expect(failed.getAttribute("aria-pressed")).toBe("true");
    expect(view.host.textContent).toContain("retry-after: 60");
    button(view.host, "1 failed").click();
    await Promise.resolve();
    expect(view.host.querySelectorAll('button[aria-label*=" ms"]')).toHaveLength(1);
    button(view.host, "Replay").click();
    await Promise.resolve();
    expect(replayed).toEqual([exchanges[1]!.id]);
    expect(view.host.textContent).toContain("Replay requested");
  } finally {
    view.unmount();
  }
});

test("rules keep staged toggles while changing selection and require validation before commit", async () => {
  const view = mountComponent(<ProxyRulesPage />);
  try {
    const commit = button(view.host, "Commit");
    expect(commit.disabled).toBe(true);
    const toggle = view.host.querySelector<HTMLInputElement>(
      'input[aria-label="Enable scrub-oauth"]',
    )!;
    toggle.click();
    button(view.host, "rewrite-host Host").click();
    await Promise.resolve();
    expect(toggle.checked).toBe(false);
    expect(view.host.textContent).toContain("match: api.example.com");
    button(view.host, "Validate").click();
    await Promise.resolve();
    expect(commit.disabled).toBe(false);
    commit.click();
    await Promise.resolve();
    expect(view.host.textContent).toContain("Committed locally");
    toggle.click();
    await Promise.resolve();
    expect(commit.disabled).toBe(true);
  } finally {
    view.unmount();
  }
});
