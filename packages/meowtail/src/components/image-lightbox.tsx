import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import { derived, mapSignal, unwrap, type MaybeSignal, type Signal } from "meowjsx/signal";
import { dialogAgentOwner } from "../internal/dialog-agent";
import { projectDialogPart } from "../internal/dialog-preset";
import {
  Dialog,
  createDialogController,
  type DialogController,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  type DialogContentProps,
  type DialogPartProps,
  type DialogPartState,
  type DialogProps,
} from "./dialog";
import { ImagePreview, type ImagePreviewProps } from "./image-preview";

export type ImageLightboxController = DialogController;
export function createImageLightboxController(): ImageLightboxController {
  return createDialogController();
}
export interface ImageLightboxLabels {
  /** The close part's accessible name. Defaults to "Close image preview". */
  close?: string;
}

export interface ImageLightboxProps extends DialogProps {
  /** Live accessible name for the close part. */
  labels?: MaybeSignal<ImageLightboxLabels>;
  modal?: never;
  src?: never;
  alt?: never;
  caption?: never;
  trigger?: never;
  onClose?: never;
}
interface LightboxScope {
  parts: Context<typeof ImageLightbox>["parts"];
  labels?: MaybeSignal<ImageLightboxLabels>;
  open?: Signal<boolean>;
}
const lightboxContext = createContext<LightboxScope | undefined>(undefined);
function useLightbox() {
  const scope = useContext(lightboxContext);
  if (!scope) throw new Error("ImageLightbox parts must be rendered inside ImageLightbox");
  return scope;
}
/**
 * A modal image viewer using the shared native Dialog lifecycle.
 * @keyboardFrom Dialog
 */
export function ImageLightbox(
  { children, render, ref, labels, ...props }: ImageLightboxProps,
  context: Context<typeof ImageLightbox>,
) {
  const scope: LightboxScope = { parts: context.parts, labels };
  return (
    <dialogAgentOwner.Provider value={context.parts.root}>
      <Dialog
        {...props}
        modal={true}
        render={(bindings, state) => {
          scope.open = state.open;
          const value = projectDialogPart(bindings, scope.parts.root, ref);
          return render ? render(value, state) : <div {...value} />;
        }}
      >
        <lightboxContext.Provider value={scope}>{children}</lightboxContext.Provider>
      </Dialog>
    </dialogAgentOwner.Provider>
  );
}
ImageLightbox.meta = {
  name: "image-lightbox",
  parts: ["root", "trigger", "content", "title", "image", "caption", "close"],
  agent: ["open", "close", "setOpen"],
} as const;

export interface ImageLightboxTriggerProps extends DialogPartProps {}
export function ImageLightboxTrigger({
  children,
  render,
  ref,
  ...props
}: ImageLightboxTriggerProps) {
  const scope = useLightbox();
  return (
    <DialogTrigger
      {...props}
      children={children}
      render={(bindings, state) => {
        const value = projectDialogPart(bindings, scope.parts.trigger, ref);
        return render ? (
          render(value, state)
        ) : (
          <button type="button" {...value}>
            {children}
          </button>
        );
      }}
    />
  );
}
export interface ImageLightboxContentProps extends DialogContentProps {}
export function ImageLightboxContent({
  children,
  render,
  ref,
  ...props
}: ImageLightboxContentProps) {
  const scope = useLightbox();
  return (
    <DialogContent
      {...props}
      children={children}
      render={(bindings, state) => {
        const value = projectDialogPart(bindings, scope.parts.content, ref);
        return render ? render(value, state) : <dialog {...value}>{children}</dialog>;
      }}
    />
  );
}
export interface ImageLightboxTitleProps extends DialogPartProps {}
export function ImageLightboxTitle({ children, render, ref, ...props }: ImageLightboxTitleProps) {
  const scope = useLightbox();
  return (
    <DialogTitle
      {...props}
      children={children}
      render={(bindings, state) => {
        const value = projectDialogPart(bindings, scope.parts.title, ref);
        return render ? render(value, state) : <h2 {...value}>{children}</h2>;
      }}
    />
  );
}
export interface ImageLightboxImageProps extends Props {
  src: MaybeSignal<string>;
  alt: MaybeSignal<string>;
  loading?: ImagePreviewProps["loading"];
  loadingLabel?: ImagePreviewProps["loadingLabel"];
  failedLabel?: ImagePreviewProps["failedLabel"];
  onLoad?: ImagePreviewProps["onLoad"];
  onError?: ImagePreviewProps["onError"];
  render?: (props: Props, state: DialogPartState) => Child;
}
export function ImageLightboxImage({
  src,
  alt,
  loading,
  loadingLabel,
  failedLabel,
  onLoad,
  onError,
  render,
  ref,
  ...props
}: ImageLightboxImageProps) {
  const scope = useLightbox();
  const source = derived(() => unwrap(src));
  const bindings: Props = {
    ...props,
    ref: [composePartRef(scope.parts.image), ref],
    children: mapSignal(source, (url) => (
      <ImagePreview
        src={url}
        alt={alt}
        loading={loading}
        loadingLabel={loadingLabel}
        failedLabel={failedLabel}
        onLoad={onLoad}
        onError={onError}
      />
    )),
  };
  return render ? render(bindings, { open: scope.open! }) : <div {...bindings} />;
}
export interface ImageLightboxCaptionProps extends DialogPartProps {}
export function ImageLightboxCaption({
  children,
  render,
  ref,
  ...props
}: ImageLightboxCaptionProps) {
  const scope = useLightbox();
  return (
    <DialogDescription
      {...props}
      children={children}
      render={(bindings, state) => {
        const value = projectDialogPart(bindings, scope.parts.caption, ref);
        return render ? render(value, state) : <p {...value}>{children}</p>;
      }}
    />
  );
}
export interface ImageLightboxCloseProps extends DialogPartProps {}
export function ImageLightboxClose({ children, render, ref, ...props }: ImageLightboxCloseProps) {
  const scope = useLightbox();
  return (
    <DialogClose
      {...props}
      children={children ?? "×"}
      render={(bindings, state) => {
        const value = projectDialogPart(
          {
            "aria-label": derived(() => unwrap(scope.labels)?.close ?? "Close image preview"),
            ...bindings,
          },
          scope.parts.close,
          ref,
        );
        return render ? (
          render(value, state)
        ) : (
          <button {...value} autoFocus>
            {children ?? "×"}
          </button>
        );
      }}
    />
  );
}
