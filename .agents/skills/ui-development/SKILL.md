---
name: ui-development
description: Build, refine or review Meowtail components, complete Assistant views and the finite UI JSON catalog, using real Meowbook scenes for relevant visual and interaction evidence.
---

# UI development and real-scene walkthroughs

Before writing or changing a component, read [Component model: MeowJSX is not React](../../../packages/meowtail/AGENTS.md#component-model-meowjsx-is-not-react) and [Styling: MeowCSS is not ordinary CSS](../../../packages/meowtail/AGENTS.md#styling-meowcss-is-not-ordinary-css). Setup runs once per mount. Visuals are theme parts and tokens.

Read the [Meowtail README](../../../packages/meowtail/README.md), the [component development conventions](../../../packages/meowtail/AGENTS.md) and nearby components. For ongoing implementation mechanics, geometry, keyboard/a11y, and state-pattern checks (never visual imitation or theme creation), follow the [Vercel UI SDK reference boundary](../../../packages/meowtail/AGENTS.md#ongoing-implementation-reference) and the [foundational controls review record](../../../docs/records/2026-12-24-meowtail-foundational-controls-review.md). First clarify what users read, compare or operate here, then judge structure, visuals and feedback; local polish under an existing design language does not need a full product redesign.

## Default experience and implementation owner

Generic structure, interaction, standard themes and complete compositions are implemented in `packages/meowtail/src/`. Stories/showcase only provide content, state and out-of-scope host actions; they must not hide missing default capability with dedicated CSS, a copied composer or a whole fake page.

Judge the reading axis, proportions, cumulative whitespace, control relationships and states against real theme tokens/parts. Using tokens does not automatically prove harmony; first fix one relationship that affects the task, then return to the same scene after the change. Do not judge aesthetics with hardcoded pixel assertions for color or size, while interaction contracts are still protected by meaningful tests. When deriving or verifying visual hierarchy and interaction state ladders (rest/hover/active/selected/focus/disabled/busy, dark-mode layering, and no-shadow fallback), consult [visual-language](../visual-language/SKILL.md) on demand. Its `frosted-ui` dialect is optional (only when explicitly requested); Meowtail keeps its existing multi-theme system and no runtime changes are required for `frosted-ui`.

For complete compositions read the [Assistant contract](../../../packages/meowtail/ASSISTANT.md): default layout and common interactions should be usable directly, with slots replacing only local parts. Distinguish local UI state from host facts; controlled/local drafts have only one owner; accepting a submission consumes only this snapshot, does not clear later edits, and does not treat "returned" as goal completion. Sources, execution, question eligibility, uploads and persistence are still provided by the host.

For concrete JSON usage read the [UI catalog](../../../packages/meowtail/JSON.md). JSON and JSX use the same components/themes; do not build a second UI. Extend only the finite fields that are actually supported, and keep schema, catalog and component types joined; handle File, function slots and similar capabilities per the current contract, and do not bypass limits through arbitrary props or renderer escape hatches. To change the generic description/reference mechanism, read [JSX/CSS development](../jsx-css-development/SKILL.md) instead of re-reviewing core for every UI field.

## Designing complete Blocks

Use [Describe a composition](../../../packages/meowtail/AUTHORING.md#describe-a-composition)
when a host and child compete over a surface, spacing or feedback. State the nearest placement,
separate the highlight's reach from the content start, and identify the targets for selection,
focus and independent controls. Resolve the description with existing parts and theme roles.
If the composition cannot express it, identify the missing relationship before adding a prop.

Start from the task. Identify what the reader needs to notice first, which values they compare across rows, what selecting a record reveals and which action follows. Use the same realistic records when comparing alternatives. Keep host facts such as a rule match out of generic controls.

Give width to the work. A short list of destinations can sit above the content. Keep a sidebar where it helps navigate groups or levels. Use cards for independent groups, and use alignment, headings and separators for related information. Keep settings readable at a relaxed spacing. In an inspector, align technical fields, units and status across records, then let the selected record reveal new information. Keep a single detail or code view when the task involves comparing a list and editing one item.

Check the actual docs preview as well as the standalone story. Compare Fit and unscaled views, especially around a layout change. Check long identifiers, an error, empty results and enough rows to scroll. Verify that the key action stays visible, labels remain readable, and selection and drafts survive theme and width changes. At phone width keep comparable values aligned as rows reflow. Treat a clean overflow check as one piece of evidence and inspect the resulting hierarchy. For cross-component report and data composition, consult [visual-language](../visual-language/SKILL.md) on demand for adjacent state collision checks, no dedicated one-off CSS patches, and varied-data re-checks (keeping `frosted-ui` optional and existing multi-theme support unchanged, with no runtime changes required).

## Choose sufficient observation and regression

Look first in a real component scene, then check the affected composition; representative content should cover long text, errors, waiting and disabled states that change layout or action, and placeholder images do not stand in for complete capability. Cover keyboard/focus, scrolling, input drafts and cleanup according to the change; do not mechanically re-run every scene.

Read [visual-checks.md](references/visual-checks.md) as needed for actual screens, photography and interaction evidence. When only doing a visual review, do not expand it into a source audit or full test run by default; when the user asks for a fix, trace it to the component, theme or host owner and re-verify the original action after the change. Automatic check entries are in [development checks](../../../docs/development-checks.md), and passing them does not replace looking at images and operating the UI.

Return the most important visible relationships, changes and real evidence: the corresponding scenes/states, actual theme and size, the original images viewed and operations performed, check results and uncovered scope. State recommendations, actual fixes, limited browser behavior and user acceptance separately.
