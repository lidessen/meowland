import { h, type Child, type ClassValue } from "meowjsx";
import { IconFrame } from "../icons/icon-frame";

export interface ChromeIconProps {
  size?: number;
  className?: ClassValue;
  /** Omit for decorative icons. Icon-only controls should label the control itself. */
  label?: string;
}

export function renderChromeIcon(
  dataIcon: string,
  paths: readonly string[],
  { size = 18, className, label }: ChromeIconProps = {},
): Child {
  return (
    <IconFrame size={size} className={className} label={label} dataIcon={dataIcon}>
      {paths.map((d) => h("path", { d }))}
    </IconFrame>
  );
}

export const arrowDownPaths = ["M12 5v14m7-7-7 7-7-7"] as const;
export const arrowUpPaths = ["m5 12 7-7 7 7M12 19V5"] as const;
export const arrowUpRightPaths = ["M7 17 17 7M7 7h10v10"] as const;
export const checkPaths = ["M20 6 9 17l-5-5"] as const;
export const chevronDownPaths = ["m6 9 6 6 6-6"] as const;
export const chevronLeftPaths = ["m15 18-6-6 6-6"] as const;
export const chevronRightPaths = ["m9 18 6-6-6-6"] as const;
export const copyPaths = [
  "M8 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z",
  "M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2",
] as const;
export const fileTextPaths = [
  "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z",
  "M14 2v6h6M8 13h8M8 17h8",
] as const;
export const loaderCirclePaths = ["M21 12a9 9 0 1 1-6.219-8.56"] as const;
export const minusPaths = ["M5 12h14"] as const;
export const panelLeftPaths = [
  "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z",
  "M9 3v18",
] as const;
export const plusPaths = ["M5 12h14M12 5v14"] as const;
export const searchPaths = ["M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z", "m21 21-4.34-4.34"] as const;
export const textWrapPaths = ["M3 6h18M3 12h15a3 3 0 1 1 0 6h-4M16 16l-2 2 2 2M3 18h7"] as const;
export const xPaths = ["M18 6 6 18M6 6l12 12"] as const;

export function ArrowDownIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("arrow-down", arrowDownPaths, props);
}

export function ArrowUpIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("arrow-up", arrowUpPaths, props);
}

export function ArrowUpRightIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("arrow-up-right", arrowUpRightPaths, props);
}

export function CheckIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("check", checkPaths, props);
}

export function ChevronDownIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("chevron-down", chevronDownPaths, props);
}

export function ChevronLeftIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("chevron-left", chevronLeftPaths, props);
}

export function ChevronRightIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("chevron-right", chevronRightPaths, props);
}

export function CopyIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("copy", copyPaths, props);
}

export function FileTextIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("file-text", fileTextPaths, props);
}

export function LoaderCircleIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("loader-circle", loaderCirclePaths, props);
}

export function MinusIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("minus", minusPaths, props);
}

export function PanelLeftIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("panel-left", panelLeftPaths, props);
}

export function PlusIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("plus", plusPaths, props);
}

export function SearchIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("search", searchPaths, props);
}

export function TextWrapIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("text-wrap", textWrapPaths, props);
}

export function XIcon(props: ChromeIconProps): Child {
  return renderChromeIcon("x", xPaths, props);
}
