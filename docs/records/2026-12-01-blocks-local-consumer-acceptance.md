# TaskWorkbench local consumer acceptance

On 2026-12-01, a temporary application outside the repository installed the actual `task-workbench`
and `console-parts` registry files and rendered them using local package tarballs. This is an
installed-state check of one in-progress build, not a release acceptance. The build included
uncommitted contract-v2 work and preceded the Popover pilot; its source cannot be identified by a
single commit. The repository HEAD at the start was `90a69d68b7a98e9c0870901d403aa3e7edcc6876`.

The packages were copied from the coordinated local build into an isolated packing directory. The
first tarball used `bun pm pack`; the other two used `npm pack --ignore-scripts`, because isolated
`bun pm pack` could not resolve their workspace-only development dependencies. Each tarball carried
the package's actual manifest, dist and license. These are local artifacts, not published versions:

| Package    | Local version    | Tarball SHA-256                                                    |
| ---------- | ---------------- | ------------------------------------------------------------------ |
| `meowjsx`  | `0.3.0-alpha.4`  | `f9bb7676bf095039b3eb6af2d74f318bc4fff62422c30043ff14e60572912edb` |
| `meowcss`  | `0.3.0-alpha.4`  | `55d7f54b76462b2bfecfef768a49b941a7c6a9510c6e75f490ee3465d3eab0b5` |
| `meowtail` | `0.4.0-alpha.12` | `a2406ef24c0051b34e25017c05f41d2cd15a52ae0d1feb9bf2da5d0850e99f28` |

The static registry was built from the working tree and served over loopback HTTP. Its SHA-256 was
`5f88de4c7be4545d044f213942e5c8cc61a5c2fe23c93300ef8a29eef5e86abe`. Node 26.12.0 downloaded
the installer over HTTP and installed `task-workbench`, resolving `console-parts` transitively. Both
installed files matched their registry content byte for byte. The files had these SHA-256 values:

- `task-workbench.tsx`: `dd58c9c90c474afae55175a7e643b0fb4693d298dc103d6c2609e11ea5c02f65`
- `console-parts.tsx`: `8f603ff61a54b92a54f9a79c8095d807c77b6d9350b241bba794a4b9b716a3d9`

The application installed the three tgz files with Bun 1.4.2, `--offline --ignore-scripts`, using a
copy of the local third-party cache; it resolved 57 packages. Its `node_modules` contained no
symlink escaping the temporary application, and the three Meowland packages were direct installed
dependencies. TypeScript 7.0.2 checked the downloaded sources and a small host using public package
entry points, with no repository aliases. Bun bundled that host for the browser.

Headless Chromium opened the installed application. At a 390px viewport, the test selected the
second task, returned to the list and selected the first; the visible detail matched each selection.
At 1280px it selected the second task again and verified the detail. There were no page errors.
The host used in-memory sample records; this does not validate a Workcells backend, all Blocks,
other browsers, or public npm installation.

To repeat the check for a release candidate, build and pack a clean, pinned source revision using
the normal [release preparation](../releasing.md#preparation-and-pinned-inputs), serve the static
registry locally, install the source and its tarball dependencies in a new directory, and repeat
type, rendering and interaction checks. Record the new artifact hashes and version identity; do
not treat the in-progress hashes above as acceptance of a later build or published package.
