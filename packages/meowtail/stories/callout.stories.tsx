import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Callout, CalloutBody, CalloutIcon, CalloutTitle, Prose } from "meowtail";
import { Icon } from "meowtail/icons";

export const CalloutAnnotations = defineStory({
  id: "callout",
  component: "Callout",
  group: "Content and inspection",
  groupOrder: 70,
  title: "Callout · Reading annotations",
  render: () => (
    <Prose>
      <Callout>
        <CalloutBody>
          <p>Note: The reading room is open during the exhibition.</p>
        </CalloutBody>
      </Callout>
      <Callout tone="tip">
        <CalloutIcon>
          <Icon name="check" />
        </CalloutIcon>
        <CalloutTitle>Tip: Record the catalog number</CalloutTitle>
        <CalloutBody>
          <ol>
            <li>Copy the number from the label.</li>
            <li>Include it when requesting a scan.</li>
          </ol>
        </CalloutBody>
      </Callout>
      <Callout tone="warning">
        <CalloutTitle>
          Warning: Some folders contain oversized sheets that extend beyond the reading table
        </CalloutTitle>
        <CalloutBody>
          <p>
            Ask a member of staff for a larger support before unfolding a map. If you need the
            digitized version, search for <code>regional_survey_index_oversized_sheet_0042</code>.
          </p>
          <p>Keep each sheet in its original folder after consulting it.</p>
        </CalloutBody>
      </Callout>
      <Callout tone="danger">
        <CalloutIcon>
          <Icon name="circle-alert" />
        </CalloutIcon>
        <CalloutBody>
          <p>
            Danger: Stop handling a folder if you see loose mold. Notify the reading room staff.
          </p>
        </CalloutBody>
      </Callout>
    </Prose>
  ),
});
