export interface StoryEntry {
  id: string;
  title: string;
  file: string;
  exportName: string;
  line: number;
  group?: string;
  groupOrder?: number;
  component?: string;
  variant?: string;
  /** Literal metadata available before loading the story; dynamic values arrive with the canvas. */
  description?: string;
  covers?: readonly string[];
}

export interface DiscoveryConfig {
  root: string;
  stories: readonly string[];
}
