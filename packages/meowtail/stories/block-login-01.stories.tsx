import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { SignInCard } from "../blocks/login-01";

export const SignInCardBlockStory = defineStory({
  id: "block-login-01",
  title: "Sign In Card · Email and password",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Validation, pending and error states",
  description:
    "A sign-in card: native validation focuses the first invalid field, a valid submit shows a pending state, and a refused password shows an error above the action. Use the password “wrong” to see the error.",
  covers: ["Form busy", "Form error", "Form status", "Field", "Card"],
  render: () => (
    <BlockFrame>
      <SignInCard />
    </BlockFrame>
  ),
});
