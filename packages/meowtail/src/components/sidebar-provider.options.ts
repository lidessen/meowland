/**
 * The compact breakpoint the provider and the standard theme share. The theme sets the custom
 * property on the provider with its breakpoint and applies the same number in its container
 * query, so the layout the CSS shows and the `compact` state the provider reports agree. A theme
 * that does not set the property gets the fallback.
 */
export const sidebarCompactBelow = {
  property: "--sidebar-provider-compact-below",
  fallback: 768,
} as const;
