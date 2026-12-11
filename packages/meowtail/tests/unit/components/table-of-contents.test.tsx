import { expect, test } from "bun:test";
import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  TableOfContents,
  type TableOfContentsItem,
} from "../../../src/components/table-of-contents";
import { mountComponent } from "./mount";

const introduction = { id: "intro", label: "Introduction", level: 2 } as const;
const notes = { id: "notes%20#draft", label: "Draft notes", level: 6 } as const;
const summary = { id: "summary", label: "Summary", level: 1 } as const;

test("TableOfContents preserves order and nests skipped levels under the nearest lower heading", () => {
  const appendix = { id: "appendix", label: "Appendix", level: 3 } as const;
  const { host, unmount } = mountComponent(
    <TableOfContents items={[introduction, notes, summary, appendix]} />,
  );
  try {
    const nav = host.querySelector("nav")!;
    expect(nav.getAttribute("aria-label")).toBe("On this page");
    expect([...nav.querySelectorAll("a")].map((link) => link.textContent)).toEqual([
      "Introduction",
      "Draft notes",
      "Summary",
      "Appendix",
    ]);
    expect(nav.querySelector(":scope > ol > li > ol > li > a")?.getAttribute("href")).toBe(
      "#notes%2520%23draft",
    );
    expect(nav.querySelector(":scope > ol > li:nth-child(2) > ol > li > a")?.textContent).toBe(
      "Appendix",
    );
    expect(nav.querySelectorAll("ol:not([hidden])")).toHaveLength(3);
    expect(nav.querySelector("[aria-current]")).toBeNull();
  } finally {
    unmount();
  }
});

test("TableOfContents updates landmark copy, heading branches and current location from Signals", async () => {
  const items = signal<readonly TableOfContentsItem[]>([]);
  const activeId = signal<string | null>("missing");
  const labels = signal({ navigation: "Document outline" });
  const labelledBy = signal<string | undefined>("outline-title");
  const { host, unmount } = mountComponent(
    <TableOfContents
      items={items}
      activeId={activeId}
      labels={labels}
      aria-labelledby={labelledBy}
    />,
  );
  try {
    const nav = host.querySelector("nav")!;
    expect(nav.getAttribute("aria-labelledby")).toBe("outline-title");
    expect(nav.hasAttribute("aria-label")).toBe(false);
    expect(nav.querySelector("ol")?.hidden).toBe(true);

    labelledBy.value = undefined;
    await Promise.resolve();
    expect(nav.getAttribute("aria-label")).toBe("Document outline");
    labels.value = { navigation: "Guide outline" };
    await Promise.resolve();
    expect(nav.getAttribute("aria-label")).toBe("Guide outline");

    items.value = [introduction, notes, summary];
    await Promise.resolve();
    const introductionLink = nav.querySelector('a[href="#intro"]')!;
    expect(nav.querySelector("[aria-current]")).toBeNull();
    activeId.value = notes.id;
    await Promise.resolve();
    expect(nav.querySelector('[aria-current="location"]')?.textContent).toBe("Draft notes");

    items.value = [{ ...introduction, label: "Start here" }, summary, notes];
    await Promise.resolve();
    expect(nav.querySelector('a[href="#intro"]')).toBe(introductionLink);
    expect(introductionLink.textContent).toBe("Start here");
    expect(nav.querySelector("li:nth-child(2) > ol > li > a[aria-current]")?.textContent).toBe(
      "Draft notes",
    );

    items.value = [introduction, summary];
    await Promise.resolve();
    expect(nav.querySelector("[aria-current]")).toBeNull();
    activeId.value = introduction.id;
    await Promise.resolve();
    expect(introductionLink.getAttribute("aria-current")).toBe("location");
    activeId.value = null;
    await Promise.resolve();
    expect(nav.querySelector("[aria-current]")).toBeNull();
  } finally {
    unmount();
  }
});
