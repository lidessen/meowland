import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { JsonTree } from "meowtail/content";
import { Specimen, Specimens } from "./specimen";

export const JsonDisclosureStory = defineStory({
  id: "json-block",
  title: "JSON Tree · Serialized and raw values",
  component: "JsonTree",
  group: "Content and inspection",
  groupOrder: 70,
  description:
    "Open a JSON disclosure to inspect or copy a host value as a tree, including invalid source text.",
  covers: ["JsonTree disclosure", "collapsed", "expanded", "invalid JSON", "copy"],
  render: () => (
    <Specimens>
      <Specimen label="Collapsed payload">
        <JsonTree variant="disclosure" payload={{ status: "ready", items: ["one", "two"] }}>
          Response
        </JsonTree>
      </Specimen>
      <Specimen label="Expanded payload">
        <JsonTree
          variant="disclosure"
          defaultOpen
          payload={{ theme: "standard", enabled: true, nested: { count: 3 } }}
        >
          Settings
        </JsonTree>
      </Specimen>
      <Specimen label="Invalid text">
        <JsonTree variant="disclosure" defaultOpen text={'{"incomplete":'}>
          Raw response
        </JsonTree>
      </Specimen>
    </Specimens>
  ),
});
