import { expect, test } from "bun:test";
import { mkdir, mkdtemp, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { buildStaticRegistry } from "./static-registry";

const repositoryRegistry = resolve(import.meta.dir, "../packages/meowtail/registry/registry.json");

test("the static registry installs the actual block and its dependency in a clean directory", async () => {
  const root = await mkdtemp(join(tmpdir(), "meowland-static-registry-"));
  const output = join(root, "registry");
  const consumer = join(root, "consumer");
  try {
    await mkdir(consumer);
    await buildStaticRegistry({ registryPath: repositoryRegistry, outputDir: output });
    const registryText = await readFile(join(output, "registry.json"), "utf8");
    const registry = JSON.parse(registryText);
    const item = registry.items.find((entry: { name: string }) => entry.name === "task-workbench");
    expect(item.registryDependencies).toContain("console-parts");
    expect(JSON.parse(await readFile(join(output, "task-workbench.json"), "utf8"))).toEqual(item);
    const url = `data:application/json,${encodeURIComponent(registryText)}`;
    const installer = await import(join(output, "install.mjs"));
    const result = await installer.installBlock({
      registryUrl: url,
      itemName: "task-workbench",
      targetDir: consumer,
    });
    expect(result.installed).toEqual(["console-parts", "task-workbench"]);
    expect(result.dependencies).toContain("meowtail");
    for (const name of ["console-parts", "task-workbench"]) {
      const actual = await readFile(join(consumer, "blocks", `${name}.tsx`), "utf8");
      const original = await readFile(
        resolve(import.meta.dir, `../packages/meowtail/registry/blocks/${name}.tsx`),
        "utf8",
      );
      expect(actual).toBe(original);
    }
    expect(
      (
        await installer.installBlock({
          registryUrl: url,
          itemName: "task-workbench",
          targetDir: consumer,
        })
      ).files,
    ).toEqual([]);
    const edited = join(consumer, "blocks/task-workbench.tsx");
    await writeFile(edited, "User changes");
    await expect(
      installer.installBlock({ registryUrl: url, itemName: "task-workbench", targetDir: consumer }),
    ).rejects.toThrow("Target already exists");
    expect(await readFile(edited, "utf8")).toBe("User changes");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("the installer rejects unsafe paths and missing dependencies", async () => {
  const root = await mkdtemp(join(tmpdir(), "meowland-static-registry-"));
  try {
    const output = join(root, "registry");
    await buildStaticRegistry({ registryPath: repositoryRegistry, outputDir: output });
    const installer = await import(join(output, "install.mjs"));
    const registry = {
      items: [
        {
          name: "bad",
          files: [{ path: "../outside.ts", content: "outside" }],
        },
      ],
    };
    const url = () => `data:application/json,${encodeURIComponent(JSON.stringify(registry))}`;
    await expect(
      installer.installBlock({ registryUrl: url(), itemName: "bad", targetDir: root }),
    ).rejects.toThrow("Invalid target path");
    registry.items[0] = {
      name: "bad",
      files: [{ path: "safe.ts", content: "safe" }],
      registryDependencies: ["missing"],
    } as (typeof registry.items)[number];
    await expect(
      installer.installBlock({ registryUrl: url(), itemName: "bad", targetDir: root }),
    ).rejects.toThrow("Unknown registry item");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("the downloaded Node installer runs through a symlinked path", async () => {
  const root = await mkdtemp(join(tmpdir(), "meowland-static-registry-"));
  try {
    const output = join(root, "registry");
    await buildStaticRegistry({ registryPath: repositoryRegistry, outputDir: output });
    const alias = join(root, "install.mjs");
    await symlink(join(output, "install.mjs"), alias);
    const registry = {
      items: [{ name: "sample", files: [{ path: "sample.txt", content: "ok" }] }],
    };
    const url = `data:application/json,${encodeURIComponent(JSON.stringify(registry))}`;
    const process = Bun.spawn(["node", alias, "sample", "--registry", url, "--target", root], {
      stdout: "pipe",
      stderr: "pipe",
    });
    const stdout = await new Response(process.stdout).text();
    const stderr = await new Response(process.stderr).text();
    expect({ code: await process.exited, stderr }).toEqual({ code: 0, stderr: "" });
    expect(stdout).toContain("Installed: sample");
    expect(await readFile(join(root, "sample.txt"), "utf8")).toBe("ok");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});

test("the static build rejects incomplete dependency graphs", async () => {
  const root = await mkdtemp(join(tmpdir(), "meowland-static-registry-"));
  try {
    const path = join(root, "registry.json");
    const registry = {
      name: "test",
      homepage: "https://example.com",
      items: [
        {
          name: "sample",
          type: "registry:block",
          files: [{ path: "sample.ts", type: "registry:block" }],
          registryDependencies: ["missing"],
        },
      ],
    };
    await writeFile(join(root, "sample.ts"), "export {};\n");
    const build = () => buildStaticRegistry({ registryPath: path, outputDir: join(root, "out") });
    await writeFile(path, JSON.stringify(registry));
    await expect(build()).rejects.toThrow("Unknown registry item");
    registry.items[0]!.registryDependencies = ["sample"];
    await writeFile(path, JSON.stringify(registry));
    await expect(build()).rejects.toThrow("Circular registry dependency");
  } finally {
    await rm(root, { recursive: true, force: true });
  }
});
