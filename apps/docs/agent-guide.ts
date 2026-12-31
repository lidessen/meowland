/**
 * What an agent must know before it follows any link in llms.txt. It is short on purpose: each
 * point is a mistake that otherwise costs a first attempt (the wrong npm channel, React habits, a
 * page without its theme), and everything else lives on the pages it links.
 */
export const AGENT_GUIDE = `## Before writing code

- Install the documented line: \`bun add meowtail@dev meowjsx@dev meowcss@dev\` (or \`npm install\` with the same arguments). The \`latest\` tags still point at 0.1.x, which predates the API on this site.
- JSX is MeowJSX, not React. Configure TypeScript with \`"jsx": "react-jsx"\` and \`"jsxImportSource": "meowjsx"\`, or with \`"jsx": "react"\`, \`"jsxFactory": "h"\`, \`"jsxFragmentFactory": "Fragment"\` and \`import { h } from "meowjsx"\` in every \`.tsx\` file. Never import \`react\` or \`react-dom\`.
- A component function runs once per mount. There is no re-render and there are no hooks: keep state in \`signal()\` from \`meowjsx/signal\`, pass the Signal itself (not \`.value\`) to a prop or child to keep it live, and compute with \`derived()\` or \`mapSignal()\`.
- Install two plugins on the runtime that renders: \`createMeowtail()\` from \`meowtail/registry\` binds style options from component metadata and \`createMeowtailTheme({ theme: defineMeowtailTheme() })\` from \`meowtail/web\` delivers the stylesheet, theme root and focus rings to every mount; \`defineMeowtailTheme\` comes from \`meowtail/theme\`. Without the theme plugin controls render unstyled and nothing errors. An app that renders chat components or the Assistant passes \`defineMeowtailTheme({ families: [chatStyles] })\`; without \`chatStyles\` those render unstyled, with one development warning. The [meowtail page](/packages/meowtail.md) has the complete entry file.
- Use the library before writing markup: \`Stack\`, \`Inline\`, \`Grid\`, \`PageFrame\` and \`Container\` for layout, \`Text\` and \`Prose\` for copy. Where Tailwind would add utility classes, compose \`ui\` class values from \`meowtail/theme\` with \`cx\` from \`meowcss\`; colors, sizes and radii come from \`uiTokens\`, never literals.
- Each component page below is Markdown with the entry point, documented props, any declared agent actions, and every example. Read it before using a component for the first time.
- Search the [component manifest](/components-manifest.json) for props, parts and documented keyboard actions.
- [Describe a composition](/packages/meowtail.md#describe-a-composition) by host and child. Identify who draws the frame, where content starts and which object carries each state. Use only documented props in code.
- Browse [Blocks](/blocks.md) for complete screens. Each category page lists its blocks' host inputs, files and source; copy the files into your app and connect your own data and actions.
- For a coding agent, install the Meowland skill in the project with \`npx skills add lidessen/meowland --skill meowland\`, or read it at [/skills/meowland/SKILL.md](/skills/meowland/SKILL.md).`;
