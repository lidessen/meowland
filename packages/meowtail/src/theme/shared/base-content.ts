import { standardUiTokenValues as standard } from "../tokens";

const { primary, secondary, tertiary } = standard.ink;
export const baseCode = {
  constant: primary,
  string: secondary,
  comment: tertiary,
  keyword: primary,
  parameter: secondary,
  function: primary,
  stringExpression: secondary,
  punctuation: tertiary,
  link: primary,
};
export const baseChart = {
  series1: primary,
  series2: ["#888888", "#888888"],
  series3: ["#333333", "#dddddd"],
  series4: ["#757575", "#757575"],
  series5: secondary,
  series6: ["#222222", "#eeeeee"],
  series7: ["#929292", "#666666"],
  series8: ["#444444", "#cccccc"],
} as const;
