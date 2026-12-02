import { expect, test } from "bun:test";
import { createRuntime, h, type Props } from "meowjsx";
import { unwrap, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  CodeBlock,
  codeLanguageName,
  CodeBlockActions,
  CodeBlockCaption,
  CodeBlockHeading,
  CodeBlockLanguage,
  CodeBlockTitle,
} from "../../../src/components/code-block";
import { createMeowtail } from "../../../src/registry";
import { mountComponent } from "./mount";

const click = { detail: 1, timeStamp: 0 } as unknown as MouseEvent;

test("code blocks escape executable markup and retain exact whitespace", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <CodeBlock language="html" code={"<script>x()</script>\n  trailing  "} />,
  );
  expect(html).toContain("&lt;script&gt;x()&lt;/script&gt;\n  trailing  ");
  expect(html).not.toContain("<script>");
  expect(html).toContain('<span data-slot="code-block-language">HTML</span>');
  expect(html).toContain('aria-label="Code content"');
  expect(html).toContain('data-wrap="false"');
  expect(html).toContain('aria-pressed="false"');
  const wrapped = createWebRenderer(createRuntime()).renderToHtml(
    <CodeBlock code="long line" defaultWrap />,
  );
  expect(wrapped).toContain('data-wrap="true"');
  expect(wrapped).toContain('aria-pressed="true"');
});

test("copy preserves raw code, prevents concurrent requests and exposes failures", async () => {
  for (const fail of [false, true]) {
    const copied: string[] = [];
    const code = "  raw\nline  ";
    const view = mountComponent(
      <CodeBlock
        code={code}
        onCopy={async (value) => {
          copied.push(value);
          if (fail) throw new Error("denied");
        }}
      />,
    );
    try {
      const [wrapButton, copyButton] = view.host.querySelectorAll("button");
      const pre = view.host.querySelector("pre")!;
      wrapButton!.click();
      await Promise.resolve();
      expect(pre.getAttribute("data-wrap")).toBe("true");
      expect(wrapButton!.getAttribute("aria-pressed")).toBe("true");
      wrapButton!.click();
      await Promise.resolve();
      expect(pre.getAttribute("data-wrap")).toBe("false");
      expect(wrapButton!.getAttribute("aria-pressed")).toBe("false");
      copyButton!.click();
      copyButton!.click();
      await new Promise((resolve) => setTimeout(resolve, 0));
      expect(copied).toEqual([code]);
      const message = fail ? "Copy failed; select the code and copy it manually." : "Copied";
      expect(view.host.querySelector('[data-slot="code-block-feedback"]')!.textContent).toBe(
        message,
      );
      expect(
        view.host.ownerDocument.querySelector(
          `[data-meowtail-announcer] [role="${fail ? "alert" : "status"}"]`,
        )?.textContent,
      ).toBe(message);
      expect(copyButton!.disabled).toBe(false);
    } finally {
      view.unmount();
    }
  }
});

test("title and caption parts appear in the header only when provided", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const renderer = createWebRenderer(runtime);
  const plain = renderer.renderToHtml(<CodeBlock language="typescript" code="const value = 1;" />);
  expect(plain).not.toContain('data-slot="code-block-title"');
  expect(plain).not.toContain('data-slot="code-block-caption"');
  expect(plain).toContain('data-slot="code-block-language">TypeScript</span>');

  const caption = signal("examples/authoring · TypeScript");
  const titled = renderer.renderToHtml(
    <CodeBlock language="typescript" code="const value = 1;">
      <CodeBlockHeading>
        <CodeBlockTitle>connection.ts</CodeBlockTitle>
        <CodeBlockCaption>{caption}</CodeBlockCaption>
        <CodeBlockLanguage />
      </CodeBlockHeading>
      <CodeBlockActions />
    </CodeBlock>,
  );
  expect(titled).toContain('data-slot="code-block-title">connection.ts</span>');
  expect(titled).toContain('data-slot="code-block-caption">examples/authoring · TypeScript</span>');
  expect(titled).toContain('data-slot="code-block-language">TypeScript</span>');
  const headerAt = titled.indexOf('data-slot="code-block-header"');
  const titleAt = titled.indexOf('data-slot="code-block-title"');
  const captionAt = titled.indexOf('data-slot="code-block-caption"');
  const languageAt = titled.indexOf('data-slot="code-block-language"');
  expect(headerAt).toBeGreaterThan(-1);
  expect(titleAt).toBeGreaterThan(headerAt);
  expect(captionAt).toBeGreaterThan(titleAt);
  expect(languageAt).toBeGreaterThan(captionAt);
  expect(languageAt).toBeLessThan(titled.indexOf("</figcaption>"));

  const titleOnly = renderer.renderToHtml(
    <CodeBlock code="const value = 1;">
      <CodeBlockHeading>
        <CodeBlockTitle>Single part</CodeBlockTitle>
        <CodeBlockLanguage />
      </CodeBlockHeading>
      <CodeBlockActions />
    </CodeBlock>,
  );
  expect(titleOnly).toContain('data-slot="code-block-title">Single part</span>');
  expect(titleOnly).not.toContain('data-slot="code-block-caption"');

  const captionOnly = renderer.renderToHtml(
    <CodeBlock code="bun add meowtail">
      <CodeBlockHeading>
        <CodeBlockCaption>A quiet supporting note</CodeBlockCaption>
        <CodeBlockLanguage />
      </CodeBlockHeading>
      <CodeBlockActions />
    </CodeBlock>,
  );
  expect(captionOnly).toContain('data-slot="code-block-caption">A quiet supporting note</span>');
  expect(captionOnly).not.toContain('data-slot="code-block-title"');
});

