import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  Autocomplete,
  AutocompleteEmpty,
  AutocompleteList,
  AutocompleteStatus,
  AutocompleteTrigger,
  Breadcrumb,
  Combobox,
  ComboboxEmpty,
  ComboboxList,
  ComboboxStatus,
  ComboboxTrigger,
  Dialog,
  DialogClose,
  Drawer,
  DrawerClose,
  Form,
  FormActions,
  ImagePreview,
  MetaRow,
  MetaRowProgress,
  NumberInput,
  NumberInputDecrement,
  NumberInputIncrement,
  Pagination,
  Popover,
  PopoverClose,
  RiskConfirmation,
  RiskConfirmationAction,
  Badge,
  TaskList,
  Toast,
  ToastClose,
  WorkCard,
  WorkCardAction,
} from "../../../src/components";
import { JsonTree, CodeBlock, SearchResults, Terminal, Sources } from "../../../src/content";
import {
  Attachments,
  PromptInput,
  Conversation,
  MessageList,
  Question,
  QuestionEyebrow,
} from "../../../src/chat";
import { mountComponent } from "./mount";

const html = (node: unknown) => createWebRenderer(createRuntime()).renderToHtml(node as never);
const items = [{ value: "a", label: "A" }];

test("part copy comes from the owner's labels and defaults to English", () => {
  const dialog = (labels?: { close?: string }) =>
    html(
      <Dialog defaultOpen labels={labels}>
        <DialogClose />
      </Dialog>,
    );
  expect(dialog()).toContain(">Close</button>");
  expect(dialog({ close: "Dismiss" })).toContain(">Dismiss</button>");

  const drawer = (labels?: { close?: string }) =>
    html(
      <Drawer defaultOpen labels={labels}>
        <DrawerClose />
      </Drawer>,
    );
  expect(drawer()).toContain(">Close</button>");
  expect(drawer({ close: "Hide" })).toContain(">Hide</button>");

  const alert = (labels?: { cancel?: string; confirm?: string }) =>
    html(
      <AlertDialog defaultOpen labels={labels}>
        <AlertDialogCancel />
        <AlertDialogAction />
      </AlertDialog>,
    );
  expect(alert()).toContain(">Cancel</button>");
  expect(alert()).toContain("Confirm");
  expect(alert({ cancel: "Keep", confirm: "Proceed" })).toContain(">Keep</button>");
  expect(alert({ cancel: "Keep", confirm: "Proceed" })).toContain("Proceed");

  const risk = (labels?: { confirm?: string }) =>
    html(
      <RiskConfirmation defaultOpen acknowledged={true} labels={labels}>
        <RiskConfirmationAction />
      </RiskConfirmation>,
    );
  expect(risk()).toContain("Confirm");
  expect(risk({ confirm: "Delete it" })).toContain("Delete it");

  const popover = (labels?: { close?: string }) =>
    html(
      <Popover defaultOpen labels={labels}>
        <PopoverClose />
      </Popover>,
    );
  expect(popover()).toContain(">Close</button>");
  expect(popover({ close: "Shut" })).toContain(">Shut</button>");

  const toast = (labels?: { close?: string }) =>
    html(
      <Toast labels={labels}>
        <ToastClose />
      </Toast>,
    );
  expect(toast()).toContain(">Close</button>");
  expect(toast({ close: "Hide it" })).toContain(">Hide it</button>");
});

