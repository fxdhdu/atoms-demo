export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

export function configComment(config: unknown): string {
  return `<!-- atoms-fallback: ${JSON.stringify(config)} -->`;
}

export const FALLBACK_CONFIG_RE = /<!--\s*atoms-fallback:\s*(\{[\s\S]*?\})\s*-->/;
