import { describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { auditCSS } from "meowcss";
import { createRuntime, h } from "meowjsx";
import { renderToHtmlWithRuntime } from "meowjsx/web";
import { ChatBubble, createMeowtail, Message, Prose } from "../../../src/index";
import { AssistantMarkdown } from "../../../src/chat/assistant-markdown";
import {
  chatStyles,
  defineMeowtailTheme,
  standardAuditRules,
  standardUiTokenValues,
} from "../../../src/theme";
import { journalUiTokenValues } from "../../../src/theme/journal.tokens";
import { ottrUiTokenValues } from "../../../src/theme/ottr.tokens";
import { composeUiTokenValues } from "../../../src/theme/compose";
import { messageStyles } from "../../../src/theme/chat/message.styles";
import { chatProseStyles } from "../../../src/theme/chat/prose.styles";
import { proseStyles } from "../../../src/theme/shared/prose.styles";

type Specificity = [number, number, number];

function addSpec(a: Specificity, b: Specificity): Specificity {
  return [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
}

function compareSpec(a: Specificity, b: Specificity): number {
  return a[0] - b[0] || a[1] - b[1] || a[2] - b[2];
}

function maxSpecInList(list: string): Specificity {
  let best: Specificity = [0, 0, 0];
  for (const part of splitTopLevel(list, ",")) {
    const spec = selectorSpecificity(part);
    if (compareSpec(spec, best) > 0) best = spec;
  }
  return best;
}

function splitTopLevel(input: string, delimiter: string): string[] {
  const parts: string[] = [];
  let depth = 0;
  let quote: string | null = null;
  let start = 0;
  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i]!;
    if (quote) {
      if (ch === quote && input[i - 1] !== "\\") quote = null;
      continue;
    }
    if (ch === '"' || ch === "'") quote = ch;
    else if (ch === "(" || ch === "[") depth += 1;
    else if (ch === ")" || ch === "]") depth -= 1;
    else if (ch === delimiter && depth === 0) {
      parts.push(input.slice(start, i));
      start = i + 1;
    }
  }
  parts.push(input.slice(start));
  return parts;
}

function selectorSpecificity(raw: string): Specificity {
  let selector = raw.trim();
  let spec: Specificity = [0, 0, 0];
  // Strip functional pseudo-classes while honoring :where() = 0 and :is()/:not() = max arg.
  let out = "";
  for (let i = 0; i < selector.length; i += 1) {
    if (selector[i] === ":" && /[a-z]/i.test(selector[i + 1] ?? "")) {
      const fnMatch = selector.slice(i).match(/^:([a-z-]+)\(/i);
      if (fnMatch) {
        const name = fnMatch[1]!.toLowerCase();
        const openIdx = i + fnMatch[0].length - 1;
        let depth = 1;
        let j = openIdx + 1;
        while (j < selector.length && depth > 0) {
          if (selector[j] === "(") depth += 1;
          else if (selector[j] === ")") depth -= 1;
          j += 1;
        }
        const arg = selector.slice(openIdx + 1, j - 1);
        if (name === "is" || name === "not" || name === "has") {
          spec = addSpec(spec, maxSpecInList(arg));
        } else if (name !== "where") {
          spec = addSpec(spec, [0, 1, 0]);
        }
        i = j - 1;
        continue;
      }
    }
    out += selector[i];
  }
  selector = out.replace(/\[[^\]]*\]/g, () => {
    spec = addSpec(spec, [0, 1, 0]);
    return "";
  });
  selector = selector.replace(/#[a-z0-9_-]+/gi, () => {
    spec = addSpec(spec, [1, 0, 0]);
    return "";
  });
  selector = selector.replace(/\.[a-z0-9_-]+/gi, () => {
    spec = addSpec(spec, [0, 1, 0]);
    return "";
  });
  selector = selector.replace(/::[a-z-]+/gi, () => {
    spec = addSpec(spec, [0, 0, 1]);
    return "";
  });
  selector = selector.replace(/:[a-z-]+/gi, () => {
    spec = addSpec(spec, [0, 1, 0]);
    return "";
  });
  for (const token of selector.split(/[\s>+~]+/)) {
    if (token && token !== "*" && /^[a-z][a-z0-9-]*$/i.test(token)) {
      spec = addSpec(spec, [0, 0, 1]);
    }
  }
  return spec;
}

