import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { JsonBlock } from "meowtail";
import { Specimen, Specimens } from "./specimen";

export const JsonBlockStory = defineStory({
  id: "json-block",
  title: "JSON Block · Serialized and raw values",
  component: "JsonBlock",
  group: "Content and inspection",
  groupOrder: 70,
  description:
    "Open a JSON code surface to inspect or copy a host value, including invalid source text.",
  covers: ["JsonBlock", "collapsed", "expanded", "invalid JSON", "copy"],
  render: () => (
    <Specimens>
      <Specimen label="Collapsed payload">
        <JsonBlock payload={{ status: "ready", items: ["one", "two"] }}>Response</JsonBlock>
      </Specimen>
      <Specimen label="Expanded payload">
        <JsonBlock defaultOpen payload={{ theme: "standard", enabled: true, nested: { count: 3 } }}>
          Settings
        </JsonBlock>
      </Specimen>
      <Specimen label="Invalid text">
        <JsonBlock defaultOpen text={'{"incomplete":'}>
          Raw response
        </JsonBlock>
      </Specimen>
    </Specimens>
  ),
});
