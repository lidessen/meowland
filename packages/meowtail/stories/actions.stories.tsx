import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Button } from "meowtail";
import { Icon } from "meowtail/icons";
import { Note, Specimen } from "./specimen";

export const ActionMatrixStory = defineStory({
  id: "actions-matrix",
  title: "Button · Sizes, levels and unavailable states",
  group: "Actions and commands",
  groupOrder: 30,
  component: "Button",
  variant: "Sizes and levels",
  description:
    "The same action across three sizes, four treatments, and neutral, accent, and danger tones. Buttons can be triggered from the keyboard; disabled controls skip Tab and produce no receipt.",
  covers: [
    "Button all variant × size",
    "disabled",
    "Button icon sizes",
    "Button with an add icon",
    "keyboard activation",
  ],
  render() {
    const feedback = signal("Choose an action; the receipt here only happens locally.");
    const actions = [
      ["solid", "neutral", "Save changes"],
      ["outline", "neutral", "View diff"],
      ["quiet", "neutral", "Handle later"],
      ["solid", "danger", "Discard draft"],
      ["soft", "accent", "View progress"],
      ["quiet", "danger", "Stop processing"],
    ] as const;
    return (
      <div className="workshop-stack workshop-constrained">
        {(["small", "default", "large"] as const).map((size) => (
          <Specimen
            label={
              { small: "Compact toolbar", default: "Regular actions", large: "Priority actions" }[
                size
              ]
            }
            align="start"
          >
            <div className="workshop-foundation-action-grid">
              {actions.map(([variant, tone, label]) => (
                <Button
                  size={size}
                  variant={variant}
                  tone={tone}
                  onClick={() => {
                    feedback.value = `Selected: ${label} (${size})`;
                  }}
                >
                  {label}
                </Button>
              ))}
              <Button
                variant="quiet"
                size={size === "default" ? "icon" : (`icon-${size}` as const)}
                aria-label={`${size} search`}
                onClick={() => {
                  feedback.value = `Selected search (${size})`;
                }}
              >
                <Icon name="search" />
              </Button>
            </div>
            <div className="workshop-foundation-action-grid">
              {actions.map(([variant, tone, label]) => (
                <Button size={size} variant={variant} tone={tone} disabled>
                  {label}
                </Button>
              ))}
              <Button
                variant="quiet"
                size={size === "default" ? "icon" : (`icon-${size}` as const)}
                aria-label={`${size} search unavailable`}
                disabled
              >
                <Icon name="search" />
              </Button>
            </div>
          </Specimen>
        ))}
        <Specimen label="Add entries" align="start">
          <div className="workshop-row">
            <Button
              onClick={() => {
                feedback.value = "Selected add";
              }}
            >
              <Icon name="plus" /> Add
            </Button>
            <Button
              variant="outline"
              size="small"
              onClick={() => {
                feedback.value = "Selected add attachment";
              }}
            >
              <Icon name="plus" /> Add attachment
            </Button>
            <Button variant="quiet" size="large" disabled>
              <Icon name="plus" /> Add after the work completes
            </Button>
          </div>
        </Specimen>
        <Note role="status">{feedback}</Note>
      </div>
    );
  },
});
