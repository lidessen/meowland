import { expect, test } from "bun:test";
import { compactCssTemplates } from "./css-templates";

const compact = (source: string) => compactCssTemplates("fixture.js", source);

test("comments and indentation leave css templates", () => {
  expect(
    compact(
      "const a = css`\n  /* A note for readers. */\n  .a {\n    color: red;\n    margin: 0 auto;\n  }\n`;",
    ),
  ).toBe("const a = css`.a{color:red;margin:0 auto}`;");
});

test("a space beside an interpolation stays, and none is added", () => {
  expect(compact("css`\n  ${a} ${b} {\n    color: ${c};\n  }\n  ${a}.on{}`")).toBe(
    "css`${a} ${b}{color: ${c}}${a}.on{}`",
  );
});

test("spaces before colons are preserved while spaces after colons are dropped", () => {
  expect(compact('css`:where([data-meowcss-theme="meowtail"]) ::selection { color: red; }`')).toBe(
    'css`:where([data-meowcss-theme="meowtail"]) ::selection{color:red}`',
  );
  expect(compact("css`a :where(.b) { color: blue; }`")).toBe("css`a :where(.b){color:blue}`");
  expect(compact("css`@media (hover: hover) { .a { color: red; } }`")).toBe(
    "css`@media (hover:hover){.a{color:red}}`",
  );
});

test("empty custom property values preserve one space and their semicolon", () => {
  expect(compact("css`.a { --x: ; }`")).toBe("css`.a{--x: ;}`");
  expect(compact("css`.a { --x: }`")).toBe("css`.a{--x: }`");
  expect(compact("css`.a { --x:; }`")).toBe("css`.a{--x:;}`");
  expect(compact("css`.a { --x: ; --y: red; }`")).toBe("css`.a{--x: ;--y:red}`");
});

test("quoted strings, escapes and calc spacing are kept", () => {
  expect(
    compact(
      'css`.a::before { content: "  /* not a comment */  "; content: "a: b;"; width: calc(1px + 2px); }`',
    ),
  ).toBe(
    'css`.a::before{content:"  /* not a comment */  ";content:"a: b;";width:calc(1px + 2px)}`',
  );
  expect(compact('css`.a { content: "\\\\201C"; }`')).toBe('css`.a{content:"\\\\201C"}`');
});

test("a quoted string may span an interpolation", () => {
  expect(compact('css`.a { background: url("  ${path}  "); }`')).toBe(
    'css`.a{background:url("  ${path}  ")}`',
  );
});

test("other templates are untouched", () => {
  const source = "const a = html`\n  <p> /* x */ </p>\n`; const b = `  ${c}  `;";
  expect(compact(source)).toBe(source);
});

test("a comment that crosses an interpolation is refused", () => {
  expect(() => compact("css`/* ${a} */`")).toThrow("runs into an interpolation");
});

test("interpolations with braces, strings and nested templates are skipped whole", () => {
  expect(
    compact('css`\n  .a { width: ${f({ b: "}" })}; }\n  ${`x ${y}`} .b { }\n`; css`.c { }`'),
  ).toBe('css`.a{width: ${f({ b: "}" })}}${`x ${y}`} .b{}`; css`.c{}`');
});

test("the space tsc writes between the tag and the template is accepted", () => {
  expect(compact("css `\n  .a { }\n`")).toBe("css `.a{}`");
});
