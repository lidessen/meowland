import { expect, test } from "bun:test";
import { h, defaultRuntime } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import { signal } from "meowjsx/signal";
import { Stat, StatLabel, StatValue, StatDetail } from "../../../src";
import { createMeowtail } from "../../../src/registry";

defaultRuntime.use(createMeowtail());

test("stat names its figure and keeps the supporting fact optional", () => {
  const html = renderToHtml(
    <Stat>
      <StatLabel>{"Active runs"}</StatLabel>
      <StatValue>{"3"}</StatValue>
      <StatDetail>{"Across 2 projects"}</StatDetail>
    </Stat>,
  );
  expect(html).toMatch(/data-slot="stat-label"[^>]*>Active runs</);
  expect(html).toMatch(/data-slot="stat-value"[^>]*>3</);
  expect(html).toContain("Across 2 projects");
  expect(html).not.toContain("<a");
  expect(
    renderToHtml(
      <Stat>
        <StatLabel>{"Goals"}</StatLabel>
        <StatValue>{"unknown"}</StatValue>
      </Stat>,
    ),
  ).not.toContain("stat-detail");
});

test("stat links to the records it counts and keeps a live figure", () => {
  const count = signal("4");
  const html = renderToHtml(
    <Stat render={(part) => <a {...part} href="/tasks" />}>
      <StatLabel>{"Open tasks"}</StatLabel>
      <StatValue>{count}</StatValue>
    </Stat>,
  );
  expect(html).toMatch(/<a(?=[^>]*href="\/tasks")(?=[^>]*data-slot="stat")[^>]*>/);
  expect(html).toContain(">4<");
});
