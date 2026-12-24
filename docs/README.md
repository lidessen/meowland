# Meowland Documentation

Internal engineering documentation for the Meowland repository. User-facing package guides and
generated API references live in each package and in [`apps/docs`](../apps/docs/README.md).

## Sections

- [Architecture Decision Records (`decisions/`)](decisions/README.md) — durable architectural
  decisions and boundaries.
  - [ADR 0001: Components vs Blocks](decisions/0001-components-vs-blocks.md)
- **Design specifications (`designs/`)** — dated proposals, protocols, and technical designs.
  - [Blocks gallery](designs/2026-12-02-blocks-gallery.md)
  - [Adaptive composition](designs/2026-12-12-adaptive-composition.md)
  - [Host Semantics Protocol](designs/2026-12-13-host-semantics-protocol.md)
- **Verification and release guides**
  - [Development checks](development-checks.md)
  - [Local releasing](releasing.md)
  - [Local migration receipt](local-migration-receipt.md)
- **Historical receipts (`records/`)** — dated implementation, audit, and publication records.
  - [Foundational controls review (`f4f165fb`)](records/2026-12-24-meowtail-foundational-controls-review.md) — ongoing Vercel UI SDK implementation-reference baseline (`#2012` / `06cfb078` browser facts, 7 foundational control reviews, Tabs shipped in `857b4623` with one open replay follow-up, catalog queue).
