import { expect, test } from "bun:test";
import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { mountComponent } from "./mount";
import { ReferenceUpload, referenceFromAsset } from "../../../src/components/reference-upload";
import { assetDetails, type StudioAsset } from "../../../src/components/asset-card";

test("library references retain the host media URL and identity", () => {
  const asset: StudioAsset = {
    id: "one",
    title: "Study",
    kind: "image",
    src: "/image.png",
    prompt: "A study",
    format: "PNG",
    width: 640,
    height: 480,
  };
  expect(referenceFromAsset(asset)).toEqual({
    id: "one",
    name: "Study",
    thumbnail: "/image.png",
    status: "ready",
  });
  expect(assetDetails(asset)).toBe("PNG · 640 × 480");
  expect(referenceFromAsset({ ...asset, kind: "audio" }).thumbnail).toBeUndefined();
});

test("reference upload accepts only valid files within remaining capacity", async () => {
  const accepted: File[] = [];
  const hostError = signal("");
  const view = mountComponent(
    <ReferenceUpload
      references={[]}
      maxBytes={4}
      maxCount={1}
      error={hostError}
      onFiles={(files) => accepted.push(...files)}
      onRemove={() => {}}
    />,
  );
  try {
    const input = view.host.querySelector("input")!;
    const files = [
      new File(["a"], "valid.png", { type: "image/png" }),
      new File(["a"], "extra.png", { type: "image/png" }),
      new File(["abcde"], "large.png", { type: "image/png" }),
      new File(["a"], "invalid.txt", { type: "text/plain" }),
    ];
    Object.defineProperty(input, "files", { value: files });
    input.dispatchEvent(new input.ownerDocument.defaultView!.Event("change", { bubbles: true }));
    await Promise.resolve();
    expect(accepted).toEqual([files[0]!]);
    const alert = view.host.querySelector('[role="alert"]')!;
    expect(alert.textContent).toContain("Reference limit reached.");
    expect(alert.textContent).toContain("exceeds the size limit");
    expect(alert.textContent).toContain("Choose an image, video or audio file.");
    hostError.value = "Upload failed";
    await Promise.resolve();
    expect(alert.textContent).toContain("Upload failed");
  } finally {
    view.unmount();
  }
});
