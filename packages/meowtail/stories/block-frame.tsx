import { h, type Child } from "meowjsx";

/**
 * The frame every block story draws in. It fills the height the preview gives it, so a block
 * sees the same space in a documentation frame, in the playground and on a full-screen page.
 */
export function BlockFrame(props: { children?: Child }) {
  return <div data-block-frame="">{props.children}</div>;
}
