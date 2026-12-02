import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { SignInWithProduct } from "../blocks/login-02";

export const SignInWithProductBlockStory = defineStory({
  id: "block-login-02",
  title: "Sign In With Product Panel · Providers and form",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Two columns with provider buttons",
  description:
    "Two columns: provider buttons and an email form beside a panel that says what the product is for. The columns stack on a narrow screen.",
  covers: ["Form", "Grid", "Separator", "Item", "Card"],
  render: () => (
    <BlockFrame>
      <SignInWithProduct />
    </BlockFrame>
  ),
});
