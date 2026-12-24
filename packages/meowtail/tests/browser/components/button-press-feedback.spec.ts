import { expect, test, type Locator, type Page } from "@playwright/test";

const variantCases = [
  "solid-neutral",
  "solid-accent",
  "solid-danger",
  "soft-neutral",
  "soft-accent",
  "soft-danger",
] as const;

type Rgb = [number, number, number];

interface VisualState {
  backgroundColor: string;
  backgroundImage: string;
  transform: string;
  foreground: Rgb;
  background: Rgb;
}

function luminance([red, green, blue]: Rgb): number {
  const linear = [red, green, blue].map((channel) => {
    const value = channel / 255;
    return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  });
  return linear[0]! * 0.2126 + linear[1]! * 0.7152 + linear[2]! * 0.0722;
}

function contrast(first: Rgb, second: Rgb): number {
  const a = luminance(first);
  const b = luminance(second);
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
}

function visualState(button: Locator): Promise<VisualState> {
  return button.evaluate((element) => {
    const firstGradientStop = (image: string): string | null => {
      const prefix = "linear-gradient(";
      if (!image.startsWith(prefix)) return null;
      let depth = 1;
      for (let i = prefix.length; i < image.length; i++) {
        const ch = image[i];
        if (ch === "(") depth++;
        else if (ch === ")") depth--;
        else if (ch === "," && depth === 1) return image.slice(prefix.length, i).trim();
        if (depth === 0) break;
      }
      return null;
    };
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 1;
    const paint = canvas.getContext("2d")!;
    const pixel = (): [number, number, number] => {
      const data = paint.getImageData(0, 0, 1, 1).data;
      return [data[0]!, data[1]!, data[2]!];
    };
    const fill = (color: string) => {
      paint.fillStyle = color;
      paint.fillRect(0, 0, 1, 1);
    };
    const style = getComputedStyle(element);
    const ancestors: Element[] = [];
    for (let node: Element | null = element; node; node = node.parentElement) {
      ancestors.unshift(node);
    }
    paint.clearRect(0, 0, 1, 1);
    fill("white");
    for (const node of ancestors) fill(getComputedStyle(node).backgroundColor);
    if (style.backgroundImage !== "none") {
      const stop = firstGradientStop(style.backgroundImage);
      if (!stop) throw new Error(`Unsupported press overlay: ${style.backgroundImage}`);
      fill(stop);
    }
    const background = pixel();
    fill(style.color);
    const foreground = pixel();
    return {
      backgroundColor: style.backgroundColor,
      backgroundImage: style.backgroundImage,
      transform: style.transform,
      foreground,
      background,
    };
  });
}

async function pointerLadder(page: Page, button: Locator) {
  await button.scrollIntoViewIfNeeded();
  await page.mouse.move(0, 0);
  const rest = await visualState(button);
  const bounds = (await button.boundingBox())!;
  await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
  const hover = await visualState(button);
  await page.mouse.down();
  const pressed = await visualState(button);
  await page.mouse.up();
  const released = await visualState(button);
  await page.mouse.move(0, 0);
  const afterLeave = await visualState(button);
  return { rest, hover, pressed, released, afterLeave };
}

function expectDistinctLadder(states: Awaited<ReturnType<typeof pointerLadder>>, label: string) {
  expect(states.hover.backgroundColor, `${label}: hover changes the fill`).not.toBe(
    states.rest.backgroundColor,
  );
  expect(states.hover.backgroundImage, `${label}: hover has no press overlay`).toBe("none");
  expect(states.pressed.backgroundImage, `${label}: press adds a fill overlay`).not.toBe("none");
  expect(states.pressed.backgroundColor, `${label}: press overlays the hover fill`).toBe(
    states.hover.backgroundColor,
  );
  expect(states.released.backgroundImage, `${label}: release drops the press overlay`).toBe("none");
  expect(states.released.backgroundColor, `${label}: release restores the hover fill`).toBe(
    states.hover.backgroundColor,
  );
  expect(states.afterLeave, `${label}: pointer leave restores rest`).toEqual(states.rest);
}

function expectPressProgressionAndContrast(
  variant: (typeof variantCases)[number],
  states: Awaited<ReturnType<typeof pointerLadder>>,
  label: string,
) {
  const hoverStep = luminance(states.hover.background) - luminance(states.rest.background);
  const pressStep = luminance(states.pressed.background) - luminance(states.hover.background);
  expect(hoverStep, `${label}: hover changes luminance`).not.toBe(0);
  expect(pressStep, `${label}: press changes luminance`).not.toBe(0);
  expect(Math.sign(pressStep), `${label}: press continues in hover direction`).toBe(
    Math.sign(hoverStep),
  );
  const restContrast = contrast(states.rest.foreground, states.rest.background);
  const hoverContrast = contrast(states.hover.foreground, states.hover.background);
  const pressContrast = contrast(states.pressed.foreground, states.pressed.background);
  expect(restContrast, `${label}: rest contrast`).toBeGreaterThanOrEqual(4.5);
  if (variant === "solid-accent" || variant === "solid-danger") {
    expect(hoverContrast, `${label}: hover preserves contrast`).toBeGreaterThanOrEqual(
      restContrast,
    );
    expect(pressContrast, `${label}: press preserves contrast`).toBeGreaterThanOrEqual(
      hoverContrast,
    );
  } else if (variant === "soft-danger") {
    expect(hoverContrast, `${label}: hover contrast`).toBeGreaterThanOrEqual(4.0);
    expect(pressContrast, `${label}: press contrast`).toBeGreaterThanOrEqual(3.5);
  } else {
    expect(hoverContrast, `${label}: hover contrast`).toBeGreaterThanOrEqual(4.5);
    expect(pressContrast, `${label}: press contrast`).toBeGreaterThanOrEqual(4.5);
  }
}

