import { describe, expect, test } from "bun:test";
import { mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { auditCSS } from "meowcss";
import { css } from "meowcss/meowjsx";
import {
  assembleMeowtailTheme,
  buttonStyleGroup,
  cardStyleGroup,
  chatStyles,
  createMeowtailPreset,
  dataDisplayStyleGroup,
  defineMeowtailTheme,
  doodlePreset,
  doodleUiTokenValues,
  formStyleGroup,
  irisPreset,
  irisUiTokenValues,
  journalPreset,
  journalUiTokenValues,
  layoutStyleGroup,
  meowPreset,
  ottrPreset,
  pageShellStyleGroup,
  pinePreset,
  standardAuditRules,
  standardFoundationStyles,
  standardOptions,
  standardPreset,
  statusStyleGroup,
  tableStyleGroup,
  uiTokens,
  utilityStyles,
  type MeowtailPreset,
  type MeowtailStyleGroup,
} from "../../../src/theme";
import { alertStyles } from "../../../src/theme/components/alert.styles";
import { buttonStyles } from "../../../src/theme/components/button.styles";
import { cardStyles } from "../../../src/theme/components/card.styles";
import { chartStyles } from "../../../src/theme/components/chart.styles";
import { checkboxSwitchStyles } from "../../../src/theme/components/checkbox-switch.styles";
import { fieldStyles } from "../../../src/theme/components/field.styles";
import { fieldsetStyles } from "../../../src/theme/components/fieldset.styles";
import { formStyles } from "../../../src/theme/components/form.styles";
import { layoutStyles } from "../../../src/theme/components/layout.styles";
import { nativeInputStyles } from "../../../src/theme/components/native-input.styles";
import { pageFrameStyles } from "../../../src/theme/components/page-frame.styles";
import { pageHeaderStyles } from "../../../src/theme/components/page-header.styles";
import { radioGroupStyles } from "../../../src/theme/components/radio-group.styles";
import { selectStyles } from "../../../src/theme/components/select.styles";
import { statStyles } from "../../../src/theme/components/stat.styles";
import { statusDotStyles } from "../../../src/theme/components/status-dot.styles";
import { statusStyles } from "../../../src/theme/components/status.styles";
import { tableStyles } from "../../../src/theme/components/table.styles";
import { cornerShapeStyles, baseStyles } from "../../../src/theme/base.styles";
import { actionRowStyles } from "../../../src/theme/shared/action-row.styles";
import { chartTokens } from "../../../src/theme/shared/chart.tokens";
import { fieldSurfaceStyles } from "../../../src/theme/shared/field-surface.styles";
import { stateBadgeStyles } from "../../../src/theme/shared/state-badge.styles";
import { alertTokens } from "../../../src/theme/shared/alert.tokens";
import { chatTokens } from "../../../src/theme/chat/tokens";
import { defineTokens } from "meowcss";

const repoRoot = resolve(import.meta.dir, "../../../../..");
const resolveFromRoot = (specifier: string) => JSON.stringify(Bun.resolveSync(specifier, repoRoot));

const presets: readonly (readonly [string, MeowtailPreset])[] = [
  ["standard", standardPreset],
  ["journal", journalPreset],
  ["meow", meowPreset],
  ["ottr", ottrPreset],
  ["doodle", doodlePreset],
  ["pine", pinePreset],
  ["iris", irisPreset],
];

const countOccurrences = (haystack: string, needle: string) =>
  needle.length === 0 ? 0 : haystack.split(needle).length - 1;

const responsiveHeader = (cssText: string) => {
  const start = cssText.indexOf("@media (max-width: 640px)");
  const foundationAt = cssText.indexOf(standardFoundationStyles.text);
  return cssText.slice(start, foundationAt).trim();
};

const uiDeclarations = (cssText: string) =>
  cssText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line.startsWith("--ui-"));