test("step, suggestion and progress names come from labels", () => {
  const number = (labels?: { increase?: string; decrease?: string }) =>
    html(
      <NumberInput labels={labels}>
        <NumberInputDecrement />
        <NumberInputIncrement />
      </NumberInput>,
    );
  expect(number()).toContain('aria-label="Increase"');
  expect(number()).toContain('aria-label="Decrease"');
  expect(number({ increase: "More", decrease: "Fewer" })).toContain('aria-label="More"');
  expect(number({ increase: "More", decrease: "Fewer" })).toContain('aria-label="Fewer"');

  const combobox = (labels?: Record<string, string>) =>
    html(
      <Combobox items={items} labels={labels}>
        <ComboboxTrigger />
        <ComboboxList />
        <ComboboxEmpty />
        <ComboboxStatus />
      </Combobox>,
    );
  expect(combobox()).toContain('aria-label="Show suggestions"');
  expect(combobox()).toContain('aria-label="Suggestions"');
  const translatedCombobox = combobox({ trigger: "Open list", list: "Options" });
  expect(translatedCombobox).toContain('aria-label="Open list"');
  expect(translatedCombobox).toContain('aria-label="Options"');

  const autocomplete = (labels?: Record<string, string>) =>
    html(
      <Autocomplete items={items} labels={labels}>
        <AutocompleteTrigger />
        <AutocompleteList />
        <AutocompleteEmpty />
        <AutocompleteStatus />
      </Autocomplete>,
    );
  expect(autocomplete()).toContain("No matching suggestions");
  expect(autocomplete()).toContain("Loading suggestions");
  const translatedAutocomplete = autocomplete({ empty: "Nothing", loading: "Searching" });
  expect(translatedAutocomplete).toContain("Nothing");
  expect(translatedAutocomplete).toContain("Searching");

  const progress = (labels?: { progress?: string }) =>
    html(
      <MetaRow labels={labels}>
        <MetaRowProgress value={40} />
      </MetaRow>,
    );
  expect(progress()).toContain('aria-label="Progress"');
  expect(progress({ progress: "Completion" })).toContain('aria-label="Completion"');
});

test("block, list and form copy come from labels", () => {
  const read = (labels?: Parameters<typeof CodeBlock>[0]["labels"]) =>
    html(<CodeBlock code="a" totalLines={9} labels={labels} />);
  expect(read()).toContain("Showing 1 / 9 lines");
  expect(read({ showing: (shown, total) => `${shown} of ${total}` })).toContain("1 of 9");
  const changes = (labels?: Parameters<typeof CodeBlock>[0]["labels"]) =>
    html(
      <CodeBlock
        diff={[{ path: "a.ts", lines: [{ kind: "added", text: "x" }] }]}
        labels={labels}
      />,
    );
  expect(changes()).toContain("Changes · +1 −0");
  expect(changes({ changes: (added, removed) => `${added} added, ${removed} removed` })).toContain(
    "1 added, 0 removed",
  );

  expect(html(<Terminal rows={[]} copyText="" />)).toContain("No content");
  expect(html(<Terminal rows={[]} copyText="" labels={{ empty: "Blank" }} />)).toContain("Blank");
  expect(html(<SearchResults kind="paths" paths={[]} total={0} />)).toContain("No results");
  expect(
    html(<SearchResults kind="paths" paths={[]} total={0} labels={{ empty: "Nothing found" }} />),
  ).toContain("Nothing found");
  expect(html(<Sources items={[]} />)).toContain("No results");
  expect(html(<Sources items={[]} labels={{ empty: "No pages" }} />)).toContain("No pages");
  expect(html(<Terminal command="ls" running />)).toContain("Waiting for output");
  expect(html(<Terminal command="ls" exitCode={2} />)).toContain("Exit code 2");
  const terminal = html(
    <Terminal
      command="ls"
      exitCode={2}
      labels={{ exitCode: (code) => `Failed with ${code}`, empty: "Silent" }}
    />,
  );
  expect(terminal).toContain("Failed with 2");
  expect(terminal).toContain("Silent");

  expect(html(<JsonTree variant="disclosure" text="{}" />)).toContain(">JSON<");
  expect(html(<JsonTree variant="disclosure" text="{}" labels={{ title: "Payload" }} />)).toContain(
    ">Payload<",
  );

  const form = (labels?: { submit?: string; busy?: string; cancel?: string }) =>
    html(
      <Form onSubmit={() => {}} onCancel={() => {}} labels={labels}>
        <FormActions />
      </Form>,
    );
  expect(form()).toContain("Save");
  expect(form()).toContain("Cancel");
  expect(form({ submit: "Connect", cancel: "Back out" })).toContain("Connect");
  expect(form({ submit: "Connect", cancel: "Back out" })).toContain("Back out");

  expect(html(<ImagePreview src="/a.png" alt="A" />)).toContain("Loading image");
  expect(html(<ImagePreview src="/a.png" alt="A" labels={{ loading: "Fetching" }} />)).toContain(
    "Fetching",
  );
  expect(html(<Badge onRemove={() => {}}>x</Badge>)).toContain('aria-label="Remove"');
  expect(
    html(
      <Badge onRemove={() => {}} labels={{ remove: "Drop" }}>
        x
      </Badge>,
    ),
  ).toContain('aria-label="Drop"');
  expect(html(<TaskList items={[]} />)).toContain(">Tasks<");
  expect(
    html(<TaskList items={[]} labels={{ title: "Plan", progress: () => "none" }} />),
  ).toContain('aria-label="none"');
  const card = (labels?: { action?: string }) =>
    html(
      <WorkCard labels={labels}>
        <WorkCardAction />
      </WorkCard>,
    );
  expect(card()).toContain("Details");
  expect(card({ action: "Open" })).toContain("Open");
  expect(html(<Breadcrumb />)).toContain('aria-label="Current location"');
  expect(html(<Breadcrumb labels={{ navigation: "Trail" }} />)).toContain('aria-label="Trail"');
  const pagination = (labels?: { navigation?: string }) =>
    html(<Pagination page={1} pageCount={3} onPageChange={() => {}} labels={labels} />);
  expect(pagination()).toContain('aria-label="Pagination"');
  expect(pagination({ navigation: "Pages" })).toContain('aria-label="Pages"');
});