function evalPx(value: string, tokens: Record<string, string>): number {
  const trimmed = value.trim();
  if (trimmed === "0" || trimmed === "0px") return 0;
  let expr = trimmed.replace(/var\((--[a-z0-9-]+)\)/gi, (_, name: string) => {
    const resolved = tokens[name];
    if (resolved === undefined) throw new Error(`Missing token ${name} in ${trimmed}`);
    return resolved;
  });
  if (expr.startsWith("calc(") && expr.endsWith(")")) {
    expr = expr.slice(5, -1);
  }
  const unitless = expr.replace(/px\b/g, "");
  if (!/^[0-9.\s+\-*/()]+$/.test(unitless)) {
    throw new Error(`Unsupported length expression: ${value} -> ${unitless}`);
  }
  const result = Function(`"use strict"; return (${unitless});`)() as unknown;
  if (typeof result !== "number" || !Number.isFinite(result)) {
    throw new Error(`Non-numeric length expression: ${value} -> ${String(result)}`);
  }
  return result;
}

interface ParsedRule {
  selector: string;
  spec: Specificity;
  order: number;
  declarations: Record<string, string>;
}

function collectScopedRules(cssText: string): ParsedRule[] {
  const win = new Window({ width: 1280, height: 800 });
  const style = win.document.createElement("style");
  style.textContent = cssText;
  win.document.head.appendChild(style);
  const rootRules = Array.from(style.sheet?.cssRules ?? []);
  const parsed: ParsedRule[] = [];
  let order = 0;

  const visit = (
    rules: ArrayLike<{
      cssRules?: ArrayLike<unknown>;
      selectorText?: string;
      style?: Record<string, string>;
    }>,
  ) => {
    for (let i = 0; i < rules.length; i += 1) {
      const rule = rules[i] as {
        constructor?: { name?: string };
        media?: { mediaText?: string };
        cssRules?: ArrayLike<{
          selectorText?: string;
          style?: { length: number; [n: number]: string; getPropertyValue: (k: string) => string };
        }>;
        selectorText?: string;
        style?: { length: number; [n: number]: string; getPropertyValue: (k: string) => string };
      };
      // Skip media overrides so we evaluate the desktop standard baseline.
      if (rule.constructor?.name === "CSSMediaRule") continue;
      if (rule.constructor?.name === "CSSContainerRule") continue;
      if (!rule.selectorText && rule.cssRules) {
        visit(rule.cssRules as never);
        continue;
      }
      if (!rule.selectorText || !rule.style) continue;
      const declarations: Record<string, string> = {};
      for (let j = 0; j < rule.style.length; j += 1) {
        const prop = rule.style[j]!;
        declarations[prop] = rule.style.getPropertyValue(prop);
      }
      for (const selector of splitTopLevel(rule.selectorText, ",")) {
        const s = selector.trim();
        if (!s) continue;
        parsed.push({
          selector: s,
          spec: selectorSpecificity(s),
          order,
          declarations,
        });
        order += 1;
      }
    }
  };
  visit(rootRules as never);
  return parsed;
}

interface Matchable {
  matches: (selector: string) => boolean;
}

function resolveProp(el: Matchable, prop: string, rules: ParsedRule[]): string | undefined {
  let winner: { spec: Specificity; order: number; value: string } | undefined;
  for (const rule of rules) {
    const value = rule.declarations[prop];
    if (value === undefined) continue;
    let matches = false;
    try {
      matches = el.matches(rule.selector);
    } catch {
      continue;
    }
    if (!matches) continue;
    if (
      !winner ||
      compareSpec(rule.spec, winner.spec) > 0 ||
      (compareSpec(rule.spec, winner.spec) === 0 && rule.order > winner.order)
    ) {
      winner = { spec: rule.spec, order: rule.order, value };
    }
  }
  return winner?.value;
}

function measureRhythm(container: Matchable, rules: ParsedRule[], tokens: Record<string, string>) {
  const display = resolveProp(container, "display", rules);
  const gap =
    display === "grid"
      ? evalPx(
          resolveProp(container, "row-gap", rules) ?? resolveProp(container, "gap", rules) ?? "0px",
          tokens,
        )
      : 0;
  const marginTop = (el: Matchable) =>
    evalPx(resolveProp(el, "margin-top", rules) ?? "0px", tokens);
  const marginBottom = (el: Matchable) =>
    evalPx(resolveProp(el, "margin-bottom", rules) ?? "0px", tokens);
  const between = (prev: Matchable, next: Matchable) =>
    display === "grid"
      ? marginBottom(prev) + gap + marginTop(next)
      : Math.max(marginBottom(prev), marginTop(next));
  return { display, gap, marginTop, marginBottom, between };
}

function renderDom(vnode: unknown) {
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const html = renderToHtmlWithRuntime(runtime, vnode as never);
  const win = new Window({ width: 1280, height: 800 });
  win.document.body.innerHTML = `<div data-meowcss-theme="meowtail" data-meowcss-scope>${html}</div>`;
  return win.document;
}

