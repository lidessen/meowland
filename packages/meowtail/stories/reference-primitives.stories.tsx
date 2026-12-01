import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Button, Inline, Stack } from "meowtail";
import { Kbd } from "../src/components/kbd";
import { PathLabel } from "../src/components/path-label";
import { StatusDot } from "../src/components/status-dot";
import {
  HoverCard,
  HoverCardTrigger,
  HoverCardContent,
  HoverCardCopy,
} from "../src/components/hover-card";
import { Specimen, Specimens } from "./specimen";

/** A path or URL breaks after a separator, never inside a name such as hover-card. */
function breakAfterSlashes(text: string) {
  return text.split("/").flatMap((segment, index) => {
    const name = <span style={{ whiteSpace: "nowrap" }}>{segment}</span>;
    if (!index) return [name];
    // "//" in a URL stays together.
    return segment ? ["/", <wbr />, name] : ["/"];
  });
}

export const ReferencePrimitivesStory = defineStory({
  id: "reference-primitives",
  title: "Path Label · Narrow slots",
  group: "Content and inspection",
  groupOrder: 70,
  component: "PathLabel",
  description:
    "A path only shows text; a narrow slot elides the start of the directory and keeps the file name.",
  render: () => (
    <Specimens>
      <Specimen
        label="Path label"
        note="Each slot keeps the file name and extension; the directory gives way from its start."
        align="start"
      >
        <Stack gap="group">
          {["100%", "220px", "100px"].map((width) => (
            <div style={{ width, maxWidth: "100%" }}>
              <PathLabel path="packages/meowtail/src/components/kbd.tsx" />
            </div>
          ))}
        </Stack>
      </Specimen>
    </Specimens>
  ),
});
export const KbdStory = defineStory({
  id: "kbd",
  title: "Kbd · Platform labels",
  group: "Content and inspection",
  groupOrder: 70,
  component: "Kbd",
  description: "Key labels come from the host; the tooltip variant sits on an inverse surface.",
  render: () => (
    <Specimens>
      <Specimen label="Shortcut keys" align="start">
        <Inline>
          Save <Kbd keys={["⌘", "S"]} />
          {/* The tooltip variant is drawn for an inverse surface, so it is shown on one. */}
          <span
            style={{
              display: "inline-flex",
              alignItems: "center",
              gap: "8px",
              padding: "4px 8px",
              borderRadius: "8px",
              background: "var(--ui-inverse-surface)",
              color: "var(--ui-inverse-ink)",
            }}
          >
            Save <Kbd keys={["Ctrl", "+", "S"]} variant="tooltip" />
          </span>
        </Inline>
      </Specimen>
    </Specimens>
  ),
});
export const StatusDotStepsStory = defineStory({
  id: "state-dot",
  title: "Status Dot · States and steps",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "StatusDot",
  description: "A small mark for a run or step state; the label beside it carries the meaning.",
  render: () => (
    <Specimens>
      <Specimen label="State dots" align="start">
        <Inline>
          {(["success", "warning", "running", "error", "idle"] as const).map((state) => (
            <Inline>
              <StatusDot status={state} />
              <span>{state}</span>
            </Inline>
          ))}
        </Inline>
        <Inline>
          <StatusDot status="success" variant="step" />
          Done
          <StatusDot status="idle" variant="step" />
          Waiting
        </Inline>
      </Specimen>
    </Specimens>
  ),
});
export const HoverCardStory = defineStory({
  id: "hover-card",
  title: "Hover Card · Previews and copy",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "HoverCard",
  description: "The host provides preview content, readable on hover, keyboard focus or a tap.",
  render: () => (
    <Specimens>
      <Specimen
        label="Hover previews"
        note="Hover, focus or tap a trigger to read its preview; tap again to close it. Activating the wide preview copies its path."
        align="start"
      >
        <HoverCard>
          <HoverCardTrigger
            render={(bindings) => (
              <Button variant="outline" {...bindings}>
                Component notes
              </Button>
            )}
          />
          <HoverCardContent id="reference-preview">
            {
              <Stack>
                <strong>Release notes</strong>
                <p>
                  The host supplies this preview. Its text stays selectable, and on touch a tap
                  opens it and a second tap, an outside tap or Escape closes it.
                </p>
                <a href="https://example.com" target="_blank" rel="noreferrer">
                  External link example
                </a>
              </Stack>
            }
          </HoverCardContent>
        </HoverCard>
        <HoverCard>
          <HoverCardTrigger
            render={(bindings) => (
              <Button variant="outline" {...bindings}>
                Copy that fails
              </Button>
            )}
          />
          <HoverCardContent id="failing-copy-preview">
            <HoverCardCopy
              text="https://example.com/releases/2.4.0"
              onCopy={async () => {
                throw new Error("The clipboard is not available in this example.");
              }}
            >
              {
                <p style={{ margin: 0 }}>
                  {breakAfterSlashes("https://example.com/releases/2.4.0")}
                </p>
              }
            </HoverCardCopy>
          </HoverCardContent>
        </HoverCard>
        <section id="wide-preview-anchor" style={{ width: "min(680px, calc(100vw - 64px))" }}>
          <HoverCard variant="preview">
            <HoverCardTrigger
              id="wide-reference-preview-trigger"
              render={(bindings) => (
                <Button variant="outline" {...bindings}>
                  Wide preview and copy
                </Button>
              )}
            />
            <HoverCardContent
              id="wide-reference-preview"
              style={{ width: "var(--anchor-width)" }}
              anchor={() => {
                const contextElement = document.getElementById("wide-preview-anchor");
                const button = document.getElementById("wide-reference-preview-trigger");
                if (!contextElement || !button) return null;
                return {
                  contextElement,
                  getBoundingClientRect() {
                    const wide = contextElement.getBoundingClientRect();
                    const trigger = button.getBoundingClientRect();
                    const inset = wide.width < 480 ? 0 : 24;
                    return new DOMRect(
                      wide.left + inset,
                      trigger.top,
                      Math.max(0, wide.width - 2 * inset),
                      trigger.height,
                    );
                  },
                };
              }}
            >
              <HoverCardCopy
                text="packages/meowtail/src/components/hover-card.tsx"
                onCopy={async (text) => {
                  document.getElementById("wide-preview-anchor")!.dataset.copied = text;
                }}
              >
                {
                  <p style={{ margin: 0 }}>
                    {breakAfterSlashes("packages/meowtail/src/components/hover-card.tsx")}
                  </p>
                }
              </HoverCardCopy>
            </HoverCardContent>
          </HoverCard>
        </section>
      </Specimen>
    </Specimens>
  ),
});
