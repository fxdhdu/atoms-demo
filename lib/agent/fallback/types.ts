export type FallbackTemplate = "landing" | "todo";

export interface FallbackConfig {
  template: FallbackTemplate;
  title: string;
  tagline: string;
  accent: string;
  accentName: string;
  dark: boolean;
  faq: boolean;
}
