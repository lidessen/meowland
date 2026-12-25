/**
 * Compacts the CSS inside `css` tagged templates of emitted JavaScript. Source keeps its comments
 * and indentation for readers; a JS minifier never touches template text, so without this pass every
 * comment and indent ships to the browser.
 *
 * Comments are removed, whitespace runs become one space, spaces next to `{`, `}`, `;` and `,`
 * are dropped, spaces strictly after `:` are dropped (preserving spaces before `:`, empty custom
 * property values like `--x: ;`, and spaces beside interpolations), and trailing `;` before `}` is
 * dropped when not part of an empty custom property value. Quoted CSS strings and escapes are
 * copied unchanged.
 */
export function compactCssTemplates(fileName: string, source: string): string {
  const pattern = /(?<![\w$.])css\s*`/g;
  let result = "";
  let copied = 0;
  for (let match = pattern.exec(source); match; match = pattern.exec(source)) {
    if (match.index < copied) continue;
    const literals = templateLiterals(fileName, source, match.index + match[0].length);
    const compactor = createCompactor(fileName);
    literals.forEach(([start, end], index) => {
      result += source.slice(copied, start);
      result += compactor(source.slice(start, end), index === 0, index === literals.length - 1);
      copied = end;
    });
    pattern.lastIndex = copied;
  }
  return result + source.slice(copied);
}

/** The [start, end) ranges of a template's literal text, from just after its opening backtick. */
function templateLiterals(fileName: string, source: string, from: number): [number, number][] {
  const ranges: [number, number][] = [];
  let start = from;
  let i = from;
  while (i < source.length) {
    const char = source[i]!;
    if (char === "\\") i += 2;
    else if (char === "`") {
      ranges.push([start, i]);
      return ranges;
    } else if (char === "$" && source[i + 1] === "{") {
      ranges.push([start, i]);
      i = skipExpression(fileName, source, i + 2);
      start = i;
    } else i++;
  }
  throw new Error(`${fileName}: unterminated css template`);
}

/** Skips a `${…}` expression and returns the index just after its closing brace. */
function skipExpression(fileName: string, source: string, from: number): number {
  let depth = 0;
  let i = from;
  while (i < source.length) {
    const char = source[i]!;
    if (char === "'" || char === '"') {
      i++;
      while (source[i] !== char) i += source[i] === "\\" ? 2 : 1;
      i++;
    } else if (char === "`") {
      i = templateLiterals(fileName, source, i + 1).at(-1)![1] + 1;
    } else if (char === "{") {
      depth++;
      i++;
    } else if (char === "}") {
      if (depth === 0) return i + 1;
      depth--;
      i++;
    } else i++;
  }
  throw new Error(`${fileName}: unterminated css interpolation`);
}

const tight = new Set(["{", "}", ";", ","]);
const space = /\s/;
const customPropColon = /--[\w-]+:$/;

function createCompactor(fileName: string) {
  // A quoted CSS string may span an interpolation (`url("${path}")`), so the state carries over.
  let quote: string | null = null;
  return (raw: string, first: boolean, last: boolean): string => {
    let out = "";
    let pending = false;
    let i = 0;
    const emit = (text: string) => {
      const prev = out.at(-1);
      const next = text[0]!;
      if (next === "}" && prev === ";" && !/:\s*;$/.test(out)) {
        out = out.slice(0, -1);
      }
      if (pending) {
        if (out !== "") {
          if (prev === ":" && (next === ";" || next === "}") && customPropColon.test(out)) {
            out += " ";
          } else if (prev !== ":" && !tight.has(prev!) && !tight.has(next)) {
            out += " ";
          }
        } else if (!first && !tight.has(next)) {
          out += " ";
        }
      }
      pending = false;
      out += text;
    };
    while (i < raw.length) {
      const char = raw[i]!;
      if (quote) {
        if (char === "\\") {
          out += raw.slice(i, i + 2);
          i += 2;
          continue;
        }
        out += char;
        if (char === quote) quote = null;
        i++;
        continue;
      }
      if (char === "\\") {
        emit(raw.slice(i, i + 2));
        i += 2;
        continue;
      }
      if (char === '"' || char === "'") {
        emit(char);
        quote = char;
        i++;
        continue;
      }
      if (char === "/" && raw[i + 1] === "*") {
        const close = raw.indexOf("*/", i + 2);
        if (close < 0) throw new Error(`${fileName}: a CSS comment runs into an interpolation`);
        pending = true;
        i = close + 2;
        continue;
      }
      if (space.test(char)) {
        pending = true;
        i++;
        continue;
      }
      emit(char);
      i++;
    }
    if (pending && !last && out !== "" && !tight.has(out.at(-1)!)) out += " ";
    else if (pending && !last && out === "" && !first) out += " ";
    return out;
  };
}
