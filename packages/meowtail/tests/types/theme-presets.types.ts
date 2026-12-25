import type {
  doodleUiTokenValues,
  irisUiTokenValues,
  journalUiTokenValues,
  meowUiTokenValues,
  ottrUiTokenValues,
  pineUiTokenValues,
  standardUiTokenValues,
} from "meowtail/theme";

type PresetFields<T extends { surface: { knockout: unknown }; type: { body: unknown } }> = [
  T["surface"]["knockout"],
  T["type"]["body"],
];

type ExpectedFields = [
  [readonly ["#ffffff", "#24221f"], "14px"],
  [readonly ["#ffffff", "#141417"], "14px"],
  [readonly ["#fffefb", "#181715"], "14px"],
  [readonly ["#fffdf8", "#141414"], "14px"],
  [readonly ["#ffffff", "#262523"], "13px"],
  [readonly ["#ffffff", "#1a2027"], "14px"],
  [readonly ["#ffffff", "#1a1a1a"], "14px"],
];

declare const fields: [
  PresetFields<typeof doodleUiTokenValues>,
  PresetFields<typeof irisUiTokenValues>,
  PresetFields<typeof journalUiTokenValues>,
  PresetFields<typeof meowUiTokenValues>,
  PresetFields<typeof ottrUiTokenValues>,
  PresetFields<typeof pineUiTokenValues>,
  PresetFields<typeof standardUiTokenValues>,
];

fields satisfies ExpectedFields;