describe("prose and chat bubble vertical rhythm", () => {
  const theme = defineMeowtailTheme({ families: [chatStyles] });
  const rules = collectScopedRules(theme.cssText);
  const standardTokens = {
    "--ui-space-prose": standardUiTokenValues.space.prose,
    "--ui-space-section": standardUiTokenValues.space.section,
    "--ui-space-group": standardUiTokenValues.space.group,
  };

  test("ChatBubble directly hosting paragraphs restores p+p spacing and heading rhythm", () => {
    const doc = renderDom(
      h(
        ChatBubble,
        null,
        h("h2", { id: "h-first" }, "Overview"),
        h("p", { id: "p-after-first-h" }, "Intro paragraph."),
        h("p", { id: "p-second" }, "Second paragraph."),
        h("h2", { id: "h-mid" }, "Details"),
        h("h3", { id: "h-sub" }, "Sub-details"),
        h("p", { id: "p-after-sub" }, "Detail paragraph."),
        h("h2", { id: "h-last" }, "Trailing heading"),
      ),
    );
    const bubble = doc.querySelector('[data-slot="chat-bubble"]')!;
    const m = measureRhythm(bubble, rules, standardTokens);
    const hFirst = doc.getElementById("h-first")!;
    const pAfterFirstH = doc.getElementById("p-after-first-h")!;
    const pSecond = doc.getElementById("p-second")!;
    const hMid = doc.getElementById("h-mid")!;
    const hSub = doc.getElementById("h-sub")!;
    const pAfterSub = doc.getElementById("p-after-sub")!;
    const hLast = doc.getElementById("h-last")!;

    expect(m.marginTop(hFirst)).toBe(0);
    expect(m.marginBottom(hFirst)).toBe(0);
    expect(m.between(hFirst, pAfterFirstH)).toBe(6);
    expect(m.between(pAfterFirstH, pSecond)).toBe(12);
    expect(m.between(pSecond, hMid)).toBe(26);
    expect(m.between(hMid, hSub)).toBe(6);
    expect(m.between(hSub, pAfterSub)).toBe(6);
    expect(m.between(pAfterSub, hLast)).toBe(26);
    expect(m.marginBottom(hLast)).toBe(0);
    expect(resolveProp(pSecond, "white-space", rules)).toBe("pre-wrap");
  });

  test("single-paragraph and plain ChatBubble messages keep zero outer paragraph margins", () => {
    const doc = renderDom(
      h(
        "div",
        null,
        h(
          Message,
          { role: "user", author: "You" },
          h("p", { id: "user-single" }, "Just one question."),
        ),
        h(
          Message,
          { role: "assistant", author: "Assistant" },
          h("p", { id: "assistant-single" }, "Just one reply."),
        ),
        h(Message, { role: "user", author: "You" }, "Plain text message."),
      ),
    );
    for (const id of ["user-single", "assistant-single"]) {
      const el = doc.getElementById(id)!;
      expect(evalPx(resolveProp(el, "margin-top", rules) ?? "0px", standardTokens)).toBe(0);
      expect(evalPx(resolveProp(el, "margin-bottom", rules) ?? "0px", standardTokens)).toBe(0);
      expect(resolveProp(el, "white-space", rules)).toBe("pre-wrap");
    }
  });

  test("grid-based Prose and AssistantMarkdown share 26px / 12px / 6px vertical rhythm", () => {
    const mdText = [
      "## Lead heading",
      "",
      "First paragraph.",
      "",
      "Second paragraph.",
      "",
      "## Next heading",
      "",
      "```ts",
      "const value = 1;",
      "```",
      "",
      "## Closing heading",
    ].join("\n");

    const doc = renderDom(
      h(
        "div",
        null,
        h(
          Prose,
          { id: "prose-root" },
          h("h2", { id: "prose-h1" }, "Lead"),
          h("p", { id: "prose-p1" }, "First."),
          h("p", { id: "prose-p2" }, "Second."),
          h("h2", { id: "prose-h2" }, "Next"),
          h("h3", { id: "prose-h3" }, "Sub"),
          h("p", { id: "prose-p3" }, "After sub."),
          h("h2", { id: "prose-h-last" }, "Last"),
        ),
        h(
          Message,
          { role: "assistant", author: "Assistant" },
          h(AssistantMarkdown, { text: mdText }),
        ),
        h(
          Message,
          { role: "assistant", author: "Assistant", surface: "none" },
          h(
            Prose,
            { id: "nested-prose" },
            h("h2", { id: "nested-h1" }, "Nested"),
            h("p", { id: "nested-p1" }, "First."),
            h("p", { id: "nested-p2" }, "Second."),
          ),
        ),
      ),
    );

    const prose = doc.getElementById("prose-root")!;
    const pm = measureRhythm(prose, rules, standardTokens);
    expect(pm.display).toBe("grid");
    expect(pm.gap).toBe(12);
    expect(pm.marginTop(doc.getElementById("prose-h1")!)).toBe(0);
    expect(pm.between(doc.getElementById("prose-h1")!, doc.getElementById("prose-p1")!)).toBe(6);
    expect(pm.between(doc.getElementById("prose-p1")!, doc.getElementById("prose-p2")!)).toBe(12);
    expect(pm.between(doc.getElementById("prose-p2")!, doc.getElementById("prose-h2")!)).toBe(26);
    expect(pm.between(doc.getElementById("prose-h2")!, doc.getElementById("prose-h3")!)).toBe(6);
    expect(pm.between(doc.getElementById("prose-h3")!, doc.getElementById("prose-p3")!)).toBe(6);
    expect(pm.between(doc.getElementById("prose-p3")!, doc.getElementById("prose-h-last")!)).toBe(
      26,
    );
    expect(pm.marginBottom(doc.getElementById("prose-h-last")!)).toBe(0);

    const md = doc.querySelector('[data-slot="assistant-markdown"]')!;
    const children = Array.from(md.children);
    expect(children.map((el) => el.tagName)).toEqual(["H2", "P", "P", "H2", "FIGURE", "H2"]);
    const mm = measureRhythm(md, rules, standardTokens);
    expect(mm.display).toBe("grid");
    expect(mm.gap).toBe(12);
    expect(mm.marginTop(children[0]!)).toBe(0);
    expect(mm.between(children[0]!, children[1]!)).toBe(6);
    expect(mm.between(children[1]!, children[2]!)).toBe(12);
    expect(mm.between(children[2]!, children[3]!)).toBe(26);
    expect(mm.between(children[3]!, children[4]!)).toBe(6);
    expect(mm.between(children[4]!, children[5]!)).toBe(26);
    expect(mm.marginBottom(children[5]!)).toBe(0);

    // A Prose block inside Message must not lose its heading spacing to message.styles.ts.
    const nestedProse = doc.getElementById("nested-prose")!;
    const nm = measureRhythm(nestedProse, rules, standardTokens);
    expect(nm.between(doc.getElementById("nested-h1")!, doc.getElementById("nested-p1")!)).toBe(6);
    expect(nm.between(doc.getElementById("nested-p1")!, doc.getElementById("nested-p2")!)).toBe(12);
  });

  test("derives heading spacing consistently from theme tokens across presets and passes audits", () => {
    const doc = renderDom(
      h(
        ChatBubble,
        null,
        h("p", { id: "p1" }, "One"),
        h("p", { id: "p2" }, "Two"),
        h("h2", { id: "h2" }, "Heading"),
        h("p", { id: "p3" }, "Three"),
      ),
    );
    const bubble = doc.querySelector('[data-slot="chat-bubble"]')!;
    const cases = [
      {
        name: "journal",
        space: journalUiTokenValues.space,
        expected: { after: 10, between: 20, before: 34 },
      },
      {
        name: "ottr",
        space: ottrUiTokenValues.space,
        expected: { after: 6, between: 12, before: 24 },
      },
      {
        name: "compact",
        space: composeUiTokenValues({ size: "compact" }).space,
        expected: { after: 5, between: 10, before: 21 },
      },
      {
        name: "relaxed",
        space: composeUiTokenValues({ size: "relaxed" }).space,
        expected: { after: 7, between: 14, before: 31 },
      },
    ];
    for (const item of cases) {
      const m = measureRhythm(bubble, rules, {
        "--ui-space-prose": String(item.space.prose),
        "--ui-space-section": String(item.space.section),
      });
      expect({
        name: item.name,
        after: m.between(doc.getElementById("h2")!, doc.getElementById("p3")!),
        between: m.between(doc.getElementById("p1")!, doc.getElementById("p2")!),
        before: m.between(doc.getElementById("p2")!, doc.getElementById("h2")!),
      }).toEqual({ name: item.name, ...item.expected });
    }

    expect(messageStyles.text).not.toContain("[object Object]");
    expect(chatProseStyles.text).not.toContain("[object Object]");
    expect(proseStyles.text).not.toContain("[object Object]");
    expect(auditCSS(theme.cssText, standardAuditRules)).toEqual([]);
  });
});
