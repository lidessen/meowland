import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Accordion,
  AccordionContent,
  AccordionIndicator,
  AccordionItem,
  AccordionTrigger,
  Input,
  Stack,
  type AccordionValue,
} from "meowtail";

export const AccordionStory = defineStory({
  id: "accordion",
  title: "Accordion · Grouped disclosures",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Accordion",
  description: "Single mode keeps one section open. Multiple mode keeps independent sections open.",
  covers: ["Accordion single", "Accordion multiple", "Native details", "Retained drafts"],
  render: () => {
    const section = signal<AccordionValue>("general");
    return (
      <Stack>
        <Accordion
          id="settings"
          aria-label="Settings sections"
          value={section}
          onValueChange={(next: AccordionValue) => {
            section.value = next;
          }}
        >
          <AccordionItem value="general">
            <AccordionTrigger>
              <AccordionIndicator />
              General
            </AccordionTrigger>
            <AccordionContent>
              <p>Language and appearance stay with the host.</p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="privacy">
            <AccordionTrigger>
              <AccordionIndicator />
              Privacy
            </AccordionTrigger>
            <AccordionContent>
              <Input aria-label="Policy draft" />
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="advanced" disabled>
            <AccordionTrigger>
              <AccordionIndicator />
              Advanced
            </AccordionTrigger>
            <AccordionContent>
              <p>Developer settings require access.</p>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
        <Accordion mode="multiple" aria-label="Release notes" defaultValue={["added"]}>
          <AccordionItem value="added">
            <AccordionTrigger>
              <AccordionIndicator />
              What is new
            </AccordionTrigger>
            <AccordionContent>
              <p>Saved views and keyboard shortcuts for the review queue.</p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="unchanged">
            <AccordionTrigger>
              <AccordionIndicator />
              Unchanged
            </AccordionTrigger>
            <AccordionContent>
              <p>Notifications, exports and the audit log work as before.</p>
            </AccordionContent>
          </AccordionItem>
        </Accordion>
      </Stack>
    );
  },
});
