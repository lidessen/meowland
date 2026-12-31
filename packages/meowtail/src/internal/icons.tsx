import { h, type Child, type ClassValue } from "meowjsx";
import { IconFrame } from "../icons/icon-frame";

/**
 * Lightweight chrome glyphs for the core components. The shapes are authored here so the root
 * entry has no icon dependency; explicit icon users keep `meowtail/icons` and its Lucide set.
 */
const shapes: Readonly<Record<string, readonly string[]>> = {
  "arrow-down": ["M12 5v14m7-7-7 7-7-7"],
  "arrow-left": ["m12 19-7-7 7-7M19 12H5"],
  "arrow-right": ["M5 12h14m-7-7 7 7-7 7"],
  "arrow-up": ["m5 12 7-7 7 7M12 19V5"],
  "arrow-up-right": ["M7 17 17 7M7 7h10v10"],
  box: [
    "M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16Z",
    "M3.3 7 12 12l8.7-5M12 22V12",
  ],
  brain: [
    "M9.5 2A2.5 2.5 0 0 0 7 4.5v.5a3 3 0 0 0-2 5.2A3 3 0 0 0 6 15a3 3 0 0 0 5 2V4.5A2.5 2.5 0 0 0 9.5 2Z",
    "M14.5 2A2.5 2.5 0 0 1 17 4.5v.5a3 3 0 0 1 2 5.2A3 3 0 0 1 18 15a3 3 0 0 1-5 2V4.5A2.5 2.5 0 0 1 14.5 2Z",
  ],
  check: ["M20 6 9 17l-5-5"],
  "chevron-down": ["m6 9 6 6 6-6"],
  "chevron-left": ["m15 18-6-6 6-6"],
  "chevron-right": ["m9 18 6-6-6-6"],
  "chevron-up": ["m18 15-6-6-6 6"],
  "circle-alert": ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z", "M12 8v4M12 16h.01"],
  "circle-pause": ["M12 2a10 10 0 1 0 0 20 10 10 0 0 0 0-20Z", "M10 15V9M14 15V9"],
  copy: [
    "M8 8h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2V10a2 2 0 0 1 2-2Z",
    "M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2",
  ],
  database: [
    "M3 5c0-1.66 4-3 9-3s9 1.34 9 3-4 3-9 3-9-1.34-9-3Z",
    "M3 5v14c0 1.66 4 3 9 3s9-1.34 9-3V5M3 12c0 1.66 4 3 9 3s9-1.34 9-3",
  ],
  eye: [
    "M2.062 12.348a1 1 0 0 1 0-.696 10.75 10.75 0 0 1 19.876 0 1 1 0 0 1 0 .696 10.75 10.75 0 0 1-19.876 0",
    "M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6Z",
  ],
  file: ["M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z", "M14 2v6h6"],
  "file-text": [
    "M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8Z",
    "M14 2v6h6M8 13h8M8 17h8",
  ],
  folder: [
    "M4 20h16a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z",
  ],
  "folder-open": [
    "m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2",
  ],
  gauge: ["m12 14 4-4M3.34 19a10 10 0 1 1 17.32 0"],
  history: ["M3 12a9 9 0 1 0 9-9 9.75 9.75 0 0 0-6.74 2.74L3 8M3 3v5h5M12 7v5l4 2"],
  list: ["M3 6h.01M3 12h.01M3 18h.01M8 6h13M8 12h13M8 18h13"],
  "list-checks": ["m3 17 2 2 4-4M3 7l2 2 4-4M13 6h8M13 12h8M13 18h8"],
  "loader-circle": ["M21 12a9 9 0 1 1-6.219-8.56"],
  map: [
    "M14.1 5.55a2 2 0 0 0 1.8 0l3.65-1.83A1 1 0 0 1 21 4.62v12.76a1 1 0 0 1-.55.9l-4.55 2.27a2 2 0 0 1-1.79 0l-4.21-2.1a2 2 0 0 0-1.79 0l-3.66 1.83A1 1 0 0 1 3 19.38V6.62a1 1 0 0 1 .55-.9l4.56-2.27a2 2 0 0 1 1.78 0Z",
    "M15 5.76v15M9 3.24v15",
  ],
  menu: ["M4 12h16M4 6h16M4 18h16"],
  "message-square": ["M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2Z"],
  mic: ["M12 19v3M19 10v2a7 7 0 0 1-14 0v-2M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"],
  minus: ["M5 12h14"],
  network: ["M9 2h6v6H9zM2 16h6v6H2zM16 16h6v6h-6z", "M5 16v-3h14v3M12 8v5"],
  "notebook-tabs": [
    "M4 2h16a2 2 0 0 1 2 2v16a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2Z",
    "M2 6h4M2 10h4M2 14h4M2 18h4M10 2v7h10",
  ],
  "panel-left": [
    "M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z",
    "M9 3v18",
  ],
  paperclip: [
    "m16 6-8.4 8.4a2.8 2.8 0 0 0 4 4L19 11a4.6 4.6 0 0 0-6.5-6.5L4 13a6.4 6.4 0 0 0 9 9l8-8",
  ],
  plus: ["M5 12h14M12 5v14"],
  "refresh-cw": ["M3 12a9 9 0 0 1 15-6.7L21 8M21 3v5h-5M21 12a9 9 0 0 1-15 6.7L3 16M3 21v-5h5"],
  search: ["M11 3a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z", "m21 21-4.34-4.34"],
  settings: [
    "M9.5 3h5l.6 2.5 2.2 1.3 2.5-.7 2.5 4.3-1.9 1.8v2.6l1.9 1.8-2.5 4.3-2.5-.7-2.2 1.3-.6 2.5h-5l-.6-2.5-2.2-1.3-2.5.7-2.5-4.3 1.9-1.8v-2.6l-1.9-1.8 2.5-4.3 2.5.7 2.2-1.3z",
    "M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z",
  ],
  "shield-check": [
    "M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1 1 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1zM9 12l2 2 4-4",
  ],
  square: ["M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"],
  terminal: ["m4 17 6-6-6-6M12 19h8"],
  "text-wrap": ["M3 6h18M3 12h15a3 3 0 1 1 0 6h-4M16 16l-2 2 2 2M3 18h7"],
  "thumbs-down": [
    "M17 14V2M9 18.12 10 14H4.17a2 2 0 0 1-1.92-2.56l2.33-8A2 2 0 0 1 6.5 2H20a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-2.76a2 2 0 0 0-1.79 1.11L12 22a3.13 3.13 0 0 1-3-3.88Z",
  ],
  "thumbs-up": [
    "M7 10v12M15 5.88 14 10h5.83a2 2 0 0 1 1.92 2.56l-2.33 8A2 2 0 0 1 17.5 22H4a2 2 0 0 1-2-2v-8a2 2 0 0 1 2-2h2.76a2 2 0 0 0 1.79-1.11L12 2a3.13 3.13 0 0 1 3 3.88Z",
  ],
  timer: ["M10 2h4M12 14l3-3M12 6a8 8 0 1 0 0 16 8 8 0 0 0 0-16Z"],
  "user-round": ["M20 21a8 8 0 0 0-16 0M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8Z"],
  wrench: [
    "M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76Z",
  ],
  x: ["M18 6 6 18M6 6l12 12"],
};

export type IconName = keyof typeof shapes;

export interface IconProps {
  name: IconName;
  size?: number;
  className?: ClassValue;
  /** Omit for decorative icons. Icon-only controls should label the control itself. */
  label?: string;
}

/** One lightweight chrome icon from the core set, by name. */
export function Icon({ name, size = 18, className, label }: IconProps): Child {
  return (
    <IconFrame size={size} className={className} label={label} dataIcon={name}>
      {(shapes[name] ?? []).map((d) => h("path", { d }))}
    </IconFrame>
  );
}
