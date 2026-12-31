import { createRuntime } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "meowtail/registry";

const runtime = createRuntime({ plugins: [createMeowtail()] });
export const { renderToHtml } = createWebRenderer(runtime);
