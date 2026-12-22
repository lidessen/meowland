# Architecture Decision Records

This directory stores durable Architecture Decision Records (ADRs) for Meowland.

## How documentation is organized

- **`docs/decisions/`** — accepted, long-lived architectural decisions and invariants that govern
  boundaries across packages and apps.
- **`docs/designs/`** — dated design proposals, protocols, and detailed specifications.
- **`docs/records/`** — dated implementation, verification, and publication receipts.

## Naming and format

Files use sequential numbering with a short kebab-case slug: `NNNN-short-title.md`. Each ADR records
its status, date, scope, context, decision, consequences, alternatives considered, and references.

## Index

| ADR                                  | Title                | Status   | Date       | Scope                                             |
| ------------------------------------ | -------------------- | -------- | ---------- | ------------------------------------------------- |
| [0001](0001-components-vs-blocks.md) | Components vs Blocks | Accepted | 2026-12-22 | `packages/meowtail`, `apps/docs`, `apps/showcase` |