test("chat copy comes from labels", () => {
  const attachments = (labels?: Parameters<typeof Attachments>[0]["labels"]) =>
    html(
      <Attachments
        labels={labels}
        items={[
          {
            id: "1",
            name: "a.txt",
            url: "/a.txt",
            mediaType: "text/plain",
            onPreview: () => {},
            onRemove: () => {},
          },
        ]}
      />,
    );
  expect(attachments()).toContain('aria-label="Message attachments"');
  expect(attachments()).toContain('aria-label="Remove a.txt"');
  expect(attachments()).toContain('aria-label="Preview a.txt"');
  const translated = attachments({
    group: "Files",
    remove: (name) => `Delete ${name}`,
    preview: (name) => `Look at ${name}`,
    previewAction: "Look",
  });
  expect(translated).toContain('aria-label="Files"');
  expect(translated).toContain('aria-label="Delete a.txt"');
  expect(translated).toContain('aria-label="Look at a.txt"');
  expect(translated).toContain(">Look</button>");

  expect(html(<Conversation />)).toContain('aria-label="Conversation reading area"');
  expect(html(<Conversation />)).toContain("Back to latest message");
  const conversation = html(<Conversation labels={{ viewport: "Thread", latest: "Newest" }} />);
  expect(conversation).toContain('aria-label="Thread"');
  expect(conversation).toContain("Newest");

  expect(html(<MessageList />)).toContain('aria-label="Message log"');
  expect(html(<MessageList labels={{ log: "Messages" }} />)).toContain('aria-label="Messages"');
  expect(html(<MessageList aria-label="Mine" labels={{ log: "Messages" }} />)).toContain(
    'aria-label="Mine"',
  );

  const sources = (labels?: { title?: string }) =>
    html(
      <Sources
        variant="disclosure"
        labels={labels}
        items={[{ title: "A", url: "https://example.com" }]}
      />,
    );
  expect(sources()).toContain("Sources");
  expect(sources({ title: "References" })).toContain("References");

  const question = (labels?: { eyebrow?: string }) =>
    html(
      <Question labels={labels}>
        <QuestionEyebrow />
      </Question>,
    );
  expect(question()).toContain("Needs your answer");
  expect(question({ eyebrow: "Question" })).toContain("Question");

  const composer = html(<PromptInput />);
  expect(composer).toContain('aria-label="Message"');
  expect(composer).toContain('aria-label="Send"');
  expect(composer).toContain('placeholder="Write a message…"');
  const translatedComposer = html(
    <PromptInput labels={{ input: "Draft", submit: "Post", placeholder: "Say something" }} />,
  );
  expect(translatedComposer).toContain('aria-label="Draft"');
  expect(translatedComposer).toContain('aria-label="Post"');
  expect(translatedComposer).toContain('placeholder="Say something"');
  expect(html(<PromptInput placeholder="Mine" labels={{ placeholder: "Theirs" }} />)).toContain(
    'placeholder="Mine"',
  );
});

test("part labels are live", async () => {
  const labels = signal<{ close?: string }>({});
  const view = mountComponent(
    <Dialog defaultOpen labels={labels}>
      <DialogClose />
    </Dialog>,
  );
  const text = () => view.host.querySelector("button")!.textContent;
  expect(text()).toBe("Close");
  labels.value = { close: "Done" };
  await Promise.resolve();
  expect(text()).toBe("Done");
  view.unmount();
});
