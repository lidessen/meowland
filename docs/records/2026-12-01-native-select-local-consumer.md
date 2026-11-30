# NativeSelect local consumer check

On 2026-12-01, an application outside the repository installed local tarballs and used
`NativeSelect` through the public `meowtail` entry point. The tarballs were packed with
`npm pack --ignore-scripts` from copies of the coordinated build, with the package manifests and
license files. The working tree contained uncommitted changes; the repository HEAD was
`b73c5062e97fb9ff6d6498b298a0ec09f4030eee`. These hashes identify the tested local artifacts,
not a clean commit or a published release.

| Package    | Local version    | Tarball SHA-256                                                    |
| ---------- | ---------------- | ------------------------------------------------------------------ |
| `meowjsx`  | `0.3.0-alpha.4`  | `ab0245c82b0985bd10cbb749ff8f599944b02fc07c68253ced86d7d6f93e7f56` |
| `meowcss`  | `0.3.0-alpha.4`  | `55d7f54b76462b2bfecfef768a49b941a7c6a9510c6e75f490ee3465d3eab0b5` |
| `meowtail` | `0.4.0-alpha.12` | `4a13bcd6fdfec4c8b1b59f6783ba42769541c4b1a0f99df9b5ebccc4e9f42190` |

Bun 1.4.2 installed 57 packages with `--offline --ignore-scripts`, using a copy of the local
third-party cache. The three Meowland packages were direct dependencies; no `node_modules`
symlink escaped the temporary application. TypeScript 7.0.2 checked the consumer against the
installed package declarations without workspace aliases, and Bun bundled it for the browser.

In Chromium 153.0.8010.12 at 390px, the installed native select received focus, rejected an empty
required value, and submitted its chosen value with `FormData`. A `multiple` select with `size=3`
submitted both chosen values and restored its initial selection on form reset. The single select
also returned to its initial value. There were no page errors. This check covers the native select
and the standard theme, not every browser, every Meowtail component or public npm installation.

Repeat against the clean, pinned candidate tarballs before a release; successful installation of
the local in-progress build does not establish the identity or behavior of a later package.
