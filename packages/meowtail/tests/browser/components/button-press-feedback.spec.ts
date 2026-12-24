import { expect, test, type Locator, type Page } from "@playwright/test";

const variantCases = [
  "solid-neutral",
  "solid-accent",
  "solid-danger",
  "soft-neutral",
  "soft-accent",
  "soft-danger",
] as const;

interface VisualState {
  backgroundColor: string;
  backgroundImage: string;
  transform: string;
}

function visualState(button: Locator): Promise<VisualState> {
  return button.evaluate((element) => {
    const style = getComputedStyle(element);
    return {
      backgroundColor: style.backgroundColor,
      backgroundImage: style.backgroundImage,
      transform: style.transform,
    };
  });
}

async function pointerLadder(page: Page, button: Locator) {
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
        expect(states.pressed.transform, `${label}: press settles the action`).not.toBe("none");
        expect(states.released.transform, `${label}: release restores geometry`).toBe("none");
      }
    }
  });
}

test("keyboard Space press and release show and clear the same press feedback", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/canvas.html?story=button-press-feedback&theme=standard");
  const cases = [
    { case: "solid-neutral-labeled", name: "solid neutral labeled" },
    { case: "solid-danger-icon", name: "solid danger icon" },
    { case: "soft-accent-labeled", name: "soft accent labeled" },
    { case: "soft-neutral-icon", name: "soft neutral icon" },
  ] as const;
  for (const { case: caseName, name } of cases) {
    const button = page.locator(`[data-case="${caseName}"]`);
    await expect(button).toBeVisible();
    await page.mouse.move(0, 0);
    await button.focus();
    const rest = await visualState(button);
    await page.keyboard.down("Space");
    const pressed = await visualState(button);
    await page.keyboard.up("Space");
    const released = await visualState(button);
    expect(rest.backgroundImage, `${caseName}: rest`).toBe("none");
    expect(pressed.backgroundImage, `${caseName}: keyboard press adds a fill overlay`).not.toBe(
      "none",
    );
    expect(pressed.backgroundColor, `${caseName}: keyboard press keeps the rest fill`).toBe(
      rest.backgroundColor,
    );
    expect(pressed.transform, `${caseName}: keyboard press settles the action`).not.toBe("none");
    expect(released, `${caseName}: keyboard release restores rest`).toEqual(rest);
    await expect(page.locator('[data-testid="last-activated"]')).toHaveText(name);
  }
});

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