test("host actions render before the built-in controls and leave wrap and copy unchanged", async () => {
  const runtime = createRuntime();
  const buttons: Props[] = [];
  let pre: Props = {};
  runtime.use({
    render({ vnode }, next) {
      if (vnode.type === "button") buttons.push(vnode.props);
      if (vnode.type === "pre") pre = vnode.props;
      return next(vnode);
    },
  });
  const copied: string[] = [];
  createWebRenderer(runtime).renderToHtml(
    <CodeBlock
      code={"  raw\nline  "}
      onCopy={async (value) => {
        copied.push(value);
      }}
    >
      <CodeBlockHeading>
        <CodeBlockTitle>connection.ts</CodeBlockTitle>
        <CodeBlockCaption>examples/authoring</CodeBlockCaption>
        <CodeBlockLanguage />
      </CodeBlockHeading>
      <CodeBlockActions>
        <button type="button">Open in workbench</button>
      </CodeBlockActions>
    </CodeBlock>,
  );
  expect(buttons.length).toBe(3);
  expect(buttons[0].children).toBe("Open in workbench");
  // Built-in controls are icon buttons named for assistive technology.
  expect(unwrap(buttons[1]["aria-label"])).toBe("Soft wrap");
  expect(unwrap(buttons[2]["aria-label"])).toBe("Copy code");
  expect(unwrap(pre["data-wrap"])).toBe("false");
  (buttons[1].onClick as (event: Event) => void)(click);
  expect(unwrap(pre["data-wrap"])).toBe("true");
  expect(unwrap(buttons[1]["aria-pressed"])).toBe("true");
  (buttons[1].onClick as (event: Event) => void)(click);
  expect(unwrap(pre["data-wrap"])).toBe("false");
  await (buttons[2].onClick as (event: Event) => Promise<void>)(click);
  expect(copied).toEqual(["  raw\nline  "]);
});

test("language ids read as names, and unknown ids stay as given", () => {
  expect(codeLanguageName("ts")).toBe("TypeScript");
  expect(codeLanguageName(" SH ")).toBe("Shell");
  expect(codeLanguageName("yml")).toBe("YAML");
  expect(codeLanguageName("elixir")).toBe("elixir");
  expect(codeLanguageName(undefined)).toBe("Code");
  expect(codeLanguageName("  ")).toBe("Code");
});

test("code block supports compact size, line numbers, highlighted lines and diff lines", () => {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const renderer = createWebRenderer(runtime);
  const html = renderer.renderToHtml(
    <CodeBlock
      density="compact"
      language="typescript"
      code={"const a = 1;\nconst b = 2;\nconst c = 3;"}
      showLineNumbers
      highlightLines={[2]}
      diffLines={{ added: [3], removed: [1] }}
    />,
  );
  expect(html).toContain('data-option-code-block-density="compact"');
  expect(html).toContain('data-line-numbers="true"');
  expect(html).toContain('data-decorated="true"');
  expect(html).toContain('data-line="1"');
  expect(html).toContain('data-diff="removed"');
  expect(html).toContain('data-line="2"');
  expect(html).toContain('data-highlighted="true"');
  expect(html).toContain('data-line="3"');
  expect(html).toContain('data-diff="added"');
  expect(html).toContain('data-line-number="1"');
  expect(html).toContain('data-line-number="3"');
});

test("annotated code keeps its raw copy payload when signals change", async () => {
  const code = signal("first\n\n  last  \n");
  const lineNumbers = signal(false);
  const highlighted = signal<readonly number[]>([]);
  const copied: string[] = [];
  const view = mountComponent(
    <CodeBlock
      code={code}
      showLineNumbers={lineNumbers}
      highlightLines={highlighted}
      onCopy={async (value) => {
        copied.push(value);
      }}
    />,
  );
  try {
    const pre = view.host.querySelector("pre")!;
    expect(pre.querySelector("[data-line]")).toBeNull();
    lineNumbers.value = true;
    highlighted.value = [3];
    await Promise.resolve();
    expect(pre.querySelectorAll("[data-line-number]")).toHaveLength(4);
    expect(pre.querySelector('[data-line="3"]')?.getAttribute("data-highlighted")).toBe("true");
    expect(
      Array.from(pre.querySelectorAll("[data-line-text]"), (line) => line.textContent).join(""),
    ).toBe(code.value);
    code.value += "appended";
    const copy = view.host.querySelector('button[aria-label="Copy code"]')! as HTMLButtonElement;
    copy.click();
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(copied).toEqual([code.value]);
    lineNumbers.value = false;
    highlighted.value = [];
    await Promise.resolve();
    expect(pre.querySelector("[data-line]")).toBeNull();
  } finally {
    view.unmount();
  }
});
