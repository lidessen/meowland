import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  Container,
  Section,
  SectionActions,
  SectionContent,
  SectionDescription,
  SectionFooter,
  SectionHeader,
  SectionTitle,
  Stack,
} from "meowtail";

export const SectionStory = defineStory({
  id: "section",
  title: "Section · Plain, card, nested and footer",
  group: "Pages and layout",
  groupOrder: 10,
  component: "Section",
  variant: "Titled region presentations",
  description:
    "The same titled region in its two presentations: a plain section in the page rhythm and a card section wrapped in the existing Card surface. A nested section steps down one heading level, and a section without identity slots is only a grouping wrapper.",
  covers: [
    "plain section",
    "card section",
    "nested section",
    "actions",
    "footer",
    "grouping wrapper",
  ],
  render: () => (
    <Container width="page">
      <Container width="content">
        <Stack gap="section">
          <Section titled>
            <SectionHeader>
              <SectionTitle>{"Notifications"}</SectionTitle>
              <SectionDescription>{"Choose how the project reaches you."}</SectionDescription>
              <SectionActions>
                {
                  <Button variant="quiet" size="small">
                    Reset
                  </Button>
                }
              </SectionActions>
            </SectionHeader>
            <SectionContent>
              <p>
                Email digests are sent once a day. The section header carries the name, one line of
                purpose and the actions for the whole region.
              </p>
            </SectionContent>
            <SectionFooter>{"Saved automatically when you leave the field."}</SectionFooter>
          </Section>

          <Section titled variant="card">
            <SectionHeader>
              <SectionTitle>{"Notification channels"}</SectionTitle>
              <SectionDescription>
                {"A card section carries its own action row and a footer."}
              </SectionDescription>
              <SectionActions>
                {
                  <Button variant="quiet" size="small">
                    Reset
                  </Button>
                }
              </SectionActions>
            </SectionHeader>
            <SectionContent>
              <p>
                The card variant wraps the plain section in the existing Card surface, so the card
                keeps one visual owner and the section keeps its parts.
              </p>
              <Section titled>
                <SectionHeader>
                  <SectionTitle>{"Nested section"}</SectionTitle>
                  <SectionDescription>
                    {"One heading level deeper inside the card."}
                  </SectionDescription>
                </SectionHeader>
                <SectionContent>
                  <p>
                    A section nested in another section renders h3; a standalone section and a
                    section directly under a page both start at h2.
                  </p>
                </SectionContent>
              </Section>
            </SectionContent>
            <SectionFooter>
              {
                <Button variant="quiet" size="small">
                  Manage channels
                </Button>
              }
            </SectionFooter>
          </Section>

          <Section>
            <SectionContent>
              <p>
                A section without a title is a grouping wrapper: it renders its content only, with
                no heading, action row or footer of its own.
              </p>
            </SectionContent>
          </Section>
        </Stack>
      </Container>
    </Container>
  ),
});

const longSectionCopy = {
  title: "Review the notification digest before the project switches to the new delivery schedule",
  description:
    "The title is a sentence, the description adds the constraint, and the action group has to wrap under them without covering the copy.",
  paragraph:
    "A section owns one titled region. Its header keeps the description under the title and places the actions on the heading row; when the row runs out of width the whole action group wraps below the copy rather than squeezing one line of text into a narrow column.",
  footer:
    "The footer carries a supporting note after the content: the sample that will be sent first, and who reviews it.",
};

export const SectionLongContentStory = defineStory({
  id: "section-long-content",
  title: "Section · Long headings, descriptions and wrapped actions",
  group: "Pages and layout",
  groupOrder: 10,
  component: "Section",
  variant: "Long content and narrow window",
  description:
    "The same public section under content pressure: a long heading sentence, a long description, a wrapping action row, long body copy and a long footer note at desktop and narrow widths.",
  covers: ["long title", "long description", "wrapped actions", "long body", "footer note"],
  render: () => (
    <Container width="page">
      <Container width="content">
        <Stack gap="section">
          <Section titled variant="card">
            <SectionHeader>
              <SectionTitle>{longSectionCopy.title}</SectionTitle>
              <SectionDescription>{longSectionCopy.description}</SectionDescription>
              <SectionActions>
                {[
                  <Button variant="quiet" size="small">
                    Preview the digest
                  </Button>,
                  <Button variant="quiet" size="small">
                    Review recipients
                  </Button>,
                ]}
              </SectionActions>
            </SectionHeader>
            <SectionContent>
              <p>{longSectionCopy.paragraph}</p>
              <p>
                Long unbroken identifiers such as
                {` ${"notification-digest-delivery-schedule".repeat(2)} `}
                wrap inside the content column instead of widening it.
              </p>
            </SectionContent>
            <SectionFooter>{longSectionCopy.footer}</SectionFooter>
          </Section>

          <Section titled>
            <SectionHeader>
              <SectionTitle>{longSectionCopy.title}</SectionTitle>
              <SectionDescription>{longSectionCopy.description}</SectionDescription>
            </SectionHeader>
            <SectionContent>
              <p>{longSectionCopy.paragraph}</p>
              <Section titled>
                <SectionHeader>
                  <SectionTitle>
                    {"A nested heading that is also a full sentence about the digest"}
                  </SectionTitle>
                </SectionHeader>
                <SectionContent>
                  <p>
                    A nested section steps down one heading level and keeps the same header, action
                    and footer slots.
                  </p>
                </SectionContent>
              </Section>
            </SectionContent>
            <SectionFooter>{longSectionCopy.footer}</SectionFooter>
          </Section>
        </Stack>
      </Container>
    </Container>
  ),
});
