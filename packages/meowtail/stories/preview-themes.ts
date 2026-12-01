export const galleryThemes = [
  ["standard", "Standard"],
  ["journal", "Journal"],
  ["meow", "Meow"],
  ["ottr", "Ottr"],
  ["doodle", "Doodle"],
  ["pine", "Pine"],
  ["iris", "Iris"],
] as const;

export type GalleryTheme = (typeof galleryThemes)[number][0];