describe("opt-in theme assembly", () => {
  test("includes the shared shell, valid CSS and passes standard audit rules", async () => {
    const theme = assembleMeowtailTheme({ groups: [buttonStyleGroup] });
    expect(theme.name).toBe(standardOptions.name);
    expect(theme.defaults.attributes).toEqual(defineMeowtailTheme().defaults.attributes);
    expect(theme.families).toEqual([]);
    expect(theme.cssText).toContain(`${uiTokens.surface.canvas.name}:`);
    expect(theme.cssText).toContain(standardFoundationStyles.text);
    expect(theme.cssText).toContain(cornerShapeStyles.text);
    expect(theme.cssText).toContain(buttonStyles.text);
    expect(theme.cssText).toContain(baseStyles.text);
    expect(theme.cssText.endsWith(`${utilityStyles.text}\n}`)).toBe(true);
    // Button-only theme excludes unrelated component rules and non-ui token sets.
    expect(theme.cssText).not.toContain('data-slot="table"');
    expect(theme.cssText).not.toContain('data-slot="form"');
    expect(theme.cssText).not.toContain('data-slot="alert"');
    expect(theme.cssText).not.toContain(chatTokens.fontBody.name);
    expect(theme.cssText).not.toContain(alertTokens.accent.name);
    expect(auditCSS(theme.cssText, standardAuditRules)).toEqual([]);

    const parsed = await Bun.build({
      entrypoints: ["opt-in-theme.css"],
      plugins: [
        {
          name: "opt-in-theme-source",
          setup(build) {
            build.onResolve({ filter: /^opt-in-theme\.css$/ }, () => ({
              path: "opt-in-theme.css",
              namespace: "theme",
            }));
            build.onLoad({ filter: /.*/, namespace: "theme" }, () => ({
              contents: theme.cssText,
              loader: "css",
            }));
          },
        },
      ],
    });
    expect(parsed.success).toBe(true);
    expect(parsed.logs).toEqual([]);
  });

  test("preserves exact token identity with defineMeowtailTheme across all 7 presets", () => {
    const fullStandard = defineMeowtailTheme();
    const optInStandard = assembleMeowtailTheme({ groups: [buttonStyleGroup] });
    expect(optInStandard.defaults).toEqual(fullStandard.defaults);
    expect(optInStandard.cssText.slice(0, optInStandard.cssText.indexOf("@media"))).toContain(
      `${uiTokens.surface.canvas.name}:`,
    );

    for (const [name, preset] of presets) {
      const full = defineMeowtailTheme({ preset });
      const optIn = assembleMeowtailTheme({ preset, groups: [buttonStyleGroup] });
      expect(optIn.name, name).toBe(full.name);
      expect(optIn.defaults, name).toEqual(full.defaults);
      // Every --ui-* declaration matches defineMeowtailTheme identically (same token identity & values).
      expect(uiDeclarations(optIn.cssText), `${name} ui tokens`).toEqual(
        uiDeclarations(full.cssText),
      );
      // Per-preset responsive type overrides match defineMeowtailTheme exactly.
      expect(responsiveHeader(optIn.cssText), `${name} responsive type`).toBe(
        responsiveHeader(full.cssText),
      );
      // Exact density defaults (iris opens compact; others open comfortable).
      expect(optIn.defaults.attributes["data-option-meowtail-density"], name).toBe(
        preset.defaults.density,
      );
    }
  });

  test("supports recipe axis overrides and decoration styles identically to defineMeowtailTheme", () => {
    for (const decoration of [
      "none",
      "hairline",
      "glow",
      "sketch",
      "editorial",
      "glass",
    ] as const) {
      const recipe = {
        palette: "pine" as const,
        size: "compact" as const,
        radius: "pill" as const,
        shadow: "ink" as const,
        decoration,
        density: "compact" as const,
      };
      const full = defineMeowtailTheme({ preset: irisPreset, ...recipe });
      const optIn = assembleMeowtailTheme({
        preset: createMeowtailPreset({ base: irisUiTokenValues, ...recipe }),
        groups: [buttonStyleGroup],
      });
      expect(optIn.defaults, decoration).toEqual(full.defaults);
      expect(uiDeclarations(optIn.cssText), `${decoration} ui tokens`).toEqual(
        uiDeclarations(full.cssText),
      );
      if (decoration === "glow") {
        expect(optIn.cssText).toContain("border-color: var(--ui-accent-line)");
      } else if (decoration === "sketch") {
        expect(optIn.cssText).toContain("border-style: dashed");
      } else if (decoration === "glass") {
        expect(optIn.cssText).toContain("backdrop-filter: var(--ui-effect-backdrop)");
      }
      // Decoration sits after baseStyles and before utilityStyles.
      expect(optIn.cssText.lastIndexOf(baseStyles.text)).toBeLessThan(
        optIn.cssText.indexOf(utilityStyles.text),
      );
    }

    // Journal responsive type scale survives createMeowtailPreset({ base: journalUiTokenValues, ... }).
    const fullJournalRecipe = defineMeowtailTheme({ preset: journalPreset, radius: "lg" });
    const optInJournalRecipe = assembleMeowtailTheme({
      preset: createMeowtailPreset({ base: journalUiTokenValues, radius: "lg" }),
      groups: [buttonStyleGroup],
    });
    expect(responsiveHeader(optInJournalRecipe.cssText)).toBe(
      responsiveHeader(fullJournalRecipe.cssText),
    );

    // Doodle base works without throwing or dropping values.
    const doodleRecipe = assembleMeowtailTheme({
      preset: createMeowtailPreset({ base: doodleUiTokenValues, shadow: "flat" }),
      groups: [buttonStyleGroup],
    });
    expect(doodleRecipe.cssText).toContain(buttonStyles.text);
  });

  test("preserves exact canonical cascade order regardless of group order", () => {
    const full = defineMeowtailTheme({ families: [chatStyles] }).cssText;
    const optIn = assembleMeowtailTheme({
      groups: [
        pageShellStyleGroup,
        dataDisplayStyleGroup,
        cardStyleGroup,
        formStyleGroup,
        statusStyleGroup,
        layoutStyleGroup,
        tableStyleGroup,
        buttonStyleGroup,
      ],
      families: [chatStyles],
    }).cssText;

    const orderedFragments = [
      standardFoundationStyles,
      cornerShapeStyles,
      fieldSurfaceStyles,
      statusDotStyles,
      statusStyles,
      pageHeaderStyles,
      tableStyles,
      buttonStyles,
      nativeInputStyles,
      fieldStyles,
      checkboxSwitchStyles,
      statStyles,
      chartStyles,
      formStyles,
      alertStyles,
      layoutStyles,
      pageFrameStyles,
      cardStyles,
      fieldsetStyles,
      radioGroupStyles,
      selectStyles,
      ...chatStyles.components,
      stateBadgeStyles,
      actionRowStyles,
      ...chatStyles.shared,
      ...chatStyles.composites,
      baseStyles,
      utilityStyles,
    ];

    let lastFull = -1;
    let lastOptIn = -1;
    for (const fragment of orderedFragments) {
      const fullAt = full.indexOf(fragment.text);
      const optInAt = optIn.indexOf(fragment.text);
      expect(fullAt).toBeGreaterThan(lastFull);
      expect(optInAt).toBeGreaterThan(lastOptIn);
      lastFull = fullAt;
      lastOptIn = optInAt;
    }

    // Extra token sets emit identically to defineMeowtailTheme (order and scheme branches).
    for (const name of [
      chatTokens.fontBody.name,
      alertTokens.accent.name,
      chartTokens.series1.name,
    ]) {
      expect(optIn).toContain(`${name}:`);
      expect(countOccurrences(optIn, `${name}:`)).toBe(countOccurrences(full, `${name}:`));
    }
    const tokenDeclarations = (cssText: string, prefix: string) =>
      cssText
        .split("\n")
        .map((line) => line.trim())
        .filter((line) => line.startsWith(prefix));
    expect(tokenDeclarations(optIn, "--chart-")).toEqual(tokenDeclarations(full, "--chart-"));
    expect(tokenDeclarations(optIn, "--alert-")).toEqual(tokenDeclarations(full, "--alert-"));
  });

  test("deduplicates shared fragments and tokens by reference across groups", () => {
    const hostToken = defineTokens("host", { accent: "#123456" });
    const duplicateGroup: MeowtailStyleGroup = {
      components: [
        { order: 0, style: standardFoundationStyles },
        { order: 42, style: buttonStyles },
        { order: 56, style: checkboxSwitchStyles },
        { order: 81, style: layoutStyles },
      ],
      shared: [
        { order: 0, style: stateBadgeStyles },
        { order: 1, style: actionRowStyles },
      ],
      tokens: [
        { order: 1, token: alertTokens },
        { order: 3, token: chartTokens },
      ],
    };

    const optIn = assembleMeowtailTheme({
      groups: [
        buttonStyleGroup,
        layoutStyleGroup,
        cardStyleGroup,
        pageShellStyleGroup,
        statusStyleGroup,
        formStyleGroup,
        tableStyleGroup,
        dataDisplayStyleGroup,
        duplicateGroup,
      ],
      families: [chatStyles],
      tokens: [alertTokens, chartTokens, hostToken, hostToken],
    });

    for (const fragment of [
      standardFoundationStyles,
      cornerShapeStyles,
      fieldSurfaceStyles,
      statusDotStyles,
      statusStyles,
      pageHeaderStyles,
      tableStyles,
      buttonStyles,
      nativeInputStyles,
      fieldStyles,
      checkboxSwitchStyles,
      statStyles,
      chartStyles,
      formStyles,
      alertStyles,
      layoutStyles,
      pageFrameStyles,
      cardStyles,
      fieldsetStyles,
      radioGroupStyles,
      selectStyles,
      stateBadgeStyles,
      actionRowStyles,
      baseStyles,
      utilityStyles,
    ]) {
      expect(countOccurrences(optIn.cssText, fragment.text)).toBe(1);
    }
    // alertTokens.accent has 5 conditional tone branches; chartTokens.series1 has 4 light/dark/auto branches.
    expect(countOccurrences(optIn.cssText, `${alertTokens.accent.name}:`)).toBe(5);
    expect(countOccurrences(optIn.cssText, `${chartTokens.series1.name}:`)).toBe(4);
    expect(countOccurrences(optIn.cssText, `${chatTokens.fontBody.name}:`)).toBe(1);
    expect(countOccurrences(optIn.cssText, `${hostToken.accent.name}:`)).toBe(1);
  });

  test("assembles complete composable form and data-display page themes cleanly", () => {
    const formTheme = assembleMeowtailTheme({
      groups: [formStyleGroup, layoutStyleGroup, cardStyleGroup],
    });
    for (const fragment of [
      fieldSurfaceStyles,
      buttonStyles,
      nativeInputStyles,
      fieldStyles,
      checkboxSwitchStyles,
      formStyles,
      alertStyles,
      layoutStyles,
      cardStyles,
      fieldsetStyles,
      radioGroupStyles,
      selectStyles,
      actionRowStyles,
    ]) {
      expect(formTheme.cssText).toContain(fragment.text);
    }
    expect(formTheme.cssText).toContain(alertTokens.accent.name);
    expect(formTheme.cssText).not.toContain(chartTokens.series1.name);
    expect(formTheme.cssText).not.toContain('data-slot="chart"');
    expect(formTheme.cssText).not.toContain('data-slot="table"');
    expect(formTheme.cssText).not.toContain('data-slot="page-frame"');
    expect(formTheme.cssText).not.toContain('data-slot="status"');
    expect(auditCSS(formTheme.cssText, standardAuditRules)).toEqual([]);

    const reportPageTheme = assembleMeowtailTheme({
      groups: [
        buttonStyleGroup,
        pageShellStyleGroup,
        cardStyleGroup,
        statusStyleGroup,
        dataDisplayStyleGroup,
      ],
    });
    for (const fragment of [
      statusDotStyles,
      statusStyles,
      pageHeaderStyles,
      tableStyles,
      buttonStyles,
      checkboxSwitchStyles,
      statStyles,
      chartStyles,
      layoutStyles,
      pageFrameStyles,
      cardStyles,
      stateBadgeStyles,
      actionRowStyles,
    ]) {
      expect(reportPageTheme.cssText).toContain(fragment.text);
    }
    expect(reportPageTheme.cssText).toContain(chartTokens.series1.name);
    expect(reportPageTheme.cssText).not.toContain(alertTokens.accent.name);
    expect(reportPageTheme.cssText).not.toContain('data-slot="form"');
    expect(reportPageTheme.cssText).not.toContain('data-slot="select"');
    expect(reportPageTheme.cssText).not.toContain('data-slot="dialog"');
    expect(auditCSS(reportPageTheme.cssText, standardAuditRules)).toEqual([]);
  });

  test("supports chatStyles family and host styles between components and utilities", () => {
    const hostRule = css`
      .opt-in-host-rule {
        color: ${uiTokens.ink.primary};
      }
    `;
    const theme = assembleMeowtailTheme({
      groups: [buttonStyleGroup, tableStyleGroup],
      families: [chatStyles],
      styles: [hostRule],
    });
    expect(theme.families).toEqual(["chat"]);
    expect(theme.cssText).toContain(`${chatTokens.fontBody.name}:`);
    expect(theme.cssText).toContain('data-slot="button"');
    expect(theme.cssText).toContain('data-slot="table"');
    expect(theme.cssText).toContain('data-slot="prompt-input"');
    expect(theme.cssText).toContain('data-slot="assistant-view"');
    const hostAt = theme.cssText.indexOf(".opt-in-host-rule");
    expect(hostAt).toBeGreaterThan(theme.cssText.lastIndexOf(baseStyles.text));
    expect(hostAt).toBeLessThan(theme.cssText.indexOf(utilityStyles.text));
    expect(auditCSS(theme.cssText, standardAuditRules)).toEqual([]);
  });

  test("tree-shakes coreComponentStyles, unused styles, unused presets and unused tokens in Bun.build", async () => {
    const dir = await mkdtemp(join(tmpdir(), "meowtail-tree-shake-"));
    try {
      const buttonConsumer = [
        `export { Button } from ${resolveFromRoot("meowtail")};`,
        `export { render } from ${resolveFromRoot("meowjsx/web")};`,
        `import { assembleMeowtailTheme, buttonStyleGroup } from ${resolveFromRoot("meowtail/theme")};`,
        `export const theme = assembleMeowtailTheme({ groups: [buttonStyleGroup] });`,
        `export { applyTheme, mountStyles } from ${resolveFromRoot("meowcss/web")};`,
      ].join("\n");
      const fullConsumer = [
        `export { Button } from ${resolveFromRoot("meowtail")};`,
        `export { render } from ${resolveFromRoot("meowjsx/web")};`,
        `import { defineMeowtailTheme } from ${resolveFromRoot("meowtail/theme")};`,
        `export const theme = defineMeowtailTheme();`,
        `export { applyTheme, mountStyles } from ${resolveFromRoot("meowcss/web")};`,
      ].join("\n");

      const buildConsumer = async (name: string, source: string) => {
        const entry = join(dir, `${name}.ts`);
        await writeFile(entry, source + "\n");
        const result = await Bun.build({
          entrypoints: [entry],
          outdir: join(dir, `${name}-out`),
          target: "browser",
          format: "esm",
          minify: true,
          splitting: true,
          metafile: true,
        });
        expect(result.success).toBe(true);
        let gzipBytes = 0;
        let bundleText = "";
        for (const output of result.outputs) {
          const bytes = new Uint8Array(await output.arrayBuffer());
          gzipBytes += Bun.gzipSync(bytes).byteLength;
          bundleText += new TextDecoder().decode(bytes);
        }
        const modules = Object.values(result.metafile!.outputs).flatMap((output) =>
          Object.keys(output.inputs),
        );
        return { gzipBytes, bundleText, modules };
      };

      const optIn = await buildConsumer("opt-in", buttonConsumer);
      const full = await buildConsumer("full", fullConsumer);
      const presetValuesModule = /theme\/(journal|ottr|doodle|pine|iris|meow)\.tokens\.js$/;
      expect(full.modules.some((modulePath) => modulePath.endsWith("theme/palettes.js"))).toBe(
        true,
      );
      expect(full.modules.filter((modulePath) => presetValuesModule.test(modulePath))).toEqual([]);

      const forbiddenPatterns = [
        /theme\/components\/(?!button\.styles\.)/,
        /theme\/shared\//,
        /theme\/chat\//,
        /theme\/compose\.js$/,
        presetValuesModule,
        /theme\/palettes?\.js$/,
        /components\/alert\.options\.js$/,
      ];
      for (const pattern of forbiddenPatterns) {
        expect(
          optIn.modules.filter((modulePath) => pattern.test(modulePath)),
          `unexpected retained modules matching ${pattern}`,
        ).toEqual([]);
      }
      expect(optIn.bundleText).not.toContain("--chat-");
      expect(optIn.bundleText).not.toContain("--alert-");
      expect(optIn.bundleText).not.toContain("--code-highlight-");
      expect(optIn.bundleText).not.toContain("--chart-");
      expect(optIn.modules.some((m) => m.endsWith("theme/components/button.styles.js"))).toBe(true);
      expect(optIn.bundleText).not.toContain('data-slot="table"');
      expect(optIn.bundleText).not.toContain('data-slot="form"');
      // Substantial reduction vs full defineMeowtailTheme().
      expect(optIn.gzipBytes).toBeLessThan(full.gzipBytes * 0.5);
    } finally {
      await rm(dir, { recursive: true, force: true });
    }
  });
});
