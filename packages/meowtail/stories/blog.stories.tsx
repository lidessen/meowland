import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Avatar,
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Container,
  Entry,
  EntryEyebrow,
  EntryLink,
  EntryTitle,
  EntryDescription,
  EntryMeta,
  EntryList,
  Field,
  FieldControl,
  FieldLabel,
  Inline,
  Input,
  MetaRow,
  Page,
  PageEyebrow,
  PageHeader,
  PageHeaderActions,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  PageHeading,
  Prose,
  Section,
  SectionContent,
  SectionHeader,
  SectionTitle,
  Stack,
  Badge,
} from "meowtail";
import { MetaRowItem, MetaRowLabel, MetaRowIcon } from "meowtail";

const byline = [
  { icon: <Avatar name="Mira Okafor" size="small" />, label: "Mira Okafor" },
  { label: "Oct 26, 2026" },
  { label: "7 min read" },
];

export const BlogArticleStory = defineStory({
  id: "blog-article",
  title: "Blog · Article page",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Long-form reading composition",
  description:
    "One blog post from existing components: the page identity, a byline, long-form Prose and a subscribe card. Switch the gallery Theme to Journal to read the same markup in the blog theme.",
  covers: ["page header", "meta row", "prose", "blockquote", "code", "card", "field"],
  render: () => (
    <Container width="content">
      <Page>
        <PageHeading>
          <PageEyebrow>Essays · Interfaces</PageEyebrow>
          <PageHeader>
            <PageHeaderCopy>
              <PageHeaderTitle>Write the meaning once, paint it many ways</PageHeaderTitle>
              <PageHeaderDescription>
                Why a component library should keep what a screen says apart from how it looks.
              </PageHeaderDescription>
            </PageHeaderCopy>
          </PageHeader>
        </PageHeading>
        <Stack gap="panel">
          <MetaRow>
            {byline.map((item) => (
              <MetaRowItem>
                {item.icon ? <MetaRowIcon>{item.icon}</MetaRowIcon> : null}
                <MetaRowLabel>{item.label}</MetaRowLabel>
              </MetaRowItem>
            ))}
          </MetaRow>
          <Prose>
            <p>
              Every interface carries two messages at once. One is what the screen means: this is a
              title, this is a choice, this action is the one that matters. The other is how it
              looks: a face, a weight, a color, a little air around each block.
            </p>
            <p>
              When those two are written in the same place, changing the look means rewriting the
              meaning. A team that wants a reading theme for its blog ends up forking the components
              it already trusts.
            </p>
            <h2>Meaning lives in the tree</h2>
            <p>
              A section knows its depth, so its heading picks its own level. A{" "}
              <a href="#field">field knows its control</a>, so the label finds it without an id
              written by hand. None of that depends on a color or a typeface.
            </p>
            <blockquote>
              The best theme is the one that changes everything you see and nothing you wrote.
            </blockquote>
            <h3>What a theme is allowed to change</h3>
            <ul>
              <li>The surfaces, inks and the single accent.</li>
              <li>The faces for titles and for reading, and the reading size.</li>
              <li>Spacing, radii and the depth of floating layers.</li>
            </ul>
            <p>The component rules stay the same, so a theme is a set of values for named roles:</p>
            <pre>
              <code>{`const theme = defineMeowtailTheme({ preset: journalPreset });
mountStyles(document, theme.cssText);
applyTheme(document.documentElement, theme);`}</code>
            </pre>
            <hr />
            <p>
              Swap one stylesheet and the same article reads as a journal. Nothing in this page
              knows which one it got.
            </p>
          </Prose>
          <Inline gap="group">
            <Badge>Design systems</Badge>
            <Badge>Theming</Badge>
            <Badge>Accessibility</Badge>
          </Inline>
          <Card>
            <CardHeader>
              <CardTitle>Get the next essay</CardTitle>
              <CardDescription>
                One letter a month. No tracking, unsubscribe any time.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <Inline gap="group" align="end">
                <Field>
                  <FieldLabel>Email</FieldLabel>
                  <FieldControl>
                    <Input type="email" placeholder="you@example.com" />
                  </FieldControl>
                </Field>
                <Button>Subscribe</Button>
              </Inline>
            </CardContent>
          </Card>
        </Stack>
      </Page>
    </Container>
  ),
});

