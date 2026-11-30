import type { ComponentToolMeta } from "meowjsx";

declare module "meowjsx" {
  interface ComponentToolMeta {
    capture?: { transparent?: boolean };
  }
}

export type { ComponentToolMeta };
