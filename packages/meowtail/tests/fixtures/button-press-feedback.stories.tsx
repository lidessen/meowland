import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Button, Stack } from "meowtail";

const cases = [
  { variant: "solid", tone: "neutral" },
  { variant: "solid", tone: "accent" },
  { variant: "solid", tone: "danger" },
  { variant: "soft", tone: "neutral" },
  { variant: "soft", tone: "accent" },
  { variant: "soft", tone: "danger" },
] as const;

export const ButtonPressFeedback = defineStory({
  id: "button-press-feedback",
  title: "Button press feedback fixture",
  render: () => {
    const activated = signal("");
    return (
      <Stack gap="section">
        <section data-testid="button-press-cases">
          <Stack gap="group">
            {cases.map(({ variant, tone }) => (
              <Stack gap="group" key={`${variant}-${tone}`}>
                <Button
                  variant={variant}
                  tone={tone}
                  data-case={`${variant}-${tone}-labeled`}
                  onClick={() => {
                    activated.value = `${variant} ${tone} labeled`;
                  }}
                >
                  {`${variant} ${tone}`}
                </Button>
                <Button
                  variant={variant}
                  tone={tone}
                  size="icon"
                  aria-label={`${variant} ${tone} icon action`}
                  data-case={`${variant}-${tone}-icon`}
                  onClick={() => {
                    activated.value = `${variant} ${tone} icon`;
                  }}
                >
                  <svg viewBox="0 0 16 16" aria-hidden="true">
                    <path d="M3 8h10" fill="none" stroke="currentColor" stroke-width="1.75" />
                  </svg>
                </Button>
              </Stack>
            ))}
            <Button variant="solid" disabled data-case="solid-disabled">
              Disabled solid
            </Button>
            <Button variant="soft" disabled data-case="soft-disabled">
              Disabled soft
            </Button>
          </Stack>
        </section>
        <output data-testid="last-activated">{activated}</output>
      </Stack>
    );
  },
});