const posts = [
  {
    title: "Write the meaning once, paint it many ways",
    description: "Why a component library should keep what a screen says apart from how it looks.",
    date: "Oct 26, 2026",
    readingTime: "7 min read",
  },
  {
    title: "The heading that counts its own depth",
    description: "Document outlines never shipped in browsers; a section can still know its level.",
    date: "Oct 12, 2026",
    readingTime: "5 min read",
  },
  {
    title: "A reading size is not a body size",
    description: "Controls and essays want different type, and one token cannot serve both.",
    date: "Sep 28, 2026",
    readingTime: "4 min read",
  },
  {
    title: "Hairlines, not boxes",
    description: "A run of posts reads as one column when rules separate it instead of cards.",
    date: "Sep 14, 2026",
    readingTime: "6 min read",
  },
];

const author = { icon: <Avatar name="Mira Okafor" size="small" />, label: "Mira Okafor" };

export const BlogIndexStory = defineStory({
  id: "blog-index",
  title: "Blog · Post index",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Post listing composition",
  description:
    "A blog's front page from existing components: the publication identity, a lead Entry and the archive as an EntryList. Switch the gallery Theme to Journal to compare.",
  covers: ["page header", "entry", "entry list", "meta row"],
  render: () => (
    <Container width="content">
      <Page>
        <PageHeading>
          <PageEyebrow>Field notes</PageEyebrow>
          <PageHeader>
            <PageHeaderCopy>
              <PageHeaderTitle>Notes on interfaces</PageHeaderTitle>
              <PageHeaderDescription>
                Essays on components, type and the space between them.
              </PageHeaderDescription>
            </PageHeaderCopy>
            <PageHeaderActions>
              <Button variant="outline">Subscribe</Button>
            </PageHeaderActions>
          </PageHeader>
        </PageHeading>
        <Entry size="feature">
          <EntryEyebrow>{posts[0]!.date}</EntryEyebrow>
          <EntryTitle>
            <EntryLink render={(part) => <a {...part} href="#latest" />}>
              {posts[0]!.title}
            </EntryLink>
          </EntryTitle>
          <EntryDescription>{posts[0]!.description}</EntryDescription>
          <EntryMeta>
            <MetaRow>
              <MetaRowItem>
                <MetaRowIcon>{author.icon}</MetaRowIcon>
                <MetaRowLabel>{author.label}</MetaRowLabel>
              </MetaRowItem>
              <MetaRowItem>
                <MetaRowLabel>{posts[0]!.readingTime}</MetaRowLabel>
              </MetaRowItem>
            </MetaRow>
          </EntryMeta>
        </Entry>
        <Section titled>
          <SectionHeader>
            <SectionTitle>Archive</SectionTitle>
          </SectionHeader>
          <SectionContent>
            <EntryList>
              {posts.slice(1).map((post) => (
                <Entry>
                  {post.date != null ? <EntryEyebrow>{post.date}</EntryEyebrow> : null}
                  <EntryTitle>
                    <EntryLink render={(part) => <a {...part} href="#post" />}>
                      {post.title}
                    </EntryLink>
                  </EntryTitle>
                  {post.description != null ? (
                    <EntryDescription>{post.description}</EntryDescription>
                  ) : null}
                  <EntryMeta>
                    <MetaRow>
                      <MetaRowItem>
                        <MetaRowIcon>{author.icon}</MetaRowIcon>
                        <MetaRowLabel>{author.label}</MetaRowLabel>
                      </MetaRowItem>
                      <MetaRowItem>
                        <MetaRowLabel>{post.readingTime}</MetaRowLabel>
                      </MetaRowItem>
                    </MetaRow>
                  </EntryMeta>
                </Entry>
              ))}
            </EntryList>
          </SectionContent>
        </Section>
      </Page>
    </Container>
  ),
});
