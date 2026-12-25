const grammars = {
  typescript: () => import("@shikijs/langs/typescript"),
  javascript: () => import("@shikijs/langs/javascript"),
  tsx: () => import("@shikijs/langs/tsx"),
  json: () => import("@shikijs/langs/json"),
  shellscript: () => import("@shikijs/langs/shellscript"),
  python: () => import("@shikijs/langs/python"),
  go: () => import("@shikijs/langs/go"),
  rust: () => import("@shikijs/langs/rust"),
  yaml: () => import("@shikijs/langs/yaml"),
  html: () => import("@shikijs/langs/html"),
  css: () => import("@shikijs/langs/css"),
  sql: () => import("@shikijs/langs/sql"),
  markdown: () => import("@shikijs/langs/markdown"),
};
export type Grammar = keyof typeof grammars;
export type GrammarLoader = (typeof grammars)[Grammar];
type Language = Grammar | "jsx";
const aliases: Record<string, Language> = {
  ts: "typescript",
  js: "javascript",
  sh: "shellscript",
  bash: "shellscript",
  shell: "shellscript",
  py: "python",
  yml: "yaml",
  md: "markdown",
  rs: "rust",
};
export function highlightLanguage(language?: string): Language | undefined {
  const hint = language?.trim().toLowerCase();
  if (!hint) return undefined;
  return hint === "jsx" || Object.hasOwn(grammars, hint) ? (hint as Language) : aliases[hint];
}
export interface HighlightSpan {
  text: string;
  color?: string;
  fontStyle?: number;
}
/** Unknown or unavailable grammars fall back to the caller's unchanged plain text. */
export async function highlightCode(
  code: string,
  language?: string,
): Promise<HighlightSpan[] | undefined> {
  const sourceLanguage = highlightLanguage(language);
  if (!sourceLanguage) return undefined;
  // TSX accepts JSX syntax, so both names share one loaded TextMate grammar.
  const lang = sourceLanguage === "jsx" ? "tsx" : sourceLanguage;
  try {
    const { tokenize } = await import("./syntax-highlight-engine");
    return tokenize(code, lang, grammars[lang]);
  } catch {
    return undefined;
  }
}
