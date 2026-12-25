import * as shiki from "shiki/core";
import * as engine from "shiki/engine/javascript";
import type { Grammar, GrammarLoader, HighlightSpan } from "./syntax-highlight";

// Fixed grammar probes initialize scanners before user content enters Shiki's
// per-line budget. These are trusted constants, not caller-controlled input.
const warmups: Record<Grammar, string> = {
  typescript: 'const value: string = "ready"; // comment',
  javascript: 'const value = "ready"; // comment',
  tsx: 'const view = <div title="ready">{42}</div>;',
  json: '{"ready":true,"value":42}',
  shellscript: 'printf "%s\\n" "$value" # comment',
  python: 'value = "ready" # comment\nprint(value)',
  go: 'package main\nfunc main() { println("ready") }',
  rust: 'fn main() { println!("ready"); }',
  yaml: 'ready: true\nvalue: "text"',
  html: '<div title="ready">text</div>',
  css: ".ready { color: red; } /* comment */",
  sql: "SELECT 'ready', 42 FROM example; -- comment",
  markdown: "# Ready\n**text** and `code`\n[link](https://example.com)",
};
let core: shiki.HighlighterCore | undefined;
const loaded = new Map<Grammar, Promise<void>>();
function highlighter() {
  core ??= shiki.createHighlighterCoreSync({
    themes: [
      shiki.createCssVariablesTheme({
        name: "meowtail",
        variablePrefix: "--meowtail-code-",
        fontStyle: true,
      }),
    ],
    langs: [],
    engine: engine.createJavaScriptRegexEngine({
      forgiving: true,
      regexConstructor: (pattern) =>
        engine.defaultJavaScriptRegexConstructor(pattern, {
          lazyCompileLength: Number.POSITIVE_INFINITY,
        }),
    }),
  });
  return core;
}
export async function tokenize(
  code: string,
  lang: Grammar,
  loadGrammar: GrammarLoader,
): Promise<HighlightSpan[] | undefined> {
  try {
    const instance = highlighter();
    if (!loaded.has(lang))
      loaded.set(
        lang,
        loadGrammar()
          .then((module) => {
            instance.loadLanguageSync(module.default);
            instance.codeToTokensBase(warmups[lang], {
              lang,
              theme: "meowtail",
              tokenizeTimeLimit: 0,
            });
          })
          .catch((error) => {
            loaded.delete(lang);
            throw error;
          }),
      );
    await loaded.get(lang);
    const lines = instance.codeToTokensBase(code, { lang, theme: "meowtail" });
    const endings = code.match(/\r\n|\n|\r/g) ?? [];
    const result = lines.flatMap((line, index) => [
      ...line.map((token) => ({
        text: token.content,
        color: token.color,
        fontStyle: token.fontStyle,
      })),
      ...(index < endings.length ? [{ text: endings[index]! }] : []),
    ]);
    // Tokenizer limits and newline normalization must never alter displayed content.
    return result.map((span) => span.text).join("") === code ? result : undefined;
  } catch {
    return undefined;
  }
}