for (const scheme of ["light", "dark"] as const) {
  test(`solid and soft buttons separate hover from momentary press in ${scheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/canvas.html?story=button-press-feedback&theme=standard");
    if (scheme === "dark") {
      await page.getByRole("combobox", { name: "Appearance", exact: true }).selectOption("dark");
    }
    for (const variant of variantCases) {
      for (const shape of ["labeled", "icon"] as const) {
        const label = `${scheme} ${variant} ${shape}`;
        const button = page.locator(`[data-case="${variant}-${shape}"]`);
        await expect(button).toBeVisible();
        const states = await pointerLadder(page, button);
        expectDistinctLadder(states, label);
        expectPressProgressionAndContrast(variant, states, label);
        expect(states.pressed.transform, `${label}: press settles the action`).not.toBe("none");
        expect(states.released.transform, `${label}: release restores geometry`).toBe("none");
      }
    }
  });

  test(`keyboard Space press and release preserve contrast and direction in ${scheme}`, async ({
    page,
  }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto("/canvas.html?story=button-press-feedback&theme=standard");
    if (scheme === "dark") {
      await page.getByRole("combobox", { name: "Appearance", exact: true }).selectOption("dark");
    }
    const cases = [
      { variant: "solid-neutral", case: "solid-neutral-labeled", name: "solid neutral labeled" },
      { variant: "solid-accent", case: "solid-accent-labeled", name: "solid accent labeled" },
      { variant: "solid-danger", case: "solid-danger-icon", name: "solid danger icon" },
      { variant: "soft-neutral", case: "soft-neutral-icon", name: "soft neutral icon" },
      { variant: "soft-accent", case: "soft-accent-labeled", name: "soft accent labeled" },
      { variant: "soft-danger", case: "soft-danger-labeled", name: "soft danger labeled" },
    ] as const;
    for (const { variant, case: caseName, name } of cases) {
      const label = `${scheme} ${caseName}`;
      const button = page.locator(`[data-case="${caseName}"]`);
      await expect(button).toBeVisible();
      await button.scrollIntoViewIfNeeded();
      const bounds = (await button.boundingBox())!;
      await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
      const hover = await visualState(button);
      await page.mouse.move(0, 0);
      await button.focus();
      const rest = await visualState(button);
      await page.keyboard.down("Space");
      const pressed = await visualState(button);
      await page.keyboard.up("Space");
      const released = await visualState(button);
      expect(rest.backgroundImage, `${label}: rest`).toBe("none");
      expect(pressed.backgroundImage, `${label}: keyboard press adds a fill overlay`).not.toBe(
        "none",
      );
      expect(pressed.backgroundColor, `${label}: keyboard press keeps the rest fill`).toBe(
        rest.backgroundColor,
      );
      const hoverStep = luminance(hover.background) - luminance(rest.background);
      const pressStep = luminance(pressed.background) - luminance(rest.background);
      expect(pressStep, `${label}: keyboard press changes luminance`).not.toBe(0);
      expect(Math.sign(pressStep), `${label}: keyboard press matches hover direction`).toBe(
        Math.sign(hoverStep),
      );
      const restContrast = contrast(rest.foreground, rest.background);
      const pressContrast = contrast(pressed.foreground, pressed.background);
      if (variant === "solid-accent" || variant === "solid-danger") {
        expect(pressContrast, `${label}: keyboard press preserves contrast`).toBeGreaterThanOrEqual(
          restContrast,
        );
      } else if (variant === "soft-danger") {
        expect(pressContrast, `${label}: keyboard press contrast`).toBeGreaterThanOrEqual(4.0);
      } else {
        expect(pressContrast, `${label}: keyboard press contrast`).toBeGreaterThanOrEqual(4.5);
      }
      expect(pressed.transform, `${label}: keyboard press settles the action`).not.toBe("none");
      expect(released, `${label}: keyboard release restores rest`).toEqual(rest);
      await expect(page.locator('[data-testid="last-activated"]')).toHaveText(name);
    }
  });
}

test("disabled solid and soft buttons stay inert on hover and press", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/canvas.html?story=button-press-feedback&theme=standard");
  for (const caseName of ["solid-disabled", "soft-disabled"]) {
    const button = page.locator(`[data-case="${caseName}"]`);
    await expect(button).toBeVisible();
    const states = await pointerLadder(page, button);
    expect(states.hover, `${caseName}: hover`).toEqual(states.rest);
    expect(states.pressed, `${caseName}: press`).toEqual(states.rest);
    expect(states.released, `${caseName}: release`).toEqual(states.rest);
  }
});

for (const theme of ["standard", "journal", "meow", "ottr", "doodle", "pine", "iris"]) {
  test(`${theme} keeps distinct solid and soft hover and press steps`, async ({ page }) => {
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.goto(`/canvas.html?story=button-press-feedback&theme=${theme}`);
    for (const caseName of ["solid-neutral-icon", "soft-neutral-icon"]) {
      const button = page.locator(`[data-case="${caseName}"]`);
      await expect(button).toBeVisible();
      expectDistinctLadder(await pointerLadder(page, button), `${theme} ${caseName}`);
    }
  });
}
