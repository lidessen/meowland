import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Badge, Inline, Link, Toggle } from "meowtail";

export const ReportRowControlsStory = defineStory({
  id: "report-row-controls",
  title: "Report row controls",
  render() {
    const attached = signal(true);
    return (
      <Inline align="center">
        <Toggle defaultPressed={false}>Flag row</Toggle>
        <Toggle defaultPressed disabled>
          Locked flag
        </Toggle>
        <Badge>Exported</Badge>
        <Link href="#report-details">View report</Link>
        {derived(() =>
          attached.value ? (
            <Badge removeLabel="Remove source" onRemove={() => (attached.value = false)}>
              Source
            </Badge>
          ) : null,
        )}
      </Inline>
    );
  },
});
